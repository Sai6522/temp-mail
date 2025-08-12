#!/bin/bash

# Production startup script for TempMail with Haraka
echo "🚀 Starting TempMail Production Server..."

# Check if running as root for port 25
if [ "$EUID" -eq 0 ]; then
    echo "⚠️  Running as root - can bind to port 25"
    SMTP_PORT=25
else
    echo "ℹ️  Running as user - using port 2525"
    SMTP_PORT=2525
fi

# Set environment variables
export NODE_ENV=production
export SMTP_PORT=$SMTP_PORT
export ENABLE_HARAKA=true

# Create logs directory
mkdir -p logs

# Install dependencies if needed
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Installing dependencies..."
    cd backend && npm install --production && cd ..
fi

# Start the application
echo "🌟 Starting API server and Haraka SMTP server..."
cd backend

# Start both services
npm run production

echo "✅ TempMail production server started!"
echo "📧 API Server: http://localhost:3000"
echo "📬 SMTP Server: localhost:$SMTP_PORT"
echo "🌐 Frontend: Serve frontend/ directory with your web server"
