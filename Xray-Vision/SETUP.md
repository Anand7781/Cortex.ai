# OsteoScan AI — Complete Setup & Error-Fix Guide

---

## ⚡ Quick-Start (TL;DR)

```bash
# 1. Create virtual environment (Python 3.10 recommended)
python3.10 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# 2. Install dependencies (in order)
pip install --upgrade pip
pip install flask flask-cors flask-jwt-extended werkzeug gunicorn
pip install numpy Pillow opencv-python-headless reportlab
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
pip install ultralytics
pip install tensorflow==2.12.0

# 3. Run
cd backend
python app.py
# → Open http://localhost:5000
```

---

## 🐛 Error Fixes (Detailed)

---

### ERROR 1 — `module 'tensorflow' has no attribute 'keras'`

**Root cause:** TensorFlow was installed in a broken state, or you have
TF ≤ 1.x, or a version mismatch between `tensorflow` and `keras` packages.

**Fix A — Use TensorFlow 2.12 (recommended):**
```bash
pip uninstall tensorflow tensorflow-cpu tensorflow-gpu keras -y
pip install tensorflow==2.12.0
```
TF 2.12 always exposes `tf.keras` correctly.

**Fix B — If you must use TF 2.13+:**
```bash
pip install tensorflow==2.13.0
# tf.keras was moved; use this import instead:
from tensorflow import keras
```
The fixed `app.py` already handles both paths automatically.

**Verify your install:**
```python
python -c "import tensorflow as tf; print(tf.__version__); print(tf.keras.__version__)"
# Should print: 2.12.0  and  2.12.0
```

---

### ERROR 2 — `Error when deserializing InputLayer`

**Root cause:** Your `.h5` model was saved with Keras 2.x but you're loading
it with TF 2.12+ which changed how `InputLayer` is serialized.

**Fix — always pass `compile=False`:**
```python
# WRONG:
model = tf.keras.models.load_model('cnn_fracture_model.h5')

# CORRECT:
model = tf.keras.models.load_model('cnn_fracture_model.h5', compile=False)
```
`compile=False` skips re-building the optimizer, which is the part that fails
to deserialize. The model still predicts correctly.

The fixed `app.py` tries `compile=False` first, then `compile=False, safe_mode=False`
as a second attempt.

---

### ERROR 3 — `ModuleNotFoundError: No module named 'flask'`

**Root cause:** Flask is installed in the wrong Python environment (system Python
instead of your virtual environment), or the venv is not activated.

**Fix:**
```bash
# Always activate venv first
source venv/bin/activate     # Linux/Mac
venv\Scripts\activate        # Windows

# Then install
pip install flask

# Verify — this must say your venv path, NOT /usr/bin/python
which python
python -c "import flask; print(flask.__version__)"
```

**Common mistake — running the wrong Python:**
```bash
# WRONG — uses system Python (no flask)
python3 app.py

# CORRECT — use venv Python
source venv/bin/activate
python app.py
```

---

### ERROR 4 — CORS errors in browser console

**Symptom:** `Access-Control-Allow-Origin` blocked, fetch() fails.

**Fix — already applied in `app.py`:**
```python
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)
```

If running frontend on a specific port, replace `"*"` with your exact origin:
```python
CORS(app, resources={r"/api/*": {"origins": "http://localhost:3000"}})
```

---

### ERROR 5 — CNN model version mismatch

**Symptom:** `ValueError: Unknown layer: 'InputLayer'` or similar.

**Fix 1:** `compile=False` (already in app.py)

**Fix 2:** If your model uses custom layers, register them:
```python
import tensorflow as tf

# If model uses DepthwiseConv2D with groups param (TF 2.12 bug):
from tensorflow.keras.layers import DepthwiseConv2D
class FixedDepthwiseConv2D(DepthwiseConv2D):
    def __init__(self, **kwargs):
        kwargs.pop('groups', None)
        super().__init__(**kwargs)

model = tf.keras.models.load_model(
    'cnn_fracture_model.h5',
    compile=False,
    custom_objects={'DepthwiseConv2D': FixedDepthwiseConv2D}
)
```

**Fix 3:** Downgrade to TF 2.10 if all else fails:
```bash
pip install tensorflow==2.10.0
```

---

## 📦 Full Environment Setup (Step by Step)

### Step 1 — Install Python 3.10

TensorFlow 2.12 does **not** support Python 3.12.
Use Python 3.9, 3.10, or 3.11.

```bash
# Ubuntu/Debian
sudo apt install python3.10 python3.10-venv python3.10-dev

# Mac (with Homebrew)
brew install python@3.10

# Windows — download from python.org
# Choose Python 3.10.x installer
```

### Step 2 — Create virtual environment

```bash
# Navigate to project root
cd bone-fracture-app

# Create venv with Python 3.10
python3.10 -m venv venv

# Activate
source venv/bin/activate      # Linux/Mac
venv\Scripts\activate.bat     # Windows CMD
venv\Scripts\Activate.ps1     # Windows PowerShell
```

You should see `(venv)` in your terminal prompt.

### Step 3 — Upgrade pip

```bash
pip install --upgrade pip setuptools wheel
```

### Step 4 — Install Flask and core dependencies

```bash
pip install flask==3.0.3 flask-cors==4.0.1 flask-jwt-extended==4.6.0 werkzeug==3.0.3 gunicorn==22.0.0
```

