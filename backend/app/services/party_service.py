from fastapi import HTTPException

from app.config.database import customers_collection, drivers_collection
from app.models.party_model import CustomerCreate, DriverCreate


def _serialize(document: dict) -> dict:
    return {**{key: value for key, value in document.items() if key != "_id"}, "id": str(document["_id"])}


def create_driver(payload: DriverCreate):
    if drivers_collection.find_one({"license_number": payload.license_number}):
        raise HTTPException(status_code=409, detail="License number is already registered")
    document = payload.model_dump()
    return _serialize(drivers_collection.find_one({"_id": drivers_collection.insert_one(document).inserted_id}))


def create_customer(payload: CustomerCreate):
    document = payload.model_dump()
    return _serialize(customers_collection.find_one({"_id": customers_collection.insert_one(document).inserted_id}))


def list_drivers():
    return [_serialize(item) for item in drivers_collection.find().sort("name", 1)]


def list_customers():
    return [_serialize(item) for item in customers_collection.find().sort("name", 1)]