@echo off
echo Starting VoteChain servers...

echo Starting Backend API server...
start "Backend API" cmd /k "cd backend && python -m uvicorn app:app --host 127.0.0.1 --port 8000 --reload"

echo Waiting 3 seconds...
timeout /t 3 /nobreak >nul

echo Starting Frontend server...
start "Frontend" cmd /k "npm run dev"

echo.
echo Both servers are starting...
echo Backend API: http://localhost:8000
echo Frontend: http://localhost:5173
echo.
echo Default admin account:
echo Email: admin@votechain.com
echo Password: admin123
echo.
pause



