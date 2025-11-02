from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import jwt
from starlette.middleware.base import BaseHTTPMiddleware
import time
import os
from datetime import datetime, timedelta
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey, Text, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import uuid
import bcrypt
from typing import Optional, List, Literal
from pydantic import BaseModel, EmailStr, field_validator
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv('../.env')

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Database setup - Using PostgreSQL
DB_HOST = os.getenv('DB_HOST', 'localhost')
DB_PORT = os.getenv('DB_PORT', '5432')
DB_NAME = os.getenv('DB_NAME', 'fyp_shaji')
DB_USER = os.getenv('DB_USER', 'postgres')
DB_PASSWORD = os.getenv('DB_PASSWORD', 'shaji123')

DATABASE_URL = f"postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

logger.info(f"Connecting to PostgreSQL database: {DB_NAME} at {DB_HOST}:{DB_PORT}")

engine = create_engine(DATABASE_URL, echo=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# JWT Configuration
JWT_SECRET = os.getenv('JWT_SECRET', 'your-super-secret-jwt-key-change-this-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Security
security = HTTPBearer()

# FastAPI app
app = FastAPI(title="VoteChain API", version="1.0.0")

# Add request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    logger.info(f"📥 {request.method} {request.url.path}")
    
    response = await call_next(request)
    
    process_time = time.time() - start_time
    logger.info(f"📤 {request.method} {request.url.path} - Status: {response.status_code} - Time: {process_time:.2f}s")
    
    return response

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://localhost:8005",
        "http://127.0.0.1:8005",
        "http://localhost:8080",
        "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)


# SQLAlchemy Models
class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    profile = relationship("Profile", back_populates="user", uselist=False)
    created_elections = relationship("Election", back_populates="creator")
    vote_verifications = relationship("VoteVerification", back_populates="voter")

class Profile(Base):
    __tablename__ = "profiles"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    full_name = Column(String, nullable=False)
    cnic_or_student_id = Column(String, unique=True, nullable=False)
    role = Column(Enum('admin', 'voter', name='user_role'), default='voter', nullable=False)
    facial_image_url = Column(String, nullable=True)
    is_verified = Column(Boolean, default=False, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="profile")

class Election(Base):
    __tablename__ = "elections"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum('draft', 'active', 'completed', name='election_status'), default='draft', nullable=False)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    creator = relationship("User", back_populates="created_elections")
    candidates = relationship("Candidate", back_populates="election", cascade="all, delete-orphan")
    blockchain_votes = relationship("BlockchainVote", back_populates="election")
    vote_verifications = relationship("VoteVerification", back_populates="election")

class Candidate(Base):
    __tablename__ = "candidates"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    election_id = Column(String, ForeignKey("elections.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    election = relationship("Election", back_populates="candidates")
    blockchain_votes = relationship("BlockchainVote", back_populates="candidate")

class BlockchainVote(Base):
    __tablename__ = "blockchain_votes"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    block_hash = Column(String, unique=True, nullable=False)
    previous_block_hash = Column(String, nullable=True)
    voter_id_hash = Column(String, nullable=False)
    candidate_id = Column(String, ForeignKey("candidates.id"), nullable=False)
    election_id = Column(String, ForeignKey("elections.id"), nullable=False)
    timestamp_voted = Column(DateTime, default=datetime.utcnow)
    nonce = Column(Integer, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=True)
    merkle_root = Column(String, nullable=True)
    block_index = Column(Integer, nullable=False)
    
    # Relationships
    candidate = relationship("Candidate", back_populates="blockchain_votes")
    election = relationship("Election", back_populates="blockchain_votes")

class VoteVerification(Base):
    __tablename__ = "vote_verification"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    voter_id = Column(String, ForeignKey("users.id"), nullable=False)
    election_id = Column(String, ForeignKey("elections.id"), nullable=False)
    has_voted = Column(Boolean, default=True, nullable=True)
    voted_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    voter = relationship("User", back_populates="vote_verifications")
    election = relationship("Election", back_populates="vote_verifications")

# Pydantic Models
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    cnic_or_student_id: str
    role: str = 'voter'

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    created_at: datetime
    
    @field_validator('id', mode='before')
    @classmethod
    def convert_to_string(cls, v):
        if v is not None:
            return str(v)
        return v
    
    class Config:
        from_attributes = True

class ProfileResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    cnic_or_student_id: str
    role: str
    facial_image_url: Optional[str] = None
    is_verified: Optional[bool] = None
    created_at: datetime
    updated_at: datetime
    
    @field_validator('id', 'user_id', mode='before')
    @classmethod
    def convert_to_string(cls, v):
        if v is not None:
            return str(v)
        return v
    
    class Config:
        from_attributes = True

class ElectionCreate(BaseModel):
    title: str
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    status: Optional[Literal['draft', 'active', 'completed']] = 'draft'

class ElectionResponse(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    status: str
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    created_by: str
    created_at: datetime
    updated_at: datetime
    
    @field_validator('id', 'created_by', mode='before')
    @classmethod
    def convert_to_string(cls, v):
        if v is not None:
            return str(v)
        return v
    
    class Config:
        from_attributes = True

class CandidateCreate(BaseModel):
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None

class CandidateResponse(BaseModel):
    id: str
    election_id: str
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    created_at: datetime
    # Include election info
    election: Optional[dict] = None
    
    @field_validator('id', 'election_id', mode='before')
    @classmethod
    def convert_to_string(cls, v):
        if v is not None:
            return str(v)
        return v
    
    class Config:
        from_attributes = True

class VoteRequest(BaseModel):
    candidate_id: str
    captured_image_base64: str

class VerificationUpdate(BaseModel):
    is_verified: bool

class RoleUpdate(BaseModel):
    role: Literal['admin', 'voter']

# Database dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Auth utilities
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_access_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS),
        'iat': datetime.utcnow()
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> str:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_id
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def get_current_user(user_id: str = Depends(verify_token), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

def get_current_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

# Routes
@app.get("/")
async def root():
    return {"message": "VoteChain API"}

@app.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Check if CNIC/Student ID already exists
    existing_profile = db.query(Profile).filter(Profile.cnic_or_student_id == user_data.cnic_or_student_id).first()
    if existing_profile:
        raise HTTPException(status_code=400, detail="CNIC/Student ID already registered")
    
    # Create user
    hashed_password = hash_password(user_data.password)
    user = User(
        email=user_data.email,
        password_hash=hashed_password
    )
    db.add(user)
    db.flush()  # Get the user ID
    
    # Create profile
    profile = Profile(
        user_id=user.id,
        full_name=user_data.full_name,
        cnic_or_student_id=user_data.cnic_or_student_id,
        role=user_data.role
    )
    db.add(profile)
    db.commit()
    db.refresh(user)
    
    return user

@app.post("/auth/login", response_model=dict)
async def login(login_data: UserLogin, db: Session = Depends(get_db)):
    try:
        logger.info(f"Login attempt for email: {login_data.email}")
        user = db.query(User).filter(User.email == login_data.email).first()
        
        if not user:
            logger.warning(f"User not found: {login_data.email}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        logger.info(f"User found, checking password...")
        password_valid = verify_password(login_data.password, user.password_hash)
        logger.info(f"Password valid: {password_valid}")
        
        if not password_valid:
            logger.warning(f"Invalid password for user: {login_data.email}")
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        token = create_access_token(str(user.id))
        logger.info(f"Login successful for user: {login_data.email}")
        return {"access_token": token, "token_type": "bearer"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error during login: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/auth/me", response_model=ProfileResponse)
async def get_me(current_profile: Profile = Depends(get_current_profile)):
    try:
        logger.info(f"Fetching profile for user: {current_profile.user_id}")
        # Manually convert to dict to ensure UUID strings
        profile_dict = {
            "id": str(current_profile.id),
            "user_id": str(current_profile.user_id),
            "full_name": current_profile.full_name,
            "cnic_or_student_id": current_profile.cnic_or_student_id,
            "role": current_profile.role,
            "facial_image_url": current_profile.facial_image_url,
            "is_verified": current_profile.is_verified,
            "created_at": current_profile.created_at,
            "updated_at": current_profile.updated_at
        }
        return profile_dict
    except Exception as e:
        logger.error(f"Error fetching profile: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/elections", response_model=List[ElectionResponse])
async def get_elections(status: Optional[str] = None, db: Session = Depends(get_db)):
    try:
        logger.info(f"Fetching elections with status: {status}")
        query = db.query(Election)
        if status:
            query = query.filter(Election.status == status)
        elections = query.order_by(Election.created_at.desc()).all()
        logger.info(f"Found {len(elections)} elections")
        return elections
    except Exception as e:
        logger.error(f"Error fetching elections: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/elections/{election_id}", response_model=ElectionResponse)
async def get_election(election_id: str, db: Session = Depends(get_db)):
    election = db.query(Election).filter(Election.id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    return election

@app.get("/candidates", response_model=List[CandidateResponse])
async def get_all_candidates(db: Session = Depends(get_db)):
    """Get all candidates across all elections"""
    try:
        logger.info("Fetching all candidates")
        candidates = db.query(Candidate).all()
        
        # Add election info to each candidate
        result = []
        for candidate in candidates:
            # Get election details
            election = db.query(Election).filter(Election.id == candidate.election_id).first()
            candidate_dict = {
                "id": str(candidate.id),
                "election_id": str(candidate.election_id),
                "name": candidate.name,
                "description": candidate.description,
                "image_url": candidate.image_url,
                "created_at": candidate.created_at,
                "election": {
                    "id": str(election.id) if election else None,
                    "title": election.title if election else None,
                    "status": election.status if election else None,
                } if election else None
            }
            result.append(candidate_dict)
        
        logger.info(f"Found {len(result)} candidates")
        return result
    except Exception as e:
        logger.error(f"Error fetching candidates: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/elections/{election_id}/candidates", response_model=List[CandidateResponse])
async def get_election_candidates(election_id: str, db: Session = Depends(get_db)):
    """Get all candidates for a specific election"""
    try:
        logger.info(f"Fetching candidates for election: {election_id}")
        candidates = db.query(Candidate).filter(Candidate.election_id == election_id).all()
        
        # Verify election exists
        election = db.query(Election).filter(Election.id == election_id).first()
        
        # Build result with election info
        result = []
        for candidate in candidates:
            candidate_dict = {
                "id": str(candidate.id),
                "election_id": str(candidate.election_id),
                "name": candidate.name,
                "description": candidate.description,
                "image_url": candidate.image_url,
                "created_at": candidate.created_at,
                "election": {
                    "id": str(election.id) if election else None,
                    "title": election.title if election else None,
                    "status": election.status if election else None,
                } if election else None
            }
            result.append(candidate_dict)
        
        logger.info(f"Found {len(result)} candidates for election {election_id}")
        return result
    except Exception as e:
        logger.error(f"Error fetching candidates for election {election_id}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/elections/{election_id}/vote-status")
async def get_vote_status(election_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    vote_verification = db.query(VoteVerification).filter(
        VoteVerification.voter_id == current_user.id,
        VoteVerification.election_id == election_id
    ).first()
    
    return {"has_voted": vote_verification is not None}

@app.post("/elections/{election_id}/vote")
async def cast_vote(election_id: str, vote_data: VoteRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user already voted
    existing_vote = db.query(VoteVerification).filter(
        VoteVerification.voter_id == current_user.id,
        VoteVerification.election_id == election_id
    ).first()
    
    if existing_vote:
        raise HTTPException(status_code=400, detail="User has already voted in this election")
    
    # Verify election is active
    election = db.query(Election).filter(Election.id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    if election.status != 'active':
        raise HTTPException(status_code=400, detail="Election is not active")
    
    # Verify candidate exists in this election
    candidate = db.query(Candidate).filter(
        Candidate.id == vote_data.candidate_id,
        Candidate.election_id == election_id
    ).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found in this election")
    
    # TODO: Implement facial verification logic here
    # For now, we'll skip the actual verification
    
    # Get the latest block index
    latest_vote = db.query(BlockchainVote).filter(
        BlockchainVote.election_id == election_id
    ).order_by(BlockchainVote.block_index.desc()).first()
    
    block_index = (latest_vote.block_index + 1) if latest_vote else 0
    previous_block_hash = latest_vote.block_hash if latest_vote else None
    
    # Generate voter ID hash
    voter_id_hash = str(uuid.uuid5(uuid.NAMESPACE_DNS, str(current_user.id)))
    
    # Generate block hash (simplified)
    block_data = f"{election_id}{vote_data.candidate_id}{voter_id_hash}{block_index}{datetime.utcnow()}"
    block_hash = str(uuid.uuid5(uuid.NAMESPACE_DNS, block_data))
    
    # Create blockchain vote
    blockchain_vote = BlockchainVote(
        block_hash=block_hash,
        previous_block_hash=previous_block_hash,
        voter_id_hash=voter_id_hash,
        candidate_id=vote_data.candidate_id,
        election_id=election_id,
        nonce=block_index,
        block_index=block_index
    )
    db.add(blockchain_vote)
    
    # Create vote verification
    vote_verification = VoteVerification(
        voter_id=current_user.id,
        election_id=election_id,
        has_voted=True
    )
    db.add(vote_verification)
    
    db.commit()
    
    return {"message": "Vote recorded successfully", "block_hash": block_hash}

@app.get("/my-votes")
async def get_my_votes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    voter_id_hash = str(uuid.uuid5(uuid.NAMESPACE_DNS, str(current_user.id)))
    
    votes = db.query(BlockchainVote).filter(
        BlockchainVote.voter_id_hash == voter_id_hash
    ).order_by(BlockchainVote.timestamp_voted.desc()).all()
    
    return votes

# Admin endpoints
@app.post("/elections", response_model=ElectionResponse)
async def create_election(election_data: ElectionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        logger.info("=" * 50)
        logger.info("CREATE ELECTION ENDPOINT CALLED")
        logger.info(f"Current user: {current_user.id}")
        logger.info(f"Election data received: {election_data.model_dump()}")
        logger.info(f"Creating election: {election_data.title}")
        
        # Check if user is admin
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
        if not profile or profile.role != 'admin':
            logger.warning(f"Non-admin user attempted to create election: {current_user.id}")
            raise HTTPException(status_code=403, detail="Admin access required")
        
        logger.info(f"Creating election with data: title={election_data.title}, description={election_data.description}, status={election_data.status}")
        
        election = Election(
            title=election_data.title,
            description=election_data.description,
            start_date=election_data.start_date,
            end_date=election_data.end_date,
            status=election_data.status or 'draft',
            created_by=current_user.id
        )
        db.add(election)
        db.commit()
        db.refresh(election)
        logger.info(f"Election created successfully with ID: {election.id}, status: {election.status}")
        return election
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating election: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.put("/elections/{election_id}", response_model=ElectionResponse)
async def update_election(election_id: str, election_data: ElectionCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    election = db.query(Election).filter(Election.id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    election.title = election_data.title
    election.description = election_data.description
    election.start_date = election_data.start_date
    election.end_date = election_data.end_date
    
    # Update status if provided
    if election_data.status:
        election.status = election_data.status
    
    db.commit()
    db.refresh(election)
    return election

@app.patch("/elections/{election_id}/status")
async def update_election_status(election_id: str, status_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    election = db.query(Election).filter(Election.id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    new_status = status_data.get('status')
    if new_status not in ['draft', 'active', 'completed']:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    election.status = new_status
    db.commit()
    return {"message": "Status updated successfully"}

@app.delete("/elections/{election_id}")
async def delete_election(election_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    election = db.query(Election).filter(Election.id == election_id).first()
    if not election:
        raise HTTPException(status_code=404, detail="Election not found")
    
    db.delete(election)
    db.commit()
    return {"message": "Election deleted successfully"}

# Candidate management endpoints
@app.post("/elections/{election_id}/candidates", response_model=CandidateResponse)
async def create_candidate(election_id: str, candidate_data: CandidateCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        logger.info(f"Creating candidate for election: {election_id}")
        logger.info(f"Candidate data: {candidate_data.model_dump()}")
        
        # Check if user is admin
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
        if not profile or profile.role != 'admin':
            logger.warning(f"Non-admin user attempted to create candidate: {current_user.id}")
            raise HTTPException(status_code=403, detail="Admin access required")
        
        # Verify election exists
        election = db.query(Election).filter(Election.id == election_id).first()
        if not election:
            logger.warning(f"Election not found: {election_id}")
            raise HTTPException(status_code=404, detail="Election not found")
        
        candidate = Candidate(
            election_id=election_id,
            name=candidate_data.name,
            description=candidate_data.description,
            image_url=candidate_data.image_url
        )
        db.add(candidate)
        db.commit()
        logger.info(f"Candidate created successfully with ID: {candidate.id}")
        db.refresh(candidate)
        
        # Return candidate with election info
        candidate_dict = {
            "id": str(candidate.id),
            "election_id": str(candidate.election_id),
            "name": candidate.name,
            "description": candidate.description,
            "image_url": candidate.image_url,
            "created_at": candidate.created_at,
            "election": {
                "id": str(election.id),
                "title": election.title,
                "status": election.status,
            }
        }
        return candidate_dict
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating candidate: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.put("/candidates/{candidate_id}", response_model=CandidateResponse)
async def update_candidate(candidate_id: str, candidate_data: CandidateCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    candidate.name = candidate_data.name
    candidate.description = candidate_data.description
    candidate.image_url = candidate_data.image_url
    
    db.commit()
    db.refresh(candidate)
    
    # Return candidate with election info
    election = db.query(Election).filter(Election.id == candidate.election_id).first()
    candidate_dict = {
        "id": str(candidate.id),
        "election_id": str(candidate.election_id),
        "name": candidate.name,
        "description": candidate.description,
        "image_url": candidate.image_url,
        "created_at": candidate.created_at,
        "election": {
            "id": str(election.id) if election else None,
            "title": election.title if election else None,
            "status": election.status if election else None,
        } if election else None
    }
    return candidate_dict

@app.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        logger.info(f"Deleting candidate: {candidate_id}")
        
        # Check if user is admin
        profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
        if not profile or profile.role != 'admin':
            logger.warning(f"Non-admin user attempted to delete candidate: {current_user.id}")
            raise HTTPException(status_code=403, detail="Admin access required")
        
        candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
        if not candidate:
            logger.warning(f"Candidate not found: {candidate_id}")
            raise HTTPException(status_code=404, detail="Candidate not found")
        
        db.delete(candidate)
        db.commit()
        logger.info(f"Candidate deleted successfully: {candidate_id}")
        return {"message": "Candidate deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting candidate: {str(e)}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# Vote count endpoints
@app.get("/elections/{election_id}/vote-counts")
async def get_vote_counts(election_id: str, db: Session = Depends(get_db)):
    # Get all candidates for this election
    candidates = db.query(Candidate).filter(Candidate.election_id == election_id).all()
    
    # Get vote counts for each candidate
    vote_counts = []
    for candidate in candidates:
        vote_count = db.query(BlockchainVote).filter(
            BlockchainVote.candidate_id == candidate.id,
            BlockchainVote.election_id == election_id
        ).count()
        
        vote_counts.append({
            "candidate_id": str(candidate.id),
            "vote_count": vote_count
        })
    
    return vote_counts

@app.get("/elections/{election_id}/results")
async def get_election_results(election_id: str, db: Session = Depends(get_db)):
    # Get all candidates for this election
    candidates = db.query(Candidate).filter(Candidate.election_id == election_id).all()
    
    # Get vote counts for each candidate
    results = []
    total_votes = 0
    
    for candidate in candidates:
        vote_count = db.query(BlockchainVote).filter(
            BlockchainVote.candidate_id == candidate.id,
            BlockchainVote.election_id == election_id
        ).count()
        
        total_votes += vote_count
        
        results.append({
            "candidate_id": str(candidate.id),
            "candidate_name": candidate.name,
            "vote_count": vote_count,
            "percentage": 0  # Will be calculated after we have total
        })
    
    # Calculate percentages
    for result in results:
        if total_votes > 0:
            result["percentage"] = (result["vote_count"] / total_votes) * 100
    
    return {
        "results": results,
        "total_votes": total_votes,
        "total_candidates": len(candidates)
    }

# User management endpoints
@app.get("/admin/users")
async def get_users(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get all user profiles (admin only)"""
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = db.query(Profile).order_by(Profile.created_at.desc()).all()
    
    # Format response with proper types
    result = []
    for user_profile in users:
        result.append({
            "id": str(user_profile.id),
            "user_id": str(user_profile.user_id),
            "full_name": user_profile.full_name,
            "cnic_or_student_id": user_profile.cnic_or_student_id,
            "role": user_profile.role,
            "is_verified": user_profile.is_verified if user_profile.is_verified is not None else False,
            "facial_image_url": user_profile.facial_image_url,
            "created_at": user_profile.created_at.isoformat() if user_profile.created_at else None,
            "updated_at": user_profile.updated_at.isoformat() if user_profile.updated_at else None,
        })
    
    return result

@app.patch("/admin/users/{user_id}/verify")
async def toggle_user_verification(
    user_id: str, 
    verification_data: VerificationUpdate,
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    """Toggle user verification status (admin only)"""
    # Check if user is admin
    admin_profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not admin_profile or admin_profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Find the profile to update (by profile id or user_id)
    profile = db.query(Profile).filter(Profile.id == user_id).first()
    if not profile:
        # Try by user_id
        profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")
    
    # Prevent admin from changing their own verification status
    if profile.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot change your own verification status")
    
    profile.is_verified = verification_data.is_verified
    profile.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(profile)
    
    return {
        "id": str(profile.id),
        "user_id": str(profile.user_id),
        "is_verified": profile.is_verified,
        "message": f"User verification status updated to {verification_data.is_verified}"
    }

@app.patch("/admin/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    role_data: RoleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user role (admin only)"""
    # Check if user is admin
    admin_profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not admin_profile or admin_profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Find the profile to update
    profile = db.query(Profile).filter(Profile.id == user_id).first()
    if not profile:
        # Try by user_id
        profile = db.query(Profile).filter(Profile.user_id == user_id).first()
    
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found")
    
    # Prevent admin from changing their own role
    if profile.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot change your own role")
    
    # Ensure at least one admin remains
    if profile.role == 'admin' and role_data.role == 'voter':
        admin_count = db.query(Profile).filter(Profile.role == 'admin').count()
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot remove the last admin user")
    
    profile.role = role_data.role
    profile.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(profile)
    
    return {
        "id": str(profile.id),
        "user_id": str(profile.user_id),
        "role": profile.role,
        "message": f"User role updated to {role_data.role}"
    }

@app.get("/admin/stats")
async def get_admin_stats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get basic stats
    total_elections = db.query(Election).count()
    active_elections = db.query(Election).filter(Election.status == 'active').count()
    total_candidates = db.query(Candidate).count()
    total_votes = db.query(BlockchainVote).count()
    total_users = db.query(Profile).count()
    verified_users = db.query(Profile).filter(Profile.is_verified == True).count()
    
    return {
        "total_elections": total_elections,
        "active_elections": active_elections,
        "total_candidates": total_candidates,
        "total_votes": total_votes,
        "total_users": total_users,
        "verified_users": verified_users
    }

# Blockchain endpoints
@app.get("/admin/blockchain")
async def get_blockchain_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get all blockchain votes with candidate and election information (admin only)"""
    # Check if user is admin
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile or profile.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get all blockchain votes
    votes = db.query(BlockchainVote).order_by(BlockchainVote.timestamp_voted.desc()).all()
    
    # Format votes with candidate and election info
    formatted_votes = []
    for vote in votes:
        # Get candidate info
        candidate = db.query(Candidate).filter(Candidate.id == vote.candidate_id).first()
        
        # Get election info
        election = db.query(Election).filter(Election.id == vote.election_id).first()
        
        formatted_votes.append({
            "id": str(vote.id),
            "voter_id_hash": vote.voter_id_hash,
            "candidate_id": str(vote.candidate_id),
            "election_id": str(vote.election_id),
            "timestamp_voted": vote.timestamp_voted.isoformat() if vote.timestamp_voted else None,
            "block_hash": vote.block_hash,
            "previous_block_hash": vote.previous_block_hash,
            "block_index": vote.block_index,
            "merkle_root": vote.merkle_root,
            "nonce": vote.nonce,
            "is_verified": vote.is_verified if vote.is_verified is not None else True,
            "candidate": {
                "name": candidate.name if candidate else "Unknown",
                "id": str(candidate.id) if candidate else None
            } if candidate else None,
            "election": {
                "title": election.title if election else "Unknown",
                "id": str(election.id) if election else None
            } if election else None
        })
    
    # Get blockchain stats
    total_blocks = len(votes)
    total_votes = len(votes)
    verified_votes = len([v for v in votes if v.is_verified])
    latest_block = votes[0] if votes else None
    
    return {
        "votes": formatted_votes,
        "total_blocks": total_blocks,
        "total_votes": total_votes,
        "verified_votes": verified_votes,
        "latest_block_hash": latest_block.block_hash if latest_block else None
    }

# Profile update endpoint
@app.put("/profile", response_model=ProfileResponse)
async def update_profile(profile_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    # Update allowed fields
    if 'full_name' in profile_data:
        profile.full_name = profile_data['full_name']
    if 'cnic_or_student_id' in profile_data:
        profile.cnic_or_student_id = profile_data['cnic_or_student_id']
    if 'facial_image_url' in profile_data:
        profile.facial_image_url = profile_data['facial_image_url']
    if 'is_verified' in profile_data:
        profile.is_verified = profile_data['is_verified']
    
    db.commit()
    db.refresh(profile)
    return profile

# User settings endpoints
class UserSettings(Base):
    __tablename__ = "user_settings"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    settings = Column(Text, nullable=True)  # JSON string of settings
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

@app.get("/settings")
async def get_settings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Get user settings"""
    user_settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    if not user_settings:
        # Return default settings
        default_settings = {
            "notifications": {
                "email": True,
                "push": False,
                "sms": False,
                "election_updates": True,
                "vote_confirmations": True,
                "security_alerts": True,
            },
            "privacy": {
                "profile_visibility": "private",
                "vote_privacy": "anonymous",
                "data_sharing": False,
            },
            "appearance": {
                "theme": "system",
                "language": "en",
                "timezone": "UTC",
            },
            "security": {
                "two_factor": False,
                "login_alerts": True,
                "session_timeout": "30",
            }
        }
        return default_settings
    
    import json
    try:
        settings = json.loads(user_settings.settings) if user_settings.settings else {}
        return settings
    except:
        return {}

@app.put("/settings")
async def update_settings(settings_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Update user settings"""
    import json
    user_settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    
    if not user_settings:
        user_settings = UserSettings(
            user_id=current_user.id,
            settings=json.dumps(settings_data)
        )
        db.add(user_settings)
    else:
        user_settings.settings = json.dumps(settings_data)
        user_settings.updated_at = datetime.utcnow()
    
    db.commit()
    return {"message": "Settings updated successfully"}

@app.post("/settings/export-data")
async def export_user_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Export all user data"""
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    
    # Get votes by voter hash
    voter_id_hash = str(uuid.uuid5(uuid.NAMESPACE_DNS, str(current_user.id)))
    votes = db.query(BlockchainVote).filter(
        BlockchainVote.voter_id_hash == voter_id_hash
    ).all()
    
    vote_verifications = db.query(VoteVerification).filter(
        VoteVerification.voter_id == current_user.id
    ).all()
    
    import json
    export_data = {
        "user_id": current_user.id,
        "email": current_user.email,
        "profile": {
            "full_name": profile.full_name if profile else None,
            "cnic_or_student_id": profile.cnic_or_student_id if profile else None,
            "role": profile.role if profile else None,
            "is_verified": profile.is_verified if profile else None,
        },
        "votes": [
            {
                "election_id": vote.election_id,
                "candidate_id": vote.candidate_id,
                "timestamp": vote.timestamp_voted.isoformat(),
                "block_hash": vote.block_hash,
            }
            for vote in votes
        ],
        "vote_verifications": [
            {
                "election_id": vf.election_id,
                "has_voted": vf.has_voted,
                "voted_at": vf.voted_at.isoformat() if vf.voted_at else None,
            }
            for vf in vote_verifications
        ],
        "export_date": datetime.utcnow().isoformat(),
    }
    
    return export_data

@app.delete("/settings/delete-account")
async def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Delete user account and all associated data"""
    # Delete user settings
    user_settings = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    if user_settings:
        db.delete(user_settings)
    
    # Delete profile
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if profile:
        db.delete(profile)
    
    # Delete user (this will cascade delete related data)
    db.delete(current_user)
    
    db.commit()
    return {"message": "Account deleted successfully"}

# Create tables
@app.on_event("startup")
async def startup_event():
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created/verified")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8005)

