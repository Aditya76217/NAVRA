"""RailPulse — ML Training Pipeline.

Orchestrates the full ML training process:
1. Data loading / acquisition
2. Preprocessing & cleaning
3. Journey reconstruction
4. Section statistics
5. Feature engineering
6. Time-based train/validation/test split
7. Baseline model
8. XGBoost training
9. LightGBM training
10. Evaluation & comparison
11. Best model selection
12. Model saving
"""

import os
import json
import logging
import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from datetime import datetime
from typing import Dict, Tuple, Optional

from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
import xgboost as xgb
import lightgbm as lgb

logger = logging.getLogger(__name__)


# Feature columns used by all models
TRAVEL_TIME_FEATURES = [
    "distance_km", "historical_avg_travel_time_min", "historical_median_travel_time_min",
    "historical_travel_time_std", "current_speed", "current_delay_minutes",
    "hour_of_day", "day_of_week", "is_weekend",
    "signal_speed_factor", "signal_waiting_minutes", "congestion_score",
    "speed_restriction_active", "temperature_c", "rainfall_mm",
    "visibility_km", "is_extreme_weather", "train_type_encoded", "section_avg_speed",
]

DWELL_TIME_FEATURES = [
    "scheduled_halt_minutes", "historical_avg_dwell_min", "current_delay_minutes",
    "station_importance", "hour_of_day", "day_of_week", "is_weekend",
    "congestion_score", "signal_speed_factor", "temperature_c",
    "rainfall_mm", "train_type_encoded",
]

CONGESTION_FEATURES = [
    "congestion_score", "section_occupancy", "trains_ahead",
    "signal_speed_factor", "signal_waiting_minutes", "current_delay_minutes",
    "speed_restriction_active", "crossing_wait_minutes",
    "hour_of_day", "day_of_week", "is_weekend", "rainfall_mm", "visibility_km",
]


