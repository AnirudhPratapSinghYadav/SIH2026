"""Reminder CRUD and acknowledge."""

from __future__ import annotations

from datetime import datetime, timedelta
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.errors import NotFoundError, ValidationError
from app.models.reminder import Reminder
from app.services.sync_window import database_utc_now, normalize_db_timestamp

RECURRENCE_RULES: frozenset[str] = frozenset({"once", "daily", "weekly"})
RECURRENCE_PERIODS: dict[str, timedelta] = {
    "daily": timedelta(days=1),
    "weekly": timedelta(days=7),
}


def normalize_recurrence(rule: str | None) -> str:
    """Return a canonical recurrence rule or raise a validation error.

    ``None`` and empty strings collapse to ``"once"`` so older clients keep
    working; anything else must be one of :data:`RECURRENCE_RULES`.
    """
    if rule is None or not rule.strip():
        return "once"
    value = rule.strip().lower()
    if value not in RECURRENCE_RULES:
        raise ValidationError(
            "recurrence_rule must be one of once, daily, weekly",
            field="recurrence_rule",
        )
    return value


def next_occurrence(scheduled_time: datetime, rule: str, now: datetime) -> datetime:
    """Advance ``scheduled_time`` by the recurrence period until it is after ``now``.

    Keeps the wall-clock time of day stable (we add whole days) and skips any
    occurrences that were already missed, so a reminder acknowledged three days
    late lands on the next real slot rather than three stale ones.
    """
    period = RECURRENCE_PERIODS.get(rule)
    if period is None:
        return scheduled_time
    scheduled = normalize_db_timestamp(scheduled_time)
    current = normalize_db_timestamp(now)
    following = scheduled + period
    while following <= current:
        following += period
    return following


def list_reminders(
    db: Session,
    user_id: UUID,
    *,
    active_only: bool = True,
) -> list[Reminder]:
    query = db.query(Reminder).filter(Reminder.user_id == user_id)
    if active_only:
        query = query.filter(Reminder.is_active.is_(True))
    return query.order_by(Reminder.scheduled_time.asc()).all()


def next_reminder(db: Session, user_id: UUID) -> Reminder | None:
    return (
        db.query(Reminder)
        .filter(
            Reminder.user_id == user_id,
            Reminder.is_active.is_(True),
        )
        .order_by(Reminder.scheduled_time.asc())
        .first()
    )


def create_reminder(
    db: Session,
    *,
    user_id: UUID,
    caregiver_id: UUID,
    reminder_type: str,
    title: dict[str, str],
    scheduled_time: datetime,
    recurrence_rule: str | None,
) -> Reminder:
    if not title.get("en"):
        raise ValidationError("title.en is required", field="title")
    reminder = Reminder(
        user_id=user_id,
        created_by_caregiver_id=caregiver_id,
        type=reminder_type,
        title=title,
        scheduled_time=scheduled_time,
        recurrence_rule=normalize_recurrence(recurrence_rule),
        is_active=True,
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)
    return reminder


def update_reminder(
    db: Session,
    reminder_id: UUID,
    *,
    reminder_type: str | None = None,
    title: dict[str, str] | None = None,
    scheduled_time: datetime | None = None,
    recurrence_rule: str | None = None,
    is_active: bool | None = None,
) -> Reminder:
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if reminder is None:
        raise NotFoundError("Reminder was not found")
    if reminder_type is not None:
        reminder.type = reminder_type
    if title is not None:
        if not title.get("en"):
            raise ValidationError("title.en is required", field="title")
        reminder.title = title
    if scheduled_time is not None:
        reminder.scheduled_time = scheduled_time
        # A caregiver re-scheduling a reminder is re-arming it: the previous
        # acknowledgement belonged to the old slot.
        reminder.last_acknowledged_at = None
    if recurrence_rule is not None:
        reminder.recurrence_rule = normalize_recurrence(recurrence_rule)
    if is_active is not None:
        reminder.is_active = is_active
    db.commit()
    db.refresh(reminder)
    return reminder


def deactivate_reminder(db: Session, reminder_id: UUID) -> Reminder:
    return update_reminder(db, reminder_id, is_active=False)


def acknowledge_reminder(
    db: Session,
    reminder_id: UUID,
    user_id: UUID,
) -> Reminder:
    reminder = db.query(Reminder).filter(Reminder.id == reminder_id).first()
    if reminder is None:
        raise NotFoundError("Reminder was not found")
    if reminder.user_id != user_id:
        raise ValidationError(
            "This reminder does not belong to you", field="reminder_id"
        )
    now = database_utc_now(db)
    reminder.last_acknowledged_at = now
    reminder.updated_at = now
    rule = (reminder.recurrence_rule or "once").lower()
    if rule in RECURRENCE_PERIODS:
        # Recurring reminders roll forward so the elderly scheduler sees the
        # next real slot instead of a stale "done" row forever.
        reminder.scheduled_time = next_occurrence(reminder.scheduled_time, rule, now)
    db.commit()
    db.refresh(reminder)
    return reminder


def reminders_changed_since(
    db: Session,
    user_id: UUID,
    since: datetime,
    *,
    until: datetime | None = None,
) -> list[Reminder]:
    query = db.query(Reminder).filter(
        Reminder.user_id == user_id,
        Reminder.updated_at >= since,
    )
    if until is not None:
        query = query.filter(Reminder.updated_at <= until)
    return query.order_by(Reminder.updated_at.asc()).all()
