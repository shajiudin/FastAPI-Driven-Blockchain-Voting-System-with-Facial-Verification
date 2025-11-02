@echo off

REM VoteChain Local Setup Script for Windows

echo 🚀 Starting VoteChain Local Setup...

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not running. Please start Docker and try again.
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js and try again.
    pause
    exit /b 1
)

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed. Please install Python and try again.
    pause
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Install frontend dependencies
echo 📦 Installing frontend dependencies...
npm install

REM Start database
echo 🐘 Starting PostgreSQL database...
npm run db:up

REM Wait for database to be ready
echo ⏳ Waiting for database to be ready...
timeout /t 15 /nobreak >nul

REM Install backend dependencies
echo 🐍 Installing backend dependencies...
npm run backend:install

REM Initialize database
echo 🗄️ Initializing database...
npm run backend:init

echo ✅ Setup complete!
echo.
echo 🎉 VoteChain is ready to run!
echo.
echo Default admin account:
echo Email: admin@votechain.com
echo Password: admin123
echo.
echo To start the application:
echo npm run dev:full
echo.
echo This will start:
echo - Backend API on http://localhost:8005
echo - Frontend on http://localhost:5173
echo.
echo To stop the database:
echo npm run db:down
echo.
pause




