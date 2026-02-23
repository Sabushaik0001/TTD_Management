from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app import crud, schemas, models

router = APIRouter(tags=["Bookings"])


def _build_booking_detail(booking: models.Booking) -> schemas.BookingDetailOut:
    return schemas.BookingDetailOut(
        id=booking.id,
        booking_reference_id=booking.booking_reference_id,
        darshan_date=booking.darshan_date,
        darshan_type=booking.darshan_type.name,
        slot_time=booking.darshan_type.slot_time,
        number_of_persons=booking.number_of_persons,
        status=booking.status,
        created_at=booking.created_at,
        updated_at=booking.updated_at,
        username=booking.user.username,
        persons=[
            schemas.PersonOut(
                id=p.id,
                name=p.name,
                aadhar_number=p.aadhar_number,
                mobile_number=p.mobile_number,
                gender=p.gender,
                age=p.age,
            )
            for p in booking.persons
        ],
    )


@router.post("/bookings", response_model=schemas.MessageResponse, status_code=201)
def book_darshan(
    booking_data: schemas.BookingCreate,
    username: str = Query(..., description="Logged-in username"),
    db: Session = Depends(get_db),
):
    """
    Book a darshan slot.
    Pass `username` as a query parameter (simulated session).

    - darshan_type: Protocol | VIP | Supadhama
    - darshan_date: YYYY-MM-DD
    - persons: list of person details
    """
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    booking, error = crud.create_booking(db, booking_data, user.id)
    if error:
        raise HTTPException(status_code=400, detail=error)

    return schemas.MessageResponse(
        status="success",
        message="Darshan booked successfully.",
        booking_reference_id=booking.booking_reference_id,
    )


@router.put("/bookings/{booking_id}/cancel", response_model=schemas.MessageResponse)
def cancel_booking(
    booking_id: int,
    username: str = Query(..., description="Logged-in username"),
    db: Session = Depends(get_db),
):
    """Cancel a booking by its ID."""
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    booking = crud.get_booking_by_id(db, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    # Non-admins can only cancel their own bookings
    if user.role != "admin" and booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings.")

    success, message = crud.cancel_booking(db, booking)
    if not success:
        raise HTTPException(status_code=400, detail=message)

    return schemas.MessageResponse(
        status="success",
        message=message,
        booking_reference_id=booking.booking_reference_id,
    )


@router.put("/bookings/{booking_id}/reschedule", response_model=schemas.MessageResponse)
def reschedule_booking(
    booking_id: int,
    reschedule_data: schemas.RescheduleRequest,
    username: str = Query(..., description="Logged-in username"),
    db: Session = Depends(get_db),
):
    """Reschedule a booking to a new date."""
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    booking = crud.get_booking_by_id(db, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    if user.role != "admin" and booking.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only reschedule your own bookings.")

    success, message = crud.reschedule_booking(db, booking, reschedule_data.new_date)
    if not success:
        raise HTTPException(status_code=400, detail=message)

    return schemas.MessageResponse(
        status="success",
        message=message,
        booking_reference_id=booking.booking_reference_id,
    )


@router.get("/bookings/my", response_model=List[schemas.BookingDetailOut])
def get_my_bookings(
    username: str = Query(..., description="Logged-in username"),
    db: Session = Depends(get_db),
):
    """Get all bookings for the currently logged-in user."""
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    bookings = crud.get_user_bookings(db, user.id)
    return [_build_booking_detail(b) for b in bookings]


@router.get("/bookings", response_model=List[schemas.BookingDetailOut])
def get_bookings_in_range(
    start_date: str = Query(..., description="Start date YYYY-MM-DD"),
    end_date: str = Query(..., description="End date YYYY-MM-DD"),
    username: str = Query(..., description="Logged-in username"),
    db: Session = Depends(get_db),
):
    """
    Get bookings within a date range.
    Admins see all bookings; regular users see only their own.
    """
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    if user.role == "admin":
        bookings = crud.get_bookings_in_range(db, start_date, end_date)
    else:
        all_user_bookings = crud.get_user_bookings(db, user.id)
        bookings = [
            b for b in all_user_bookings
            if start_date <= b.darshan_date <= end_date
        ]

    return [_build_booking_detail(b) for b in bookings]
