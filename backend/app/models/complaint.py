from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    source_type: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    raw_text: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    customer_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    product_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    batch_number: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    manufacturing_date: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    expiry_date: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    quantity_affected: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    complaint_category: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )

    complaint_description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    severity: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    priority: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    suggested_next_action: Mapped[str | None] = mapped_column(
        Text,   
        nullable=True,
    )

    initial_risk_assessment: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    capa_recommendation: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    messages: Mapped[list["ComplaintMessage"]] = relationship(
        back_populates="complaint",
        cascade="all, delete-orphan",
    )

    product_strength: Mapped[str | None] = mapped_column(String(50), nullable=True)
    originating_site: Mapped[str | None] = mapped_column(String(100), nullable=True)
    impacted_npm: Mapped[str | None] = mapped_column(String(255), nullable=True)


class ComplaintMessage(Base):
    __tablename__ = "complaint_messages"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    complaint_id: Mapped[int] = mapped_column(
        ForeignKey(
            "complaints.id",
            ondelete="CASCADE",
        ),
        nullable=False,
    )

    role: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    complaint: Mapped["Complaint"] = relationship(
        back_populates="messages",
    )