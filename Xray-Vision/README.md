# 🦴 OsteoScan AI — Bone Fracture Detection System

A production-ready AI-powered web application for bone fracture detection and bone density analysis using X-ray images.

---

## 🏗 Project Structure

```
bone-fracture-app/
├── backend/
│   ├── app.py                  # Flask application (main entry)
│   ├── requirements.txt        # Python dependencies
│   ├── db.json                 # JSON database (auto-created)
│   ├── models/
│   │   ├── best__4_.pt         # YOLO fracture detection model
│   │   └── cnn_fracture_model.h5  # CNN bone density model
│   ├── uploads/                # Uploaded X-ray images
│   └── reports/                # Generated PDF reports
└── frontend/
    ├── index.html              # Main HTML (single page app)
    ├── css/
    │   └── style.css           # Full UI styles (glassmorphism)
    └── js/
        └── app.js              # All frontend logic + charts
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- pip

### 1. Install Backend Dependencies

```bash
cd backend
pip install -r requirements.txt
```

> **Note:** For GPU acceleration with YOLO, install `torch` with CUDA support from https://pytorch.org

### 2. Place Models

Ensure models are in `backend/models/`:
- `best__4_.pt` (YOLO fracture detection)
- `cnn_fracture_model.h5` (CNN bone density)

### 3. Start Backend

```bash
cd backend
python app.py
```

Backend runs at: `http://localhost:5000`

### 4. Open Frontend

Open `frontend/index.html` in your browser, OR the Flask server also serves it at `http://localhost:5000`

---

## 🔑 Demo Credentials

| Role    | Email              | Password   |
|---------|-------------------|------------|
| Doctor  | doctor@demo.com   | doctor123  |
| Student | student@demo.com  | student123 |

---

## 🎯 Features

### Core
- ✅ JWT Authentication (Doctor / Student roles)
- ✅ X-ray upload with bone type selection (Arm/Leg/Skull/Chest)
- ✅ YOLO fracture detection with bounding boxes
- ✅ CNN bone density analysis with T-score
- ✅ Interactive density/T-score graphs (Chart.js)
- ✅ Medical-grade PDF report generation
- ✅ Report history with filters
- ✅ Doctor notes per report
- ✅ Dark/Light mode toggle

### UI
- ✅ Glassmorphism + gradient medical UI
- ✅ Animated loading states
- ✅ Responsive (mobile + desktop)
- ✅ Notification system
- ✅ Before/after image comparison

---

## ⚙️ API Endpoints

| Method | Endpoint                    | Description              | Auth |
|--------|-----------------------------|--------------------------|------|
| POST   | /api/register               | Register new user        | No   |
| POST   | /api/login                  | Login                    | No   |
| GET    | /api/me                     | Get current user         | Yes  |
| POST   | /api/detect                 | Upload + run AI analysis | Yes  |
| GET    | /api/reports                | Get all reports          | Yes  |
| GET    | /api/reports/:id            | Get specific report      | Yes  |
| PUT    | /api/reports/:id/notes      | Save doctor notes        | Yes  |
| GET    | /api/reports/:id/pdf        | Download PDF report      | Yes  |

---

## 🚢 Deployment

### Backend (Render / Railway)

1. Push `backend/` to a GitHub repo
2. On Render: New Web Service → connect repo
3. Build command: `pip install -r requirements.txt`
4. Start command: `gunicorn app:app`
5. Set environment variables:
   - `SECRET_KEY=your-secret-key`
   - `JWT_SECRET_KEY=your-jwt-secret`
   - `HF_API_TOKEN=your-huggingface-token` for the diagnostic chat assistant (`HF_TOKEN` also works)
   - Optional: `HF_MODEL=google/gemma-2-2b-it`

### Frontend (Netlify / Vercel)

1. Update `API` constant in `frontend/js/app.js` to your backend URL
2. Deploy `frontend/` folder to Netlify/Vercel

### Production Database

Replace `db.json` with MongoDB:
```python
from pymongo import MongoClient
client = MongoClient(os.environ['MONGODB_URI'])
db = client.osteocan
```

---

## 🔒 Security Notes

- Change `SECRET_KEY` and `JWT_SECRET_KEY` before production
- Use HTTPS in production
- Implement rate limiting for `/api/detect`
- Store uploaded images in cloud storage (AWS S3 / GCS)

---

## ⚠️ Medical Disclaimer

OsteoScan AI is an **assistive tool** for qualified medical professionals only.
All AI-generated findings must be reviewed and validated by a licensed radiologist
or physician before any clinical decisions are made.

---

## 🛠 Tech Stack

| Layer     | Technology              |
|-----------|------------------------|
| Backend   | Python Flask            |
| ML Models | YOLOv8 + TensorFlow/Keras |
| Frontend  | HTML5 + CSS3 + Vanilla JS |
| Charts    | Chart.js                |
| PDF       | ReportLab (server) + jsPDF (client) |
| Auth      | JWT (flask-jwt-extended) |
| Database  | JSON file (swap for MongoDB/MySQL) |
