@echo off
echo Starting VoteChain Backend Server...
cd backend
python -m uvicorn app:app --host 127.0.0.1 --port 8005 --reload
pause