def run_training_pipeline(data_dir: str = "data", models_dir: str = "models"):
    """Run the full training pipeline."""
    logger.info("=" * 60)
    logger.info("  RAILPULSE — ML Training Pipeline")
    logger.info("=" * 60)

    os.makedirs(models_dir, exist_ok=True)
    os.makedirs(os.path.join(data_dir, "processed"), exist_ok=True)

    # Step 1: Load or generate training data
    logger.info("\n[1/7] Loading training data...")
    train_df, val_df, test_df = _load_or_generate_training_data(data_dir)
    logger.info(f"  Train: {len(train_df)} samples")
    logger.info(f"  Validation: {len(val_df)} samples")
    logger.info(f"  Test: {len(test_df)} samples")

    all_metrics = []

    # Step 2: Baseline model
    logger.info("\n[2/7] Evaluating baseline model...")
    baseline_metrics = _evaluate_baseline(test_df)
    all_metrics.append(baseline_metrics)
    _log_metrics("Baseline", baseline_metrics)

    # Step 3: Train Travel-Time XGBoost
    logger.info("\n[3/7] Training XGBoost travel-time model...")
    xgb_tt_model, xgb_tt_metrics = _train_xgboost(
        train_df, val_df, test_df,
        features=TRAVEL_TIME_FEATURES,
        target="actual_travel_time_min",
        name="XGBoost Travel-Time",
    )
    all_metrics.append(xgb_tt_metrics)
    _log_metrics("XGBoost Travel-Time", xgb_tt_metrics)

    # Step 4: Train Travel-Time LightGBM
    logger.info("\n[4/7] Training LightGBM travel-time model...")
    lgb_tt_model, lgb_tt_metrics = _train_lightgbm(
        train_df, val_df, test_df,
        features=TRAVEL_TIME_FEATURES,
        target="actual_travel_time_min",
        name="LightGBM Travel-Time",
    )
    all_metrics.append(lgb_tt_metrics)
    _log_metrics("LightGBM Travel-Time", lgb_tt_metrics)

    # Step 5: Train Dwell-Time model (best of XGB/LGB)
    logger.info("\n[5/7] Training dwell-time model...")
    dwell_model, dwell_metrics = _train_xgboost(
        train_df, val_df, test_df,
        features=DWELL_TIME_FEATURES,
        target="actual_dwell_time_min",
        name="XGBoost Dwell-Time",
    )
    all_metrics.append(dwell_metrics)
    _log_metrics("XGBoost Dwell-Time", dwell_metrics)

    # Step 6: Train Congestion model
    logger.info("\n[6/7] Training congestion model...")
    congestion_model, congestion_metrics = _train_lightgbm(
        train_df, val_df, test_df,
        features=CONGESTION_FEATURES,
        target="actual_congestion_delay_min",
        name="LightGBM Congestion",
    )
    all_metrics.append(congestion_metrics)
    _log_metrics("LightGBM Congestion", congestion_metrics)

    # Step 7: Select best models and save
    logger.info("\n[7/7] Selecting best models and saving...")

    # Select best travel-time model
    tt_models = [m for m in all_metrics if "Travel-Time" in m["model_name"]]
    best_tt = min(tt_models, key=lambda m: m["mae_minutes"]) if tt_models else None

    selected_model_name = "baseline"
    selection_reason = "Baseline is the only available model"

    if best_tt:
        selected_model_name = best_tt["model_name"]
        selection_reason = f"Selected {best_tt['model_name']} with MAE={best_tt['mae_minutes']:.2f} min"

        # Save travel-time model
        if "XGBoost" in best_tt["model_name"]:
            joblib.dump(xgb_tt_model, os.path.join(models_dir, "travel_time_model.joblib"))
        else:
            joblib.dump(lgb_tt_model, os.path.join(models_dir, "travel_time_model.joblib"))
        logger.info(f"  Saved travel-time model: {best_tt['model_name']}")

    # Save dwell-time model
    if dwell_model:
        joblib.dump(dwell_model, os.path.join(models_dir, "dwell_time_model.joblib"))
        logger.info("  Saved dwell-time model")

    # Save congestion model
    if congestion_model:
        joblib.dump(congestion_model, os.path.join(models_dir, "congestion_model.joblib"))
        logger.info("  Saved congestion model")

    # Save metrics
    metrics_output = {
        "models": all_metrics,
        "selected_model": selected_model_name,
        "selection_reason": selection_reason,
        "trained_at": datetime.utcnow().isoformat(),
    }
    with open(os.path.join(models_dir, "model_metrics.json"), "w") as f:
        json.dump(metrics_output, f, indent=2)
    logger.info(f"  Saved model metrics to {models_dir}/model_metrics.json")

    # Print summary
    logger.info("\n" + "=" * 60)
    logger.info("  TRAINING COMPLETE")
    logger.info("=" * 60)
    logger.info(f"  Selected model: {selected_model_name}")
    logger.info(f"  Reason: {selection_reason}")
    for m in all_metrics:
        logger.info(f"\n  {m['model_name']}:")
        logger.info(f"    MAE:  {m['mae_minutes']:.2f} min")
        logger.info(f"    RMSE: {m['rmse_minutes']:.2f} min")
        logger.info(f"    ±5 min:  {m['within_5_min_pct']:.1f}%")
        logger.info(f"    ±10 min: {m['within_10_min_pct']:.1f}%")
        logger.info(f"    ±15 min: {m['within_15_min_pct']:.1f}%")

    return metrics_output


