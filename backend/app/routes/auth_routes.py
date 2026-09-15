from fastapi import APIRouter, Depends
from app.models.auth_model import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse, status_code=201)
def register(payload: RegisterRequest):
    return auth_service.register(payload)

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):                                                                                                                                                                        
    return auth_service.login(payload)

@router.get("/me", response_model=UserResponse)
def me(user=Depends(auth_service.current_user)):
    return auth_service._public_user(user)
