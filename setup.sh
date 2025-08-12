#!/bin/bash

echo "🚀 Setting up TempMail Project..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js first."
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ Node.js and npm are installed"

# Create database directory
echo "📁 Creating database directory..."
mkdir -p database

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install

if [ $? -eq 0 ]; then
    echo "✅ Backend dependencies installed successfully"
else
    echo "❌ Failed to install backend dependencies"
    exit 1
fi

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️ Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created from template"
else
    echo "⚙️ .env file already exists"
fi

cd ..

# Install root dependencies for development
echo "📦 Installing development dependencies..."
npm install

echo ""
echo "🎉 Setup completed successfully!"
echo ""
echo "To start the application:"
echo "1. Start the backend: cd backend && npm run dev"
echo "2. Start the frontend: cd frontend && python -m http.server 8080"
echo "3. Open http://localhost:8080 in your browser"
echo ""
echo "Or use the combined command: npm run dev-full"
echo ""
echo "📚 Check README.md for detailed instructions"
