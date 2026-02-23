from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, SessionLocal
from app import models
from app.routes import auth, booking, availability, admin

# Create all tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TTD Darshan Ticket Booking Management System",
    description=(
        "Internal booking management system for TTD Darshan tickets. "
        "Supports Protocol, VIP, and Supadhama darshan types with availability tracking, "
        "booking, cancellation, and rescheduling."
    ),
    version="1.0.0",
    contact={
        "name": "TTD Administration",
    },
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router)
app.include_router(booking.router)
app.include_router(availability.router)
app.include_router(admin.router)


def initialize_data():
    """Seed the database with hardcoded users and darshan types on first run."""
    db = SessionLocal()
    try:
        # Seed users
        predefined_users = [
            {"username": "admin",  "password": "Admin@123", "role": "admin"},
            {"username": "user1",  "password": "User@123",  "role": "user"},
            {"username": "user2",  "password": "User@123",  "role": "user"},
            {"username": "user3",  "password": "User@123",  "role": "user"},
            {"username": "user4",  "password": "User@123",  "role": "user"},
        ]
        for u in predefined_users:
            existing = db.query(models.User).filter(models.User.username == u["username"]).first()
            if not existing:
                db.add(models.User(**u))

        # Seed darshan types
        predefined_darshan_types = [
            {"name": "Protocol",  "slot_time": None,     "max_capacity": None},
            {"name": "VIP",       "slot_time": "06:00",  "max_capacity": 12},
            {"name": "Supadhama", "slot_time": "15:00",  "max_capacity": 6},
        ]
        for dt in predefined_darshan_types:
            existing = db.query(models.DarshanType).filter(
                models.DarshanType.name == dt["name"]
            ).first()
            if not existing:
                db.add(models.DarshanType(**dt))

        db.commit()
        print("Database initialized with predefined users and darshan types.")
    finally:
        db.close()


@app.on_event("startup")
def on_startup():
    initialize_data()


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "TTD Darshan Ticket Booking Management System",
        "docs": "/docs",
        "status": "running",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "ok"}
