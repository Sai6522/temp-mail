#!/bin/bash

echo "🚀 Starting TempMail with Haraka SMTP Server..."

# Set environment
export NODE_ENV=development
export SMTP_PORT=2525

# Start API server in background
echo "📡 Starting API server..."
cd backend
npm run dev &
API_PID=$!

# Wait a moment for API to start
sleep 3

# Start Haraka SMTP server
echo "📬 Starting Haraka SMTP server..."
haraka -c ./haraka-config &
HARAKA_PID=$!

# Start frontend server
echo "🌐 Starting frontend server..."
cd ../frontend
python3 -m http.server 8080 &
FRONTEND_PID=$!

echo ""
echo "✅ All servers started!"
echo "📧 API Server: http://localhost:3000"
echo "📬 SMTP Server: localhost:2525"
echo "🌐 Frontend: http://localhost:8080"
echo ""
echo "Press Ctrl+C to stop all servers"

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping servers..."
    kill $API_PID 2>/dev/null
    kill $HARAKA_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo "✅ All servers stopped"
    exit 0
}

# Trap Ctrl+C
trap cleanup INT

# Wait for any process to exit
wait
