
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Delivery, Payment, Customer, Staff, DeliveryAssignment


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



@router.get("/analytics")
def get_analytics(
    period: str = "all",
    staff_id: str = "all",
    db: Session = Depends(get_db)
):
    from datetime import datetime, timedelta, timezone

    # Convert frontend staff filter into a database-compatible value
    if staff_id == "all":
        staff_id = None
    else:
        try:
            staff_id = int(staff_id)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail="Invalid staff ID"
            )

    periods = {
        "weekly": 7,
        "monthly": 30,
        "quarterly": 90
    }

    if period not in (*periods, "all"):
        raise HTTPException(
            status_code=400,
            detail="Invalid reporting period"
        )

    if staff_id is not None and db.get(Staff, staff_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Staff member not found"
        )

    cutoff = None
    if period != "all":
        cutoff = datetime.now(timezone.utc) - timedelta(
            days=periods[period]
        )

    # Completed and failed deliveries
    query = db.query(Delivery).filter(
        Delivery.status.in_(["delivered", "failed"])
    )

    if cutoff is not None:
        query = query.filter(Delivery.completed_at >= cutoff)

    if staff_id is not None:
        query = query.join(
            DeliveryAssignment,
            DeliveryAssignment.delivery_id == Delivery.id
        ).filter(DeliveryAssignment.staff_id == staff_id)

    finished = query.all()

    delivered = sum(d.status == "delivered" for d in finished)
    failed = sum(d.status == "failed" for d in finished)
    total = delivered + failed

    # Revenue from confirmed payments
    payment_query = db.query(Payment).filter(
        Payment.status == "paid"
    )

    if cutoff is not None:
        payment_query = payment_query.filter(Payment.paid_at >= cutoff)

    if staff_id is not None:
        payment_query = payment_query.join(
            DeliveryAssignment,
            DeliveryAssignment.delivery_id == Payment.delivery_id
        ).filter(DeliveryAssignment.staff_id == staff_id)

    payments = payment_query.all()
    revenue = sum(float(p.amount) for p in payments)

    # Staff performance
    staff_query = db.query(Staff)
    if staff_id is not None:
        staff_query = staff_query.filter(Staff.id == staff_id)

    by_staff = []

    for staff_member in staff_query.all():
        assigned_ids = {
            a.delivery_id
            for a in db.query(DeliveryAssignment).filter(
                DeliveryAssignment.staff_id == staff_member.id
            ).all()
        }

        staff_deliveries = [
            d for d in finished if d.id in assigned_ids
        ]

        staff_delivered = sum(
            d.status == "delivered" for d in staff_deliveries
        )
        staff_failed = sum(
            d.status == "failed" for d in staff_deliveries
        )
        staff_total = staff_delivered + staff_failed

        staff_revenue = sum(
            float(p.amount)
            for p in payments
            if p.delivery_id in assigned_ids
        )

        by_staff.append({
            "staff": {
                "id": staff_member.id,
                "name": staff_member.name
            },
            "delivered": staff_delivered,
            "failed": staff_failed,
            "successRate": round(
                staff_delivered / staff_total * 100, 1
            ) if staff_total else 0,
            "revenue": round(staff_revenue, 2)
        })

    return {
        "period": period,
        "delivered": delivered,
        "failed": failed,
        "successRate": round(delivered / total * 100, 1) if total else 0,
        "revenue": round(revenue, 2),
        "averageValue": round(revenue / len(payments), 2) if payments else 0,
        "byStaff": by_staff
    }
