
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models import Staff
from ..schemas import StaffCreate, StaffUpdate

router = APIRouter(prefix="/staff", tags=["Staff"])


# GET - Retrieve all staff members
@router.get("/")
def get_staff(db: Session = Depends(get_db)):
    staff = db.query(Staff).all()

    return {
        "message": "Staff retrieved successfully",
        "staff": staff
    }


# POST - Create a new staff member
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_staff(staff: StaffCreate, db: Session = Depends(get_db)):
    new_staff = Staff(**staff.model_dump())

    db.add(new_staff)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Staff email already exists"
        )

    db.refresh(new_staff)

    return {
        "message": "Staff created successfully",
        "staff": new_staff
    }


# PUT - Update an existing staff member
@router.put("/{staff_id}")
def update_staff(
    staff_id: int,
    staff: StaffUpdate,
    db: Session = Depends(get_db)
):
    existing_staff = db.query(Staff).filter(
        Staff.id == staff_id
    ).first()

    if existing_staff is None:
        raise HTTPException(
            status_code=404,
            detail="Staff not found"
        )

    for key, value in staff.model_dump().items():
        setattr(existing_staff, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Staff email already exists"
        )

    db.refresh(existing_staff)

    return {
        "message": "Staff updated successfully",
        "staff": existing_staff
    }


# DELETE - Remove a staff member
@router.delete("/{staff_id}")
def delete_staff(staff_id: int, db: Session = Depends(get_db)):
    existing_staff = db.query(Staff).filter(
        Staff.id == staff_id
    ).first()

    if existing_staff is None:
        raise HTTPException(
            status_code=404,
            detail="Staff not found"
        )

    db.delete(existing_staff)
    db.commit()

    return {
        "message": "Staff deleted successfully"
    }
