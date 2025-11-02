#!/usr/bin/env python3

import uvicorn
from app import app

if __name__ == "__main__":
    print("Starting FastAPI server...")
    uvicorn.run(app, host="127.0.0.1", port=8004, log_level="info")
