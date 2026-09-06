from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import pytest

from app.core.errors import ValidationError
from app.services.reminders import (
    acknowledge_reminder,
    create_reminder,
    next_occurrence,
    normalize_recurrence,
)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        (None, "once"),
        ("", "once"),
        ("once", "once"),
        ("Daily", "daily"),
        (" weekly ", "weekly"),
    ],
)
def test_normalize_recurrence_accepts_known_rules(raw, expected) -> None:
    assert normalize_recurrence(raw) == expected


@pytest.mark.parametrize("raw", ["monthly", "FREQ=DAILY", "every-day"])
def test_normalize_recurrence_rejects_unknown_rules(raw) -> None:
    with pytest.raises(ValidationError):
        normalize_recurrence(raw)


def test_create_reminder_rejects_unknown_recurrence() -> None:
    db = MagicMock()
    with pytest.raises(ValidationError):
        create_reminder(
            db,
            user_id=uuid4(),
            caregiver_id=uuid4(),
            reminder_type="medicine",
            title={"en": "Evening medicine"},
            scheduled_time=datetime.now(timezone.utc),
            recurrence_rule="monthly",
        )
    db.add.assert_not_called()


def test_next_occurrence_daily_keeps_wall_clock_and_skips_missed_slots() -> None:
    scheduled = datetime(2026, 9, 1, 14, 30, tzinfo=timezone.utc)
    # Acknowledged on time -> tomorrow same time.
    assert next_occurrence(
        scheduled, "daily", scheduled + timedelta(minutes=3)
    ) == datetime(2026, 9, 2, 14, 30, tzinfo=timezone.utc)
    # Acknowledged three days late -> first slot strictly after now.
    late = datetime(2026, 9, 4, 15, 0, tzinfo=timezone.utc)
    assert next_occurrence(scheduled, "daily", late) == datetime(
        2026, 9, 5, 14, 30, tzinfo=timezone.utc
    )


def test_next_occurrence_weekly_and_once() -> None:
    scheduled = datetime(2026, 9, 1, 8, 0, tzinfo=timezone.utc)
    now = scheduled + timedelta(hours=1)
    assert next_occurrence(scheduled, "weekly", now) == scheduled + timedelta(days=7)
    assert next_occurrence(scheduled, "once", now) == scheduled


def _fake_reminder(rule: str, scheduled: datetime, user_id):
    return SimpleNamespace(
        id=uuid4(),
        user_id=user_id,
        recurrence_rule=rule,
        scheduled_time=scheduled,
        last_acknowledged_at=None,
        updated_at=None,
    )


def _db_returning(reminder) -> MagicMock:
    db = MagicMock()
    db.query.return_value.filter.return_value.first.return_value = reminder
    return db


def test_acknowledge_advances_daily_reminder(monkeypatch: pytest.MonkeyPatch) -> None:
    user_id = uuid4()
    scheduled = datetime(2026, 9, 1, 14, 30, tzinfo=timezone.utc)
    now = scheduled + timedelta(minutes=2)
    monkeypatch.setattr("app.services.reminders.database_utc_now", lambda _db: now)
    reminder = _fake_reminder("daily", scheduled, user_id)

    updated = acknowledge_reminder(_db_returning(reminder), reminder.id, user_id)

    assert updated.last_acknowledged_at == now
    assert updated.scheduled_time == scheduled + timedelta(days=1)


def test_acknowledge_leaves_once_reminder_in_place(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = uuid4()
    scheduled = datetime(2026, 9, 1, 14, 30, tzinfo=timezone.utc)
    now = scheduled + timedelta(minutes=2)
    monkeypatch.setattr("app.services.reminders.database_utc_now", lambda _db: now)
    reminder = _fake_reminder("once", scheduled, user_id)

    updated = acknowledge_reminder(_db_returning(reminder), reminder.id, user_id)

    assert updated.last_acknowledged_at == now
    assert updated.scheduled_time == scheduled


def test_acknowledge_rejects_foreign_reminder(monkeypatch: pytest.MonkeyPatch) -> None:
    scheduled = datetime(2026, 9, 1, 14, 30, tzinfo=timezone.utc)
    monkeypatch.setattr(
        "app.services.reminders.database_utc_now", lambda _db: scheduled
    )
    reminder = _fake_reminder("daily", scheduled, uuid4())
    with pytest.raises(ValidationError):
        acknowledge_reminder(_db_returning(reminder), reminder.id, uuid4())


def test_create_reminder_requires_english_title() -> None:
    db = MagicMock()
    with pytest.raises(ValidationError):
        create_reminder(
            db,
            user_id=uuid4(),
            caregiver_id=uuid4(),
            reminder_type="medicine",
            title={},
            scheduled_time=datetime.now(timezone.utc),
            recurrence_rule="once",
        )
