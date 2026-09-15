from fastapi import APIRouter, Depends
from app.models.auth_model import AdminUserCreate, UserUpdate, UserResponse
from app.services import auth_service

router = APIRouter(prefix="/admin", tags=["Administration"])
admin = Depends(auth_service.require_roles("admin"))

@router.get("/users", response_model=list[UserResponse])
def users(_: dict = admin):
    return auth_service.list_users()

@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(payload: AdminUserCreate, _: dict = admin):
    return auth_service.create_user(payload)

@router.patch("/users/{user_id}", response_model=User                                                                                                                                                                                                                                                                                                                                                                            Response)
def update_user(user_id: str, payload: UserUpdate, _: dict = admin):
    return auth_service.update_user(user_id, payload)
