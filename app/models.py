from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.database import Base


class BookingStatus(str, enum.Enum):
    BOOKED = "BOOKED"
    CANCELLED = "CANCELLED"
    RESCHEDULED = "RESCHEDULED"


class UserRole(str, enum.Enum):
    admin = "admin"
    user = "user"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    role = Column(String(10), nullable=False, default="user")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    bookings = relationship("Booking", back_populates="user")


class DarshanType(Base):
    __tablename__ = "darshan_types"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False)
    slot_time = Column(String(10), nullable=True)
    max_capacity = Column(Integer, nullable=True)  # NULL = unlimited

    bookings = relationship("Booking", back_populates="darshan_type")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    booking_reference_id = Column(String(20), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    darshan_type_id = Column(Integer, ForeignKey("darshan_types.id"), nullable=False)
    darshan_date = Column(String(10), nullable=False)  # stored as YYYY-MM-DD
    number_of_persons = Column(Integer, nullable=False)
    status = Column(String(20), nullable=False, default="BOOKED")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    user = relationship("User", back_populates="bookings")
    darshan_type = relationship("DarshanType", back_populates="bookings")
    persons = relationship("Person", back_populates="booking", cascade="all, delete-orphan")


class Person(Base):
    __tablename__ = "persons"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    name = Column(String(100), nullable=False)
    aadhar_number = Column(String(12), nullable=False)
    mobile_number = Column(String(10), nullable=False)
    gender = Column(String(10), nullable=False)
    age = Column(Integer, nullable=False)

    booking = relationship("Booking", back_populates="persons")
