from fastapi import Request, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, Dict, Any
import jwt
from datetime import datetime, timedelta
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))

from config.settings import Config
from utils.helpers import setup_logging

logger = setup_logging('auth')

security = HTTPBearer()

class AuthMiddleware:
    """Authentication middleware for API"""
    
    def __init__(self):
        self.secret_key = Config.SECRET_KEY
        self.algorithm = "HS256"
        self.token_expiry = 24  # hours
    
    def create_token(self, user_id: str, user_data: Optional[Dict] = None) -> str:
        """Create JWT token"""
        payload = {
            'user_id': user_id,
            'exp': datetime.utcnow() + timedelta(hours=self.token_expiry),
            'iat': datetime.utcnow()
        }
        
        if user_data:
            payload.update(user_data)
        
        token = jwt.encode(payload, self.secret_key, algorithm=self.algorithm)
        return token
    
    def verify_token(self, token: str) -> Dict[str, Any]:
        """Verify JWT token"""
        try:
            payload = jwt.decode(
                token, 
                self.secret_key, 
                algorithms=[self.algorithm]
            )
            return payload
        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has expired"
            )
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token"
            )
    
    async def __call__(self, request: Request):
        """Middleware call"""
        # Skip auth for public endpoints
        public_paths = ['/', '/docs', '/redoc', '/openapi.json', '/health']
        if request.url.path in public_paths:
            return
        
        # Check for token in header
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing authorization header"
            )
        
        try:
            scheme, token = auth_header.split()
            if scheme.lower() != 'bearer':
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid authentication scheme"
                )
            
            # Verify token
            payload = self.verify_token(token)
            request.state.user = payload
            
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authorization header format"
            )

# Dependency to get current user
async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict[str, Any]:
    """Get current user from token"""
    auth = AuthMiddleware()
    token = credentials.credentials
    return auth.verify_token(token)

# Dependency to require authentication
async def require_auth(request: Request):
    """Require authentication for endpoint"""
    auth = AuthMiddleware()
    await auth(request)

# Simple API key authentication (alternative)
async def verify_api_key(api_key: str = Depends(security)):
    """Verify API key"""
    # In production, check against database
    valid_keys = ["test_key_123"]  # This should come from environment
    
    if api_key not in valid_keys:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key"
        )
    return api_key