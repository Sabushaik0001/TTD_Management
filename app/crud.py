import uuid
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import func

from app import models, schemas


# --- Auth ---

def get_user_by_username(db: Session, username: str):
    return db.query(models.User).filter(models.User.username == username).first()


def authenticate_user(db: Session, username: str, password: str):
    user = get_user_by_username(db, username)
    if not user or user.password != password:
        return None
    return user


# --- Darshan Types ---

def get_darshan_type_by_name(db: Session, name: str):
    return db.query(models.DarshanType).filter(
        func.lower(models.DarshanType.name) == name.lower()
    ).first()


def get_all_darshan_types(db: Session):
    return db.query(models.DarshanType).all()


# --- Capacity Check ---

def get_booked_persons_count(db: Session, darshan_type_id: int, darshan_date: str) -> int:
    """Return total persons booked for a darshan type on a given date (excluding cancelled)."""
    result = db.query(func.sum(models.Booking.number_of_persons)).filter(
        models.Booking.darshan_type_id == darshan_type_id,
        models.Booking.darshan_date == darshan_date,
        models.Booking.status != "CANCELLED",
    ).scalar()
    return result or 0


def check_availability(db: Session, darshan_type: models.DarshanType, darshan_date: str) -> dict:
    """Return availability info for a darshan type on a given date."""
    if darshan_type.max_capacity is None:
        return {"status": "Available", "remaining": None}
    booked = get_booked_persons_count(db, darshan_type.id, darshan_date)
    remaining = darshan_type.max_capacity - booked
    if remaining <= 0:
        return {"status": "Full", "remaining": 0}
    return {"status": "Available", "remaining": remaining}


# --- Bookings ---

def generate_booking_reference() -> str:
    return "TTD" + uuid.uuid4().hex[:8].upper()


def create_booking(db: Session, booking_data: schemas.BookingCreate, user_id: int):
    darshan_type = get_darshan_type_by_name(db, booking_data.darshan_type)
    if not darshan_type:
        return None, f"Invalid darshan type: {booking_data.darshan_type}"

    num_persons = len(booking_data.persons)

    # Capacity check
    if darshan_type.max_capacity is not None:
        booked = get_booked_persons_count(db, darshan_type.id, booking_data.darshan_date)
        if booked + num_persons > darshan_type.max_capacity:
            remaining = darshan_type.max_capacity - booked
            return None, (
                f"Insufficient capacity for {darshan_type.name} on {booking_data.darshan_date}. "
                f"Only {remaining} spot(s) remaining."
            )

    ref_id = generate_booking_reference()
    booking = models.Booking(
        booking_reference_id=ref_id,
        user_id=user_id,
        darshan_type_id=darshan_type.id,
        darshan_date=booking_data.darshan_date,
        number_of_persons=num_persons,
        status="BOOKED",
    )
    db.add(booking)
    db.flush()  # get booking.id before committing

    for p in booking_data.persons:
        person = models.Person(
            booking_id=booking.id,
            name=p.name,
            aadhar_number=p.aadhar_number,
            mobile_number=p.mobile_number,
            gender=p.gender,
            age=p.age,
        )
        db.add(person)

    db.commit()
    db.refresh(booking)
    return booking, None


def get_booking_by_id(db: Session, booking_id: int):
    return db.query(models.Booking).filter(models.Booking.id == booking_id).first()


def get_booking_by_ref(db: Session, ref_id: str):
    return db.query(models.Booking).filter(
        models.Booking.booking_reference_id == ref_id
    ).first()


def cancel_booking(db: Session, booking: models.Booking):
    if booking.status == "CANCELLED":
        return False, "Booking is already cancelled."
    booking.status = "CANCELLED"
    db.commit()
    db.refresh(booking)
    return True, "Booking cancelled successfully."


def reschedule_booking(db: Session, booking: models.Booking, new_date: str):
    if booking.status == "CANCELLED":
        return False, "Cannot reschedule a cancelled booking."

    darshan_type = booking.darshan_type
    if darshan_type.max_capacity is not None:
        booked = get_booked_persons_count(db, darshan_type.id, new_date)
        if booked + booking.number_of_persons > darshan_type.max_capacity:
            remaining = darshan_type.max_capacity - booked
            return False, (
                f"Insufficient capacity for {darshan_type.name} on {new_date}. "
                f"Only {remaining} spot(s) remaining."
            )

    booking.darshan_date = new_date
    booking.status = "RESCHEDULED"
    db.commit()
    db.refresh(booking)
    return True, "Booking rescheduled successfully."


def get_user_bookings(db: Session, user_id: int):
    return (
        db.query(models.Booking)
        .filter(models.Booking.user_id == user_id)
        .order_by(models.Booking.created_at.desc())
        .all()
    )


def get_bookings_in_range(db: Session, start_date: str, end_date: str):
    return (
        db.query(models.Booking)
        .filter(
            models.Booking.darshan_date >= start_date,
            models.Booking.darshan_date <= end_date,
        )
        .order_by(models.Booking.darshan_date)
        .all()
    )


def get_all_bookings(db: Session):
    return db.query(models.Booking).order_by(models.Booking.created_at.desc()).all()


# --- Availability Calendar ---

def get_availability_calendar(db: Session, start_date: str, end_date: str):
    from datetime import date, timedelta

    darshan_types = {dt.name: dt for dt in get_all_darshan_types(db)}
    protocol = darshan_types.get("Protocol")
    vip = darshan_types.get("VIP")
    supadhama = darshan_types.get("Supadhama")

    start = date.fromisoformat(start_date)
    end = date.fromisoformat(end_date)

    calendar = []
    current = start
    while current <= end:
        date_str = current.isoformat()

        def avail_label(dt):
            if dt is None:
                return "N/A"
            info = check_availability(db, dt, date_str)
            return info["status"]

        calendar.append({
            "date": date_str,
            "protocol": "Available",  # always available
            "vip": avail_label(vip),
            "supadhama": avail_label(supadhama),
        })
        current += timedelta(days=1)

    return calendar
