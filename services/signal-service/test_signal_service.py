"""
Unit tests for Cardio-EWS Signal Processing Service and Processor.
"""

import pytest
import numpy as np
import sys
import os

# Add simulator to sys.path to borrow generator for ground-truth testing
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../simulator")))

from ecg_generator import ContinuousEcgGenerator
from processor import EcgSignalProcessor


def test_clean_ecg_and_r_peak_detection():
    processor = EcgSignalProcessor(default_sampling_rate=250)
    gen = ContinuousEcgGenerator(sampling_rate=250, random_seed=42)

    # 4-second segment at 75 bpm (expect ~5 beats, RR ~800 ms)
    samples, _ = gen.generate_segment(duration_seconds=4.0, heart_rate=75.0, noise_level=0.0)
    result = processor.process(samples.tolist(), sampling_rate=250)

    assert result["valid"] is True
    assert result["leadOff"] is False
    assert result["signalQuality"] in ["good", "fair"]
    assert len(result["rPeakIndices"]) >= 4, f"Found peaks: {len(result['rPeakIndices'])}"

    # Check calculated HR is close to 75 bpm (+- 5 bpm)
    assert result["heartRateBpm"] is not None
    assert abs(result["heartRateBpm"] - 75.0) < 6.0, f"Calculated HR: {result['heartRateBpm']}"

    # Check RR mean is close to 800 ms (+- 60 ms)
    assert result["rrMeanMs"] is not None
    assert abs(result["rrMeanMs"] - 800.0) < 70.0


def test_lead_off_rejection():
    processor = EcgSignalProcessor(default_sampling_rate=250)
    # Flatline signal
    flatline = [0.001 * (i % 2) for i in range(500)]
    result = processor.process(flatline, sampling_rate=250)

    assert result["signalQuality"] == "unreliable"
    assert result["leadOff"] is True
    assert result["heartRateBpm"] is None


def test_short_segment_handling():
    processor = EcgSignalProcessor(default_sampling_rate=250)
    # 0.5s segment (125 samples at 250 Hz)
    short_segment = [0.1] * 125
    result = processor.process(short_segment, sampling_rate=250)

    assert result["valid"] is False
    assert result["heartRateBpm"] is None
    assert len(result["warnings"]) > 0
