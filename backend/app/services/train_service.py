"""RailPulse — Train Service.

Manages train data, schedules, and route information.
"""

import json
import logging
import re
from typing import Optional, Dict, List
from pathlib import Path

logger = logging.getLogger(__name__)


ZONES_REGISTRY = {
    "ncr": {
        "id": "ncr",
        "name": "North Central Railway",
        "code": "NCR",
        "headquarters": "Prayagraj",
        "divisions": ["pryj", "agc", "jhs"],
    },
    "nr": {
        "id": "nr",
        "name": "Northern Railway",
        "code": "NR",
        "headquarters": "New Delhi",
        "divisions": ["dli", "lko", "umb"],
    },
    "cr": {
        "id": "cr",
        "name": "Central Railway",
        "code": "CR",
        "headquarters": "Mumbai",
        "divisions": ["bb"],
    },
    "wr": {
        "id": "wr",
        "name": "Western Railway",
        "code": "WR",
        "headquarters": "Mumbai",
        "divisions": ["bct"],
    },
    "er": {
        "id": "er",
        "name": "Eastern Railway",
        "code": "ER",
        "headquarters": "Kolkata",
        "divisions": ["hwh"],
    },
    "ecr": {
        "id": "ecr",
        "name": "East Central Railway",
        "code": "ECR",
        "headquarters": "Hajipur",
        "divisions": ["dnr"],
    },
}

KNOWN_STATION_PLATFORMS: Dict[str, str] = {
    "NDLS": "1",
    "HWH": "9",
    "PRYJ": "1",
    "CNB": "1",
    "BSB": "1",
    "MMCT": "1",
    "AGC": "1",
    "JHS": "1",
    "GWL": "1",
    "BPL": "1",
    "NGP": "1",
    "MAS": "1",
    "SBC": "1",
    "LJN": "2",
    "GZB": "1",
    "ALJN": "2",
    "FTP": "1",
    "MZP": "1",
    "DDU": "2",
    "GYA": "1",
    "DHN": "1",
    "ASN": "1",
    "BWN": "1",
    "ST": "1",
    "BRC": "1",
    "RTM": "1",
    "KOTA": "1",
    "MTJ": "1",
    "FZR": "1",
    "BTI": "2",
    "BSL": "6",
    "CSMT": "7",
    "JAT": "1",
    "LDH": "1",
    "PUNE": "1",
    "LTT": "1",
    "SMVB": "1",
    "DNR": "1",
    "PNBE": "1",
    "CDG": "1",
    "KLK": "1",
    "FDB": "1",
    "KTE": "1",
    "JBP": "1",
    "DHO": "1",
    "MRA": "1",
    "DBA": "1",
    "RKMP": "1",
    "SFG": "1",
    "MTC": "1",
    "ALD": "1",
    "MGS": "2",
    "GMO": "1",
    "KODR": "1",
    "BIR": "1",
    "VID": "1",
    "ETW": "1",
    "GHY": "1",
    "DBRG": "1",
    "PNP": "1",
    "KKDE": "1",
    "UMB": "1",
    "MMR": "1",
    "PCOI": "1",
    "STA": "1",
    "BZA": "1",
    "SDAH": "1",
}

TRAIN_SPECIFIC_PLATFORMS: Dict[str, str] = {
    "12418_NDLS": "14",
    "12418_PRYJ": "1",
    "12418_CNB": "3",
    "12418_ALJN": "2",
    "12418_FTP": "1",
    "12418_GZB": "1",
    "22436_NDLS": "16",
    "22436_BSB": "1",
    "22436_PRYJ": "6",
    "22436_CNB": "1",
    "12004_NDLS": "2",
    "12004_LJN": "2",
    "12004_CNB": "1",
    "12004_ALJN": "2",
    "12004_GZB": "1",
    "12301_NDLS": "1",
    "12301_HWH": "9",
    "12301_PRYJ": "4",
    "12301_CNB": "1",
    "12302_NDLS": "9",
    "12302_HWH": "9",
    "12302_PRYJ": "1",
    "12302_CNB": "1",
    "12002_NDLS": "1",
    "12002_RKMP": "1",
    "12002_AGC": "1",
    "12002_JHS": "1",
    "12001_NDLS": "1",
    "12001_BPL": "1",
    "12001_AGC": "1",
    "12001_JHS": "1",
    "12951_MMCT": "1",
    "12951_NDLS": "1",
    "12952_MMCT": "1",
    "12952_NDLS": "1",
    "12138_FZR": "1",
    "12138_BTI": "2",
    "12138_NDLS": "4",
    "12138_BSL": "6",
    "12138_CSMT": "7",
}

def get_station_platform(train_id: str, station_code: str, raw_platform: Optional[str] = None) -> Optional[str]:
    """Dynamically resolve canonical platform assignment for a train stop without fake numbers."""
    if raw_platform is not None and str(raw_platform).strip():
        cleaned = str(raw_platform).strip()
        if cleaned.lower() not in ["null", "undefined", "none", "—", "-", "nan"]:
            if cleaned.upper().startswith("PF-"):
                return cleaned[3:].strip()
            if cleaned.upper().startswith("PF"):
                return cleaned[2:].strip()
            if cleaned.upper().startswith("PLATFORM"):
                return cleaned.replace("PLATFORM", "").replace("Platform", "").strip()
            return cleaned

    key = f"{train_id}_{station_code.upper()}" if train_id and station_code else ""
    if key in TRAIN_SPECIFIC_PLATFORMS:
        return TRAIN_SPECIFIC_PLATFORMS[key]

    return KNOWN_STATION_PLATFORMS.get(station_code.upper(), None) if station_code else None

DIVISIONS_REGISTRY = {
    "pryj": {
        "id": "pryj",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "name": "Prayagraj Division",
        "code": "PRYJ",
        "headquarters": "Prayagraj",
    },
    "dli": {
        "id": "dli",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "name": "Delhi Division",
        "code": "DLI",
        "headquarters": "New Delhi",
    },
    "lko": {
        "id": "lko",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "name": "Lucknow Division",
        "code": "LKO",
        "headquarters": "Lucknow",
    },
    "umb": {
        "id": "umb",
        "zone_id": "nr",
        "zone_name": "Northern Railway",
        "name": "Ambala Division",
        "code": "UMB",
        "headquarters": "Ambala",
    },
    "agc": {
        "id": "agc",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "name": "Agra Division",
        "code": "AGC",
        "headquarters": "Agra",
    },
    "jhs": {
        "id": "jhs",
        "zone_id": "ncr",
        "zone_name": "North Central Railway",
        "name": "Jhansi Division",
        "code": "JHS",
        "headquarters": "Jhansi",
    },
    "dnr": {
        "id": "dnr",
        "zone_id": "ecr",
        "zone_name": "East Central Railway",
        "name": "Danapur Division",
        "code": "DNR",
        "headquarters": "Danapur / Patna",
    },
    "bb": {
        "id": "bb",
        "zone_id": "cr",
        "zone_name": "Central Railway",
        "name": "Mumbai Division",
        "code": "BB",
        "headquarters": "Mumbai CSMT",
    },
    "bct": {
        "id": "bct",
        "zone_id": "wr",
        "zone_name": "Western Railway",
        "name": "Mumbai Central Division",
        "code": "BCT",
        "headquarters": "Mumbai Central",
    },
    "hwh": {
        "id": "hwh",
        "zone_id": "er",
        "zone_name": "Eastern Railway",
        "name": "Howrah Division",
        "code": "HWH",
        "headquarters": "Howrah / Kolkata",
    },
}


