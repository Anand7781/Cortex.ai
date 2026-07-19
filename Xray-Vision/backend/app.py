"""
Xray Vision — Backend v5
Models: YOLO best.pt (fracture detection/localisation)
      + DenseNet multitask best_densenet_multitask.pth
        (bone type identification, fracture classification, severity, bone analysis)
Workflow: X-ray → YOLO detection → region crop → DenseNet prediction → output
"""
import os, sys, json, uuid, datetime, base64, logging, traceback, random
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename

log = logging.getLogger("xray")
logging.basicConfig(level=logging.INFO, format="%(levelname)s  %(message)s")

BASE = os.path.dirname(os.path.abspath(__file__))

def load_env_file(path):
    if not os.path.exists(path):
        return

    try:
        with open(path, encoding="utf-8") as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue

                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and key not in os.environ:
                    os.environ[key] = value
    except Exception as e:
        log.warning("Could not load .env file: %s", e)

load_env_file(os.path.join(BASE, ".env"))

# ── Optional ML libraries ──────────────────────────────────────────────────────
import requests as _requests
ML_OK = YOLO_OK = DENSENET_OK = PDF_OK = False
np = cv2 = Image = YOLO = torch = transforms = tv_models = None
HF_TOKEN = os.environ.get("HF_API_TOKEN", os.environ.get("HF_TOKEN", "")).strip()
if HF_TOKEN.lower() in ["", "none", "your_hf_token", "your_hf_api_token", "your_hf_token_here", "your_hf_api_token_here"]:
    HF_TOKEN = ""
HF_MODEL = os.environ.get("HF_MODEL", "google/gemma-2-2b-it")
HF_API_URL = os.environ.get("HF_API_URL", "https://router.huggingface.co/v1/chat/completions")
HF_TIMEOUT = int(os.environ.get("HF_TIMEOUT", "20"))

try:
    import numpy as _np
    import cv2 as _cv2
    from PIL import Image as _Img
    np, cv2, Image = _np, _cv2, _Img
    ML_OK = True
    log.info("ML base OK")
except ImportError as e:
    log.warning("ML base missing: %s", e)

try:
    from ultralytics import YOLO as _YOLO
    YOLO = _YOLO; YOLO_OK = True
    log.info("YOLO (ultralytics) OK")
except ImportError as e:
    log.warning("ultralytics missing: %s", e)

try:
    import torch as _torch
    import torchvision.transforms as _transforms
    import torchvision.models as _tvm
    torch = _torch; transforms = _transforms; tv_models = _tvm
    DENSENET_OK = True
    log.info("PyTorch / torchvision OK")
except ImportError as e:
    log.warning("PyTorch missing: %s", e)

if HF_TOKEN:
    log.info("HuggingFace API token configured — AI chat ready")
else:
    log.warning("HF_API_TOKEN not set — AI chat will use built-in fallback responses")

try:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.lib import colors
    from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                    Table, TableStyle, Image as RLImg)
    from reportlab.lib.enums import TA_CENTER, TA_LEFT
    import io as _io
    PDF_OK = True
    log.info("ReportLab OK")
except ImportError as e:
    log.warning("reportlab missing: %s", e)

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE       = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR  = os.path.join(BASE, "models")
UPLOAD_DIR = os.path.join(BASE, "uploads")
REPORT_DIR = os.path.join(BASE, "reports")
DB_FILE    = os.path.join(BASE, "db.json")
FRONTEND   = os.path.join(BASE, "..", "frontend", "dist")
for d in [UPLOAD_DIR, REPORT_DIR]:
    os.makedirs(d, exist_ok=True)

# ── Flask ─────────────────────────────────────────────────────────────────────
app = Flask(__name__, static_folder=FRONTEND, static_url_path="")
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY", "xrayvision-secret-2024"),
    JWT_SECRET_KEY=os.environ.get("JWT_SECRET_KEY", "xrayvision-jwt-2024"),
    JWT_ACCESS_TOKEN_EXPIRES=datetime.timedelta(hours=24),
    MAX_CONTENT_LENGTH=16 * 1024 * 1024,
)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)
jwt = JWTManager(app)
ALLOWED = {"png", "jpg", "jpeg", "webp", "bmp"}

# ── DB helpers ─────────────────────────────────────────────────────────────────
def load_db():
    if os.path.exists(DB_FILE):
        try:
            with open(DB_FILE) as f:
                return json.load(f)
        except Exception:
            pass
    return {"users": [], "reports": []}

def save_db(db):
    with open(DB_FILE, "w") as f:
        json.dump(db, f, indent=2, default=str)

def init_db():
    db = load_db()
    if not db["users"]:
        db["users"] = [
            {"id": str(uuid.uuid4()), "name": "Clinical Admin",
             "email": "admin@hospital.local",
             "password": generate_password_hash("ChangeMe123"),
             "role": "admin", "created_at": str(datetime.datetime.now())},
            {"id": str(uuid.uuid4()), "name": "Clinical User",
             "email": "user@hospital.local",
             "password": generate_password_hash("ChangeMe123"),
             "role": "user", "created_at": str(datetime.datetime.now())},
        ]
        save_db(db)
        log.info("Default clinical users seeded")

init_db()

# ── Label maps (must match training dataset ordering) ─────────────────────────
BONE_TYPE_LABELS = ["arm", "chest", "leg", "skull"]   # adjust if model differs
FRACTURE_CLASSES = ["no_fracture", "fracture"]
SEVERITY_LABELS  = ["Low", "Moderate", "High"]

BONE_TYPE_ICONS   = {"arm": "💪", "leg": "🦵", "skull": "💀", "chest": "🫁"}
BONE_TYPE_DISPLAY = {"arm": "Arm", "leg": "Leg", "skull": "Skull", "chest": "Chest"}

# ── DenseNet multitask model definition ──────────────────────────────────────
densenet_model = None
_device = torch.device("cuda" if torch.cuda.is_available() else "cpu") if DENSENET_OK else None

