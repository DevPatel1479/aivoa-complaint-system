from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.complaint import (
    Complaint,
    ComplaintMessage,
)


def create_complaint(
    db: Session,
    data: dict,
) -> Complaint:

    complaint = Complaint(
        **data
    )

    db.add(
        complaint
    )

    db.commit()

    db.refresh(
        complaint
    )

    return complaint


def get_complaint(
    db: Session,
    complaint_id: int,
) -> Complaint | None:

    return db.get(
        Complaint,
        complaint_id,
    )


def list_complaints(
    db: Session,
    limit: int,
    offset: int,
) -> list[Complaint]:

    statement = (
        select(Complaint)
        .order_by(
            desc(
                Complaint.id
            )
        )
        .offset(offset)
        .limit(limit)
    )

    return list(
        db.scalars(
            statement
        ).all()
    )


def update_complaint(
    db: Session,
    complaint: Complaint,
    data: dict,
) -> Complaint:

    for key, value in data.items():

        if value is not None:

            setattr(
                complaint,
                key,
                value,
            )

    db.commit()

    db.refresh(
        complaint
    )

    return complaint


def delete_complaint(
    db: Session,
    complaint: Complaint,
) -> None:

    db.delete(
        complaint
    )

    db.commit()


def add_message(
    db: Session,
    complaint_id: int,
    role: str,
    content: str,
) -> ComplaintMessage:

    message = ComplaintMessage(
        complaint_id=complaint_id,
        role=role,
        content=content,
    )

    db.add(
        message
    )

    db.commit()

    db.refresh(
        message
    )

    return message


def list_messages(
    db: Session,
    complaint_id: int,
) -> list[ComplaintMessage]:

    statement = (
        select(
            ComplaintMessage
        )
        .where(
            ComplaintMessage.complaint_id
            == complaint_id
        )
        .order_by(
            ComplaintMessage.id.asc()
        )
    )

    return list(
        db.scalars(
            statement
        ).all()
    )


def recent_complaints(
    db: Session,
    limit: int = 25,
) -> list[Complaint]:

    statement = (
        select(Complaint)
        .order_by(
            desc(
                Complaint.id
            )
        )
        .limit(limit)
    )

    return list(
        db.scalars(
            statement
        ).all()
    )