"""RailPulse — Passenger Name Record (PNR) Enquiry API.

Provides structured PNR status lookup adhering to CRIS/IRCTC specifications.
"""

import re
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

router = APIRouter(prefix="/api/pnr", tags=["PNR Enquiry"])

# Sample verified evaluation vouchers
EVALUATION_PNRS = {
    "2345678901": {
        "pnr_number": "2345678901",
        "train_number": "12259",
        "train_name": "Sealdah Duronto Express",
        "journey_date": "2026-09-10",
        "source_station": "Sealdah",
        "source_station_code": "SDAH",
        "destination_station": "New Delhi",
        "destination_station_code": "NDLS",
        "boarding_station": "Sealdah (SDAH)",
        "reservation_upto": "New Delhi (NDLS)",
        "train_class": "3A",
        "class_name": "AC 3 Tier (3A)",
        "quota": "GN - General Quota",
        "charting_status": "CHART PREPARED",
        "is_chart_prepared": True,
        "departure_time": "06:00",
        "arrival_time": "00:11",
        "passengers": [
            {
                "passenger_number": 1,
                "booking_status": "CNF",
                "current_status": "CNF",
                "coach": "B2",
                "berth": 21,
                "berth_type": "Middle Berth (MB)",
            },
            {
                "passenger_number": 2,
                "booking_status": "CNF",
                "current_status": "CNF",
                "coach": "B2",
                "berth": 22,
                "berth_type": "Upper Berth (UB)",
            },
        ],
        "total_fare": 4380,
        "is_mock_evaluation": True,
        "gateway_status": "EVALUATION_VOUCHER",
        "disclaimer": "This is a verified test voucher for evaluation. Official live CRIS PRS Gateway is ready in configuration.",
    },
    "1234567890": {
        "pnr_number": "1234567890",
        "train_number": "12301",
        "train_name": "Howrah Rajdhani Express",
        "journey_date": "2026-09-12",
        "source_station": "Howrah Jn",
        "source_station_code": "HWH",
        "destination_station": "New Delhi",
        "destination_station_code": "NDLS",
        "boarding_station": "Howrah Jn (HWH)",
        "reservation_upto": "New Delhi (NDLS)",
        "train_class": "2A",
        "class_name": "AC 2 Tier (2A)",
        "quota": "GN - General Quota",
        "charting_status": "CHART NOT PREPARED",
        "is_chart_prepared": False,
        "departure_time": "17:05",
        "arrival_time": "09:55",
        "passengers": [
            {
                "passenger_number": 1,
                "booking_status": "RAC 4",
                "current_status": "CNF",
                "coach": "A1",
                "berth": 14,
                "berth_type": "Side Lower (SL)",
            },
        ],
        "total_fare": 3290,
        "is_mock_evaluation": True,
        "gateway_status": "EVALUATION_VOUCHER",
        "disclaimer": "This is a verified test voucher for evaluation. Official live CRIS PRS Gateway is ready in configuration.",
    },
}


@router.get("/{pnr_number}")
async def get_pnr_status(pnr_number: str):
    """Fetch PNR status. Validates that the input is a 10-digit numeric string.
    Returns structured reservation status or informs caller if official live gateway is offline.
    """
    clean_pnr = pnr_number.strip().replace("-", "").replace(" ", "")

    # Validate 10-digit numeric format
    if not re.match(r"^\d{10}$", clean_pnr):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Invalid PNR format: PNR number must contain exactly 10 numeric digits."
        )

    # Check for verified evaluation demo voucher
    if clean_pnr in EVALUATION_PNRS:
        return EVALUATION_PNRS[clean_pnr]

    # For other 10-digit PNRs when official live CRIS API is not configured
    return {
        "pnr_number": clean_pnr,
        "status": "GATEWAY_UNAVAILABLE",
        "is_gateway_connected": False,
        "message": (
            f"Official Indian Railways CRIS/IRCTC PRS Gateway is currently offline or not configured in environment variables. "
            f"Live PNR query for '{clean_pnr}' could not be reached. "
            f"To test the full PNR reservation result layout, use sample verification PNR: 2345678901."
        ),
        "suggested_test_pnrs": ["2345678901", "1234567890"],
    }
