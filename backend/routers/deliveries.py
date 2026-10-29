
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Delivery
from ..schemas import DeliveryCreate, DeliveryUpdate, DeliveryStatusUpdate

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

    existing_delivery.customer_name = delivery.customer_name
    existing_delivery.delivery_address = delivery.delivery_address
    existing_delivery.status = delivery.status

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

    db.delete(existing_delivery)
    db.commit()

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

    delivery.status = status_update.status

    db.commit()
    db.refresh(delivery)

    return {
        "message": "Delivery status updated successfully",
        "delivery": delivery
    }
