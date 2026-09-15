import os
import hashlib
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "truck_management")

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")

if not MONGO_URI:
    raise ValueError("MONGO_URI is missing in .env")

if not ADMIN_EMAIL:
    raise ValueError("ADMIN_EMAIL is missing in .env")

if not ADMIN_PASSWORD:
    raise ValueError("ADMIN_PASSWORD is missing in .env")


# Same password hashing method used by auth_service.py
def hash_password(password: str) -> str:
    salt = os.urandom(16)

    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode(),
        salt,
        120_000
    )

    return f"{salt.hex()}:{digest.hex()}"


# MongoDB
client = MongoClient(MONGO_URI)

database = client[DATABASE_NAME]
users_collection = database["users"]


admin_email = ADMIN_EMAIL.lower()
admin_user = {
    "name": "System Administrator",
    "email": admin_email,
    "password_hash": hash_password(ADMIN_PASSWORD),
    "role": "admin",
    "is_active": True,
}

# Keep this script safe to rerun when credentials change in .env.
existing_admin = users_collection.find_one({"email": admin_email})
if existing_admin:
    users_collection.update_one(
        {"_id": existing_admin["_id"]},
        {"$set": {
            "name": admin_user["name"],
            "password_hash": admin_user["password_hash"],
            "role": admin_user["role"],
            "is_active": admin_user["is_active"],
        }},
    )
    print("✅ Admin credentials updated successfully")
    user_id = existing_admin["_id"]
else:
    result = users_collection.insert_one(admin_user)
    print("✅ Admin created successfully")
    user_id = result.inserted_id

print("--------------------------------")
print("Email:", ADMIN_EMAIL)
print("Role: admin")
print("User ID:", user_id)


client.close()