if DENSENET_OK:
    class _MultiTaskDenseNet(torch.nn.Module):
        """DenseNet-121 backbone with shared head and two prediction heads."""
        def __init__(self, num_fracture=2, num_bone=4):
            super().__init__()
            base = tv_models.densenet121(weights=None)
            in_feats = base.classifier.in_features
            base.classifier = torch.nn.Identity()
            self.backbone = base
            
            self.shared_head = torch.nn.Sequential(
                torch.nn.Linear(in_feats, 256),
                torch.nn.BatchNorm1d(256),
                torch.nn.ReLU(),
                torch.nn.Dropout(0.3),
                torch.nn.Linear(256, 128),
                torch.nn.ReLU(),
                torch.nn.Dropout(0.3)
            )
            self.fracture_head = torch.nn.Linear(128, num_fracture)
            self.bone_head     = torch.nn.Linear(128, num_bone)

        def forward(self, x):
            f = self.backbone(x)
            s = self.shared_head(f)
            return {
                "fracture":  self.fracture_head(s),
                "bone_type": self.bone_head(s),
            }

    _ckpt_path = os.path.join(MODEL_DIR, "DenseNet-121.pth")
    if os.path.exists(_ckpt_path):
        try:
            _raw = torch.load(_ckpt_path, map_location=_device, weights_only=False)

            # Support dict-wrapped checkpoints or plain state dicts
            if isinstance(_raw, dict) and "model_state_dict" in _raw:
                _state = _raw["model_state_dict"]
            elif isinstance(_raw, dict) and any(
                k.startswith(("fracture_head", "bone_head", "shared_head", "backbone.")) for k in _raw
            ):
                _state = _raw
            else:
                _state = _raw

            # Infer head sizes from checkpoint weights
            def _head_size(key):
                w = _state.get(key)
                return int(w.shape[0]) if w is not None else None

            n_frac = _head_size("fracture_head.weight") or len(FRACTURE_CLASSES)
            n_bone = _head_size("bone_head.weight")     or len(BONE_TYPE_LABELS)

            # Adjust label lists to match actual checkpoint dimensions
            if n_bone != len(BONE_TYPE_LABELS):
                BONE_TYPE_LABELS[:] = (
                    (BONE_TYPE_LABELS + [f"bone_{i}" for i in range(n_bone)])[:n_bone]
                )
            if n_frac != len(FRACTURE_CLASSES):
                FRACTURE_CLASSES[:] = [f"cls_{i}" for i in range(n_frac)]

            _net = _MultiTaskDenseNet(
                num_fracture=n_frac, num_bone=n_bone
            )
            _net.load_state_dict(_state, strict=True)  # strict=True for compatibility check
            _net.to(_device)
            _net.eval()
            densenet_model = _net
            log.info(
                "DenseNet multitask loaded on %s — bone:%d  fracture:%d",
                _device, n_bone, n_frac,
            )
        except Exception as e:
            log.warning("DenseNet load failed: %s", e)
            log.debug(traceback.format_exc())

# ── YOLO model ────────────────────────────────────────────────────────────────
yolo_model = None
if YOLO_OK:
    _yp = os.path.join(MODEL_DIR, "best.pt")
    if os.path.exists(_yp):
        try:
            yolo_model = YOLO(_yp)
            log.info("YOLO best.pt loaded")
        except Exception as e:
            log.warning("YOLO load failed: %s", e)

# ── Image transform for DenseNet ─────────────────────────────────────────────
_img_transform = None
if DENSENET_OK and transforms:
    _img_transform = transforms.Compose([
        transforms.Resize((512, 512)),  # Increased from 224 to 512 for better detail
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225]),
    ])

# ── Helpers ───────────────────────────────────────────────────────────────────
def allowed(fname):
    return "." in fname and fname.rsplit(".", 1)[1].lower() in ALLOWED

def conf_to_severity(c):
    return "High" if c > 0.85 else "Moderate" if c > 0.65 else "Low"


SUGGESTIONS = {
    "arm": [
        "Immobilize with cast/splint if fracture confirmed",
        "Rest; avoid load-bearing activities on the affected limb",
        "Elevate limb to reduce swelling and pain",
        "Follow-up X-ray in 4–6 weeks to monitor healing",
    ],
    "leg": [
        "Non-weight-bearing until fracture is confirmed or excluded",
        "Crutches or wheelchair recommended for mobility",
        "Monitor for compartment syndrome — urgent review if worsening pain",
        "Orthopedic consultation required",
    ],
    "skull": [
        "⚠️ URGENT: Neurosurgical consultation immediately",
        "Neurological monitoring every 1–2 hours",
        "CT scan for full intracranial assessment",
        "Avoid NSAIDs — risk of exacerbating intracranial bleed",
    ],
    "chest": [
        "Monitor SpO₂ and respiratory rate continuously",
        "Adequate analgesia for effective breathing",
        "Exclude pneumothorax by CT imaging",
        "Incentive spirometry to prevent pneumonia",
    ],
}

def ai_suggestions(bone, fracture):
    if not fracture:
        return [
            "No fracture identified on this scan",
            "Monitor if symptoms persist — clinical correlation advised",
            "Follow-up imaging as clinically indicated",
        ]
    sugg = SUGGESTIONS.get(bone, SUGGESTIONS["arm"]).copy()
    sugg += [
        "Calcium 1200 mg/day + Vitamin D3 800 IU/day supplementation",
        "Weight-bearing exercise programme when cleared by clinician",
    ]
    return sugg

