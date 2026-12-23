"""Bound the numerical work admitted by the interactive endpoints."""

from threading import BoundedSemaphore

from fastapi import HTTPException

from app.core.config import MAX_INTERACTIVE_CALCULATIONS


_slots = BoundedSemaphore(MAX_INTERACTIVE_CALCULATIONS)


def interactive_slot():
    if not _slots.acquire(blocking=False):
        raise HTTPException(429, "The calculation workspace is busy. Try your calculation again.")
    try:
        yield
    finally:
        _slots.release()
