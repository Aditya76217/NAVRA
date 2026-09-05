"""RailPulse — KaggleHub Dataset Downloader.

Downloads the three required datasets using KaggleHub.
Never hardcodes Kaggle cache directories.
"""

import os
import logging
from pathlib import Path
from typing import Dict, List, Optional

logger = logging.getLogger(__name__)


def download_all_datasets(output_dir: str = "data/raw") -> Dict[str, str]:
    """Download all three datasets and return their local paths.
    
    Returns:
        Dict mapping dataset name to local directory path.
    """
    results = {}

    try:
        import kagglehub
    except ImportError:
        logger.error("kagglehub not installed. Run: pip install kagglehub")
        return results

    os.makedirs(output_dir, exist_ok=True)

    # Dataset 1: Indian Railways Predict Train Delay (Competition)
    logger.info("Downloading Dataset 1: indian-railways-predict-train-delay...")
    try:
        path1 = kagglehub.competition_download("indian-railways-predict-train-delay")
        results["train_delay_competition"] = str(path1)
        logger.info(f"  → Downloaded to: {path1}")
        _inspect_directory(path1)
    except Exception as e:
        logger.error(f"  ✗ Failed to download Dataset 1: {e}")

    # Dataset 2: Indian Railways Dataset (sripaadsrinivasan)
    logger.info("Downloading Dataset 2: sripaadsrinivasan/indian-railways-dataset...")
    try:
        path2 = kagglehub.dataset_download("sripaadsrinivasan/indian-railways-dataset")
        results["indian_railways_dataset"] = str(path2)
        logger.info(f"  → Downloaded to: {path2}")
        _inspect_directory(path2)
    except Exception as e:
        logger.error(f"  ✗ Failed to download Dataset 2: {e}")

    # Dataset 3: Indian Railways Latest (arihantjain09)
    logger.info("Downloading Dataset 3: arihantjain09/indian-railways-latest...")
    try:
        path3 = kagglehub.dataset_download("arihantjain09/indian-railways-latest")
        results["indian_railways_latest"] = str(path3)
        logger.info(f"  → Downloaded to: {path3}")
        _inspect_directory(path3)
    except Exception as e:
        logger.error(f"  ✗ Failed to download Dataset 3: {e}")

    logger.info(f"\nDownload summary: {len(results)}/3 datasets downloaded successfully")
    return results


def _inspect_directory(path: str):
    """Inspect and log the contents of a downloaded dataset directory."""
    p = Path(path)
    if not p.exists():
        logger.warning(f"  Path does not exist: {path}")
        return

    files = list(p.rglob("*"))
    file_list = []
    for f in files:
        if f.is_file():
            size_mb = f.stat().st_size / (1024 * 1024)
            ext = f.suffix.lower()
            file_list.append({
                "name": f.name,
                "path": str(f),
                "size_mb": round(size_mb, 2),
                "extension": ext,
            })
            logger.info(f"    {f.name} ({size_mb:.2f} MB) [{ext}]")

    csv_files = [f for f in file_list if f["extension"] == ".csv"]
    json_files = [f for f in file_list if f["extension"] == ".json"]
    logger.info(f"  Total: {len(file_list)} files, {len(csv_files)} CSV, {len(json_files)} JSON")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    print("=" * 60)
    print("  RAILPULSE — Dataset Downloader")
    print("=" * 60)
    paths = download_all_datasets()
    print("\nDataset paths:")
    for name, path in paths.items():
        print(f"  {name}: {path}")