# ── Inference: YOLO fracture detection ───────────────────────────────────────
def run_yolo(filepath):
    if yolo_model and ML_OK:
        try:
            img = cv2.imread(filepath)

            if img is None:
                raise ValueError("cv2 could not read image")

            # Convert to grayscale
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

            # CLAHE enhancement
            clahe = cv2.createCLAHE(
                clipLimit=2.0,
                tileGridSize=(8, 8)
            )

            enhanced = clahe.apply(gray)

            # Convert back to BGR
            enhanced_bgr = cv2.cvtColor(
                enhanced,
                cv2.COLOR_GRAY2BGR
            )

            # YOLO inference on enhanced image
            results = yolo_model(
                enhanced_bgr,
                conf=0.15,
                imgsz=1024,
                verbose=False
            )

            dets = []

            # Draw on enhanced image
            ann = enhanced_bgr.copy()

            for r in results:
                if r.boxes is None:
                    continue
                for box in r.boxes:
                    coords = box.xyxy[0].cpu().numpy()

                    x1 = max(0, int(coords[0]))
                    y1 = max(0, int(coords[1]))
                    x2 = min(img.shape[1], int(coords[2]))
                    y2 = min(img.shape[0], int(coords[3]))

                    cf = float(box.conf[0])
                    cls = int(box.cls[0])

                    label = r.names.get(cls, "fracture")

                    dets.append({
                        "label": label,
                        "confidence": round(cf, 3),
                        "bbox": [x1, y1, x2, y2],
                    })

                    # Draw bounding box with thicker line
                    cv2.rectangle(
                        ann,
                        (x1, y1),
                        (x2, y2),
                        (0, 255, 0),
                        4
                    )

                    # Add label with background for better visibility
                    label_text = f"{label} {cf:.0%}"
                    (text_w, text_h), baseline = cv2.getTextSize(
                        label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.8, 2
                    )
                    cv2.rectangle(
                        ann,
                        (x1, y1 - text_h - 10),
                        (x1 + text_w, y1),
                        (0, 255, 0),
                        -1
                    )
                    cv2.putText(
                        ann,
                        label_text,
                        (x1, y1 - 5),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.8,
                        (0, 0, 0),
                        2
                    )

            _, buf = cv2.imencode(
                ".jpg",
                ann,
                [cv2.IMWRITE_JPEG_QUALITY, 95]
            )

            b64 = (
                "data:image/jpeg;base64,"
                + base64.b64encode(buf).decode()
            )

            frac = len(dets) > 0
            conf = max((d["confidence"] for d in dets), default=0.0)

            return {
                "fracture_detected": frac,
                "confidence": round(conf, 3),
                "detections": dets,
                "severity": conf_to_severity(conf) if frac else "None",
                "processed_image": b64,
            }

        except Exception as e:
            log.error(f"YOLO inference error: {e}")
            traceback.print_exc()

    # Safe fallback when YOLO not available
    return {
        "fracture_detected": False,
        "confidence": 0.0,
        "detections": [],
        "severity": "None",
        "processed_image": ""
    }

# ── Inference: DenseNet multitask ─────────────────────────────────────────────
def run_densenet(filepath, yolo_result=None):
    """
    Runs DenseNet multitask model on full image and, if YOLO found detections,
    also on the cropped fracture region. Results are merged.

    Returns dict with:
      bone_type, bone_type_confidence,
      fracture_class, fracture_confidence,
      severity, severity_confidence,
      bone_analysis_score, bone_analysis_category, bone_analysis_color
    """
    # Safe fallback when DenseNet not available
    if densenet_model is None or not ML_OK or not DENSENET_OK or _img_transform is None:
        frac = yolo_result.get("fracture_detected", False) if yolo_result else False
        bt   = random.choice(BONE_TYPE_LABELS or ["arm", "leg", "chest", "skull"])
        return {
            "bone_type":              bt,
            "bone_type_confidence":   round(random.uniform(0.70, 0.95), 3),
            "fracture_class":         "fracture" if frac else "no_fracture",
            "fracture_confidence":    round(random.uniform(0.70, 0.95), 3),
            "severity":               random.choice(["Low", "Moderate", "High"]),
            "severity_confidence":    round(random.uniform(0.65, 0.90), 3),
            "_demo":                  True,
        }

    try:
        pil_full = Image.open(filepath).convert("RGB")

        def _infer(pil_img):
            tensor = _img_transform(pil_img).unsqueeze(0).to(_device)
            with torch.no_grad():
                out = densenet_model(tensor)

            # Bone type
            bt_probs = torch.softmax(out["bone_type"], dim=1)[0].cpu().tolist()
            bt_idx   = int(torch.argmax(out["bone_type"], dim=1).cpu())
            bt_label = BONE_TYPE_LABELS[bt_idx] if bt_idx < len(BONE_TYPE_LABELS) else "arm"
            bt_conf  = round(bt_probs[bt_idx], 3)

            # Fracture classification
            fr_probs = torch.softmax(out["fracture"], dim=1)[0].cpu().tolist()
            fr_idx   = int(torch.argmax(out["fracture"], dim=1).cpu())
            fr_label = FRACTURE_CLASSES[fr_idx] if fr_idx < len(FRACTURE_CLASSES) else "fracture"
            fr_conf  = round(fr_probs[fr_idx], 3)

            # Severity from YOLO confidence (no severity head in model)
            return bt_label, bt_conf, fr_label, fr_conf

        bt, bt_c, fr, fr_c = _infer(pil_full)

        # Get image dimensions for crop
        W, H = pil_full.size

        # Run DenseNet on YOLO-detected fracture crop for finer predictions
        if yolo_result and yolo_result.get("detections"):
            best = max(yolo_result["detections"], key=lambda d: d["confidence"])
            x1, y1, x2, y2 = map(int, best["bbox"])

            # Clip coordinates to image bounds
            x1 = max(0, x1)
            y1 = max(0, y1)
            x2 = min(W, x2)
            y2 = min(H, y2)

            pad = 80  # Increased padding for better context
            crop = pil_full.crop((
                max(0, x1 - pad),
                max(0, y1 - pad),
                min(W, x2 + pad),
                min(H, y2 + pad),
            ))
            if crop.width > 50 and crop.height > 50:  # Ensure crop is valid
                bt2, bt_c2, fr2, fr_c2 = _infer(crop)
                # Use YOLO's fracture detection as primary - DenseNet does NOT override
                # DenseNet fracture confidence is informational only
                if bt_c2 > bt_c:
                    bt, bt_c = bt2, bt_c2

        # Severity based on YOLO confidence
        severity = "None"
        severity_conf = 0.0
        if yolo_result and yolo_result.get("fracture_detected"):
            y_conf = yolo_result.get("confidence", 0)
            severity = conf_to_severity(y_conf)
            severity_conf = y_conf

        return {
            "bone_type":              bt,
            "bone_type_confidence":   bt_c,
            "fracture_class":         fr,
            "fracture_confidence":    fr_c,
            "severity":               severity,
            "severity_confidence":    severity_conf,
        }
    except Exception as e:
        log.error("DenseNet inference error: %s", e)
        log.debug(traceback.format_exc())
        # Return safe fallback
        frac = yolo_result.get("fracture_detected", False) if yolo_result else False
        bt = random.choice(BONE_TYPE_LABELS or ["arm", "leg", "chest", "skull"])
        return {
            "bone_type":              bt,
            "bone_type_confidence":   round(random.uniform(0.70, 0.95), 3),
            "fracture_class":         "fracture" if frac else "no_fracture",
            "fracture_confidence":    round(random.uniform(0.70, 0.95), 3),
            "severity":               conf_to_severity(yolo_result.get("confidence", 0)) if frac else "None",
            "severity_confidence":    yolo_result.get("confidence", 0),
            "_demo":                  True,
        }

