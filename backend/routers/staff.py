
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models import Staff, Delivery, DeliveryAssignment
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

    # Check if staff has an active delivery
    active_assignment = (
        db.query(DeliveryAssignment)
        .join(
            Delivery,
            Delivery.id == DeliveryAssignment.delivery_id
        )
        .filter(
            DeliveryAssignment.staff_id == staff_id,
            Delivery.status.in_(["pending", "in_transit"])
        )
        .first()
    )

    # Prevent manually making busy staff available
    if staff.is_available is True and active_assignment is not None:
        raise HTTPException(
            status_code=400,
            detail="Staff cannot be marked available while assigned to an active delivery"
        )

    # Prevent changing a busy driver to a non-delivery role
    if active_assignment is not None and staff.role != "delivery":
        raise HTTPException(
            status_code=400,
            detail="Staff with an active delivery must keep the delivery role"
        )

    # Update staff information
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
    existing_staff = (
        db.query(Staff)
        .filter(Staff.id == staff_id)
        .with_for_update()
        .first()
    )

    if existing_staff is None:
        raise HTTPException(
            status_code=404,
            detail="Staff not found"
        )

    # Check whether staff has any existing assignments
    existing_assignment = (
        db.query(DeliveryAssignment)
        .filter(DeliveryAssignment.staff_id == staff_id)
        .first()
    )

    if existing_assignment is not None:
        raise HTTPException(
            status_code=409,
            detail="Cannot delete staff with existing delivery assignments"
        )

    try:
        db.delete(existing_staff)
        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete staff because related records exist"
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="A database error occurred while deleting staff"
        )

    return {
        "message": "Staff deleted successfully"
    }