### Step 5 — Install image/ML base libraries

```bash
pip install numpy==1.26.4 Pillow==10.3.0 opencv-python-headless==4.9.0.80
```

> Use `opencv-python-headless` (not `opencv-python`) on servers without a display.
> On your local desktop, either works.

### Step 6 — Install PyTorch (required by ultralytics/YOLO)

**CPU only (any machine):**
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

**GPU (NVIDIA CUDA 11.8):**
```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
```

### Step 7 — Install YOLO

```bash
pip install ultralytics==8.2.18
```

### Step 8 — Install TensorFlow

```bash
pip install tensorflow==2.12.0
```

> On **Apple Silicon (M1/M2/M3)** use tensorflow-macos instead:
> ```bash
> pip install tensorflow-macos==2.12.0 tensorflow-metal
> ```

### Step 9 — Install ReportLab (PDF generation)

```bash
pip install reportlab==4.2.2
```

### Step 10 — Verify everything

```bash
python -c "
import flask, flask_cors, flask_jwt_extended
import numpy, cv2, PIL
import torch
from ultralytics import YOLO
import tensorflow as tf
import reportlab
print('Flask:', flask.__version__)
print('TF:', tf.__version__)
print('tf.keras:', tf.keras.__version__)
print('Torch:', torch.__version__)
print('All OK!')
"
```

---

## 🚀 Running the Application

### Development (local)

```bash
cd bone-fracture-app/backend
python app.py
```

Expected output:
```
[OK] numpy / cv2 / Pillow loaded
[OK] ultralytics loaded
[OK] TensorFlow 2.12.0 loaded (tf.keras)
[OK] ReportLab loaded
[OK] YOLO model loaded
[OK] CNN model loaded (attempt 1)

🦴  OsteoScan AI — http://localhost:5000
    YOLO loaded : True
    CNN  loaded : True
    Demo mode   : False
```

Open `http://localhost:5000` in your browser.

### With Gunicorn (production)

```bash
cd bone-fracture-app
gunicorn backend.app:app --bind 0.0.0.0:5000 --workers 2 --timeout 120
```

---

## 🔍 Checking Model Status

Visit `http://localhost:5000/api/health` in your browser after startup.

**Models loaded (production mode):**
```json
{"status":"ok","ml_base":true,"yolo":true,"cnn":true,"pdf":true,"demo_mode":false}
```

**Models missing (demo mode — still works!):**
```json
{"status":"ok","ml_base":true,"yolo":false,"cnn":false,"pdf":true,"demo_mode":true}
```

In demo mode, the app returns realistic randomised results so you can test
the full UI without ML.

---

## 📁 Required Folder Structure

```
bone-fracture-app/
├── backend/
│   ├── app.py                  ← Fixed Flask app
│   ├── requirements.txt
│   ├── db.json                 ← Auto-created on first run
│   ├── models/
│   │   ├── best__4_.pt         ← YOLO weights (required)
│   │   └── cnn_fracture_model.h5 ← CNN weights (required)
│   ├── uploads/                ← Auto-created
│   └── reports/                ← Auto-created
└── frontend/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

---

## 🌐 Frontend API Configuration

In `frontend/js/app.js`, line 1:
```javascript
const API = 'http://localhost:5000/api';
```

Change this to your server URL when deploying:
```javascript
const API = 'https://your-app.onrender.com/api';
```

### Sample fetch() calls

**Login:**
```javascript
const res = await fetch(`${API}/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'doctor@demo.com', password: 'doctor123' })
});
const { token, user } = await res.json();
```

**Upload + Detect:**
```javascript
const form = new FormData();
form.append('image', fileInput.files[0]);
form.append('bone_type', 'arm');

const res = await fetch(`${API}/detect`, {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body: form
});
const data = await res.json();
// data.detection.fracture_detected → true/false
// data.density.t_score             → e.g. -1.5
// data.processed_image             → base64 annotated image
```

---

## 🚢 Deployment

### Render (free tier)

1. Push `bone-fracture-app/` to GitHub
2. New Web Service → connect repo
3. **Root directory:** `bone-fracture-app`
4. **Build command:** `pip install -r backend/requirements.txt`
5. **Start command:** `gunicorn backend.app:app --bind 0.0.0.0:$PORT --timeout 120`
6. Environment variables:
   - `SECRET_KEY` = `<random-string>`
   - `JWT_SECRET_KEY` = `<another-random-string>`

### Netlify (frontend only)

1. Update `API` constant in `app.js` to your Render URL
2. Deploy `frontend/` folder
3. Add `_redirects` file: `/* /index.html 200`

---

## ❓ Troubleshooting

| Error | Fix |
|-------|-----|
| `No module named 'flask'` | Activate venv: `source venv/bin/activate` |
| `tf.keras` not found | `pip install tensorflow==2.12.0` |
| `InputLayer deserialization` | Already fixed: `compile=False` in `app.py` |
| CORS blocked | Already fixed: `CORS(app, ...)` in `app.py` |
| `cv2` not found | `pip install opencv-python-headless` |
| `torch` not found | Install PyTorch first (Step 6 above) |
| Port 5000 in use | `python app.py` with env var `PORT=5001` |
| Python 3.12 TF error | Use Python 3.10 — TF doesn't support 3.12 yet |
| Model path error | Ensure models are in `backend/models/` |
