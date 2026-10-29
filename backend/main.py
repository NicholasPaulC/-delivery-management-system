
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routers import dashboard
from .database import Base, engine
from . import models
from .routers import deliveries, staff, customers, quotations, assignments, payments

# Create database tables if they don't exist
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Delivery Management System API",
    description="Backend API for managing deliveries, staff and requests",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Delivery Management System API is running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }

app.include_router(deliveries.router)
app.include_router(staff.router)
app.include_router(customers.router)
app.include_router(quotations.router)
app.include_router(assignments.router)
app.include_router(payments.router)
app.include_router(dashboard.router)