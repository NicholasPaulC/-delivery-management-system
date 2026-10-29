
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from ..database import get_db
from ..models import Customer
from ..schemas import CustomerCreate, CustomerUpdate

router = APIRouter(prefix="/customers", tags=["Customers"])


# GET - Retrieve all customers
@router.get("/")
def get_customers(db: Session = Depends(get_db)):
    customers = db.query(Customer).all()

    return {
        "message": "Customers retrieved successfully",
        "customers": customers
    }


# POST - Create a customer
@router.post("/", status_code=status.HTTP_201_CREATED)
def create_customer(
    customer: CustomerCreate,
    db: Session = Depends(get_db)
):
    new_customer = Customer(**customer.model_dump())

    db.add(new_customer)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Customer email already exists"
        )

    db.refresh(new_customer)

    return {
        "message": "Customer created successfully",
        "customer": new_customer
    }


# PUT - Update a customer
@router.put("/{customer_id}")
def update_customer(
    customer_id: int,
    customer: CustomerUpdate,
    db: Session = Depends(get_db)
):
    existing_customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if existing_customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    for key, value in customer.model_dump().items():
        setattr(existing_customer, key, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Customer email already exists"
        )

    db.refresh(existing_customer)

    return {
        "message": "Customer updated successfully",
        "customer": existing_customer
    }


# DELETE - Remove a customer
@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db)
):
    existing_customer = db.query(Customer).filter(
        Customer.id == customer_id
    ).first()

    if existing_customer is None:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    db.delete(existing_customer)
    db.commit()

    return {
        "message": "Customer deleted successfully"
    }
