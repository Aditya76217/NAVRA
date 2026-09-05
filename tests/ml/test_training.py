"""RailPulse — ML Pipeline & Metrics Tests."""

import os
import pytest
import pandas as pd
import numpy as np
from ml.training.train_pipeline import (
    _generate_synthetic_training_data,
    _evaluate_baseline,
    _train_xgboost,
    _train_lightgbm,
    TRAVEL_TIME_FEATURES,
)


def test_synthetic_data_generation():
    """Verify generated dataset contains all required feature columns and realistic distributions."""
    df = _generate_synthetic_training_data(n_samples=500)
    assert len(df) == 500
    for col in TRAVEL_TIME_FEATURES:
        assert col in df.columns, f"Missing feature: {col}"
    assert "actual_travel_time_min" in df.columns
    assert (df["actual_travel_time_min"] > 0).all()


def test_baseline_vs_ml_training():
    """Verify baseline evaluation and ML models (XGBoost/LightGBM) training produces metrics."""
    df = _generate_synthetic_training_data(n_samples=1000)
    train_df = df.iloc[:700]
    val_df = df.iloc[700:850]
    test_df = df.iloc[850:]

    # Baseline
    baseline = _evaluate_baseline(test_df)
    assert "mae_minutes" in baseline
    assert baseline["mae_minutes"] > 0

    # XGBoost
    xgb_model, xgb_metrics = _train_xgboost(
        train_df, val_df, test_df,
        features=TRAVEL_TIME_FEATURES,
        target="actual_travel_time_min",
        name="XGBoost Test",
    )
    assert xgb_metrics["mae_minutes"] >= 0
    assert xgb_metrics["within_5_min_pct"] >= 0

    # LightGBM
    lgb_model, lgb_metrics = _train_lightgbm(
        train_df, val_df, test_df,
        features=TRAVEL_TIME_FEATURES,
        target="actual_travel_time_min",
        name="LightGBM Test",
    )
    assert lgb_metrics["mae_minutes"] >= 0
    assert lgb_metrics["within_5_min_pct"] >= 0
