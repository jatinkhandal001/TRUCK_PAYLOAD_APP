import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config.database import users_collection
from app.models.auth_model import LoginRequest, RegisterRequest

JWT_SECRET = os.getenv("JWT_SECRET", "change-this-secret-in-production")
JWT_ALGORITHM = "HS256"
TOKEN_MINUTES = 12 * 60
bearer = HTTPBearer(auto_error=False)


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return f"{salt.hex()}:{digest.hex()}"


def _verify_password(password: str, encoded: str) -> bool:
    salt_hex, digest_hex = encoded.split(":", 1)
    candidate = _hash_password(password, bytes.fromhex(salt_hex)).split(":", 1)[1]
    return hmac.compare_digest(candidate, digest_hex)


def _public_user(user: dict) -> dict:
    return {"id": str(user["_id"]), "name": user["name"], "email": user["email"], "role": user["role"]}


def register(payload: RegisterRequest) -> dict:
    if users_collection.find_one({"email": payload.email.lower()}):
        raise HTTPException(status_code=409, detail="Email is already registered")
    data = payload.model_dump()
    data["email"] = data["email"].lower()
    requested_role = data.get("role", "company_member")
    if requested_role == "admin":
        raise HTTPException(status_code=400, detail="Admin accounts must be created by an administrator")
    data["role"] = requested_role.value if hasattr(requested_role, "value") else requested_role
    data["password_hash"] = _hash_password(data.pop("password"))
    user = users_collection.insert_one(data)
    created = users_collection.find_one({"_id": user.inserted_id})
    return _public_user(created)


def login(payload: LoginRequest) -> dict:
    user = users_collection.find_one({"email": payload.email.lower()})
    if not user or not _verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    token = jwt.encode(
        {"sub": str(user["_id"]), "role": user["role"], "exp": datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)},
        JWT_SECRET,
        algorithm=JWT_ALGORITHM,
    )
    return {"access_token": token, "user": _public_user(user)}


def current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = users_collection.find_one({"_id": __import__("bson").ObjectId(payload["sub"])})
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    if not user:
        raise HTTPException(status_code=401, detail="User no longer exists")
    return user


def require_roles(*roles: str):
    def dependency(user: dict = Depends(current_user)):
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="You do not have permission for this action")
        return user

    return dependency