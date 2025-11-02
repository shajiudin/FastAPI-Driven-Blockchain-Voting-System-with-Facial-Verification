#!/usr/bin/env python3
"""
Test database connection with current .env settings
"""

import os
import psycopg2
from dotenv import load_dotenv

def test_connection():
    """Test database connection"""
    load_dotenv('../.env')
    
    try:
        conn = psycopg2.connect(
            host=os.getenv('DB_HOST', 'localhost'),
            port=os.getenv('DB_PORT', '5432'),
            user=os.getenv('DB_USER', 'postgres'),
            password=os.getenv('DB_PASSWORD', 'postgres'),
            database=os.getenv('DB_NAME', 'app_db')
        )
        print("Database connection successful!")
        
        cursor = conn.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()
        print(f"PostgreSQL version: {version[0]}")
        
        cursor.close()
        conn.close()
        return True
        
    except Exception as e:
        print(f"Database connection failed: {e}")
        return False

if __name__ == "__main__":
    print("Testing database connection...")
    print(f"Host: {os.getenv('DB_HOST', 'localhost')}")
    print(f"Port: {os.getenv('DB_PORT', '5432')}")
    print(f"User: {os.getenv('DB_USER', 'postgres')}")
    print(f"Database: {os.getenv('DB_NAME', 'app_db')}")
    print(f"Password: {'*' * len(os.getenv('DB_PASSWORD', ''))}")
    print()
    
    test_connection()
