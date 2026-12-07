import os

from dotenv import load_dotenv
from pymongo import ASCENDING, MongoClient


# Load environment variables from .env
load_dotenv()


# =========================
# DATABASE CONFIGURATION
# =========================

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "truck_management")


# Validate MongoDB connection string
if not MONGO_URI:
    raise ValueError(
        "MONGO_URI is not configured. "
        "Please add it to your environment variables."
    )


# =========================
# MONGODB CONNECTION
# =========================

client = MongoClient(MONGO_URI)

database = client[DATABASE_NAME]


# =========================
# COLLECTIONS
# =========================

trucks_collection = database["trucks"]

shipments_collection = database["shipments"]

users_collection = database["users"]

drivers_collection = database["drivers"]

customers_collection = database["customers"]

locations_collection = database["locations"]

notifications_collection = database["notifications"]

audit_logs_collection = database["audit_logs"]

maintenance_collection = database["maintenance_records"]

expenses_collection = database["expenses"]

reviews_collection = database["reviews"]

favorites_collection = database["favorites"]


# =========================
# DATABASE INDEXES
# =========================

# Truck number must be unique
trucks_collection.create_index(
    [("truck_number", ASCENDING)],
    unique=True
)
trucks_collection.create_index([("driver_id", ASCENDING)])
trucks_collection.create_index([("status", ASCENDING), ("origin", ASCENDING), ("destination", ASCENDING)])


# Faster shipment lookups
shipments_collection.create_index(
    [("truck_id", ASCENDING)]
)

shipments_collection.create_index(
    [("company", ASCENDING)]
)
shipments_collection.create_index([("customer_id", ASCENDING)])
shipments_collection.create_index([("truck_id", ASCENDING), ("status", ASCENDING)])


# User email must be unique
users_collection.create_index(
    [("email", ASCENDING)],
    unique=True
)


# Driver license number must be unique
drivers_collection.create_index(
    [("license_number", ASCENDING)],
    unique=True
)


# Faster notification queries
notifications_collection.create_index(
    [
        ("user_id", ASCENDING),
        ("created_at", ASCENDING),
    ]
)
locations_collection.create_index([("truck_id", ASCENDING), ("recorded_at", ASCENDING)])
maintenance_collection.create_index([("truck_id", ASCENDING)])
expenses_collection.create_index([("truck_id", ASCENDING)])
reviews_collection.create_index([("truck_id", ASCENDING)])
reviews_collection.create_index([("shipment_id", ASCENDING)], unique=True)
favorites_collection.create_index([("user_id", ASCENDING)])
audit_logs_collection.create_index([("target_type", ASCENDING), ("target_id", ASCENDING), ("created_at", ASCENDING)])
audit_logs_collection.create_index([("actor_id", ASCENDING), ("created_at", ASCENDING)])
