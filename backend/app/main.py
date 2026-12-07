import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import (
    auth_routes,
    booking_routes,
    operations_routes,
    party_routes,
    shipment_routes,
    truck_routes,
    admin_routes,
    extras_routes,
)


# =========================
# CORS CONFIGURATION
# =========================

origins = [
    item.strip()
    for item in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,"
        "http://localhost:5174,"
        "http://127.0.0.1:5173,"
        "http://127.0.0.1:5174,"
        "https://truckpayload.netlify.app",
    ).split(",")
    if item.strip()
]


app = FastAPI(
    title="Truck Management System API",
    description="Fleet, booking, tracking and logistics operations API",
    version="2.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# ROUTES
# =========================

for router in (
    auth_routes.router,
    admin_routes.router,
    truck_routes.router,
    shipment_routes.router,
    booking_routes.router,
    party_routes.router,
    operations_routes.router,
    extras_routes.router,
):
    app.include_router(router)


@app.get("/")
def root():
    return {
        "message": "Truck Management System API is running",
        "version": "2.0.0",
    }


@app.get("/health")
def health():
    return {"status": "ok"}
