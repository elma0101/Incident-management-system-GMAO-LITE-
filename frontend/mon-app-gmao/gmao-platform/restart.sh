#!/bin/bash

echo "Stopping any existing servers..."
pkill -f "python3 main.py"
pkill -f "vite"

echo "Clearing any previous build artifacts..."
rm -rf dist

echo "Starting backend server..."
cd BACKEND/backend
export GMAO_ENV=development
python3 main.py &
BACKEND_PID=$!

echo "Waiting for backend to start..."
sleep 3

echo "Testing backend health..."
curl -s http://localhost:8000/health || {
    echo "Backend server failed to start"
    kill $BACKEND_PID
    exit 1
}

echo "Starting frontend server..."
cd ../..
npm run dev &
FRONTEND_PID=$!

echo "All servers started. Press Ctrl+C to stop all servers."
wait $BACKEND_PID $FRONTEND_PID