def _load_or_generate_training_data(data_dir: str) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Load processed training data or generate synthetic data for the prototype."""
    processed_path = os.path.join(data_dir, "processed", "training_data.csv")

    if os.path.exists(processed_path):
        logger.info(f"  Loading from {processed_path}")
        df = pd.read_csv(processed_path)
    else:
        logger.info("  No processed data found — generating synthetic training data")
        logger.info("  (Run ml.data_acquisition.kaggle_download first for real data)")
        df = _generate_synthetic_training_data()
        os.makedirs(os.path.join(data_dir, "processed"), exist_ok=True)
        df.to_csv(processed_path, index=False)
        logger.info(f"  Saved synthetic training data to {processed_path}")

    # Time-based split (prevents leakage)
    n = len(df)
    train_end = int(n * 0.7)
    val_end = int(n * 0.85)

    train_df = df.iloc[:train_end].copy()
    val_df = df.iloc[train_end:val_end].copy()
    test_df = df.iloc[val_end:].copy()

    return train_df, val_df, test_df


def _generate_synthetic_training_data(n_samples: int = 50000) -> pd.DataFrame:
    """Generate synthetic training data that resembles real section-level records.
    
    The synthetic data encodes realistic relationships:
    - Travel time depends on distance, speed, congestion, weather
    - Dwell time depends on station importance, delay recovery
    - Congestion delay depends on traffic, signals
    """
    np.random.seed(42)

    data = {
        # Section features
        "distance_km": np.random.uniform(10, 200, n_samples),
        "historical_avg_travel_time_min": np.zeros(n_samples),
        "historical_median_travel_time_min": np.zeros(n_samples),
        "historical_travel_time_std": np.random.uniform(1, 15, n_samples),
        "section_avg_speed": np.random.uniform(40, 120, n_samples),

        # Current train state
        "current_speed": np.random.uniform(0, 160, n_samples),
        "current_delay_minutes": np.random.normal(10, 20, n_samples).clip(-10, 120),

        # Time features
        "hour_of_day": np.random.randint(0, 24, n_samples),
        "day_of_week": np.random.randint(0, 7, n_samples),
        "is_weekend": np.zeros(n_samples),

        # Signal features
        "signal_speed_factor": np.random.choice([1.0, 0.7, 0.5, 0.0], n_samples, p=[0.6, 0.2, 0.15, 0.05]),
        "signal_waiting_minutes": np.zeros(n_samples),

        # Congestion features
        "congestion_score": np.random.beta(2, 5, n_samples),
        "section_occupancy": np.random.beta(2, 5, n_samples),
        "trains_ahead": np.random.choice([0, 1, 2, 3, 4], n_samples, p=[0.5, 0.25, 0.15, 0.07, 0.03]),

        # Operational features
        "speed_restriction_active": np.random.choice([0.0, 1.0], n_samples, p=[0.85, 0.15]),
        "crossing_wait_minutes": np.zeros(n_samples),

        # Weather features
        "temperature_c": np.random.normal(30, 8, n_samples).clip(5, 50),
        "rainfall_mm": np.random.exponential(2, n_samples).clip(0, 100),
        "visibility_km": np.random.uniform(0.5, 15, n_samples),
        "is_extreme_weather": np.zeros(n_samples),

        # Train type
        "train_type_encoded": np.random.choice([0, 1, 2, 3], n_samples, p=[0.1, 0.4, 0.3, 0.2]),

        # Dwell features
        "scheduled_halt_minutes": np.random.choice([0, 1, 2, 3, 5, 10, 15], n_samples, p=[0.1, 0.1, 0.3, 0.15, 0.2, 0.1, 0.05]),
        "historical_avg_dwell_min": np.zeros(n_samples),
        "station_importance": np.random.choice([0, 1, 2], n_samples, p=[0.5, 0.35, 0.15]),
    }

    df = pd.DataFrame(data)

    # Derive features
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(float)
    df["signal_waiting_minutes"] = np.where(
        df["signal_speed_factor"] < 1.0,
        np.random.uniform(0, 10, n_samples) * (1 - df["signal_speed_factor"]),
        0
    )
    df["crossing_wait_minutes"] = np.where(
        df["speed_restriction_active"] > 0,
        np.random.uniform(0, 15, n_samples),
        0
    )
    df["is_extreme_weather"] = ((df["rainfall_mm"] > 50) | (df["visibility_km"] < 1)).astype(float)
    df["historical_avg_travel_time_min"] = df["distance_km"] / df["section_avg_speed"] * 60
    df["historical_median_travel_time_min"] = df["historical_avg_travel_time_min"] * 0.98
    df["historical_avg_dwell_min"] = df["scheduled_halt_minutes"] * 1.1 + 0.5

    # Generate realistic targets
    # Travel time: base from distance/speed + delay effects + weather/signal effects
    base_travel = df["distance_km"] / df["section_avg_speed"] * 60
    speed_factor = np.where(df["current_speed"] > 10, df["section_avg_speed"] / df["current_speed"].clip(10), 1.2)
    signal_effect = (1 - df["signal_speed_factor"]) * 5 + df["signal_waiting_minutes"]
    congestion_effect = df["congestion_score"] * 8 + df["trains_ahead"] * 2
    weather_effect = df["rainfall_mm"] * 0.05 + (10 - df["visibility_km"]).clip(0) * 0.3
    restriction_effect = df["speed_restriction_active"] * 3 + df["crossing_wait_minutes"]
    noise = np.random.normal(0, 2, n_samples)

    df["actual_travel_time_min"] = (
        base_travel * speed_factor * 0.7 + base_travel * 0.3
        + signal_effect + congestion_effect * 0.5
        + weather_effect + restriction_effect * 0.5
        + noise
    ).clip(1)

    # Dwell time target
    base_dwell = df["scheduled_halt_minutes"].clip(0.5)
    delay_effect = np.where(df["current_delay_minutes"] > 30, -0.5, 0.3)
    dwell_noise = np.random.normal(0, 0.5, n_samples)
    df["actual_dwell_time_min"] = (base_dwell + delay_effect + dwell_noise).clip(0.5)

    # Congestion delay target
    df["actual_congestion_delay_min"] = (
        df["congestion_score"] * 5
        + df["trains_ahead"] * 1.5
        + df["signal_waiting_minutes"] * 0.5
        + df["crossing_wait_minutes"] * 0.3
        + np.random.normal(0, 1, n_samples)
    ).clip(0)

    return df


def _evaluate_baseline(test_df: pd.DataFrame) -> Dict:
    """Evaluate baseline: Scheduled + Current Delay."""
    # Baseline predicts: historical_avg_travel_time + delay_propagation_factor
    predicted = test_df["historical_avg_travel_time_min"] + test_df["current_delay_minutes"] * 0.1
    actual = test_df["actual_travel_time_min"]

    return _compute_metrics(actual, predicted, "Baseline (Schedule + Current Delay)", "baseline", len(test_df))


def _train_xgboost(train_df, val_df, test_df, features, target, name) -> Tuple:
    """Train an XGBoost model."""
    # Prepare data
    X_train = train_df[features].fillna(0).values
    y_train = train_df[target].values
    X_val = val_df[features].fillna(0).values
    y_val = val_df[target].values
    X_test = test_df[features].fillna(0).values
    y_test = test_df[target].values

    model = xgb.XGBRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        n_jobs=-1,
    )

    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )

    predictions = model.predict(X_test)
    metrics = _compute_metrics(y_test, predictions, name, "xgboost", len(train_df), len(val_df))

    return model, metrics


def _train_lightgbm(train_df, val_df, test_df, features, target, name) -> Tuple:
    """Train a LightGBM model."""
    X_train = train_df[features].fillna(0).values
    y_train = train_df[target].values
    X_val = val_df[features].fillna(0).values
    y_val = val_df[target].values
    X_test = test_df[features].fillna(0).values
    y_test = test_df[target].values

    model = lgb.LGBMRegressor(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=42,
        n_jobs=-1,
        verbose=-1,
    )

    model.fit(
        X_train, y_train,
        eval_set=[(X_val, y_val)],
    )

    predictions = model.predict(X_test)
    metrics = _compute_metrics(y_test, predictions, name, "lightgbm", len(train_df), len(val_df))

    return model, metrics


def _compute_metrics(actual, predicted, model_name, model_type, train_samples=0, val_samples=0) -> Dict:
    """Compute evaluation metrics."""
    errors = np.abs(actual - predicted)

    mae = float(mean_absolute_error(actual, predicted))
    rmse = float(np.sqrt(mean_squared_error(actual, predicted)))
    within_5 = float((errors <= 5).mean() * 100)
    within_10 = float((errors <= 10).mean() * 100)
    within_15 = float((errors <= 15).mean() * 100)

    return {
        "model_name": model_name,
        "model_type": model_type,
        "mae_minutes": round(mae, 2),
        "rmse_minutes": round(rmse, 2),
        "within_5_min_pct": round(within_5, 1),
        "within_10_min_pct": round(within_10, 1),
        "within_15_min_pct": round(within_15, 1),
        "is_selected": False,
        "trained_at": datetime.utcnow().isoformat(),
        "training_samples": train_samples,
        "validation_samples": val_samples,
    }


def _log_metrics(name: str, metrics: Dict):
    """Log model metrics."""
    logger.info(f"  {name}:")
    logger.info(f"    MAE:  {metrics['mae_minutes']:.2f} min")
    logger.info(f"    RMSE: {metrics['rmse_minutes']:.2f} min")
    logger.info(f"    ±5 min:  {metrics['within_5_min_pct']:.1f}%")
    logger.info(f"    ±10 min: {metrics['within_10_min_pct']:.1f}%")
    logger.info(f"    ±15 min: {metrics['within_15_min_pct']:.1f}%")


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s")
    run_training_pipeline()
