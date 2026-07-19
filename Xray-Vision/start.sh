#!/bin/bash
# OsteoScan AI — Quick Start Script

echo "🦴 OsteoScan AI — Starting up..."
echo ""

# Check Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 not found. Please install Python 3.9+"
    exit 1
fi

# Install deps if needed
cd backend
if [ ! -f ".deps_installed" ]; then
    echo "📦 Installing dependencies..."
    pip install -r requirements.txt && touch .deps_installed
fi

# Check models
if [ ! -f "models/best.pt" ]; then
    echo "⚠️  YOLO model not found at backend/models/best.pt"
    echo "   Place the model file there and restart."
fi

if [ ! -f "models/DenseNet-121.pth" ]; then
    echo "⚠️  DenseNet model not found at backend/models/DenseNet-121.pth"
    echo "   Place the model file there and restart."
fi

echo ""
echo "🚀 Starting Flask server on http://localhost:5005"
echo "📱 Open http://localhost:5005 in your browser"
echo ""

if [ -f "../venv/bin/python3" ]; then
    PORT=5005 ../venv/bin/python3 app.py
else
    PORT=5005 python3 app.py
fi
