#!/bin/bash

# Start backend server
echo "Starting backend server..."
cd BACKEND/backend
GMAO_ENV=development python3 main.py &
BACKEND_PID=$!

# Wait for backend to start
sleep 2

# Start frontend server
echo "Starting frontend server..."
cd ../..
npm run dev &
FRONTEND_PID=$!

# Wait for either process to exit
wait $BACKEND_PID $FRONTEND_PID
