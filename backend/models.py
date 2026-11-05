from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, ForeignKey, UniqueConstraint, Numeric
from sqlalchemy.sql import func
from .database import Base



class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String(100), nullable=False)
    delivery_address = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="pending")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    completed_at = Column(
        DateTime(timezone=True),
        nullable=True
    )



class Staff(Base):
    __tablename__ = "staff"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(String(150), unique=True, nullable=False)

    phone = Column(String(20), nullable=True)

    role = Column(String(30), nullable=False, default="delivery")

    is_available = Column(Boolean, nullable=False, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)

    name = Column(String(100), nullable=False)

    email = Column(String(150), unique=True, nullable=False)

    phone = Column(String(20), nullable=True)

    address = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Quotation(Base):
    __tablename__ = "quotations"

    id = Column(Integer, primary_key=True, index=True)

    customer_id = Column(
        Integer,
        ForeignKey("customers.id"),
        nullable=False
    )

    pickup_address = Column(Text, nullable=False)

    delivery_address = Column(Text, nullable=False)

    item_description = Column(Text, nullable=False)

    estimated_price = Column(
        Numeric(10, 2),
        nullable=True
    )

    status = Column(
        String(30),
        nullable=False,
        default="pending"
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class DeliveryAssignment(Base):
    __tablename__ = "delivery_assignments"

    id = Column(Integer, primary_key=True, index=True)

    delivery_id = Column(
        Integer,
        ForeignKey("deliveries.id"),
        nullable=False
    )

    staff_id = Column(
        Integer,
        ForeignKey("staff.id"),
        nullable=False
    )

    assigned_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "delivery_id",
            name="uq_delivery_assignment_delivery"
        ),
    )


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    delivery_id = Column(
        Integer,
        ForeignKey("deliveries.id"),
        nullable=False,
        unique=True
    )

    amount = Column(Numeric(10, 2), nullable=False)

    payment_method = Column(String(20), nullable=False)

    status = Column(
        String(20),
        nullable=False,
        default="pending"
    )

    paid_at = Column(DateTime(timezone=True), nullable=True)
