
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Delivery, Payment, Customer, Staff

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard & Reports"]
)


@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):

    total_deliveries = db.query(Delivery).count()

    completed_deliveries = db.query(Delivery).filter(
        Delivery.status == "delivered"
    ).count()

    pending_deliveries = db.query(Delivery).filter(
        Delivery.status == "pending"
    ).count()

    total_customers = db.query(Customer).count()

    total_staff = db.query(Staff).count()

    total_payments = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.status == "paid"
    ).scalar()

    return {
        "message": "Dashboard summary retrieved successfully",
        "total_deliveries": total_deliveries,
        "completed_deliveries": completed_deliveries,
        "pending_deliveries": pending_deliveries,
        "total_customers": total_customers,
        "total_staff": total_staff,
        "total_payments_collected": total_payments
    }


@router.get("/delivery-status")
def get_delivery_status_report(
    db: Session = Depends(get_db)
):
    statuses = [
        "pending",
        "assigned",
        "in_transit",
        "delivered",
        "failed"
    ]

    report = {}

    for delivery_status in statuses:
        count = db.query(Delivery).filter(
            Delivery.status == delivery_status
        ).count()

        report[delivery_status] = count

    return {
        "message": "Delivery status report retrieved successfully",
        "total_deliveries": db.query(Delivery).count(),
        "status_breakdown": report
    }


@router.get("/payment-report")
def get_payment_report(db: Session = Depends(get_db)):

    total_payments = db.query(Payment).count()

    paid_payments = db.query(Payment).filter(
        Payment.status == "paid"
    ).count()

    pending_payments = db.query(Payment).filter(
        Payment.status == "pending"
    ).count()

    total_collected = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.status == "paid"
    ).scalar()

    pending_amount = db.query(
        func.coalesce(func.sum(Payment.amount), 0)
    ).filter(
        Payment.status == "pending"
    ).scalar()

    cash_payments = db.query(Payment).filter(
        Payment.payment_method == "cash"
    ).count()

    card_payments = db.query(Payment).filter(
        Payment.payment_method == "card"
    ).count()

    return {
        "message": "Payment report retrieved successfully",
        "total_payments": total_payments,
        "paid_payments": paid_payments,
        "pending_payments": pending_payments,
        "total_collected": total_collected,
        "pending_amount": pending_amount,
        "cash_payments": cash_payments,
        "card_payments": card_payments
    }
