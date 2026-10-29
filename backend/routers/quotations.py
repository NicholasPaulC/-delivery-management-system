
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models import Quotation, Customer
from ..schemas import QuotationCreate, QuotationUpdate

router = APIRouter(prefix="/quotations", tags=["Quotations"])


# GET - Retrieve all quotations
@router.get("/")
def get_quotations(db: Session = Depends(get_db)):
    quotations = db.query(Quotation).all()

    return {
        "message": "Quotations retrieved successfully",
        "quotations": quotations
    }


# GET - Retrieve one quotation
@router.get("/{quotation_id}")
def get_quotation(
    quotation_id: int,
    db: Session = Depends(get_db)
):
    quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if quotation is None:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found"
        )

    return {
        "message": "Quotation retrieved successfully",
        "quotation": quotation
    }


# POST - Create a quotation request
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_quotation(
    quotation: QuotationCreate,
    db: Session = Depends(get_db)
):
    customer = db.query(Customer).filter(
        Customer.id == quotation.customer_id
    ).first()

    if customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    new_quotation = Quotation(
        **quotation.model_dump(),
        status="pending"
    )

    db.add(new_quotation)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create quotation"
        )

    db.refresh(new_quotation)

    return {
        "message": "Quotation created successfully",
        "quotation": new_quotation
    }


# PUT - Update quotation details
@router.put("/{quotation_id}")
def update_quotation(
    quotation_id: int,
    quotation: QuotationUpdate,
    db: Session = Depends(get_db)
):
    existing_quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if existing_quotation is None:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found"
        )

    for key, value in quotation.model_dump().items():
        setattr(existing_quotation, key, value)

    # An accepted quotation must have a price
    if (
        existing_quotation.status == "accepted"
        and existing_quotation.estimated_price is None
    ):
        raise HTTPException(
            status_code=400,
            detail="A price is required before accepting a quotation"
        )

    db.commit()
    db.refresh(existing_quotation)

    return {
        "message": "Quotation updated successfully",
        "quotation": existing_quotation
    }


# DELETE - Remove a quotation
@router.delete("/{quotation_id}")
def delete_quotation(
    quotation_id: int,
    db: Session = Depends(get_db)
):
    existing_quotation = db.query(Quotation).filter(
        Quotation.id == quotation_id
    ).first()

    if existing_quotation is None:
        raise HTTPException(
            status_code=404,
            detail="Quotation not found"
        )

    db.delete(existing_quotation)
    db.commit()

    return {
        "message": "Quotation deleted successfully"
    }
