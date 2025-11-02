#!/usr/bin/env python3
"""
Database initialization script for VoteChain with PostgreSQL
This script creates all tables and sets up the database schema.
"""

import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from app import Base, engine, User, Profile, Election, Candidate, BlockchainVote, VoteVerification
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv('../.env')

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_connection():
    """Test database connection"""
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT version()"))
            version = result.fetchone()[0]
            logger.info(f"✅ Database connection successful!")
            logger.info(f"PostgreSQL version: {version}")
            return True
    except Exception as e:
        logger.error(f"❌ Database connection failed: {e}")
        return False

def create_tables():
    """Create all database tables"""
    try:
        logger.info("Creating database tables...")
        Base.metadata.create_all(bind=engine)
        logger.info("✅ Database tables created successfully!")
        return True
    except Exception as e:
        logger.error(f"❌ Error creating tables: {e}")
        return False

def create_admin_user():
    """Create a default admin user"""
    try:
        SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        db = SessionLocal()
        
        # Check if admin user already exists
        admin_user = db.query(User).filter(User.email == "admin@votechain.com").first()
        if admin_user:
            logger.info("ℹ️  Admin user already exists")
            db.close()
            return True
        
        from app import hash_password
        
        # Create admin user
        logger.info("Creating admin user...")
        admin_user = User(
            email="admin@votechain.com",
            password_hash=hash_password("admin123")
        )
        db.add(admin_user)
        db.flush()
        
        # Create admin profile
        admin_profile = Profile(
            user_id=admin_user.id,
            full_name="System Administrator",
            cnic_or_student_id="ADMIN001",
            role="admin",
            is_verified=True
        )
        db.add(admin_profile)
        
        db.commit()
        db.close()
        
        logger.info("✅ Admin user created successfully!")
        logger.info("   Email: admin@votechain.com")
        logger.info("   Password: admin123")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error creating admin user: {e}")
        return False

def main():
    """Main initialization function"""
    logger.info("🚀 Starting database initialization...")
    logger.info("=" * 50)
    
    # Test connection first
    if not test_connection():
        logger.error("❌ Cannot connect to database. Please check your configuration.")
        sys.exit(1)
    
    # Create tables
    if not create_tables():
        logger.error("❌ Failed to create database tables.")
        sys.exit(1)
    
    # Create admin user
    if not create_admin_user():
        logger.error("❌ Failed to create admin user.")
        sys.exit(1)
    
    logger.info("=" * 50)
    logger.info("✅ Database initialization completed successfully!")
    logger.info("=" * 50)

if __name__ == "__main__":
    main()

