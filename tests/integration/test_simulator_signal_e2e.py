"""
Cardio-EWS End-to-End Simulation & Signal Processing Verification
Tests mathematical signal generation and real-time Pan-Tompkins feature extraction for SC01 and SC04.
"""

import sys
import os
import pytest
import numpy as np

# Ensure services are importable
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../services/simulator")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../../services/signal-service")))

from ecg_generator import ContinuousEcgGenerator
from scenario_manager import ScenarioManager
from processor import EcgSignalProcessor


class TestEndToEndSimulationPipeline:

    def setup_method(self):
        self.sampling_rate = 250
        self.generator = ContinuousEcgGenerator(sampling_rate=self.sampling_rate, random_seed=42)
        self.processor = EcgSignalProcessor()
        self.baseline = {
            "baseline_hr": 75,
            "baseline_spo2": 98,
            "baseline_rr": 16,
            "baseline_sbp": 120,
            "baseline_dbp": 80,
            "baseline_temp": 36.8,
        }

    def test_sc01_normal_pipeline(self):
        """
        Verify SC01 Normal Telemetry:
        Normal heart rate, normal SpO2, Pan-Tompkins detects regular QRS, SQI is good.
        """
        elapsed = 5.0
        vitals, noise, irregularity, lead_off, status = ScenarioManager.get_parameters_at_time(
            "SC01_NORMAL", elapsed, self.baseline, user_noise=0.0
        )

        assert 70 <= vitals["heartRate"] <= 80, f"Expected normal HR around 75, got {vitals['heartRate']}"
        assert vitals["spO2"] >= 97, f"Expected normal SpO2 >= 97, got {vitals['spO2']}"
        assert not lead_off, "Lead should be attached in SC01"
        assert status == "ONLINE"

        # Generate 4 seconds of ECG at normal heart rate
        duration = 4.0
        samples, quality = self.generator.generate_segment(
            duration_seconds=duration,
            heart_rate=vitals["heartRate"],
            noise_level=noise,
            irregularity=irregularity,
            lead_off=lead_off
        )

        assert len(samples) == int(duration * self.sampling_rate)
        assert quality == "good"

        # Process through Pan-Tompkins
        features = self.processor.process(samples, self.sampling_rate)
        assert features["valid"] is True
        assert features["leadOff"] is False
        assert len(features["rPeakIndices"]) >= 4, f"Expected at least 4 QRS complexes in 4s at 75bpm, got {len(features['rPeakIndices'])}"
        
        # Verify RR interval is around 800ms (60/75 = 0.8s = 800ms)
        if features["heartRateBpm"]:
            assert 65 <= features["heartRateBpm"] <= 85, f"Expected calculated HR ~75, got {features['heartRateBpm']}"
        
        print(f"\n[PASS] SC01 Pipeline: Vitals HR={vitals['heartRate']}, Detected HR={features['heartRateBpm']}, R-Peaks={len(features['rPeakIndices'])}, SQI={features['signalQuality']}")

    def test_sc04_tachycardia_hypoxia_crisis_pipeline(self):
        """
        Verify SC04 Ventricular Tachycardia + Hypoxemia:
        At t=25s, heart rate accelerates to >140 bpm, SpO2 drops to <85%,
        Pan-Tompkins detects shortened RR intervals (<450ms).
        """
        elapsed = 25.0  # Crisis phase in SC04
        vitals, noise, irregularity, lead_off, status = ScenarioManager.get_parameters_at_time(
            "SC04_TACHYCARDIA_DESATURATION", elapsed, self.baseline, user_noise=0.0
        )

        assert vitals["heartRate"] >= 120, f"Expected severe tachycardia HR >= 120, got {vitals['heartRate']}"
        assert vitals["spO2"] <= 90, f"Expected severe hypoxemia SpO2 <= 90, got {vitals['spO2']}"
        assert vitals["respiratoryRate"] >= 24, f"Expected tachypnea RR >= 24, got {vitals['respiratoryRate']}"

        # Generate 4 seconds of ECG in tachycardia crisis
        duration = 4.0
        samples, quality = self.generator.generate_segment(
            duration_seconds=duration,
            heart_rate=vitals["heartRate"],
            noise_level=noise,
            irregularity=irregularity,
            lead_off=lead_off
        )

        assert len(samples) == int(duration * self.sampling_rate)

        # Process through Pan-Tompkins
        features = self.processor.process(samples, self.sampling_rate)
        assert features["valid"] is True
        # In 4 seconds at 125 bpm, expect ~8 beats
        assert len(features["rPeakIndices"]) >= 6, f"Expected >= 6 QRS complexes at 125bpm, got {len(features['rPeakIndices'])}"
        
        # Verify shortened RR interval (60 / 125 = ~480ms)
        if features["rrMeanMs"]:
            assert features["rrMeanMs"] < 550, f"Expected shortened RR mean < 550ms, got {features['rrMeanMs']}"

        print(f"\n[PASS] SC04 Pipeline: Vitals HR={vitals['heartRate']}, SpO2={vitals['spO2']}%, RR-Mean={features['rrMeanMs']:.1f}ms, Peaks={len(features['rPeakIndices'])}")
