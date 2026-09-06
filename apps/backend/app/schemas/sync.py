from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class SyncBatchItem(BaseModel):
    type: str
    payload: dict[str, Any]


class SyncBatchRequest(BaseModel):
    device_id: str = Field(min_length=1, max_length=128)
    items: list[SyncBatchItem] = Field(min_length=1, max_length=50)


class SyncBatchResult(BaseModel):
    index: int
    type: str
    status: str
    id: UUID | None = None
    error: str | None = None


class SyncBatchResponse(BaseModel):
    batch_id: UUID
    results: list[SyncBatchResult]


class SyncStatusReminderItem(BaseModel):
    id: str
    type: str
    title: dict[str, Any]
    scheduled_time: str
    recurrence_rule: str | None
    is_active: bool
    updated_at: str
    last_acknowledged_at: str | None


class SyncStatusMemoryItem(BaseModel):
    id: str
    media_url: str
    title: dict[str, Any]
    category: str
    created_at: str
    # Optional so older clients keep parsing; Face Recall needs people_tagged.
    media_type: str | None = None
    description: str | None = None
    people_tagged: list[str] | None = None
    year: int | None = None
    location: str | None = None
    prompt_text: dict[str, Any] | None = None


class SyncStatusResponse(BaseModel):
    reminders: list[SyncStatusReminderItem]
    memories: list[SyncStatusMemoryItem]
    since: datetime | None
    next_since: datetime