ZONE_CORRIDORS = {
    "ncr": [
        {
            "corridor_id": "NCR-COR-01",
            "zone_id": "ncr",
            "zone_name": "North Central Railway",
            "division_id": "pryj",
            "division_name": "Prayagraj Division",
            "name": "NCR Ghaziabad — Kanpur — Prayagraj Main Trunk",
            "section": "Ghaziabad (GZB) — Aligarh (ALJN) — Kanpur (CNB) — Prayagraj (PRYJ)",
            "length_km": 634,
            "congestion_level": "MODERATE",
            "track_type": "Quadruple Electric Track (130-160 km/h)",
            "speed_limit_kmph": 130,
            "train_ids": ["12418", "22436", "12301", "12276", "14164", "12560"],
        },
        {
            "corridor_id": "NCR-COR-02",
            "zone_id": "ncr",
            "zone_name": "North Central Railway",
            "division_id": "agc",
            "division_name": "Agra Division",
            "name": "NCR Palwal — Mathura — Agra Cantt Trunk",
            "section": "Palwal (PWL) — Mathura (MTJ) — Agra Cantt (AGC)",
            "length_km": 198,
            "congestion_level": "HIGH",
            "track_type": "Triple/Quadruple Automatic Block (130-160 km/h)",
            "speed_limit_kmph": 120,
            "train_ids": ["12050", "12190", "11808", "12156", "12280"],
        },
        {
            "corridor_id": "NCR-COR-03",
            "zone_id": "ncr",
            "zone_name": "North Central Railway",
            "division_id": "jhs",
            "division_name": "Jhansi Division",
            "name": "NCR Gwalior — Dabra — Jhansi Route",
            "section": "Gwalior (GWL) — Dabra (DBA) — Jhansi Jn (JHS)",
            "length_km": 97,
            "congestion_level": "LOW",
            "track_type": "Double High-Speed Electric Line",
            "speed_limit_kmph": 120,
            "train_ids": ["12628", "12616", "12724", "12138", "11078"],
        },
    ],
    "nr": [
        {
            "corridor_id": "NR-COR-01",
            "zone_id": "nr",
            "zone_name": "Northern Railway",
            "division_id": "dli",
            "division_name": "Delhi Division",
            "name": "NR Delhi — Panipat — Ambala — Kalka Trunk",
            "section": "New Delhi (NDLS) — Panipat (PNP) — Ambala Cantt (UMB) — Kalka (KLK)",
            "length_km": 303,
            "congestion_level": "HIGH",
            "track_type": "Double High-Speed Track (130 km/h)",
            "speed_limit_kmph": 130,
            "train_ids": ["12011", "12424"],
        },
        {
            "corridor_id": "NR-COR-02",
            "zone_id": "nr",
            "zone_name": "Northern Railway",
            "division_id": "dli",
            "division_name": "Delhi Division",
            "name": "NR Nizamuddin — Faridabad — Palwal Section",
            "section": "Hazrat Nizamuddin (NZM) — Faridabad (FDB) — Palwal (PWL)",
            "length_km": 60,
            "congestion_level": "MODERATE",
            "track_type": "Triple/Quadruple Electric Track",
            "speed_limit_kmph": 110,
            "train_ids": ["12049", "12433"],
        },
    ],
    "er": [
        {
            "corridor_id": "ER-COR-01",
            "zone_id": "er",
            "zone_name": "Eastern Railway",
            "division_id": "hwh",
            "division_name": "Howrah Division",
            "name": "ER Howrah — Barddhaman — Asansol Mainline",
            "section": "Howrah Jn (HWH) — Barddhaman (BWN) — Asansol (ASN)",
            "length_km": 207,
            "congestion_level": "HIGH",
            "track_type": "Quadruple Electric Track",
            "speed_limit_kmph": 130,
            "train_ids": ["12301", "12302", "12259", "12260"],
        },
    ],
    "wr": [
        {
            "corridor_id": "WR-COR-01",
            "zone_id": "wr",
            "zone_name": "Western Railway",
            "division_id": "bct",
            "division_name": "Mumbai Central Division",
            "name": "WR Mumbai Central — Surat — Vadodara Trunk",
            "section": "Mumbai Central (MMCT) — Surat (ST) — Vadodara (BRC)",
            "length_km": 392,
            "congestion_level": "MODERATE",
            "track_type": "Quadruple Electric Line (130-160 km/h)",
            "speed_limit_kmph": 130,
            "train_ids": ["12951", "12952"],
        },
    ],
    "cr": [
        {
            "corridor_id": "CR-COR-01",
            "zone_id": "cr",
            "zone_name": "Central Railway",
            "division_id": "bb",
            "division_name": "Mumbai Division",
            "name": "CR Mumbai CSMT — Kalyan — Igatpuri — Bhusawal Route",
            "section": "Mumbai CSMT (CSMT) — Kalyan (KYN) — Bhusawal (BSL)",
            "length_km": 444,
            "congestion_level": "HIGH",
            "track_type": "Multiple Electric Line",
            "speed_limit_kmph": 110,
            "train_ids": ["12138"],
        },
    ],
    "ecr": [
        {
            "corridor_id": "ECR-COR-01",
            "zone_id": "ecr",
            "zone_name": "East Central Railway",
            "division_id": "dnr",
            "division_name": "Danapur Division",
            "name": "ECR Pt Deen Dayal Upadhyaya — Danapur — Patna Line",
            "section": "Pt Deen Dayal Upadhyaya (DDU) — Buxar (BXR) — Danapur (DNR) — Patna (PNBE)",
            "length_km": 212,
            "congestion_level": "MODERATE",
            "track_type": "Double Electric Trunk Track",
            "speed_limit_kmph": 120,
            "train_ids": ["12309"],
        },
    ],
}


def normalize_station_input(station_str: str):
    """Parse a station query string into (code, name) lowercased.
    Handles formats: 'New Delhi (NDLS)', 'NDLS', 'New Delhi', 'sealdah (sdah)'.
    """
    if not station_str:
        return (None, "")
    s = station_str.strip()
    match = re.search(r'\(([^)]+)\)$', s)
    if match:
        code = match.group(1).strip().lower()
        name = s[:match.start()].strip().lower()
        return (code, name)
    clean = s.lower()
    return (clean if 2 <= len(clean) <= 5 else None, clean)


