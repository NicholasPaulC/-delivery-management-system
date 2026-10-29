from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import datetime, timezone

from ..database import get_db
from ..models import Payment, Delivery
from ..schemas import PaymentCreate, PaymentUpdate


router = APIRouter(
    prefix="/payments",
    tags=["Payments"]
)


# GET all payments
@router.get("/")
def get_payments(db: Session = Depends(get_db)):
    payments = db.query(Payment).all()

    return {
        "message": "Payments retrieved successfully",
        "payments": payments
    }


# POST create payment
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_payment(
    payment: PaymentCreate,
    db: Session = Depends(get_db)
):
    delivery = db.get(Delivery, payment.delivery_id)

    if delivery is None:
        raise HTTPException(
            status_code=404,
            detail="Delivery not found"
        )

    existing_payment = db.query(Payment).filter(
        Payment.delivery_id == payment.delivery_id
    ).first()

    if existing_payment is not None:
        raise HTTPException(
            status_code=409,
            detail="Payment already exists for this delivery"
        )

    new_payment = Payment(
        delivery_id=payment.delivery_id,
        amount=payment.amount,
        payment_method=payment.payment_method,
        status="pending"
    )

    db.add(new_payment)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create payment"
        )

    db.refresh(new_payment)

    return {
        "message": "Payment created successfully",
        "payment": new_payment
    }


# PUT update payment status
@router.put("/{payment_id}")
def update_payment(
    payment_id: int,
    payment: PaymentUpdate,
    db: Session = Depends(get_db)
):
    existing_payment = db.get(Payment, payment_id)

    if existing_payment is None:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    existing_payment.status = payment.status

    if payment.status == "paid":
        existing_payment.paid_at = datetime.now(timezone.utc)
    else:
        existing_payment.paid_at = None

    db.commit()
    db.refresh(existing_payment)

    return {
        "message": "Payment updated successfully",
        "payment": existing_payment
    }


# DELETE payment
@router.delete("/{payment_id}")
def delete_payment(
    payment_id: int,
    db: Session = Depends(get_db)
):
    existing_payment = db.get(Payment, payment_id)

    if existing_payment is None:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    db.delete(existing_payment)
    db.commit()

    return {
        "message": "Payment deleted successfully"
    }
