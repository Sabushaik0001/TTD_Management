from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app import crud, schemas

router = APIRouter(tags=["Authentication"])


@router.post("/login", response_model=schemas.LoginResponse)
def login(request: schemas.LoginRequest, response: Response, db: Session = Depends(get_db)):
    """
    Login with username and password.
    Returns user role on success.
    """
    user = crud.authenticate_user(db, request.username, request.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password.")
    return schemas.LoginResponse(status="success", role=user.role, username=user.username)
