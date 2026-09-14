import os
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING

load_dotenv()  # reads .env into environment variables

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "truck_management")

client = MongoClient(MONGO_URI)
database = client[DATABASE_NAME]

trucks_collection = database["trucks"]
shipments_collection = database["shipments"]
users_collection = database["users"]
drivers_collection = database["drivers"]
customers_collection = database["customers"]
locations_collection = database["locations"]
notifications_collection = database["notifications"]

# Enforce truck_number uniqueness at the database level (business rule #2)
trucks_collection.create_index([("truck_number", ASCENDING)], unique=True)

# Speeds up "get all shipments for this truck" / "for this company" lookups
shipments_collection.create_index([("truck_id", ASCENDING)])
shipments_collection.create_index([("company", ASCENDING)])
users_collection.create_index([("email", ASCENDING)], unique=True)
drivers_collection.create_index([("license_number", ASCENDING)], unique=True)
notifications_collection.create_index([("user_id", ASCENDING), ("created_at", ASCENDING)])
