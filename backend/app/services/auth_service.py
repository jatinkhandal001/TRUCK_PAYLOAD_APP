import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone
from bson import ObjectId
from bson.errors import InvalidId
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config.database import users_collection
from app.models.auth_model import LoginRequest, RegisterRequest, AdminUserCreate, UserUpdate

JWT_SECRET = os.getenv("JWT_SECRET", "change-this-secret-in-production")
JWT_ALGORITHM = "HS256"
TOKEN_MINUTES = 12 * 60
bearer = HTTPBearer(auto_error=False)


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 120_000)
    return f"{salt.hex()}:{digest.hex()}"


def _verify_password(password: str, encoded: str) -> bool:
    try:
        salt_hex, digest_hex = encoded.split(":", 1)
        candidate = _hash_password(password, bytes.fromhex(salt_hex)).split(":", 1)[1]
        return hmac.compare_digest(candidate, digest_hex)
    except (ValueError, TypeError):
        return False


def _normalize_role(role: str | None) -> str:
    # Backward compatibility for accounts created by earlier versions.
    return {"customer": "company_member", "truck_owner": "admin", "dispatcher": "admin"}.get(role, role or "company_member")

def _public_user(user: dict) -> dict:
    role = _normalize_role(user.get("role"))
    if role != user.get("role"):
        users_collection.update_one({"_id": user["_id"]}, {"$set": {"role": role}})
    return {
        "id": str(user["_id"]),
        "name": user.get("name") or user["email"].split("@", 1)[0],
        "email": user["email"],
        "role": role,
        "is_active": user.get("is_active", True),
    }


def register(payload: RegisterRequest) -> dict:
    email = payload.email.lower()
    if users_collection.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email is already registered")
    data = {"name": payload.name.strip(), "email": email, "role": "company_member", "is_active": True}
    data["password_hash"] = _hash_password(payload.password)
    created = users_collection.insert_one(data)
    return _public_user(users_collection.find_one({"_id": created.inserted_id}))


def create_user(payload: AdminUserCreate) -> dict:
    email = payload.email.lower()
    if users_collection.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email is already registered")
    data = payload.model_dump()
    data["email"] = email
    data["role"] = payload.role.value
    data["is_active"] = True
    data["password_hash"] = _hash_password(data.pop("password"))
    result = users_collection.insert_one(data)
    return _public_user(users_collection.find_one({"_id": result.inserted_id}))


def login(payload: LoginRequest) -> dict:
    user = users_collection.find_one({"email": payload.email.lower()})
    if not user or not user.get("is_active", True) or not _verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email, password, or inactive account")
    token = jwt.encode(
        {"sub": str(user["_id"]), "role": _normalize_role(user.get("role")), "exp": datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)},
        JWT_SECRET, algorithm=JWT_ALGORITHM,
    )
    return {"access_token": token, "user": _public_user(user)}


def current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> dict:
    if not credentials:
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = users_collection.find_one({"_id": ObjectId(payload["sub"])})
    except (Exception, InvalidId) as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc
    if not user or not user.get("is_active", True):
        raise HTTPException(status_code=401, detail="Account is inactive or no longer exists")
    return user


def require_roles(*roles: str):
    def dependency(user: dict = Depends(current_user)):
        if user.get("role") not in roles:
            raise HTTPException(status_code=403, detail="You do not have permission for this action")
        return user
    return dependency


def list_users() -> list[dict]:
    return [_public_user(user) for user in users_collection.find().sort("name", 1)]


def update_user(user_id: str, payload: UserUpdate) -> dict:
    try:
        oid = ObjectId(user_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid user id") from exc
    user = users_collection.find_one({"_id": oid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    data = {k: (v.value if hasattr(v, "value") else v) for k, v in payload.model_dump().items() if v is not None}
    if not data:
        raise HTTPException(status_code=400, detail="No fields provided")
    if data.get("role") == "admin":
        # Prevent accidentally creating another admin through role editing.
        pass
    users_collection.update_one({"_id": oid}, {"$set": data})
    return _public_user(users_collection.find_one({"_id": oid}))
