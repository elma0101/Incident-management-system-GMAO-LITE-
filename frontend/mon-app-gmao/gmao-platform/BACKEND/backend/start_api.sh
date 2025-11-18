#!/bin/bash
# GMAO Platform API Startup Script

echo "🚀 Starting GMAO Platform API..."
echo "📍 Working directory: $(pwd)"
echo "🐍 Python path: venv/lib/python3.11/site-packages"
echo ""

# Check if development mode is requested
if [ "$1" = "dev" ]; then
    echo "🔧 Starting in DEVELOPMENT mode (auto-reload enabled)"
    export GMAO_ENV=development
else
    echo "🏭 Starting in PRODUCTION mode (no auto-reload)"
    export GMAO_ENV=production
fi

# Set the Python path and start the API
PYTHONPATH=venv/lib/python3.11/site-packages ./venv/bin/python main.py
