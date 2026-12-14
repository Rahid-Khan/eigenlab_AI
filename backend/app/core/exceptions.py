from fastapi import HTTPException

def bad_request(exc: Exception) -> HTTPException:
    """Convert a domain validation/computation error to actionable HTTP 422."""
    return HTTPException(status_code=422, detail=str(exc))
