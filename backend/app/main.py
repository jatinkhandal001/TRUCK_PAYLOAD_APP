from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import (
    auth_routes,
    booking_routes,
    operations_routes,
    party_routes,
    shipment_routes,
    truck_routes,
)

app = FastAPI(
    title="Truck Management System API",
    description="API for managing a fleet of trucks",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://truckpayload.netlify.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(truck_routes.router)
app.include_router(shipment_routes.router)
app.include_router(booking_routes.router)
app.include_router(auth_routes.router)
app.include_router(party_routes.router)
app.include_router(operations_routes.router)


@app.get("/")
def root():
    return {
        "message": "Truck Management System API is running"
    }
