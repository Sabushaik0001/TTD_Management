from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app import crud, schemas

router = APIRouter(tags=["Availability"])


@router.get("/availability", response_model=List[schemas.DayAvailability])
def get_availability(
    start_date: str = Query(..., description="Start date in YYYY-MM-DD format"),
    end_date: str = Query(..., description="End date in YYYY-MM-DD format"),
    db: Session = Depends(get_db),
):
    """
    Get daily availability for all darshan types between two dates.

    Response per day:
    - protocol: Always \"Available\" (unlimited capacity)
    - vip: \"Available\" or \"Full\"
    - supadhama: \"Available\" or \"Full\"
    """
    calendar = crud.get_availability_calendar(db, start_date, end_date)
    return [schemas.DayAvailability(**day) for day in calendar]
