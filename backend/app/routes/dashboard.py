import logging

from fastapi import APIRouter, HTTPException
from app.services.dashboard_services import get_dashboard_data

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/")
def get_dashboard():
    try:
        return get_dashboard_data()
    except FileNotFoundError as error:
        logger.exception("Dashboard ledger is unavailable")
        raise HTTPException(
            status_code=503,
            detail="Blockchain ledger unavailable."
        ) from error
    except ValueError as error:
        logger.exception("Dashboard ledger integrity verification failed")
        raise HTTPException(
            status_code=500,
            detail="Blockchain ledger integrity verification failed."
        ) from error
    except Exception as error:
        logger.exception("Unexpected error while generating dashboard data")
        raise HTTPException(
            status_code=500,
            detail="Failed to generate dashboard data."
        ) from error
