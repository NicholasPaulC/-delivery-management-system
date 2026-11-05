
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Delivery, Staff, DeliveryAssignment
from ..schemas import DeliveryCreate, DeliveryUpdate, DeliveryStatusUpdate
from datetime import datetime, timezone

router = APIRouter(
    prefix="/deliveries",
    tags=["Deliveries"]
)


# GET - Retrieve all deliveries
@router.get("/")
def get_deliveries(db: Session = Depends(get_db)):
    deliveries = db.query(Delivery).all()

    return {
        "message": "Deliveries retrieved successfully",
        "deliveries": deliveries
    }


# POST - Create a new delivery
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_delivery(
    delivery: DeliveryCreate,
    db: Session = Depends(get_db)
):
    # New deliveries must start as pending
    if delivery.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="New deliveries must have a pending status"
        )

    new_delivery = Delivery(
        customer_name=delivery.customer_name,
        delivery_address=delivery.delivery_address,
        status=delivery.status
    )

    db.add(new_delivery)
    db.commit()
    db.refresh(new_delivery)

    return {
        "message": "Delivery created successfully",
        "delivery": new_delivery
    }


# PUT - Update an existing delivery
@router.put("/{delivery_id}")


def update_delivery(
    delivery_id: int,
    delivery: DeliveryUpdate,
    db: Session = Depends(get_db)
):
    existing_delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if existing_delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    old_status = existing_delivery.status
    new_status = delivery.status

    terminal_statuses = ["delivered", "failed", "cancelled"]

    allowed_transitions = {
        "pending": ["in_transit"],
        "in_transit": ["delivered", "failed"],
        "delivered": [],
        "failed": [],
        "cancelled": []
    }

    # Validate status transition
    if new_status != old_status:
        if new_status not in allowed_transitions.get(old_status, []):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status transition: {old_status} to {new_status}"
            )

    # Update the actual database record
    existing_delivery.customer_name = delivery.customer_name
    existing_delivery.delivery_address = delivery.delivery_address
    existing_delivery.status = new_status

    # Record completion timestamp
    if (
        old_status not in terminal_statuses
        and new_status in terminal_statuses
    ):
        existing_delivery.completed_at = datetime.now(timezone.utc)

        # Release staff when delivery reaches a final status
        assignment = db.query(DeliveryAssignment).filter(
            DeliveryAssignment.delivery_id == delivery_id
        ).first()

        if assignment is not None:
            other_active_assignment = (
                db.query(DeliveryAssignment)
                .join(
                    Delivery,
                    Delivery.id == DeliveryAssignment.delivery_id
                )
                .filter(
                    DeliveryAssignment.staff_id == assignment.staff_id,
                    DeliveryAssignment.delivery_id != delivery_id,
                    Delivery.status.notin_(terminal_statuses)
                )
                .first()
            )

            if other_active_assignment is None:
                staff_member = db.get(Staff, assignment.staff_id)

                if staff_member is not None:
                    staff_member.is_available = True

    db.commit()
    db.refresh(existing_delivery)

    return {
        "message": "Delivery updated successfully",
        "delivery": existing_delivery
    }


# DELETE - Delete an existing delivery
@router.delete("/{delivery_id}")
def delete_delivery(
    delivery_id: int,
    db: Session = Depends(get_db)
):
    existing_delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id
    ).first()

    if existing_delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    try:
        # Find assignments associated with this delivery
        assignments = db.query(DeliveryAssignment).filter(
            DeliveryAssignment.delivery_id == delivery_id
        ).all()

        # Remember affected staff members
        staff_ids = {a.staff_id for a in assignments}

        # Delete assignments before deleting the delivery
        for assignment in assignments:
            db.delete(assignment)

        db.flush()

        # Check whether each staff member has other active deliveries
        for staff_id in staff_ids:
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

            if other_active_assignment is None:
                staff_member = db.get(Staff, staff_id)

                if staff_member is not None:
                    staff_member.is_available = True

        # Delete the delivery
        db.delete(existing_delivery)

        # Save all changes together
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Delivery deleted successfully"
    }


@router.patch("/{delivery_id}/status")

def update_delivery_status(
    delivery_id: int,
    status_update: DeliveryStatusUpdate,
    db: Session = Depends(get_db)
):
    delivery = db.get(Delivery, delivery_id)

    if delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    
    old_status = delivery.status
    new_status = status_update.status
        
    allowed_transitions = {
        "pending": ["in_transit"],
        "in_transit": ["delivered", "failed"],
        "delivered": [],
        "failed": [],
        "cancelled": []
    }

    # Validate delivery status transition
    if new_status != old_status:
        if new_status not in allowed_transitions.get(old_status, []):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status transition: {old_status} to {new_status}"
            )


    terminal_statuses = ["delivered", "failed", "cancelled"]

    # Prevent reopening completed, failed or cancelled deliveries
    if old_status in terminal_statuses and new_status != old_status:
        raise HTTPException(
            status_code=400,
            detail="Completed, failed or cancelled deliveries cannot be reopened"
        )

    # Update delivery status only after validation
    delivery.status = new_status

    # Release staff when delivery reaches a final status
    if (
        old_status not in terminal_statuses
        and new_status in terminal_statuses
    ):
        assignment = db.query(DeliveryAssignment).filter(
            DeliveryAssignment.delivery_id == delivery_id
        ).first()

        if assignment is not None:
            # Check whether staff has other active deliveries
            other_active_assignment = (
                db.query(DeliveryAssignment)
                .join(
                    Delivery,
                    Delivery.id == DeliveryAssignment.delivery_id
                )
                .filter(
                    DeliveryAssignment.staff_id == assignment.staff_id,
                    DeliveryAssignment.delivery_id != delivery_id,
                    Delivery.status.notin_(terminal_statuses)
                )
                .first()
            )

            if other_active_assignment is None:
                staff_member = db.get(Staff, assignment.staff_id)

                if staff_member is not None:
                    staff_member.is_available = True

    db.commit()
    db.refresh(delivery)

    return {
        "message": "Delivery status updated successfully",
        "delivery": delivery
    }
