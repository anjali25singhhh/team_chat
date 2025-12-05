#!/bin/bash

echo "Starting Team Chat Application..."
echo ""
echo "Starting Backend Server (port 5000)..."
node server.js &
BACKEND_PID=$!

echo ""
echo "Starting Frontend Server (port 3000)..."
npm run dev-frontend &
FRONTEND_PID=$!

echo ""
echo "============================================"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo "============================================"
echo ""
echo "Open your browser to: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Wait for both processes
wait
