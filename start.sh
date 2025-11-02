#!/bin/bash

# VoteChain Local Setup Script

echo "🚀 Starting VoteChain Local Setup..."

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js and try again."
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3 and try again."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm install

# Start database
echo "🐘 Starting PostgreSQL database..."
npm run db:up

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
sleep 15

# Install backend dependencies
echo "🐍 Installing backend dependencies..."
npm run backend:install

# Initialize database
echo "🗄️ Initializing database..."
npm run backend:init

echo "✅ Setup complete!"
echo ""
echo "🎉 VoteChain is ready to run!"
echo ""
echo "Default admin account:"
echo "Email: admin@votechain.com"
echo "Password: admin123"
echo ""
echo "To start the application:"
echo "npm run dev:full"
echo ""
echo "This will start:"
echo "- Backend API on http://localhost:8000"
echo "- Frontend on http://localhost:5173"
echo ""
echo "To stop the database:"
echo "npm run db:down"