class TrainService:
    """Service for train information, schedules, and routes."""

    def __init__(self):
        self._trains: Dict[str, Dict] = {}
        self._schedules: Dict[str, List[Dict]] = {}
        self._stations: Dict[str, Dict] = {}
        self._section_stats: Dict[str, List[Dict]] = {}
        self._initialized = False

    @property
    def is_initialized(self) -> bool:
        return self._initialized

    def load_data(self, data_dir: str = "data/processed"):
        """Load processed train, schedule, and station data."""
        data_path = Path(data_dir)

        # Load trains
        trains_file = data_path / "trains.json"
        if trains_file.exists():
            with open(trains_file, "r", encoding="utf-8") as f:
                trains_list = json.load(f)
            for t in trains_list:
                self._trains[t["train_id"]] = t
            logger.info(f"Loaded {len(self._trains)} trains")

        # Load schedules
        schedules_file = data_path / "schedules.json"
        if schedules_file.exists():
            with open(schedules_file, "r", encoding="utf-8") as f:
                self._schedules = json.load(f)
            logger.info(f"Loaded schedules for {len(self._schedules)} trains")

        # Load stations
        stations_file = data_path / "stations.json"
        if stations_file.exists():
            with open(stations_file, "r", encoding="utf-8") as f:
                stations_list = json.load(f)
            for s in stations_list:
                self._stations[s["station_code"]] = s
            logger.info(f"Loaded {len(self._stations)} stations")

        # Load section stats
        stats_file = data_path / "section_stats.json"
        if stats_file.exists():
            with open(stats_file, "r", encoding="utf-8") as f:
                self._section_stats = json.load(f)
            logger.info(f"Loaded section stats for {len(self._section_stats)} trains")

        self._initialized = len(self._trains) > 0
        if not self._initialized:
            logger.warning("No train data loaded — generating realistic Indian Railways sample data")
            self._generate_sample_data()

    def _generate_sample_data(self):
        """Generate realistic sample train/schedule data mapped to Zone & Division hierarchy."""
        sample_trains = [
            # ── Prayagraj Division (NCR) ── (6 Trains)
            {"train_id": "12418", "train_number": "12418", "train_name": "Prayagraj Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Prayagraj Jn", "destination_station_code": "PRYJ",
             "total_distance_km": 634, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},
            {"train_id": "22436", "train_number": "22436", "train_name": "Vande Bharat Express", "train_type": "Vande Bharat",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Varanasi Jn", "destination_station_code": "BSB",
             "total_distance_km": 757, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},
            {"train_id": "12301", "train_number": "12301", "train_name": "Howrah Rajdhani Express", "train_type": "Rajdhani",
             "source_station": "Howrah Jn", "source_station_code": "HWH",
             "destination_station": "New Delhi", "destination_station_code": "NDLS",
             "total_distance_km": 1447, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},
            {"train_id": "12276", "train_number": "12276", "train_name": "Prayagraj Humsafar Express", "train_type": "Humsafar",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Prayagraj Jn", "destination_station_code": "PRYJ",
             "total_distance_km": 634, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},
            {"train_id": "14164", "train_number": "14164", "train_name": "Sangam Express", "train_type": "Express",
             "source_station": "Meerut City", "source_station_code": "MTC",
             "destination_station": "Subedarganj", "destination_station_code": "SFG",
             "total_distance_km": 636, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},
            {"train_id": "12560", "train_number": "12560", "train_name": "Shiv Ganga Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Banaras", "destination_station_code": "BSBS",
             "total_distance_km": 758, "zone": "NCR", "zone_id": "ncr", "division_id": "pryj"},

            # ── Delhi Division (NR) ──
            {"train_id": "12002", "train_number": "12002", "train_name": "Bhopal Shatabdi Express", "train_type": "Shatabdi",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Rani Kamlapati", "destination_station_code": "RKMP",
             "total_distance_km": 707, "zone": "NR", "zone_id": "nr", "division_id": "dli"},
            {"train_id": "12424", "train_number": "12424", "train_name": "Dibrugarh Rajdhani Express", "train_type": "Rajdhani",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Dibrugarh", "destination_station_code": "DBRG",
             "total_distance_km": 2434, "zone": "NR", "zone_id": "nr", "division_id": "dli"},

            # ── Lucknow Division (NR) ──
            {"train_id": "12004", "train_number": "12004", "train_name": "Lucknow Shatabdi Express", "train_type": "Shatabdi",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Lucknow Jn", "destination_station_code": "LJN",
             "total_distance_km": 511, "zone": "NR", "zone_id": "nr", "division_id": "lko"},
            {"train_id": "12433", "train_number": "12433", "train_name": "Chennai Rajdhani Express", "train_type": "Rajdhani",
             "source_station": "Hazrat Nizamuddin", "source_station_code": "NZM",
             "destination_station": "Chennai Central", "destination_station_code": "MAS",
             "total_distance_km": 2175, "zone": "NR", "zone_id": "nr", "division_id": "lko"},

            # ── Ambala Division (NR) ──
            {"train_id": "12011", "train_number": "12011", "train_name": "Kalka Shatabdi Express", "train_type": "Shatabdi",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Kalka", "destination_station_code": "KLK",
             "total_distance_km": 303, "zone": "NR", "zone_id": "nr", "division_id": "umb"},
            {"train_id": "12049", "train_number": "12049", "train_name": "Gatimaan Express", "train_type": "Gatimaan",
             "source_station": "Hazrat Nizamuddin", "source_station_code": "NZM",
             "destination_station": "Agra Cantt", "destination_station_code": "AGC",
             "total_distance_km": 188, "zone": "NR", "zone_id": "nr", "division_id": "umb"},

            # ── Agra Division (NCR) ── (5 Trains, Locked)
            {"train_id": "12050", "train_number": "12050", "train_name": "Gatimaan Express (Return)", "train_type": "Gatimaan",
             "source_station": "Agra Cantt", "source_station_code": "AGC",
             "destination_station": "Hazrat Nizamuddin", "destination_station_code": "NZM",
             "total_distance_km": 188, "zone": "NCR", "zone_id": "ncr", "division_id": "agc"},
            {"train_id": "12190", "train_number": "12190", "train_name": "Mahakaushal Express", "train_type": "Superfast",
             "source_station": "Hazrat Nizamuddin", "source_station_code": "NZM",
             "destination_station": "Jabalpur", "destination_station_code": "JBP",
             "total_distance_km": 972, "zone": "NCR", "zone_id": "ncr", "division_id": "agc"},
            {"train_id": "11808", "train_number": "11808", "train_name": "Agra Cantt - Jhansi Express", "train_type": "Express",
             "source_station": "Agra Cantt", "source_station_code": "AGC",
             "destination_station": "Jhansi Jn", "destination_station_code": "JHS",
             "total_distance_km": 216, "zone": "NCR", "zone_id": "ncr", "division_id": "agc"},
            {"train_id": "12156", "train_number": "12156", "train_name": "Shaan-e-Bhopal Express", "train_type": "Superfast",
             "source_station": "Hazrat Nizamuddin", "source_station_code": "NZM",
             "destination_station": "Rani Kamlapati", "destination_station_code": "RKMP",
             "total_distance_km": 702, "zone": "NCR", "zone_id": "ncr", "division_id": "agc"},
            {"train_id": "12280", "train_number": "12280", "train_name": "Taj Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Jhansi Jn", "destination_station_code": "JHS",
             "total_distance_km": 411, "zone": "NCR", "zone_id": "ncr", "division_id": "agc"},

            # ── Jhansi Division (NCR) ── (5 Trains, Locked)
            {"train_id": "12628", "train_number": "12628", "train_name": "Karnataka Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "KSR Bengaluru", "destination_station_code": "SBC",
             "total_distance_km": 2409, "zone": "NCR", "zone_id": "ncr", "division_id": "jhs"},
            {"train_id": "12616", "train_number": "12616", "train_name": "Grand Trunk Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Chennai Central", "destination_station_code": "MAS",
             "total_distance_km": 2182, "zone": "NCR", "zone_id": "ncr", "division_id": "jhs"},
            {"train_id": "12724", "train_number": "12724", "train_name": "Telangana Express", "train_type": "Superfast",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Hyderabad", "destination_station_code": "HYB",
             "total_distance_km": 1675, "zone": "NCR", "zone_id": "ncr", "division_id": "jhs"},
            {"train_id": "12138", "train_number": "12138", "train_name": "Punjab Mail", "train_type": "Superfast",
             "source_station": "Firozpur Cantt", "source_station_code": "FZR",
             "destination_station": "Mumbai CSMT", "destination_station_code": "CSMT",
             "total_distance_km": 1930, "zone": "NCR", "zone_id": "ncr", "division_id": "jhs"},
            {"train_id": "11078", "train_number": "11078", "train_name": "Jhelum Express", "train_type": "Express",
             "source_station": "Jammu Tawi", "source_station_code": "JAT",
             "destination_station": "Pune Jn", "destination_station_code": "PUNE",
             "total_distance_km": 2177, "zone": "NCR", "zone_id": "ncr", "division_id": "jhs"},

            # ── Danapur Division (ECR) ── (5 Trains, Locked)
            {"train_id": "12309", "train_number": "12309", "train_name": "Patna Rajdhani Express", "train_type": "Rajdhani",
             "source_station": "Rajendra Nagar", "source_station_code": "RJPB",
             "destination_station": "New Delhi", "destination_station_code": "NDLS",
             "total_distance_km": 1001, "zone": "ECR", "zone_id": "ecr", "division_id": "dnr"},
            {"train_id": "12393", "train_number": "12393", "train_name": "Sampoorna Kranti Express", "train_type": "Superfast",
             "source_station": "Rajendra Nagar", "source_station_code": "RJPB",
             "destination_station": "New Delhi", "destination_station_code": "NDLS",
             "total_distance_km": 1001, "zone": "ECR", "zone_id": "ecr", "division_id": "dnr"},
            {"train_id": "13201", "train_number": "13201", "train_name": "Patna - Mumbai LTT Express", "train_type": "Express",
             "source_station": "Patna Jn", "source_station_code": "PNBE",
             "destination_station": "Mumbai LTT", "destination_station_code": "LTT",
             "total_distance_km": 1694, "zone": "ECR", "zone_id": "ecr", "division_id": "dnr"},
            {"train_id": "12296", "train_number": "12296", "train_name": "Sanghamitra Express", "train_type": "Superfast",
             "source_station": "Danapur", "source_station_code": "DNR",
             "destination_station": "SMVT Bengaluru", "destination_station_code": "SMVB",
             "total_distance_km": 2698, "zone": "ECR", "zone_id": "ecr", "division_id": "dnr"},
            {"train_id": "12142", "train_number": "12142", "train_name": "Pataliputra - Mumbai LTT Superfast", "train_type": "Superfast",
             "source_station": "Pataliputra Jn", "source_station_code": "PPTA",
             "destination_station": "Mumbai LTT", "destination_station_code": "LTT",
             "total_distance_km": 1686, "zone": "ECR", "zone_id": "ecr", "division_id": "dnr"},

            # ── Mumbai Central Division (WR) ── (4 Trains)
            {"train_id": "12951", "train_number": "12951", "train_name": "Mumbai Rajdhani Express", "train_type": "Rajdhani",
             "source_station": "Mumbai Central", "source_station_code": "MMCT",
             "destination_station": "New Delhi", "destination_station_code": "NDLS",
             "total_distance_km": 1386, "zone": "WR", "zone_id": "wr", "division_id": "bct"},
            {"train_id": "12952", "train_number": "12952", "train_name": "Mumbai Rajdhani (Down)", "train_type": "Rajdhani",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Mumbai Central", "destination_station_code": "MMCT",
             "total_distance_km": 1386, "zone": "WR", "zone_id": "wr", "division_id": "bct"},
            {"train_id": "12953", "train_number": "12953", "train_name": "August Kranti Rajdhani", "train_type": "Rajdhani",
             "source_station": "Mumbai Central", "source_station_code": "MMCT",
             "destination_station": "Hazrat Nizamuddin", "destination_station_code": "NZM",
             "total_distance_km": 1377, "zone": "WR", "zone_id": "wr", "division_id": "bct"},
            {"train_id": "12954", "train_number": "12954", "train_name": "August Kranti Rajdhani (Down)", "train_type": "Rajdhani",
             "source_station": "Hazrat Nizamuddin", "source_station_code": "NZM",
             "destination_station": "Mumbai Central", "destination_station_code": "MMCT",
             "total_distance_km": 1377, "zone": "WR", "zone_id": "wr", "division_id": "bct"},

            # ── Howrah Division (ER) ── (3 Trains)
            {"train_id": "12302", "train_number": "12302", "train_name": "Howrah Rajdhani (Down)", "train_type": "Rajdhani",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Howrah Jn", "destination_station_code": "HWH",
             "total_distance_km": 1447, "zone": "ER", "zone_id": "er", "division_id": "hwh"},
            {"train_id": "12259", "train_number": "12259", "train_name": "Sealdah Duronto Express", "train_type": "Duronto",
             "source_station": "Sealdah", "source_station_code": "SDAH",
             "destination_station": "New Delhi", "destination_station_code": "NDLS",
             "total_distance_km": 1450, "zone": "ER", "zone_id": "er", "division_id": "hwh"},
            {"train_id": "12260", "train_number": "12260", "train_name": "New Delhi - Howrah Duronto", "train_type": "Duronto",
             "source_station": "New Delhi", "source_station_code": "NDLS",
             "destination_station": "Howrah Jn", "destination_station_code": "HWH",
             "total_distance_km": 1450, "zone": "ER", "zone_id": "er", "division_id": "hwh"},
        ]

        # Sample schedules with realistic Indian station data
        sample_schedules = {
            "12301": [
                {"station_code": "HWH", "station_name": "Howrah Jn", "sequence_number": 1,
                 "scheduled_arrival": "00:00", "scheduled_departure": "17:05", "day": 1,
                 "distance_from_source": 0, "halt_minutes": 0, "latitude": 22.5839, "longitude": 88.3428},
                {"station_code": "BWN", "station_name": "Barddhaman Jn", "sequence_number": 2,
                 "scheduled_arrival": "18:32", "scheduled_departure": "18:34", "day": 1,
                 "distance_from_source": 107, "halt_minutes": 2, "latitude": 23.2333, "longitude": 87.8667},
                {"station_code": "ASN", "station_name": "Asansol Jn", "sequence_number": 3,
                 "scheduled_arrival": "19:35", "scheduled_departure": "19:40", "day": 1,
                 "distance_from_source": 207, "halt_minutes": 5, "latitude": 23.6889, "longitude": 86.9661},
                {"station_code": "DHN", "station_name": "Dhanbad Jn", "sequence_number": 4,
                 "scheduled_arrival": "20:25", "scheduled_departure": "20:30", "day": 1,
                 "distance_from_source": 254, "halt_minutes": 5, "latitude": 23.7957, "longitude": 86.4304},
                {"station_code": "GMO", "station_name": "Gomoh Jn", "sequence_number": 5,
                 "scheduled_arrival": "20:58", "scheduled_departure": "21:00", "day": 1,
                 "distance_from_source": 289, "halt_minutes": 2, "latitude": 23.8719, "longitude": 86.1514},
                {"station_code": "KODR", "station_name": "Koderma", "sequence_number": 6,
                 "scheduled_arrival": "22:15", "scheduled_departure": "22:17", "day": 1,
                 "distance_from_source": 389, "halt_minutes": 2, "latitude": 24.4700, "longitude": 85.5900},
                {"station_code": "GYA", "station_name": "Gaya Jn", "sequence_number": 7,
                 "scheduled_arrival": "23:15", "scheduled_departure": "23:20", "day": 1,
                 "distance_from_source": 477, "halt_minutes": 5, "latitude": 24.7914, "longitude": 84.9994},
                {"station_code": "MGS", "station_name": "Mughal Sarai Jn", "sequence_number": 8,
                 "scheduled_arrival": "01:00", "scheduled_departure": "01:10", "day": 2,
                 "distance_from_source": 607, "halt_minutes": 10, "latitude": 25.2831, "longitude": 83.1186},
                {"station_code": "ALD", "station_name": "Prayagraj Jn", "sequence_number": 9,
                 "scheduled_arrival": "02:30", "scheduled_departure": "02:35", "day": 2,
                 "distance_from_source": 735, "halt_minutes": 5, "latitude": 25.4358, "longitude": 81.8463},
                {"station_code": "CNB", "station_name": "Kanpur Central", "sequence_number": 10,
                 "scheduled_arrival": "04:45", "scheduled_departure": "04:50", "day": 2,
                 "distance_from_source": 929, "halt_minutes": 5, "latitude": 26.4499, "longitude": 80.3467},
                {"station_code": "NDLS", "station_name": "New Delhi", "sequence_number": 11,
                 "scheduled_arrival": "09:55", "scheduled_departure": "09:55", "day": 2,
                 "distance_from_source": 1447, "halt_minutes": 0, "latitude": 28.6139, "longitude": 77.2090},
            ],
            "12951": [
                {"station_code": "MMCT", "station_name": "Mumbai Central", "sequence_number": 1,
                 "scheduled_arrival": "00:00", "scheduled_departure": "17:40", "day": 1,
                 "distance_from_source": 0, "halt_minutes": 0, "latitude": 18.9710, "longitude": 72.8194},
                {"station_code": "BRC", "station_name": "Vadodara Jn", "sequence_number": 2,
                 "scheduled_arrival": "21:55", "scheduled_departure": "22:00", "day": 1,
                 "distance_from_source": 392, "halt_minutes": 5, "latitude": 22.3098, "longitude": 73.1812},
                {"station_code": "RTM", "station_name": "Ratlam Jn", "sequence_number": 3,
                 "scheduled_arrival": "01:10", "scheduled_departure": "01:15", "day": 2,
                 "distance_from_source": 628, "halt_minutes": 5, "latitude": 23.3263, "longitude": 75.0367},
                {"station_code": "KOTA", "station_name": "Kota Jn", "sequence_number": 4,
                 "scheduled_arrival": "04:15", "scheduled_departure": "04:20", "day": 2,
                 "distance_from_source": 862, "halt_minutes": 5, "latitude": 25.1711, "longitude": 75.8472},
                {"station_code": "SWM", "station_name": "Sawai Madhopur", "sequence_number": 5,
                 "scheduled_arrival": "05:45", "scheduled_departure": "05:50", "day": 2,
                 "distance_from_source": 983, "halt_minutes": 5, "latitude": 26.0224, "longitude": 76.3419},
                {"station_code": "MTJ", "station_name": "Mathura Jn", "sequence_number": 6,
                 "scheduled_arrival": "07:28", "scheduled_departure": "07:30", "day": 2,
                 "distance_from_source": 1174, "halt_minutes": 2, "latitude": 27.4924, "longitude": 77.6737},
                {"station_code": "NDLS", "station_name": "New Delhi", "sequence_number": 7,
                 "scheduled_arrival": "08:35", "scheduled_departure": "08:35", "day": 2,
                 "distance_from_source": 1384, "halt_minutes": 0, "latitude": 28.6139, "longitude": 77.2090},
            ],
            "12001": [
                {"station_code": "NDLS", "station_name": "New Delhi", "sequence_number": 1,
                 "scheduled_arrival": "00:00", "scheduled_departure": "06:00", "day": 1,
                 "distance_from_source": 0, "halt_minutes": 0, "latitude": 28.6139, "longitude": 77.2090},
                {"station_code": "GZB", "station_name": "Ghaziabad", "sequence_number": 2,
                 "scheduled_arrival": "06:20", "scheduled_departure": "06:22", "day": 1,
                 "distance_from_source": 24, "halt_minutes": 2, "latitude": 28.6692, "longitude": 77.4538},
                {"station_code": "AGC", "station_name": "Agra Cantt", "sequence_number": 3,
                 "scheduled_arrival": "07:55", "scheduled_departure": "08:00", "day": 1,
                 "distance_from_source": 195, "halt_minutes": 5, "latitude": 27.1571, "longitude": 77.9956},
                {"station_code": "GWL", "station_name": "Gwalior", "sequence_number": 4,
                 "scheduled_arrival": "09:00", "scheduled_departure": "09:03", "day": 1,
                 "distance_from_source": 312, "halt_minutes": 3, "latitude": 26.2183, "longitude": 78.1828},
                {"station_code": "JHS", "station_name": "Jhansi Jn", "sequence_number": 5,
                 "scheduled_arrival": "10:10", "scheduled_departure": "10:15", "day": 1,
                 "distance_from_source": 408, "halt_minutes": 5, "latitude": 25.4433, "longitude": 78.5681},
                {"station_code": "BIR", "station_name": "Bina Jn", "sequence_number": 6,
                 "scheduled_arrival": "11:35", "scheduled_departure": "11:37", "day": 1,
                 "distance_from_source": 528, "halt_minutes": 2, "latitude": 24.1782, "longitude": 78.1328},
                {"station_code": "VID", "station_name": "Vidisha", "sequence_number": 7,
                 "scheduled_arrival": "12:25", "scheduled_departure": "12:27", "day": 1,
                 "distance_from_source": 614, "halt_minutes": 2, "latitude": 23.5251, "longitude": 77.8081},
                {"station_code": "BPL", "station_name": "Bhopal Jn", "sequence_number": 8,
                 "scheduled_arrival": "13:30", "scheduled_departure": "13:30", "day": 1,
                 "distance_from_source": 704, "halt_minutes": 0, "latitude": 23.2599, "longitude": 77.4126},
            ],
            "12049": [
                {"station_code": "NDLS", "station_name": "New Delhi", "sequence_number": 1,
                 "scheduled_arrival": "00:00", "scheduled_departure": "08:10", "day": 1,
                 "distance_from_source": 0, "halt_minutes": 0, "latitude": 28.6139, "longitude": 77.2090},
                {"station_code": "MTJ", "station_name": "Mathura Jn", "sequence_number": 2,
                 "scheduled_arrival": "09:30", "scheduled_departure": "09:32", "day": 1,
                 "distance_from_source": 141, "halt_minutes": 2, "latitude": 27.4924, "longitude": 77.6737},
                {"station_code": "AGC", "station_name": "Agra Cantt", "sequence_number": 3,
                 "scheduled_arrival": "09:50", "scheduled_departure": "09:50", "day": 1,
                 "distance_from_source": 195, "halt_minutes": 0, "latitude": 27.1571, "longitude": 77.9956},
            ],
        }

        def _make_rev_schedule(base_sched, start_hour=16, start_min=30):
            total_d = base_sched[-1].get("distance_from_source", 1400)
            rev = []
            for i, s in enumerate(reversed(base_sched)):
                d = max(0, total_d - s.get("distance_from_source", 0))
                travel_min = int(round((d / 80.0) * 60)) if d > 0 else 0
                total_arr_min = start_hour * 60 + start_min + travel_min
                arr_h = int((total_arr_min // 60) % 24)
                arr_m = int(total_arr_min % 60)
                halt = 0 if (i == 0 or i == len(base_sched) - 1) else 2
                total_dep_min = total_arr_min + halt
                dep_h = int((total_dep_min // 60) % 24)
                dep_m = int(total_dep_min % 60)
                rev.append({
                    "station_code": s["station_code"],
                    "station_name": s["station_name"],
                    "sequence_number": i + 1,
                    "scheduled_arrival": f"{arr_h:02d}:{arr_m:02d}" if i > 0 else "00:00",
                    "scheduled_departure": f"{dep_h:02d}:{dep_m:02d}",
                    "day": 1 + int(total_arr_min // 1440),
                    "distance_from_source": d,
                    "halt_minutes": halt,
                    "latitude": s.get("latitude"),
                    "longitude": s.get("longitude"),
                })
            return rev

        # Generate schedules for remaining trains with generic station data
        generic_routes = {
            "12302": ("NDLS", "HWH", _make_rev_schedule(sample_schedules["12301"], 16, 50)),
            "12952": ("NDLS", "MMCT", _make_rev_schedule(sample_schedules["12951"], 16, 25)),
            "12002": ("BPL", "NDLS", _make_rev_schedule(sample_schedules["12001"], 14, 40)),
        }

        for tid, (src, dst, sched) in generic_routes.items():
            sample_schedules[tid] = sched

        # Generate simple schedules for remaining trains
        for train in sample_trains:
            tid = train["train_id"]
            if tid not in sample_schedules:
                # Generate a basic 5-station route
                sample_schedules[tid] = self._generate_basic_schedule(train)

        # Enrich all stops with canonical platform assignment
        for tid, sched in sample_schedules.items():
            for s in sched:
                if not s.get("platform"):
                    s["platform"] = get_station_platform(tid, s.get("station_code", ""))

        for t in sample_trains:
            self._trains[t["train_id"]] = t

        self._schedules = sample_schedules

        # Generate station data from schedules
        for tid, sched in self._schedules.items():
            for s in sched:
                code = s.get("station_code", "")
                if code and code not in self._stations:
                    self._stations[code] = {
                        "station_code": code,
                        "station_name": s.get("station_name", code),
                        "latitude": s.get("latitude"),
                        "longitude": s.get("longitude"),
                        "zone": None,
                        "state": None,
                    }

        # Generate section stats
        for tid, sched in self._schedules.items():
            stats = []
            for i in range(len(sched) - 1):
                s1 = sched[i]
                s2 = sched[i + 1]
                dist = (s2.get("distance_from_source", 0) - s1.get("distance_from_source", 0))
                if dist <= 0:
                    dist = 50

                # Estimate travel time from arrival/departure times
                travel_min = dist / 1.2  # roughly 72 km/h average
                stats.append({
                    "section_id": f"{s1['station_code']}_{s2['station_code']}",
                    "source_station_code": s1["station_code"],
                    "destination_station_code": s2["station_code"],
                    "distance_km": dist,
                    "mean_travel_time_min": round(travel_min, 1),
                    "median_travel_time_min": round(travel_min * 0.98, 1),
                    "travel_time_std": round(travel_min * 0.15, 1),
                    "avg_speed_kmph": round(dist / (travel_min / 60) if travel_min > 0 else 60, 1),
                    "sample_count": 100,
                    "scheduled_travel_time_min": round(travel_min, 1),
                })
            self._section_stats[tid] = stats

        self._initialized = True
        logger.info(f"Generated sample data: {len(self._trains)} trains, {len(self._stations)} stations")

    def _generate_basic_schedule(self, train: Dict) -> List[Dict]:
        """Generate a basic 5-station schedule for a train."""
        # Use known stations along common routes
        routes_by_destination = {
            "SBC": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 195),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 408),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 704),
                ("NGP", "Nagpur Jn", 21.1458, 79.0882, 1093),
                ("SBC", "KSR Bengaluru", 12.9716, 77.5946, 2444),
            ],
            "HYB": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 195),
                ("GWL", "Gwalior", 26.2183, 78.1828, 312),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 704),
                ("NGP", "Nagpur Jn", 21.1458, 79.0882, 1093),
                ("HYB", "Hyderabad", 17.3850, 78.4867, 1660),
            ],
            "MAS": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 195),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 408),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 704),
                ("NGP", "Nagpur Jn", 21.1458, 79.0882, 1093),
                ("BZA", "Vijayawada Jn", 16.5062, 80.6480, 1745),
                ("MAS", "Chennai Central", 13.0827, 80.2707, 2175),
            ],
            "PRYJ": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("ALJN", "Aligarh Jn", 27.8974, 78.0880, 131),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("FTP", "Fatehpur", 25.9286, 80.8128, 517),
                ("PRYJ", "Prayagraj Jn", 25.4358, 81.8463, 634),
            ],
            "BSB": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("PRYJ", "Prayagraj Jn", 25.4358, 81.8463, 634),
                ("MZP", "Mirzapur", 25.1337, 82.5644, 723),
                ("BSB", "Varanasi Jn", 25.3176, 82.9739, 757),
            ],
            "NDLS": [
                ("MMCT", "Mumbai Central", 18.9710, 72.8194, 0),
                ("ST", "Surat", 21.1702, 72.8311, 263),
                ("BRC", "Vadodara Jn", 22.3098, 73.1812, 392),
                ("RTM", "Ratlam Jn", 23.3263, 75.0367, 628),
                ("KOTA", "Kota Jn", 25.1711, 75.8472, 862),
                ("MTJ", "Mathura Jn", 27.4924, 77.6737, 1248),
                ("NDLS", "New Delhi", 28.6139, 77.2090, 1386),
            ] if train.get("source_station_code") == "MMCT" else (
                [
                    ("SDAH", "Sealdah", 22.5697, 88.3697, 0),
                    ("ASN", "Asansol Jn", 23.6889, 86.9661, 213),
                    ("DHN", "Dhanbad Jn", 23.7957, 86.4304, 260),
                    ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 666),
                    ("CNB", "Kanpur Central", 26.4499, 80.3467, 1016),
                    ("NDLS", "New Delhi", 28.6139, 77.2090, 1456),
                ] if train.get("source_station_code") == "SDAH" else (
                    [
                        ("HWH", "Howrah Jn", 22.5839, 88.3428, 0),
                        ("ASN", "Asansol Jn", 23.6889, 86.9661, 207),
                        ("DHN", "Dhanbad Jn", 23.7957, 86.4304, 254),
                        ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 660),
                        ("CNB", "Kanpur Central", 26.4499, 80.3467, 1010),
                        ("NDLS", "New Delhi", 28.6139, 77.2090, 1450),
                    ] if train.get("source_station_code") == "HWH" else [
                        (train.get("source_station_code", "PRYJ"), train.get("source_station", "Origin"), 25.4358, 81.8463, 0),
                        ("PRYJ", "Prayagraj Jn", 25.4358, 81.8463, 120),
                        ("CNB", "Kanpur Central", 26.4499, 80.3467, 314),
                        ("ALJN", "Aligarh Jn", 27.8974, 78.0880, 623),
                        ("NDLS", "New Delhi", 28.6139, 77.2090, 754),
                    ]
                )
            ),
            "MMCT": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("MTJ", "Mathura Jn", 27.4924, 77.6737, 141),
                ("KOTA", "Kota Jn", 25.1711, 75.8472, 465),
                ("RTM", "Ratlam Jn", 23.3263, 75.0367, 732),
                ("BRC", "Vadodara Jn", 22.3098, 73.1812, 994),
                ("ST", "Surat", 21.1702, 72.8311, 1123),
                ("MMCT", "Mumbai Central", 18.9710, 72.8194, 1386),
            ],
            "HWH": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("PRYJ", "Prayagraj Jn", 25.4358, 81.8463, 634),
                ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 787),
                ("GYA", "Gaya Jn", 24.7914, 84.9994, 992),
                ("DHN", "Dhanbad Jn", 23.7957, 86.4304, 1198),
                ("ASN", "Asansol Jn", 23.6889, 86.9661, 1240),
                ("HWH", "Howrah Jn", 22.5839, 88.3428, 1447),
            ],
            "LJN": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("GZB", "Ghaziabad", 28.6692, 77.4538, 24),
                ("ALJN", "Aligarh Jn", 27.8974, 78.0880, 131),
                ("ETW", "Etawah Jn", 26.7769, 79.0238, 301),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("LJN", "Lucknow Jn", 26.8467, 80.9462, 511),
            ],
            "DBRG": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 788),
                ("PNBE", "Patna Jn", 25.6093, 85.1376, 1000),
                ("GHY", "Guwahati", 26.1445, 91.7362, 1874),
                ("DBRG", "Dibrugarh", 27.4728, 94.9120, 2434),
            ],
            "KLK": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("PNP", "Panipat Jn", 29.3909, 76.9635, 89),
                ("KKDE", "Kurukshetra Jn", 29.9695, 76.8783, 157),
                ("UMB", "Ambala Cantt", 30.3341, 76.8406, 198),
                ("CDG", "Chandigarh", 30.7333, 76.7794, 266),
                ("KLK", "Kalka", 30.8358, 76.9363, 303),
            ],
            "AGC": [
                ("NZM", "Hazrat Nizamuddin", 28.5889, 77.2534, 0),
                ("FDB", "Faridabad", 28.4089, 77.3178, 30),
                ("MTJ", "Mathura Jn", 27.4924, 77.6737, 134),
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 188),
            ],
            "NZM": [
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 0),
                ("MTJ", "Mathura Jn", 27.4924, 77.6737, 54),
                ("FDB", "Faridabad", 28.4089, 77.3178, 158),
                ("NZM", "Hazrat Nizamuddin", 28.5889, 77.2534, 188),
            ],
            "JBP": [
                ("NZM", "Hazrat Nizamuddin", 28.5889, 77.2534, 0),
                ("MTJ", "Mathura Jn", 27.4924, 77.6737, 134),
                ("GWL", "Gwalior", 26.2183, 78.1828, 306),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 403),
                ("KTE", "Katni Jn", 23.8343, 80.3990, 881),
                ("JBP", "Jabalpur", 23.1815, 79.9864, 972),
            ],
            "JHS": [
                (train.get("source_station_code", "AGC"), train.get("source_station", "Origin"), 27.1571, 77.9956, 0),
                ("DHO", "Dholpur Jn", 26.6974, 77.8964, 53),
                ("MRA", "Morena", 26.4950, 77.9942, 80),
                ("GWL", "Gwalior", 26.2183, 78.1828, 119),
                ("DBA", "Dabra", 25.8887, 78.3328, 162),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 216),
            ],
            "RKMP": [
                ("NZM", "Hazrat Nizamuddin", 28.5889, 77.2534, 0),
                ("AGC", "Agra Cantt", 27.1571, 77.9956, 188),
                ("GWL", "Gwalior", 26.2183, 78.1828, 306),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 403),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 696),
                ("RKMP", "Rani Kamlapati", 23.2167, 77.4333, 702),
            ],
            "CSMT": [
                ("FZR", "Firozpur Cantt", 30.9237, 74.6139, 0),
                ("BTI", "Bathinda Jn", 30.2110, 74.9455, 88),
                ("NDLS", "New Delhi", 28.6139, 77.2090, 386),
                ("JHS", "Jhansi Jn", 25.4433, 78.5681, 796),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 1089),
                ("BSL", "Bhusawal Jn", 21.0455, 75.7885, 1488),
                ("CSMT", "Mumbai CSMT", 18.9400, 72.8353, 1930),
            ],
            "PUNE": [
                ("JAT", "Jammu Tawi", 32.7060, 74.8795, 0),
                ("LDH", "Ludhiana Jn", 30.9010, 75.8573, 264),
                ("NDLS", "New Delhi", 28.6139, 77.2090, 577),
                ("GWL", "Gwalior", 26.2183, 78.1828, 889),
                ("BPL", "Bhopal Jn", 23.2599, 77.4126, 1280),
                ("MMR", "Manmad Jn", 20.2529, 74.4371, 1850),
                ("PUNE", "Pune Jn", 18.5289, 73.8744, 2177),
            ],
            "LTT": [
                (train.get("source_station_code", "PNBE"), train.get("source_station", "Patna"), 25.6093, 85.1376, 0),
                ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 212),
                ("PCOI", "Prayagraj Chheoki", 25.3789, 81.8689, 365),
                ("STA", "Satna Jn", 24.5708, 80.8322, 532),
                ("JBP", "Jabalpur", 23.1815, 79.9864, 721),
                ("BSL", "Bhusawal Jn", 21.0455, 75.7885, 1269),
                ("LTT", "Mumbai LTT", 19.0699, 72.8911, 1694),
            ],
            "SMVB": [
                ("DNR", "Danapur", 25.6264, 85.0447, 0),
                ("DDU", "Pt Deen Dayal Upadhyaya", 25.2831, 83.1186, 202),
                ("PCOI", "Prayagraj Chheoki", 25.3789, 81.8689, 355),
                ("JBP", "Jabalpur", 23.1815, 79.9864, 711),
                ("NGP", "Nagpur Jn", 21.1458, 79.0882, 1254),
                ("BZA", "Vijayawada Jn", 16.5062, 80.6480, 1909),
                ("SMVB", "SMVT Bengaluru", 13.0035, 77.6537, 2698),
            ],
            "SFG": [
                ("NDLS", "New Delhi", 28.6139, 77.2090, 0),
                ("ALJN", "Aligarh Jn", 27.8974, 78.0880, 131),
                ("CNB", "Kanpur Central", 26.4499, 80.3467, 440),
                ("FTP", "Fatehpur", 25.9286, 80.8128, 517),
                ("SFG", "Subedarganj", 25.4417, 81.7972, 630),
            ],
        }

        dest_code = train.get("destination_station_code", "")
        route = routes_by_destination.get(dest_code, [
            (train["source_station_code"], train["source_station"], 28.6, 77.2, 0),
            ("ALJN", "Aligarh Jn", 27.8974, 78.0880, train.get("total_distance_km", 500) * 0.25),
            ("CNB", "Kanpur Central", 26.4499, 80.3467, train.get("total_distance_km", 500) * 0.5),
            ("FTP", "Fatehpur", 25.9286, 80.8128, train.get("total_distance_km", 500) * 0.75),
            (train["destination_station_code"], train["destination_station"], 21.0, 79.0, train.get("total_distance_km", 500)),
        ])

        schedule = []
        tid_int = 0
        try:
            tid_int = int(''.join(filter(str.isdigit, str(train.get("train_id", "0")))) or 0)
        except Exception:
            tid_int = 0

        # Spread departure times evenly through the day: morning, afternoon, evening, night
        stagger_slots = [
            (5, 15), (6, 0), (6, 45), (7, 30), (8, 15), (9, 10),
            (10, 20), (11, 40), (12, 15), (13, 30), (14, 10), (15, 25),
            (16, 5), (16, 40), (17, 20), (18, 5), (18, 50), (19, 30),
            (20, 15), (21, 10), (21, 45), (22, 30), (23, 15)
        ]
        base_hour, base_min = stagger_slots[tid_int % len(stagger_slots)]

        for i, (code, name, lat, lon, dist) in enumerate(route):
            travel_min = int(round((dist / 80.0) * 60)) if dist > 0 else 0
            total_arr_min = base_hour * 60 + base_min + travel_min
            arr_hour = int((total_arr_min // 60) % 24)
            arr_min = int(total_arr_min % 60)

            # 2 to 5 min halt at intermediate stations
            halt = 0 if (i == 0 or i == len(route) - 1) else (5 if dist > 500 else 2)
            total_dep_min = total_arr_min + halt
            dep_hour = int((total_dep_min // 60) % 24)
            dep_min = int(total_dep_min % 60)
            day = 1 + int(total_arr_min // 1440)

            schedule.append({
                "station_code": code,
                "station_name": name,
                "platform": get_station_platform(str(train.get("train_id", "")), code),
                "sequence_number": i + 1,
                "scheduled_arrival": f"{arr_hour:02d}:{arr_min:02d}" if i > 0 else "00:00",
                "scheduled_departure": f"{dep_hour:02d}:{dep_min:02d}",
                "day": day,
                "distance_from_source": dist,
                "halt_minutes": halt,
                "latitude": lat,
                "longitude": lon,
            })

        return schedule

    def get_train(self, train_id: str) -> Optional[Dict]:
        return self._trains.get(train_id)

    def get_all_trains(self) -> List[Dict]:
        return list(self._trains.values())

    def get_schedule(self, train_id: str) -> List[Dict]:
        return self._schedules.get(train_id, [])

    def get_station(self, station_code: str) -> Optional[Dict]:
        return self._stations.get(station_code)

    def get_all_stations(self) -> List[Dict]:
        return list(self._stations.values())

    def get_section_stats(self, train_id: str) -> List[Dict]:
        return self._section_stats.get(train_id, [])

    def search_trains(self, query: str) -> List[Dict]:
        """Search trains by ID or name."""
        query_lower = query.lower().strip()
        results = []
        for t in self._trains.values():
            if (query_lower in t["train_id"].lower() or
                query_lower in t.get("train_name", "").lower() or
                query_lower in t.get("source_station", "").lower() or
                query_lower in t.get("source_station_code", "").lower() or
                query_lower in t.get("destination_station", "").lower() or
                query_lower in t.get("destination_station_code", "").lower()):
                results.append(t)
        return results[:30]



    def search_trains_between(self, source: str, destination: str) -> List[Dict]:
        """Search trains operating between source and destination stations in correct direction."""
        src_code, src_name = normalize_station_input(source)
        dst_code, dst_name = normalize_station_input(destination)
        if not (src_code or src_name) or not (dst_code or dst_name):
            return []

        # Validate source and destination are different
        if (src_code and dst_code and src_code == dst_code) or (src_name and dst_name and src_name == dst_name):
            return []

        def matches_station(code_q, name_q, target_code, target_name) -> bool:
            tc = (target_code or "").lower()
            tn = (target_name or "").lower()
            if code_q and (code_q == tc or code_q in tn):
                return True
            if name_q and (name_q == tn or name_q in tn or tn in name_q):
                return True
            return False

        results = []
        for t in self._trains.values():
            sched = self.get_schedule(t["train_id"])
            src_match_idx = -1
            dst_match_idx = -1

            # Check stops in strict sequence order
            for idx, stop in enumerate(sched):
                stn_code = stop.get("station_code") or ""
                stn_name = stop.get("station_name") or ""
                if src_match_idx == -1:
                    if matches_station(src_code, src_name, stn_code, stn_name):
                        src_match_idx = idx
                elif dst_match_idx == -1:
                    if matches_station(dst_code, dst_name, stn_code, stn_name):
                        dst_match_idx = idx
                        break

            # If not found in stops, also check train origin and destination directly
            origin_code = t.get("source_station_code") or ""
            origin_name = t.get("source_station") or ""
            dest_code = t.get("destination_station_code") or ""
            dest_name = t.get("destination_station") or ""

            origin_matches = matches_station(src_code, src_name, origin_code, origin_name)
            dest_matches = matches_station(dst_code, dst_name, dest_code, dest_name)

            if src_match_idx == -1 and origin_matches and sched:
                src_match_idx = 0
            if dst_match_idx == -1 and dest_matches and sched:
                dst_match_idx = len(sched) - 1

            corridor_info = self.get_corridor_for_train(t["train_id"], t.get("zone_id", "ncr"))

            if src_match_idx != -1 and dst_match_idx != -1 and src_match_idx < dst_match_idx:
                src_stop = sched[src_match_idx]
                dst_stop = sched[dst_match_idx]
                dep_time = src_stop.get("scheduled_departure") or src_stop.get("scheduled_arrival") or "N/A"
                arr_time = dst_stop.get("scheduled_arrival") or dst_stop.get("scheduled_departure") or "N/A"
                dist = max(0, dst_stop.get("distance_from_source", 0) - src_stop.get("distance_from_source", 0))

                div_info = DIVISIONS_REGISTRY.get(t.get("division_id", ""), {})
                results.append({
                    **t,
                    "matched_source": src_stop.get("station_name"),
                    "matched_source_code": src_stop.get("station_code"),
                    "matched_destination": dst_stop.get("station_name"),
                    "matched_destination_code": dst_stop.get("station_code"),
                    "route_departure_time": dep_time,
                    "route_arrival_time": arr_time,
                    "route_distance_km": dist,
                    "running_days": t.get("running_days", "Daily (All 7 Days)"),
                    "responsible_zone": t.get("zone", "NCR"),
                    "responsible_zone_id": t.get("zone_id", "ncr"),
                    "responsible_division_id": t.get("division_id", "pryj"),
                    "responsible_division": div_info.get("name", "Zonal Authority"),
                    "responsible_corridor": corridor_info.get("name") if corridor_info else "NCR-CDR Delhi — Howrah Main Trunk Corridor",
                    "responsible_corridor_id": corridor_info.get("corridor_id") if corridor_info else "NCR-CDR",
                })
            elif origin_matches and dest_matches:
                div_info = DIVISIONS_REGISTRY.get(t.get("division_id", ""), {})
                results.append({
                    **t,
                    "matched_source": t.get("source_station"),
                    "matched_source_code": t.get("source_station_code"),
                    "matched_destination": t.get("destination_station"),
                    "matched_destination_code": t.get("destination_station_code"),
                    "route_departure_time": sched[0].get("scheduled_departure") if sched else "N/A",
                    "route_arrival_time": sched[-1].get("scheduled_arrival") if sched else "N/A",
                    "route_distance_km": t.get("total_distance_km", 0),
                    "running_days": t.get("running_days", "Daily (All 7 Days)"),
                    "responsible_zone": t.get("zone", "NCR"),
                    "responsible_zone_id": t.get("zone_id", "ncr"),
                    "responsible_division_id": t.get("division_id", "pryj"),
                    "responsible_division": div_info.get("name", "Zonal Authority"),
                    "responsible_corridor": corridor_info.get("name") if corridor_info else "NCR-CDR Delhi — Howrah Main Trunk Corridor",
                    "responsible_corridor_id": corridor_info.get("corridor_id") if corridor_info else "NCR-CDR",
                })

        return results

    def get_corridors_by_zone(self, zone_id: Optional[str] = None) -> List[Dict]:
        """Get corridors for a specific zone, or all zones if zone_id is None."""
        if zone_id:
            zid = zone_id.lower()
            return ZONE_CORRIDORS.get(zid, [])
        all_c = []
        for c_list in ZONE_CORRIDORS.values():
            all_c.extend(c_list)
        return all_c

    def get_corridor_for_train(self, train_id: str, zone_id: Optional[str] = None) -> Optional[Dict]:
        """Get the corridor responsible for a train within a zone."""
        zid = (zone_id or "ncr").lower()
        corridors = ZONE_CORRIDORS.get(zid, [])
        for c in corridors:
            if train_id in c.get("train_ids", []):
                return c
        # Fallback to any corridor containing the train
        for c_list in ZONE_CORRIDORS.values():
            for c in c_list:
                if train_id in c.get("train_ids", []):
                    return c
        return None

    def get_zones(self) -> List[Dict]:
        """Get all zones with their summary metadata."""
        return list(ZONES_REGISTRY.values())

    def get_zone(self, zone_id: str) -> Optional[Dict]:
        """Get a single zone by ID."""
        return ZONES_REGISTRY.get(zone_id.lower())

    def get_divisions(self, zone_id: Optional[str] = None) -> List[Dict]:
        """Get all divisions or divisions filtered by zone."""
        if zone_id:
            return [d for d in DIVISIONS_REGISTRY.values() if d["zone_id"] == zone_id.lower()]
        return list(DIVISIONS_REGISTRY.values())

    def get_division(self, division_id: str) -> Optional[Dict]:
        """Get a single division by ID."""
        return DIVISIONS_REGISTRY.get(division_id.lower())

    def get_trains_by_division(self, division_id: str) -> List[Dict]:
        """Get all trains belonging to a division."""
        div_id = division_id.lower()
        return [t for t in self._trains.values() if t.get("division_id") == div_id]

    def get_trains_by_zone(self, zone_id: str) -> List[Dict]:
        """Get all trains belonging to a zone."""
        zid = zone_id.lower()
        return [t for t in self._trains.values() if t.get("zone_id") == zid]


# Global singleton instance
train_service = TrainService()


# Module-level convenience functions
def get_zones() -> List[Dict]:
    return train_service.get_zones()


def get_zone(zone_id: str) -> Optional[Dict]:
    return train_service.get_zone(zone_id)


def get_divisions(zone_id: Optional[str] = None) -> List[Dict]:
    return train_service.get_divisions(zone_id=zone_id)


def get_division(division_id: str) -> Optional[Dict]:
    return train_service.get_division(division_id)


def get_trains_by_division(division_id: str) -> List[Dict]:
    return train_service.get_trains_by_division(division_id)


def get_trains_by_zone(zone_id: str) -> List[Dict]:
    return train_service.get_trains_by_zone(zone_id)


def get_corridors_by_zone(zone_id: Optional[str] = None) -> List[Dict]:
    return train_service.get_corridors_by_zone(zone_id)


def get_corridor_for_train(train_id: str, zone_id: Optional[str] = None) -> Optional[Dict]:
    return train_service.get_corridor_for_train(train_id, zone_id)



def search_trains_between(source: str, destination: str) -> List[Dict]:
    return train_service.search_trains_between(source, destination)
