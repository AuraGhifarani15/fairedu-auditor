
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    DateTime,
    Boolean
)

from datetime import datetime, timezone
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Assessment(Base):

    __tablename__ = "assessments"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    case_code = Column(
        String(40),
        unique=True,
        nullable=False,
        index=True
    )

    features = Column(
        Text,
        nullable=False
    )

    baseline_risk = Column(
        Float,
        nullable=False
    )

    active_risk = Column(
        Float,
        nullable=False
    )

    prediction = Column(
        Integer,
        nullable=False
    )

    selected_model = Column(String)

    explanation = Column(Text)

    ethics_status = Column(String)

    operating_mode = Column(String)

    human_review_required = Column(
        Boolean,
        default=True
    )

    human_decision = Column(
        String,
        default="MENUNGGU_PENINJAUAN"
    )

    decision_note = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=utc_now
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now
    )


class AuditLog(Base):

    __tablename__ = "audit_logs"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    action = Column(
        String,
        nullable=False
    )

    case_code = Column(
        String,
        nullable=True
    )

    description = Column(Text)

    created_at = Column(
        DateTime(timezone=True),
        default=utc_now
    )