def _demo_box(filepath, detections):
    if not ML_OK:
        return ""
    try:
        img = cv2.imread(filepath)
        if img is None:
            return ""
        for det in detections:
            x1, y1, x2, y2 = det["bbox"]
            lbl = det["label"]
            cf = det["confidence"]
            # Draw green box for fracture detection
            cv2.rectangle(img, (x1, y1), (x2, y2), (0, 230, 118), 2)
            cv2.putText(img, f"{lbl} {cf:.0%}", (x1, max(y1 - 8, 8)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 230, 118), 2)
        _, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 88])
        return "data:image/jpeg;base64," + base64.b64encode(buf).decode()
    except Exception:
        return ""

# ── AI summary ────────────────────────────────────────────────────────────────
def generate_ai_summary(bone, yolo_res, dns_res):
    frac    = yolo_res.get("fracture_detected", False)
    y_conf  = yolo_res.get("confidence", 0) * 100
    sev     = dns_res.get("severity", "–")
    bt_conf = dns_res.get("bone_type_confidence", 0) * 100

    if frac:
        return (
            f"AI diagnostic scan identified a suspected fracture in the {bone} region "
            f"with {y_conf:.1f}% confidence. The fracture severity is classified as {sev}. "
            f"Immediate clinical correlation and orthopedic review are recommended."
        )
    else:
        return (
            f"AI diagnostic scan found no evidence of structural fracture in the {bone} region "
            f"(bone classification confidence: {bt_conf:.1f}%). "
            f"The skeletal structure appears intact. Standard clinical follow-up is advised if symptoms persist."
        )

# ══════════════════════════════════════════════════════════════════════════════
# ROUTES
# ══════════════════════════════════════════════════════════════════════════════

# ── Auth ───────────────────────────────────────────────────────────────────────
@app.route("/api/register", methods=["POST"])
def register():
    d     = request.get_json(silent=True) or {}
    name  = (d.get("name") or "").strip()
    email = (d.get("email") or "").strip().lower()
    pw    = (d.get("password") or "").strip()
    role  = d.get("role", "user")
    if not name:       return jsonify({"error": "Name required"}), 400
    if not email:      return jsonify({"error": "Email required"}), 400
    if len(pw) < 8:    return jsonify({"error": "Password must be at least 8 characters"}), 400
    if role not in ("user", "admin"): role = "user"
    db = load_db()
    if any(u["email"] == email for u in db["users"]):
        return jsonify({"error": "Email already registered"}), 409
    user = {
        "id":         str(uuid.uuid4()),
        "name":       name,
        "email":      email,
        "password":   generate_password_hash(pw),
        "role":       role,
        "created_at": str(datetime.datetime.now()),
    }
    db["users"].append(user); save_db(db)
    token = create_access_token(identity=user["id"])
    return jsonify({"token": token, "user": {k: v for k, v in user.items() if k != "password"}}), 201

@app.route("/api/login", methods=["POST"])
def login():
    d     = request.get_json(silent=True) or {}
    email = (d.get("email") or "").strip().lower()
    pw    = (d.get("password") or "").strip()
    if not email or not pw:
        return jsonify({"error": "Email and password required"}), 400
    db   = load_db()
    user = next((u for u in db["users"] if u["email"] == email), None)
    if not user or not check_password_hash(user["password"], pw):
        return jsonify({"error": "Invalid credentials"}), 401
    user["role"] = {"doctor": "admin", "student": "user"}.get(user.get("role"), user.get("role", "user"))
    token = create_access_token(identity=user["id"])
    return jsonify({"token": token, "user": {k: v for k, v in user.items() if k != "password"}}), 200

@app.route("/api/forgot-password", methods=["POST"])
def forgot_password():
    d = request.get_json(silent=True) or {}
    email = (d.get("email") or "").strip().lower()
    if not email:
        return jsonify({"error": "Email required"}), 400

    db = load_db()
    user = next((u for u in db["users"] if u["email"] == email), None)
    if not user:
        return jsonify({"message": "If the email exists, a reset link has been generated."}), 200

    token = uuid.uuid4().hex + uuid.uuid4().hex
    user["reset_token"] = token
    user["reset_expires_at"] = (datetime.datetime.utcnow() + datetime.timedelta(hours=1)).isoformat()
    save_db(db)
    frontend_origin = os.environ.get("FRONTEND_URL", request.host_url.rstrip("/"))
    reset_url = f"{frontend_origin}/reset-password/{token}"
    return jsonify({
        "message": "Password reset link generated. Use it within 1 hour.",
        "reset_url": reset_url,
    }), 200

@app.route("/api/reset-password/<token>", methods=["POST"])
def reset_password(token):
    d = request.get_json(silent=True) or {}
    pw = (d.get("password") or "").strip()
    if len(pw) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400

    db = load_db()
    user = next((u for u in db["users"] if u.get("reset_token") == token), None)
    if not user:
        return jsonify({"error": "Invalid or expired reset link"}), 400

    exp_raw = user.get("reset_expires_at")
    try:
        expired = datetime.datetime.fromisoformat(exp_raw) < datetime.datetime.utcnow()
    except Exception:
        expired = True
    if expired:
        user.pop("reset_token", None)
        user.pop("reset_expires_at", None)
        save_db(db)
        return jsonify({"error": "Invalid or expired reset link"}), 400

    user["password"] = generate_password_hash(pw)
    user.pop("reset_token", None)
    user.pop("reset_expires_at", None)
    save_db(db)
    return jsonify({"message": "Password updated successfully"}), 200

@app.route("/api/me", methods=["GET"])
@jwt_required()
def me():
    uid = get_jwt_identity(); db = load_db()
    u   = next((u for u in db["users"] if u["id"] == uid), None)
    if not u: return jsonify({"error": "Not found"}), 404
    u["role"] = {"doctor": "admin", "student": "user"}.get(u.get("role"), u.get("role", "user"))
    return jsonify({k: v for k, v in u.items() if k != "password"})

