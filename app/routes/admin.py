from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app import crud, schemas, models

router = APIRouter(prefix="/admin", tags=["Admin"])


def require_admin(username: str, db: Session):
    user = crud.get_user_by_username(db, username)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required.")
    return user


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


@router.get("/bookings", response_model=List[schemas.BookingDetailOut])
def admin_get_all_bookings(
    username: str = Query(..., description="Admin username"),
    db: Session = Depends(get_db),
):
    """[Admin] Get all bookings across all users."""
    require_admin(username, db)
    bookings = crud.get_all_bookings(db)
    return [_build_booking_detail(b) for b in bookings]


@router.get("/bookings/user/{target_username}", response_model=List[schemas.BookingDetailOut])
def admin_get_user_bookings(
    target_username: str,
    username: str = Query(..., description="Admin username"),
    db: Session = Depends(get_db),
):
    """[Admin] Get all bookings for a specific user."""
    require_admin(username, db)
    target_user = crud.get_user_by_username(db, target_username)
    if not target_user:
        raise HTTPException(status_code=404, detail=f"User '{target_username}' not found.")
    bookings = crud.get_user_bookings(db, target_user.id)
    return [_build_booking_detail(b) for b in bookings]


@router.put("/bookings/{booking_id}/cancel", response_model=schemas.MessageResponse)
def admin_cancel_booking(
    booking_id: int,
    username: str = Query(..., description="Admin username"),
    db: Session = Depends(get_db),
):
    """[Admin] Cancel any booking by ID."""
    require_admin(username, db)
    booking = crud.get_booking_by_id(db, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    success, message = crud.cancel_booking(db, booking)
    if not success:
        raise HTTPException(status_code=400, detail=message)

    return schemas.MessageResponse(
        status="success",
        message=message,
        booking_reference_id=booking.booking_reference_id,
    )


@router.put("/bookings/{booking_id}", response_model=schemas.MessageResponse)
def admin_modify_booking(
    booking_id: int,
    update_data: schemas.AdminBookingUpdate,
    username: str = Query(..., description="Admin username"),
    db: Session = Depends(get_db),
):
    """
    [Admin] Modify a booking's date or status.

    Allowed status values: BOOKED, CANCELLED, RESCHEDULED
    """
    require_admin(username, db)
    booking = crud.get_booking_by_id(db, booking_id)
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    valid_statuses = {"BOOKED", "CANCELLED", "RESCHEDULED"}

    if update_data.status and update_data.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}",
        )

    if update_data.darshan_date:
        # Capacity check for new date (if not cancelling)
        target_status = update_data.status or booking.status
        if target_status != "CANCELLED" and booking.darshan_type.max_capacity is not None:
            booked = crud.get_booked_persons_count(
                db, booking.darshan_type_id, update_data.darshan_date
            )
            if booked + booking.number_of_persons > booking.darshan_type.max_capacity:
                remaining = booking.darshan_type.max_capacity - booked
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Insufficient capacity for {booking.darshan_type.name} "
                        f"on {update_data.darshan_date}. Only {remaining} spot(s) remaining."
                    ),
                )
        booking.darshan_date = update_data.darshan_date

    if update_data.status:
        booking.status = update_data.status

    db.commit()
    db.refresh(booking)

    return schemas.MessageResponse(
        status="success",
        message="Booking updated successfully.",
        booking_reference_id=booking.booking_reference_id,
    )


@router.get("/availability/summary")
def admin_availability_summary(
    start_date: str = Query(..., description="Start date YYYY-MM-DD"),
    end_date: str = Query(..., description="End date YYYY-MM-DD"),
    username: str = Query(..., description="Admin username"),
    db: Session = Depends(get_db),
):
    """[Admin] Get availability summary with capacity details for a date range."""
    require_admin(username, db)

    darshan_types = crud.get_all_darshan_types(db)
    calendar = crud.get_availability_calendar(db, start_date, end_date)

    type_map = {dt.name: dt for dt in darshan_types}
    vip = type_map.get("VIP")
    supadhama = type_map.get("Supadhama")

    detailed = []
    for day in calendar:
        date_str = day["date"]
        vip_booked = crud.get_booked_persons_count(db, vip.id, date_str) if vip else 0
        sup_booked = crud.get_booked_persons_count(db, supadhama.id, date_str) if supadhama else 0

        detailed.append({
            "date": date_str,
            "protocol": {"status": "Available", "booked": None, "capacity": "Unlimited"},
            "vip": {
                "status": day["vip"],
                "booked": vip_booked,
                "capacity": vip.max_capacity if vip else None,
                "remaining": max(0, (vip.max_capacity or 0) - vip_booked) if vip else None,
            },
            "supadhama": {
                "status": day["supadhama"],
                "booked": sup_booked,
                "capacity": supadhama.max_capacity if supadhama else None,
                "remaining": max(0, (supadhama.max_capacity or 0) - sup_booked) if supadhama else None,
            },
        })

    return detailed
