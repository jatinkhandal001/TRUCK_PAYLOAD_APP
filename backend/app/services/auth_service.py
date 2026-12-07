import hashlib
import hmac
import os
import time
from datetime import datetime, timedelta, timezone
from bson import ObjectId
from bson.errors import InvalidId
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config.database import users_collection
from app.models.auth_model import LoginRequest, RegisterRequest, AdminUserCreate, ChangePasswordRequest, ProfileUpdate, UserRoleUpdate, UserUpdate, UserRole
from app.services.audit_service import log_audit_event

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET or len(JWT_SECRET) < 32:
    raise RuntimeError("JWT_SECRET must be set to a random value of at least 32 characters")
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
        "phone": user.get("phone"),
        "address": user.get("address"),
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
    if payload.role == UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin accounts must be created through the role-management workflow",
        )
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


_FAILED_LOGINS: dict[str, list[float]] = {}
MAX_FAILED_LOGINS = 5
LOCKOUT_SECONDS = 15 * 60


def _recent_failures(email: str) -> list[float]:
    cutoff = time.time() - LOCKOUT_SECONDS
    recent = [t for t in _FAILED_LOGINS.get(email, []) if t > cutoff]
    if recent:
        _FAILED_LOGINS[email] = recent
    else:
        _FAILED_LOGINS.pop(email, None)
    return recent


def update_profile(user: dict, payload: ProfileUpdate) -> dict:
    data = {k: (v.strip() if isinstance(v, str) else v) for k, v in payload.model_dump(exclude_unset=True).items()}
    if "name" in data and not data["name"]:
        raise HTTPException(status_code=400, detail="Name cannot be empty")
    if data:
        users_collection.update_one({"_id": user["_id"]}, {"$set": data})
    return _public_user(users_collection.find_one({"_id": user["_id"]}))


def login(payload: LoginRequest) -> dict:
    email = payload.email.lower()
    if len(_recent_failures(email)) >= MAX_FAILED_LOGINS:
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
    user = users_collection.find_one({"email": email})
    if not user or not user.get("is_active", True) or not _verify_password(payload.password, user.get("password_hash", "")):
        _FAILED_LOGINS.setdefault(email, []).append(time.time())
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email, password, or inactive account")
    _FAILED_LOGINS.pop(email, None)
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
    # Keep accounts created by older releases authorized consistently.
    user["role"] = _normalize_role(user.get("role"))
    return user


def require_roles(*roles: str):
    def dependency(user: dict = Depends(current_user)):
        if _normalize_role(user.get("role")) not in roles:
            raise HTTPException(status_code=403, detail="You do not have permission for this action")
        return user
    return dependency


def change_password(user: dict, payload: ChangePasswordRequest) -> dict:
    if not _verify_password(payload.current_password, user.get("password_hash", "")):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must be different from the current one")
    users_collection.update_one({"_id": user["_id"]}, {"$set": {"password_hash": _hash_password(payload.new_password)}})
    return {"ok": True}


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
    if data.get("is_active") is False and _normalize_role(user.get("role")) == UserRole.admin.value:
        remaining_admins = users_collection.count_documents({
            "role": UserRole.admin.value,
            "_id": {"$ne": oid},
            "is_active": True,
        })
        if remaining_admins == 0:
            raise HTTPException(status_code=400, detail="At least one active admin must remain")
    users_collection.update_one({"_id": oid}, {"$set": data})
    return _public_user(users_collection.find_one({"_id": oid}))


def update_user_role(user_id: str, payload: UserRoleUpdate, actor: dict) -> dict:
    try:
        oid = ObjectId(user_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid user id") from exc

    target = users_collection.find_one({"_id": oid})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if str(target["_id"]) == str(actor["_id"]):
        raise HTTPException(status_code=400, detail="You cannot change your own role")

    previous_role = _normalize_role(target.get("role"))
    next_role = payload.role.value
    if previous_role == next_role:
        raise HTTPException(status_code=400, detail="User already has this role")

    if previous_role == UserRole.admin.value:
        remaining_admins = users_collection.count_documents({
            "role": UserRole.admin.value,
            "_id": {"$ne": oid},
            "is_active": True,
        })
        if remaining_admins == 0:
            raise HTTPException(status_code=400, detail="At least one active admin must remain")

    users_collection.update_one({"_id": oid}, {"$set": {"role": next_role}})
    updated = users_collection.find_one({"_id": oid})
    log_audit_event(
        actor_id=str(actor["_id"]),
        action="user.role_changed",
        target_type="user",
        target_id=str(oid),
        before={"role": previous_role},
        after={"role": next_role},
    )
    return _public_user(updated)