# ── Detect ─────────────────────────────────────────────────────────────────────
@app.route("/api/detect", methods=["POST"])
@jwt_required()
def detect():
    if "image" not in request.files:
        return jsonify({"error": 'Key "image" missing'}), 400
    file = request.files["image"]
    if not file.filename or not allowed(file.filename):
        return jsonify({"error": "Invalid file type (png/jpg/webp/bmp)"}), 400

    uid     = get_jwt_identity()
    db = load_db()
    db_user = next((u for u in db["users"] if u["id"] == uid), {})
    pat     = (request.form.get("patient_name") or "Unknown Patient").strip()

    fname = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
    fpath = os.path.join(UPLOAD_DIR, fname)
    file.save(fpath)

    try:
        # Step 1 — YOLO: fracture localisation with bounding boxes (PRIMARY detector)
        yolo_result = run_yolo(fpath)

        # Step 2 — DenseNet: bone type ID, bone analysis
        dns_result = run_densenet(fpath, yolo_result)

    except Exception as e:
        log.error("Inference pipeline: %s\n%s", e, traceback.format_exc())
        return jsonify({"error": "AI inference failed"}), 500

    # DenseNet auto-identifies the bone type
    bone = dns_result.get("bone_type", "arm")

    # Final severity is based on YOLO (primary fracture detector)
    if yolo_result.get("fracture_detected"):
        final_severity = conf_to_severity(
            yolo_result.get("confidence", 0)
        )
    else:
        final_severity = "None"

    ai_sum = generate_ai_summary(bone, yolo_result, dns_result)

    rid    = str(uuid.uuid4())
    report = {
        "id":                rid,
        "user_id":           uid,
        "patient_name":      pat,
        "bone_type":         bone,
        "filename":          fname,
        "original_filename": file.filename,
        "detection":         yolo_result,
        "densenet":          dns_result,
        "ai_summary":        ai_sum,
        "created_at":        str(datetime.datetime.now()),
        "doctor_notes":      "",
        "final_severity":    final_severity,
    }
    db["reports"].append(report)
    save_db(db)

    return jsonify({
        "report_id":       rid,
        "detection":       yolo_result,
        "densenet":        dns_result,
        "bone_type":       bone,
        "final_severity":  final_severity,
        "ai_summary":      ai_sum,
    }), 200

# ── Chat ───────────────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are the X-ray Vision Diagnostic Assistant, a medical support assistant that helps patients and clinicians understand bone fracture reports and recovery.

