
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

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

    # Prevent assigning completed or cancelled deliveries
    if delivery.status in ("delivered", "failed", "cancelled"):
        raise HTTPException(
            status_code=400,
            detail="Cannot assign staff to a completed or cancelled delivery"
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

    # Save the assignment
    db.add(new_assignment)

    # Automatically mark assigned staff as unavailable
    staff_member.is_available = False


    try:
        # Save assignment and staff availability together

        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create assignment due to a database constraint"
        )

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="A database error occurred while creating the assignment"
        )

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

    # Get the delivery associated with this assignment
    delivery = db.get(
        Delivery,
        existing_assignment.delivery_id
    )

    if delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    if delivery.status in ("delivered", "failed", "cancelled"):
        raise HTTPException(
            status_code=400,
            detail="Cannot reassign a completed or cancelled delivery"
        )

    # Get previous and new staff members
    old_staff = db.get(
        Staff,
        existing_assignment.staff_id
    )

    new_staff = db.get(
        Staff,
        assignment.staff_id
    )

    if new_staff is None:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )

    if new_staff.role != "delivery":
        raise HTTPException(
            status_code=400,
            detail="Only delivery staff can be assigned"
        )

    # Prevent reassigning to the same staff member
    if existing_assignment.staff_id == assignment.staff_id:
        raise HTTPException(
            status_code=400,
            detail="Delivery is already assigned to this staff member"
        )

    if not new_staff.is_available:
        raise HTTPException(
            status_code=400,
            detail="Staff member is not available"
        )

    # Update assignment to the new staff member
    existing_assignment.staff_id = assignment.staff_id

    # Mark new staff member as unavailable
    new_staff.is_available = False

    # Check whether previous staff has other active deliveries
    if old_staff is not None:
        other_active_assignment = (
            db.query(DeliveryAssignment)
            .join(
                Delivery,
                Delivery.id == DeliveryAssignment.delivery_id
            )
            .filter(
                DeliveryAssignment.staff_id == old_staff.id,
                DeliveryAssignment.id != assignment_id,
                Delivery.status.notin_(
                    ["delivered", "failed", "cancelled"]
                )
            )
            .first()
        )

        if other_active_assignment is None:
            old_staff.is_available = True

    # Save all changes together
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

    # Remember the assigned staff member
    staff_id = existing_assignment.staff_id

    # Delete the assignment
    db.delete(existing_assignment)
    db.flush()

    # Check whether the staff member has other active deliveries
    other_active_assignment = (
        db.query(DeliveryAssignment)
        .join(
            Delivery,
            Delivery.id == DeliveryAssignment.delivery_id
        )
        .filter(
            DeliveryAssignment.staff_id == staff_id,
            Delivery.status.notin_(
                ["delivered", "failed", "cancelled"]
            )
        )
        .first()
    )

    # Make staff available if no other active deliveries exist
    if other_active_assignment is None:
        staff_member = (
        db.query(Staff)
        .filter(Staff.id == assignment.staff_id)
        .with_for_update()
        .first()
    )

        if staff_member is not None:
            staff_member.is_available = True

    # Save changes together
    db.commit()

    return {
        "message": "Assignment deleted successfully"
    }
