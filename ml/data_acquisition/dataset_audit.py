"""RailPulse — Dataset Audit Module.

Inspects all downloaded datasets before training:
- file names, columns, data types, row counts
- missing values, duplicates, timestamp formats
- train/station/route identifiers
- arrival/departure/delay fields
- potential target leakage fields
"""

import os
import json
import logging
from pathlib import Path
from typing import Dict, List, Optional
import pandas as pd

logger = logging.getLogger(__name__)


def audit_all_datasets(dataset_paths: Dict[str, str], output_dir: str = "data") -> Dict:
    """Audit all downloaded datasets and generate a report.
    
    Args:
        dataset_paths: Dict mapping dataset name to local path
        output_dir: Where to save the audit report
        
    Returns:
        Complete audit report as a dict
    """
    report = {
        "datasets": {},
        "recommendations": [],
        "merge_strategy": {},
    }

    for name, path in dataset_paths.items():
        logger.info(f"\n{'='*60}")
        logger.info(f"Auditing: {name}")
        logger.info(f"Path: {path}")
        logger.info(f"{'='*60}")

        dataset_report = _audit_single_dataset(path)
        report["datasets"][name] = dataset_report

    # Generate recommendations
    report["recommendations"] = _generate_recommendations(report["datasets"])
    report["merge_strategy"] = _determine_merge_strategy(report["datasets"])

    # Save report
    os.makedirs(output_dir, exist_ok=True)
    report_path = os.path.join(output_dir, "audit_report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, default=str)
    logger.info(f"\nAudit report saved to: {report_path}")

    # Generate markdown report
    _generate_markdown_report(report, output_dir)

    return report


def _audit_single_dataset(path: str) -> Dict:
    """Audit a single dataset directory."""
    p = Path(path)
    if not p.exists():
        return {"error": f"Path does not exist: {path}"}

    files = list(p.rglob("*"))
    file_reports = {}

    for f in files:
        if not f.is_file():
            continue

        ext = f.suffix.lower()
        file_info = {
            "name": f.name,
            "size_bytes": f.stat().st_size,
            "size_mb": round(f.stat().st_size / (1024 * 1024), 2),
            "extension": ext,
        }

        if ext == ".csv":
            file_info.update(_audit_csv(f))
        elif ext == ".json":
            file_info.update(_audit_json(f))

        file_reports[f.name] = file_info
        logger.info(f"\n  File: {f.name} ({file_info['size_mb']} MB)")
        if "row_count" in file_info:
            logger.info(f"    Rows: {file_info['row_count']}")
        if "columns" in file_info:
            logger.info(f"    Columns: {len(file_info['columns'])}")
            for col in file_info["columns"][:10]:
                logger.info(f"      - {col['name']} ({col['dtype']}) | missing: {col['missing_count']}")
            if len(file_info["columns"]) > 10:
                logger.info(f"      ... and {len(file_info['columns']) - 10} more columns")

    return {"path": str(path), "files": file_reports}


def _audit_csv(filepath: Path) -> Dict:
    """Audit a CSV file."""
    try:
        df = pd.read_csv(filepath, nrows=0)
        columns_info = []
        
        # Read full file for statistics (sample if too large)
        try:
            df_full = pd.read_csv(filepath, low_memory=False)
        except Exception:
            df_full = pd.read_csv(filepath, nrows=100000, low_memory=False)

        for col in df_full.columns:
            col_info = {
                "name": col,
                "dtype": str(df_full[col].dtype),
                "missing_count": int(df_full[col].isnull().sum()),
                "missing_pct": round(df_full[col].isnull().sum() / len(df_full) * 100, 2),
                "unique_count": int(df_full[col].nunique()),
                "sample_values": [str(v) for v in df_full[col].dropna().head(3).tolist()],
            }

            # Detect potential field types
            col_lower = col.lower()
            if any(k in col_lower for k in ["time", "arrival", "departure", "date"]):
                col_info["potential_type"] = "TIMESTAMP"
            elif any(k in col_lower for k in ["delay", "late"]):
                col_info["potential_type"] = "DELAY_FIELD"
                col_info["leakage_risk"] = "CHECK - may contain future information"
            elif any(k in col_lower for k in ["train_id", "train_no", "train_number"]):
                col_info["potential_type"] = "TRAIN_IDENTIFIER"
            elif any(k in col_lower for k in ["station", "stn"]):
                col_info["potential_type"] = "STATION_IDENTIFIER"
            elif any(k in col_lower for k in ["distance", "km"]):
                col_info["potential_type"] = "DISTANCE"
            elif any(k in col_lower for k in ["speed"]):
                col_info["potential_type"] = "SPEED"

            columns_info.append(col_info)

        return {
            "format": "CSV",
            "row_count": len(df_full),
            "column_count": len(df_full.columns),
            "columns": columns_info,
            "duplicate_rows": int(df_full.duplicated().sum()),
            "memory_mb": round(df_full.memory_usage(deep=True).sum() / (1024 * 1024), 2),
        }
    except Exception as e:
        return {"format": "CSV", "error": str(e)}


def _audit_json(filepath: Path) -> Dict:
    """Audit a JSON file."""
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            data = json.load(f)

        if isinstance(data, list):
            row_count = len(data)
            if row_count > 0 and isinstance(data[0], dict):
                columns = [{"name": k, "dtype": type(v).__name__, "sample": str(v)[:50]}
                           for k, v in data[0].items()]
                return {
                    "format": "JSON_ARRAY",
                    "row_count": row_count,
                    "columns": columns,
                    "sample_record": data[0] if row_count > 0 else None,
                }
            return {"format": "JSON_ARRAY", "row_count": row_count}
        elif isinstance(data, dict):
            return {
                "format": "JSON_OBJECT",
                "top_level_keys": list(data.keys()),
                "key_count": len(data),
            }
        return {"format": "JSON", "type": type(data).__name__}
    except Exception as e:
        return {"format": "JSON", "error": str(e)}


def _generate_recommendations(datasets: Dict) -> List[str]:
    """Generate recommendations based on audit findings."""
    recommendations = []

    for name, ds in datasets.items():
        files = ds.get("files", {})
        for fname, finfo in files.items():
            if finfo.get("duplicate_rows", 0) > 0:
                recommendations.append(f"Remove {finfo['duplicate_rows']} duplicate rows from {fname}")
            
            for col in finfo.get("columns", []):
                if col.get("missing_pct", 0) > 50:
                    recommendations.append(
                        f"Column '{col['name']}' in {fname} has {col['missing_pct']}% missing values — consider dropping"
                    )
                if col.get("leakage_risk"):
                    recommendations.append(
                        f"⚠️ LEAKAGE RISK: Column '{col['name']}' in {fname} — {col['leakage_risk']}"
                    )

    return recommendations


def _determine_merge_strategy(datasets: Dict) -> Dict:
    """Determine how datasets should be used."""
    return {
        "train_delay_competition": {
            "purpose": "Historical delay patterns and ML training features",
            "key_files": ["ir_train.csv"],
            "provides": ["delay_features", "weather_risk", "route_features", "operational_features"],
        },
        "indian_railways_dataset": {
            "purpose": "Train metadata, station coordinates, and schedule data",
            "key_files": ["trains.json", "stations.json", "schedules.json"],
            "provides": ["train_info", "station_coordinates", "schedule_baseline"],
        },
        "indian_railways_latest": {
            "purpose": "Latest train schedules with distances",
            "key_files": ["train_info.csv", "train_schedule.csv"],
            "provides": ["schedule_details", "section_distances", "dwell_times"],
        },
    }


def _generate_markdown_report(report: Dict, output_dir: str):
    """Generate a markdown audit report."""
    lines = ["# RailPulse — Dataset Audit Report\n"]
    lines.append(f"Generated for Problem Statement PS 26028\n")

    for name, ds in report.get("datasets", {}).items():
        lines.append(f"\n## Dataset: {name}")
        lines.append(f"**Path:** `{ds.get('path', 'N/A')}`\n")

        for fname, finfo in ds.get("files", {}).items():
            lines.append(f"\n### {fname}")
            lines.append(f"- **Format:** {finfo.get('format', 'Unknown')}")
            lines.append(f"- **Size:** {finfo.get('size_mb', 0)} MB")
            if "row_count" in finfo:
                lines.append(f"- **Rows:** {finfo['row_count']:,}")
            if "column_count" in finfo:
                lines.append(f"- **Columns:** {finfo['column_count']}")
            if "duplicate_rows" in finfo:
                lines.append(f"- **Duplicate rows:** {finfo['duplicate_rows']:,}")

            cols = finfo.get("columns", [])
            if cols:
                lines.append(f"\n| Column | Type | Missing % | Potential Type |")
                lines.append(f"|--------|------|-----------|----------------|")
                for col in cols[:20]:
                    ptype = col.get("potential_type", "")
                    lines.append(f"| {col['name']} | {col.get('dtype', '')} | {col.get('missing_pct', 0)}% | {ptype} |")
                if len(cols) > 20:
                    lines.append(f"| ... | ... | ... | ({len(cols) - 20} more columns) |")

    if report.get("recommendations"):
        lines.append("\n## Recommendations")
        for r in report["recommendations"]:
            lines.append(f"- {r}")

    if report.get("merge_strategy"):
        lines.append("\n## Merge Strategy")
        for name, strategy in report["merge_strategy"].items():
            lines.append(f"\n### {name}")
            lines.append(f"- **Purpose:** {strategy.get('purpose', '')}")
            lines.append(f"- **Key Files:** {', '.join(strategy.get('key_files', []))}")
            lines.append(f"- **Provides:** {', '.join(strategy.get('provides', []))}")

    md_path = os.path.join(output_dir, "audit_report.md")
    with open(md_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    logger.info(f"Markdown report saved to: {md_path}")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    print("Run kaggle_download.py first, then pass the paths to this module.")
