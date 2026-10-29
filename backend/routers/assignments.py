
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models import Delivery, Staff, DeliveryAssignment
from ..schemas import (
    DeliveryAssignmentCreate,
    DeliveryAssignmentUpdate
)

router = APIRouter(
    prefix="/assignments",
    tags=["Delivery Assignments"]
)


# GET - Retrieve all assignments
@router.get("/")
def get_assignments(db: Session = Depends(get_db)):
    assignments = db.query(DeliveryAssignment).all()

    return {
        "message": "Assignments retrieved successfully",
        "assignments": assignments
    }


# POST - Assign a delivery to staff
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_assignment(
    assignment: DeliveryAssignmentCreate,
    db: Session = Depends(get_db)
):
    delivery = db.get(Delivery, assignment.delivery_id)

    if delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    staff_member = db.get(Staff, assignment.staff_id)

    if staff_member is None:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )

    if staff_member.role != "delivery":
        raise HTTPException(
            status_code=400,
            detail="Only delivery staff can be assigned"
        )

    if not staff_member.is_available:
        raise HTTPException(
            status_code=400,
            detail="Staff member is not available"
        )

    existing_assignment = db.query(DeliveryAssignment).filter(
        DeliveryAssignment.delivery_id == assignment.delivery_id
    ).first()

    if existing_assignment is not None:
        raise HTTPException(
            status_code=409,
            detail="Delivery is already assigned"
        )

    new_assignment = DeliveryAssignment(
        delivery_id=assignment.delivery_id,
        staff_id=assignment.staff_id
    )

    db.add(new_assignment)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create assignment"
        )

    db.refresh(new_assignment)

    return {
        "message": "Delivery assigned successfully",
        "assignment": new_assignment
    }


# PUT - Reassign delivery to another staff member
@router.put("/{assignment_id}")
def update_assignment(
    assignment_id: int,
    assignment: DeliveryAssignmentUpdate,
    db: Session = Depends(get_db)
):
    existing_assignment = db.get(
        DeliveryAssignment,
        assignment_id
    )

    if existing_assignment is None:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    staff_member = db.get(Staff, assignment.staff_id)

    if staff_member is None:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )

    if staff_member.role != "delivery":
        raise HTTPException(
            status_code=400,
            detail="Only delivery staff can be assigned"
        )

    if not staff_member.is_available:
        raise HTTPException(
            status_code=400,
            detail="Staff member is not available"
        )

    existing_assignment.staff_id = assignment.staff_id

    db.commit()
    db.refresh(existing_assignment)

    return {
        "message": "Delivery reassigned successfully",
        "assignment": existing_assignment
    }


# DELETE - Remove a delivery assignment
@router.delete("/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db)
):
    existing_assignment = db.get(
        DeliveryAssignment,
        assignment_id
    )

    if existing_assignment is None:
        raise HTTPException(
            status_code=404,
            detail="Assignment not found"
        )

    db.delete(existing_assignment)
    db.commit()

    return {
        "message": "Assignment deleted successfully"
    }
