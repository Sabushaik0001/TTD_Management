from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


# --- Auth ---

class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    status: str
    role: str
    username: str


# --- Person ---

class PersonCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    aadhar_number: str = Field(..., min_length=12, max_length=12)
    mobile_number: str = Field(..., min_length=10, max_length=10)
    gender: str = Field(..., pattern="^(Male|Female|Other)$")
    age: int = Field(..., gt=0, lt=120)


class PersonOut(BaseModel):
    id: int
    name: str
    aadhar_number: str
    mobile_number: str
    gender: str
    age: int

    class Config:
        from_attributes = True


# --- Booking ---

class BookingCreate(BaseModel):
    darshan_type: str = Field(..., description="Protocol, VIP, or Supadhama")
    darshan_date: str = Field(..., description="Date in YYYY-MM-DD format")
    persons: List[PersonCreate] = Field(..., min_length=1)


class RescheduleRequest(BaseModel):
    new_date: str = Field(..., description="New date in YYYY-MM-DD format")


class BookingOut(BaseModel):
    id: int
    booking_reference_id: str
    user_id: int
    darshan_type_id: int
    darshan_date: str
    number_of_persons: int
    status: str
    created_at: datetime
    updated_at: datetime
    persons: List[PersonOut] = []

    class Config:
        from_attributes = True


class BookingDetailOut(BaseModel):
    id: int
    booking_reference_id: str
    darshan_date: str
    darshan_type: str
    slot_time: Optional[str]
    number_of_persons: int
    status: str
    created_at: datetime
    updated_at: datetime
    username: str
    persons: List[PersonOut] = []

    class Config:
        from_attributes = True


# --- Availability ---

class DayAvailability(BaseModel):
    date: str
    protocol: str
    vip: str
    supadhama: str


# --- Admin ---

class AdminBookingUpdate(BaseModel):
    darshan_date: Optional[str] = None
    status: Optional[str] = None


# --- Generic Response ---

class MessageResponse(BaseModel):
    status: str
    message: str
    booking_reference_id: Optional[str] = None
