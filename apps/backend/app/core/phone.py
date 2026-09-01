"""Normalize Indian phone numbers for consistent login lookup."""

from __future__ import annotations

import re


def normalize_phone(value: str | None) -> str | None:
    """Strip spaces/dashes; drop +91 / 91 prefix for 10-digit mobiles."""
    if not value:
        return None
    trimmed = value.strip()
    if "@" in trimmed:
        return trimmed.lower()
    digits = re.sub(r"\D", "", trimmed)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits if digits else None
