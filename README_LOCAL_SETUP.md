# VoteChain - Local Development Setup

This guide will help you set up the VoteChain application to run completely locally with PostgreSQL and FastAPI backend.

## Prerequisites

- Node.js (v18 or higher)
- Python (v3.8 or higher)
- PostgreSQL (v12 or higher)
- Git

## Quick Start

### 1. Clone and Setup

```bash
git clone <repository-url>
cd verifid-votechain-main
```

### 2. Environment Configuration

Copy the environment template:
```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=app_db
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
VITE_API_URL=http://localhost:8000
```

### 3. Database Setup

Start PostgreSQL and create the database:
```bash
# Using psql
psql -U postgres
CREATE DATABASE app_db;
\q
```

### 4. Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
pip install -r requirements.txt
cd ..
```

### 5. Start the Application

#### Option A: Using the provided scripts
```bash
# Start both frontend and backend
npm run dev:full
```

#### Option B: Manual startup
```bash
# Terminal 1 - Start backend
cd backend
python app.py

# Terminal 2 - Start frontend
npm run dev
```

### 6. Access the Application

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## Project Structure

```
verifid-votechain-main/
├── backend/                 # FastAPI backend
│   ├── app.py              # Main FastAPI application
│   ├── models/              # SQLAlchemy models
│   ├── requirements.txt     # Python dependencies
│   └── migrations/         # Database migrations
├── src/                     # React frontend
│   ├── components/          # Reusable UI components
│   ├── pages/              # Page components
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # API client and utilities
│   └── integrations/       # External integrations (removed Supabase)
├── public/                  # Static assets
├── package.json            # Frontend dependencies
└── docker-compose.yml      # Database container setup
```

## Key Features

### Authentication
- JWT-based authentication
- User registration and login
- Role-based access control (admin/voter)
- Profile management with facial recognition

### Elections
- Create and manage elections
- Candidate management
- Real-time voting with blockchain verification
- Vote counting and results

### Admin Features
- User management
- Election administration
- Blockchain ledger viewing
- System statistics

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user profile

### Elections
- `GET /elections` - List elections
- `POST /elections` - Create election (admin)
- `GET /elections/{id}` - Get election details
- `PUT /elections/{id}` - Update election (admin)
- `DELETE /elections/{id}` - Delete election (admin)
- `PATCH /elections/{id}/status` - Update election status (admin)

### Candidates
- `GET /elections/{id}/candidates` - List candidates
- `POST /elections/{id}/candidates` - Add candidate (admin)
- `PUT /candidates/{id}` - Update candidate (admin)
- `DELETE /candidates/{id}` - Delete candidate (admin)

### Voting
- `POST /elections/{id}/vote` - Cast vote
- `GET /elections/{id}/vote-status` - Check vote status
- `GET /elections/{id}/vote-counts` - Get vote counts
- `GET /elections/{id}/results` - Get election results

### Admin
- `GET /admin/stats` - System statistics
- `GET /admin/users` - User management
- `GET /admin/blockchain` - Blockchain data

## Database Schema

The application uses PostgreSQL with the following main tables:

- `users` - User accounts
- `profiles` - User profiles with roles
- `elections` - Election information
- `candidates` - Election candidates
- `blockchain_votes` - Immutable vote records
- `vote_verification` - Vote verification records

## Development

### Backend Development
```bash
cd backend
python app.py
```

The backend will automatically create database tables on startup.

### Frontend Development
```bash
npm run dev
```

### Database Migrations
The application uses SQLAlchemy with automatic table creation. For production, consider using Alembic for proper migrations.

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure PostgreSQL is running
   - Check database credentials in `.env`
   - Verify database exists

2. **Port Already in Use**
   - Change ports in configuration
   - Kill existing processes using the ports

3. **CORS Issues**
   - Check CORS settings in `backend/app.py`
   - Ensure frontend URL is allowed

4. **Authentication Issues**
   - Check JWT_SECRET in `.env`
   - Verify token expiration settings

### Logs
- Backend logs: Check terminal output
- Frontend logs: Browser developer console
- Database logs: PostgreSQL logs

## Production Deployment

For production deployment:

1. Use a production PostgreSQL instance
2. Set strong JWT secrets
3. Configure proper CORS settings
4. Use environment variables for configuration
5. Set up proper logging
6. Consider using a reverse proxy (nginx)

## Security Considerations

- Change default JWT secret
- Use HTTPS in production
- Implement rate limiting
- Add input validation
- Use environment variables for secrets
- Regular security updates

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review API documentation at `/docs`
3. Check application logs
4. Verify environment configuration