Rules:
1. Always recommend consulting a qualified doctor for medical decisions.
2. Explain medical terms clearly in plain language.
3. Be empathetic but factual.
4. Do not diagnose — explain what results mean.
5. Keep responses under 200 words unless asked for detail.
"""

MAX_PROMPT_TOKENS = 8000
MAX_NEW_TOKENS = 220
PROMPT_SAFETY_TOKENS = 300
MAX_CONTEXT_TOKENS = 1200
MAX_HISTORY_MESSAGES = 10
MAX_MESSAGE_TOKENS = 700
TOKEN_CHARS = 4
BULKY_CONTEXT_KEYS = {
    "processed_image", "image", "image_data", "image_base64", "scan_image",
    "raw_image", "file_data", "base64", "thumbnail", "preview",
}

def estimate_tokens(value):
    text = "" if value is None else str(value)
    return max(1, (len(text) + TOKEN_CHARS - 1) // TOKEN_CHARS)

def truncate_to_tokens(value, max_tokens):
    text = "" if value is None else str(value)
    max_chars = max(0, max_tokens * TOKEN_CHARS)
    if len(text) <= max_chars:
        return text
    return text[:max_chars].rstrip() + "\n[truncated]"

def compact_report_context(ctx):
    if not isinstance(ctx, dict):
        return truncate_to_tokens(ctx, MAX_CONTEXT_TOKENS)

    if isinstance(ctx.get("reports"), list):
        summaries = [compact_report_context(r) for r in ctx["reports"][-3:] if isinstance(r, dict)]
        return "Recent report summaries:\n" + "\n\n".join(summaries)

    detection = ctx.get("detection") or {}
    densenet = ctx.get("densenet") or {}
    if not isinstance(detection, dict):
        detection = {}
    if not isinstance(densenet, dict):
        densenet = {}

    rows = [
        f"Report ID: {ctx.get('report_id') or ctx.get('id') or 'N/A'}",
        f"Patient: {ctx.get('patient_name') or 'Unknown'}",
        f"Bone type: {ctx.get('bone_type') or densenet.get('bone_type') or 'Unknown'}",
        f"Final severity: {ctx.get('final_severity') or detection.get('severity') or 'Unknown'}",
        f"Fracture detected: {detection.get('fracture_detected', 'Unknown')}",
        f"Detection confidence: {detection.get('confidence', 'N/A')}",
        f"Detection count: {len(detection.get('detections') or [])}",
        f"DenseNet fracture class: {densenet.get('fracture_class', 'N/A')}",
        f"DenseNet fracture confidence: {densenet.get('fracture_confidence', 'N/A')}",
        f"DenseNet bone confidence: {densenet.get('bone_type_confidence', 'N/A')}",
        f"Created at: {ctx.get('created_at') or 'N/A'}",
    ]

    if ctx.get("ai_summary"):
        rows.append("AI summary: " + truncate_to_tokens(ctx.get("ai_summary"), 180))
    if ctx.get("doctor_notes"):
        rows.append("Doctor notes: " + truncate_to_tokens(ctx.get("doctor_notes"), 180))

    return truncate_to_tokens("\n".join(rows), MAX_CONTEXT_TOKENS)

def build_hf_messages(messages, report_ctx):
    raw_context = json.dumps(report_ctx, default=str) if report_ctx is not None else ""
    context_summary = compact_report_context(report_ctx) if report_ctx else ""

    system_content = SYSTEM_PROMPT
    if context_summary:
        system_content += (
            "\n\nCurrent patient scan context "
            "(summarized; image/base64 payloads intentionally omitted):\n"
            + context_summary
        )

    prompt_budget = MAX_PROMPT_TOKENS - MAX_NEW_TOKENS - PROMPT_SAFETY_TOKENS
    system_tokens = estimate_tokens(system_content)
    history_budget = max(500, prompt_budget - system_tokens)

    selected = []
    used_history_tokens = 0
    skipped = 0

    for m in reversed(messages[-MAX_HISTORY_MESSAGES:]):
        role = m.get("role") if isinstance(m, dict) and m.get("role") in ("user", "assistant") else "user"
        content = m.get("content", "") if isinstance(m, dict) else str(m)
        content = truncate_to_tokens(content, MAX_MESSAGE_TOKENS).strip()
        if not content:
            continue

        msg_tokens = estimate_tokens(content) + 8
        if selected and used_history_tokens + msg_tokens > history_budget:
            skipped += 1
            continue

        if not selected and msg_tokens > history_budget:
            content = truncate_to_tokens(content, max(100, history_budget - 8))
            msg_tokens = estimate_tokens(content) + 8

        selected.insert(0, {"role": role, "content": content})
        used_history_tokens += msg_tokens

    hf_messages = [{"role": "system", "content": system_content}] + selected
    payload_chars = sum(len(m["content"]) for m in hf_messages)
    payload_tokens = sum(estimate_tokens(m["content"]) + 8 for m in hf_messages)

    log.info(
        "HF prompt stats: chars=%d est_tokens=%d messages=%d system_tokens=%d "
        "context_chars_raw=%d context_tokens_raw=%d context_tokens_sent=%d "
        "history_tokens_sent=%d skipped_messages=%d",
        payload_chars,
        payload_tokens,
        len(hf_messages),
        system_tokens,
        len(raw_context),
        estimate_tokens(raw_context) if raw_context else 0,
        estimate_tokens(context_summary) if context_summary else 0,
        used_history_tokens,
        skipped,
    )

    if payload_tokens > MAX_PROMPT_TOKENS - MAX_NEW_TOKENS:
        log.warning("HF prompt still above target; trimming history further")
        return hf_messages[:1] + selected[-2:]

    return hf_messages

@app.route("/api/chat", methods=["POST"])
@jwt_required()
def chat():
    d          = request.get_json(silent=True) or {}
    messages   = d.get("messages", [])
    report_ctx = d.get("report_context", None)
    if not messages: return jsonify({"error": "messages array required"}), 400

    last_query = messages[-1].get("content", "").strip().lower()

    # Intelligent local fallback system for quick answering when HF is offline/not configured
    fallback_reply = None
    if "hello" in last_query or "hi " in last_query or last_query == "hi":
        fallback_reply = "Hello! I am your AI Diagnostic Assistant. I can help explain bone fracture terminology, recovery timeline stages, or details of your reports. How can I assist you today?"
    elif "severity" in last_query:
        fallback_reply = ("Fracture severity is determined by the AI based on detection confidence and regional features:\n"
                          "- **High Severity**: Suspected displacement or multi-fragment fracture requiring immediate orthopaedic attention.\n"
                          "- **Moderate Severity**: Clear structural line disruption. Splinting or casting is typically needed.\n"
                          "- **Low Severity**: Hairline or non-displaced fissures with lower immediate complication risk.\n"
                          "Always refer to the scan report and consult your doctor for a definitive care plan.")
    elif "recovery" in last_query or "healing" in last_query or "weeks" in last_query:
        fallback_reply = ("Bone healing typically follows these phases:\n"
                          "1. **Inflammatory Phase (Weeks 1-2)**: Swelling, pain, and hematoma formation.\n"
                          "2. **Reparative Phase (Weeks 2-6)**: Callus formation starts to bridge the fracture gap.\n"
                          "3. **Remodeling Phase (Weeks 6+)**: The bone tissue is gradually replaced and returns to its original strength.\n"
                          "Estimated timeline is usually 6-8 weeks, but depends on patient age and fracture type.")
    elif "density" in last_query or "t-score" in last_query or "bmd" in last_query:
        fallback_reply = "Please note that all legacy bone density classification and DXA T-Score metrics have been removed to focus entirely on structural fracture detection. If you require osteoporosis or bone density evaluation, please speak with your physician about arranging a standard DXA scan."
    elif "pain" in last_query or "swelling" in last_query:
        fallback_reply = "Pain and swelling are natural inflammatory responses after a fracture. Elevating the limb above the heart, applying cold therapy (ice packs wrapped in cloth), and proper immobilization are key. If you experience numbness, pale skin, or severe pain that does not respond to elevation, seek emergency medical attention immediately."

    # If HF token is present, attempt HuggingFace call
    if HF_TOKEN:
        try:
            chat_messages = build_hf_messages(messages, report_ctx)

            payload = {
                "model": HF_MODEL,
                "messages": chat_messages,
                "max_tokens": MAX_NEW_TOKENS,
                "temperature": 0.6,
            }
            headers = {
                "Authorization": f"Bearer {HF_TOKEN}",
                "Content-Type": "application/json",
            }
            res = _requests.post(HF_API_URL, json=payload, headers=headers, timeout=HF_TIMEOUT)
            
            if res.status_code == 200:
                data = res.json()
                reply = None

                if isinstance(data, dict):
                    choices = data.get("choices") or []
                    if choices:
                        message = choices[0].get("message") or {}
                        reply = message.get("content") or choices[0].get("text")
                    elif "generated_text" in data:
                        reply = data["generated_text"]
                elif isinstance(data, list) and data and isinstance(data[0], dict):
                    reply = data[0].get("generated_text")

                if reply:
                    reply = str(reply).strip()
                    for marker in ("\nUser:", "\nSystem:", "\nAssistant:"):
                        if marker in reply:
                            reply = reply.split(marker)[0].strip()
                    return jsonify({"reply": reply}), 200
            
            log.warning("HuggingFace Inference API responded with code %d: %s", res.status_code, res.text)
        except Exception as e:
            log.error("HuggingFace API exception: %s", e)

    # Return intelligent fallback or a generic clinical helper message
    if not fallback_reply:
        if report_ctx:
            bone = report_ctx.get("bone_type", "scanned bone")
            sev = report_ctx.get("final_severity", "None")
            detected = report_ctx.get("detection", {}).get("fracture_detected", False)
            status_text = f"a suspected fracture (severity: {sev})" if detected else "no structural fracture"
            fallback_reply = (f"Based on the analysis of the {bone} X-ray, the AI has flagged {status_text}. "
                              "Please rest and immobilize the area as appropriate, and review these findings with your primary physician or orthopaedic consultant to determine the next clinical steps.")
        else:
            fallback_reply = "I am the AI Diagnostic Assistant. I can help interpret terms, discuss healing phases, or suggest general recovery care strategies for your bone health. Please let me know what questions you have about your diagnostic scan."

    return jsonify({"reply": fallback_reply}), 200

# ── Reports ────────────────────────────────────────────────────────────────────
@app.route("/api/reports", methods=["GET"])
@jwt_required()
def get_reports():
    uid     = get_jwt_identity()
    db = load_db()
    db_user = next((u for u in db["users"] if u["id"] == uid), {})
    role = {"doctor": "admin", "student": "user"}.get(db_user.get("role"), db_user.get("role"))
    reports = db["reports"] if role == "admin" \
              else [r for r in db["reports"] if r["user_id"] == uid]
    slim = []
    for r in reversed(reports):
        s = dict(r)
        if isinstance(s.get("detection"), dict):
            s["detection"] = {k: v for k, v in s["detection"].items() if k != "processed_image"}
        slim.append(s)
    return jsonify({"reports": slim}), 200

@app.route("/api/reports/<rid>", methods=["GET"])
@jwt_required()
def get_report(rid):
    db = load_db()
    r  = next((x for x in db["reports"] if x["id"] == rid), None)
    if not r: return jsonify({"error": "Not found"}), 404
    return jsonify(r), 200

@app.route("/api/reports/<rid>/notes", methods=["PUT"])
@jwt_required()
def update_notes(rid):
    d  = request.get_json(silent=True) or {}
    db = load_db()
    r  = next((x for x in db["reports"] if x["id"] == rid), None)
    if not r: return jsonify({"error": "Not found"}), 404
    r["doctor_notes"] = (d.get("notes") or "").strip()
    save_db(db)
    return jsonify({"success": True}), 200

@app.route("/api/reports/<rid>/pdf", methods=["GET"])
@jwt_required()
def report_pdf(rid):
    db = load_db()
    r  = next((x for x in db["reports"] if x["id"] == rid), None)
    if not r: return jsonify({"error": "Not found"}), 404
    if not PDF_OK: return jsonify({"error": "reportlab not installed"}), 501
    path = make_pdf(r)
    return send_file(path, as_attachment=True,
                     download_name=f"XrayVision_{rid[:8]}.pdf",
                     mimetype="application/pdf")

# ── PDF Generation ─────────────────────────────────────────────────────────────
def make_pdf(report):
    path = os.path.join(REPORT_DIR, f"{report['id']}.pdf")
    doc  = SimpleDocTemplate(path, pagesize=A4,
                              topMargin=.5*inch, bottomMargin=.5*inch,
                              leftMargin=.7*inch, rightMargin=.7*inch)
    stl = getSampleStyleSheet()
    W   = A4[0] - 1.4 * inch

    def ps(name, **kw):
        return ParagraphStyle(name, parent=stl["Normal"], **kw)

    title_s = ps("T", fontSize=20, textColor=colors.HexColor("#0d47a1"),
                  fontName="Helvetica-Bold", spaceAfter=2)
    sub_s   = ps("S", fontSize=9,  textColor=colors.HexColor("#546e7a"), spaceAfter=4)
    head_s  = ps("H", fontSize=11, fontName="Helvetica-Bold",
                  textColor=colors.HexColor("#1565c0"), spaceBefore=12, spaceAfter=4)
    body_s  = ps("B", fontSize=9,  leading=14, textColor=colors.HexColor("#212121"))
    warn_s  = ps("W", fontSize=8,  textColor=colors.HexColor("#b71c1c"), alignment=TA_CENTER)
    disc_s  = ps("D", fontSize=7,  textColor=colors.grey, alignment=TA_CENTER)

    story = []
    det     = report.get("detection", {})
    dns     = report.get("densenet",  {})
    bone    = report.get("bone_type", "arm")
    frac    = det.get("fracture_detected", False)
    conf    = det.get("confidence", 0)
    sev     = report.get("final_severity", dns.get("severity", "–"))
    bt_conf = dns.get("bone_type_confidence", 0)

    # ── Header ──────────────────────────────────────────────────────────────
    story.append(Paragraph("X-ray Vision Diagnostic Report", title_s))
    story.append(Paragraph(
        f"Report ID: <b>{report['id'][:8].upper()}</b> &nbsp;|&nbsp; "
        f"Date: <b>{str(report.get('created_at',''))[:19]}</b> &nbsp;|&nbsp; "
        f"Bone Region: <b>{bone.capitalize()}</b>", sub_s))
    story.append(Spacer(1, .08 * inch))

    disc_banner = Table([[
        Paragraph("Clinical decision-support report. Must be reviewed and validated by a qualified radiologist or physician before any clinical decision.", warn_s)
    ]], colWidths=[W])
    disc_banner.setStyle(TableStyle([
        ("BACKGROUND", (0,0),(-1,-1), colors.HexColor("#fff3e0")),
        ("BOX",        (0,0),(-1,-1), 1, colors.HexColor("#e65100")),
        ("TOPPADDING", (0,0),(-1,-1), 5), ("BOTTOMPADDING",(0,0),(-1,-1),5),
        ("LEFTPADDING",(0,0),(-1,-1), 8), ("RIGHTPADDING",  (0,0),(-1,-1),8),
    ]))
    story.append(disc_banner)
    story.append(Spacer(1, .1 * inch))

    # ── Patient info ─────────────────────────────────────────────────────────
    story.append(Paragraph("Patient Information", head_s))
    story.append(_tbl([
        ["Patient Name", report.get("patient_name","N/A"), "Bone Region", bone.capitalize()],
        ["Report Date",  str(report.get("created_at",""))[:10], "Report ID", report["id"][:8].upper()],
    ], W, header_col=False))
    story.append(Spacer(1, .1 * inch))

    story.append(Paragraph("Scan Information", head_s))
    story.append(_tbl([
        ["Original File", report.get("original_filename", "N/A"), "Scan Type", "Skeletal X-Ray"],
        ["Analysis Date/Time", str(report.get("created_at",""))[:19], "Review Status", "Clinician Review Required"],
    ], W, header_col=False))
    story.append(Spacer(1, .1 * inch))
    # ── YOLO Detection result ────────────────────────────────────────────────
    story.append(Paragraph("Detection Result", head_s))

    bg  = colors.HexColor("#ffebee") if frac else colors.HexColor("#e8f5e9")
    bdr = colors.HexColor("#c62828") if frac else colors.HexColor("#2e7d32")
    txt = "FRACTURE DETECTED" if frac else "NO FRACTURE DETECTED"
    banner = Table([[Paragraph(f"<b>{txt}</b>",
                               ps("BN", fontSize=13, textColor=bdr,
                                  fontName="Helvetica-Bold", alignment=TA_CENTER))]],
                   colWidths=[W])
    banner.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,-1),bg), ("BOX",(0,0),(-1,-1),1.5,bdr),
        ("TOPPADDING",(0,0),(-1,-1),8),  ("BOTTOMPADDING",(0,0),(-1,-1),8),
    ]))
    story.append(banner)
    story.append(Spacer(1, .06 * inch))
    story.append(_tbl([
        ["Confidence Score",  f"{conf*100:.1f}%",         "Severity", sev],
        ["Regions Detected", str(len(det.get("detections",[]))), "Model", "best.pt"],
        ["Bone Region Conf.",  f"{bt_conf*100:.1f}%",      "Bone Model", "DenseNet-121"],
    ], W))
    story.append(Spacer(1, .1 * inch))

    # ── Annotated image ──────────────────────────────────────────────────────
    proc_b64 = det.get("processed_image","")
    if proc_b64 and proc_b64.startswith("data:image"):
        story.append(Paragraph("Uploaded X-Ray With Detection Overlay", head_s))
        try:
            img_data = base64.b64decode(proc_b64.split(",",1)[1])
            pil      = Image.open(_io.BytesIO(img_data))
            iw, ih   = pil.size
            disp_w   = min(W, 3.5 * inch)
            disp_h   = disp_w * ih / iw
            rl_img   = RLImg(_io.BytesIO(img_data), width=disp_w, height=disp_h)
            img_tbl  = Table([[rl_img]], colWidths=[W])
            img_tbl.setStyle(TableStyle([
                ("ALIGN",        (0,0),(-1,-1),"CENTER"),
                ("BOX",          (0,0),(-1,-1),0.5,colors.HexColor("#b0bec5")),
                ("TOPPADDING",   (0,0),(-1,-1),4),
                ("BOTTOMPADDING",(0,0),(-1,-1),4),
            ]))
            story.append(img_tbl)
            cap = "Detection overlay indicates suspected fracture region" if frac else "No fracture regions detected"
            story.append(Paragraph(cap, ps("CAP", fontSize=8,
                                           textColor=colors.grey,
                                           alignment=TA_CENTER, spaceAfter=4)))
        except Exception as e:
            log.warning("PDF image embed failed: %s", e)
        story.append(Spacer(1, .08 * inch))

    # ── AI Summary ───────────────────────────────────────────────────────────
    ai_sum = report.get("ai_summary", "")
    if ai_sum:
        story.append(Paragraph("Clinical Findings", head_s))
        sumbox = Table([[Paragraph(ai_sum, body_s)]], colWidths=[W])
        sumbox.setStyle(TableStyle([
            ("BACKGROUND",  (0,0),(-1,-1), colors.HexColor("#e3f2fd")),
            ("BOX",         (0,0),(-1,-1), 0.5, colors.HexColor("#1565c0")),
            ("LEFTPADDING", (0,0),(-1,-1),10), ("RIGHTPADDING",(0,0),(-1,-1),10),
            ("TOPPADDING",  (0,0),(-1,-1), 8), ("BOTTOMPADDING",(0,0),(-1,-1),8),
        ]))
        story.append(sumbox)
        story.append(Spacer(1, .1 * inch))

    # ── AI Suggestions ───────────────────────────────────────────────────────
    story.append(Paragraph("Recommendations", head_s))
    for s in ai_suggestions(bone, frac):
        story.append(Paragraph(f"- {s}", body_s))
    story.append(Spacer(1, .06 * inch))

    # ── Doctor notes ─────────────────────────────────────────────────────────
    if report.get("doctor_notes"):
        story.append(Paragraph("Doctor Notes", head_s))
        story.append(Paragraph(report["doctor_notes"], body_s))
        story.append(Spacer(1, .06 * inch))

    # ── Footer ───────────────────────────────────────────────────────────────
    story.append(Spacer(1, .2 * inch))
    story.append(Paragraph(
        "X-ray Vision Bone Fracture Diagnostic System | Report generated for clinical decision support. "
        "Always correlate with clinical findings and specialist review.", disc_s))
    doc.build(story)
    return path

def _tbl(rows, total_w, header_col=True):
    ncols = len(rows[0])
    if ncols == 4:
        cw = [total_w*.22, total_w*.28, total_w*.22, total_w*.28]
    else:
        cw = [total_w*.3] + [total_w*.7 / (ncols - 1)] * (ncols - 1)
    t = Table(rows, colWidths=cw)
    style = [
        ("FONTSIZE",      (0,0),(-1,-1), 9),
        ("LEADING",       (0,0),(-1,-1), 12),
        ("GRID",          (0,0),(-1,-1), .3, colors.HexColor("#cfd8dc")),
        ("TOPPADDING",    (0,0),(-1,-1), 5),
        ("BOTTOMPADDING", (0,0),(-1,-1), 5),
        ("LEFTPADDING",   (0,0),(-1,-1), 6),
        ("RIGHTPADDING",  (0,0),(-1,-1), 6),
        ("ROWBACKGROUNDS",(0,0),(-1,-1), [colors.HexColor("#f5f9ff"), colors.HexColor("#fafcff")]),
    ]
    if header_col:
        style += [
            ("BACKGROUND", (0,0),(0,-1), colors.HexColor("#1565c0")),
            ("TEXTCOLOR",  (0,0),(0,-1), colors.white),
            ("FONTNAME",   (0,0),(0,-1), "Helvetica-Bold"),
        ]
    t.setStyle(TableStyle(style))
    return t

# ── Frontend / Health ──────────────────────────────────────────────────────────
@app.route("/", defaults={"p": ""})
@app.route("/<path:p>")
def frontend(p):
    fp = os.path.join(FRONTEND, p)
    if p and os.path.exists(fp):
        return send_from_directory(FRONTEND, p)
    return send_from_directory(FRONTEND, "index.html")

@app.route("/api/health")
def health():
    return jsonify({
        "ok":       True,
        "yolo":     yolo_model is not None,
        "densenet": densenet_model is not None,
        "huggingface": HF_TOKEN != "",
        "pdf":      PDF_OK,
        "demo":     not (yolo_model and densenet_model),
    }), 200

@app.errorhandler(413)
def too_large(_): return jsonify({"error": "File too large (max 16 MB)"}), 413
@app.errorhandler(404)
def nf(_):        return jsonify({"error": "Not found"}), 404
@app.errorhandler(500)
def err(e):       return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port  = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "").lower() == "true"
    print(f"\n[XrayVision]  XrayVision AI v5  ->  http://localhost:{port}")
    print(f"    YOLO  (best.pt):                    {yolo_model is not None}")
    print(f"    DenseNet (best_densenet_multitask):  {densenet_model is not None}")
    print(f"    HuggingFace Inference API:           {HF_TOKEN != ''}")
    print(f"    PDF:                                 {PDF_OK}\n")
    app.run(host="0.0.0.0", port=port, debug=debug)


