"""
Unit tests for Cardio-EWS Simulator and Continuous ECG Generator.
"""

import pytest
import numpy as np
from ecg_generator import ContinuousEcgGenerator
from scenario_manager import ScenarioManager
from simulator import VirtualMedicalDevice


def test_ecg_sample_count():
    gen = ContinuousEcgGenerator(sampling_rate=250, random_seed=42)
    duration = 2.0
    samples, quality = gen.generate_segment(duration_seconds=duration, heart_rate=75)
    assert len(samples) == 500
    assert quality == "good"
    assert np.all(samples >= -3.0) and np.all(samples <= 3.0)


def test_phase_continuity_across_segments():
    gen = ContinuousEcgGenerator(sampling_rate=250, random_seed=42)
    s1, _ = gen.generate_segment(duration_seconds=2.0, heart_rate=75)
    s2, _ = gen.generate_segment(duration_seconds=2.0, heart_rate=75)

    # The step across the boundary should match the continuous signal trajectory
    # (i.e. difference between boundary step and adjacent internal step is near zero < 0.01 mV)
    step_inside = abs(s1[-1] - s1[-2])
    step_across = abs(s2[0] - s1[-1])
    diff = abs(step_across - step_inside)
    assert diff < 0.01, f"Trajectory jump at boundary: diff = {diff} mV (across: {step_across}, inside: {step_inside})"


def test_lead_off_simulation():
    gen = ContinuousEcgGenerator(sampling_rate=250, random_seed=42)
    samples, quality = gen.generate_segment(duration_seconds=1.0, heart_rate=75, lead_off=True)
    assert quality == "unreliable"
    assert np.std(samples) < 0.1, "Lead-off signal should be nearly flat"


def test_all_10_scenarios_ranges():
    baseline = {
        "baseline_hr": 75,
        "baseline_spo2": 98,
        "baseline_rr": 16,
        "baseline_sbp": 120,
        "baseline_dbp": 80,
        "baseline_temp": 36.8,
    }

    scenarios = [
        "SC01_NORMAL",
        "SC02_TACHYCARDIA",
        "SC03_BRADYCARDIA",
        "SC04_TACHYCARDIA_DESATURATION",
        "SC05_IRREGULAR_RHYTHM",
        "SC06_HYPOTENSION_TACHYPNEA",
        "SC07_POOR_ECG_QUALITY",
        "SC08_NETWORK_DISTURBANCE",
        "SC09_PROGRESSIVE_DETERIORATION",
        "SC10_RECOVERY",
    ]

    for sc in scenarios:
        vitals, noise, irregularity, lead_off, status = ScenarioManager.get_parameters_at_time(
            scenario_id=sc, elapsed_seconds=35.0, baseline=baseline
        )
        assert 30 <= vitals["heartRate"] <= 240, f"HR out of bounds in {sc}: {vitals['heartRate']}"
        assert 50 <= vitals["spO2"] <= 100, f"SpO2 out of bounds in {sc}: {vitals['spO2']}"
        assert 5 <= vitals["respiratoryRate"] <= 60, f"RR out of bounds in {sc}: {vitals['respiratoryRate']}"
        assert 40 <= vitals["systolicBp"] <= 250, f"SBP out of bounds in {sc}: {vitals['systolicBp']}"


def test_virtual_device_reconfigure_and_lifecycle():
    dev = VirtualMedicalDevice(
        device_id="DEV-ECG-001",
        subject_id="SIM-001",
        api_base_url="http://127.0.0.1:59999",
    )
    try:
        dev.start(scenario_id="SC01_NORMAL", config={"speed": 1.0, "noiseLevel": 0.0})
        assert dev.is_running is True
        assert dev.scenario_id == "SC01_NORMAL"

        # Reconfiguring while already running must switch scenario & config immediately
        dev.start(scenario_id="SC04_TACHYCARDIA_DESATURATION", config={"speed": 2.0, "noiseLevel": 0.15})
        assert dev.is_running is True
        assert dev.scenario_id == "SC04_TACHYCARDIA_DESATURATION"
        assert dev.speed == 2.0
        assert dev.noise_level == 0.15

        dev.pause()
        assert dev.is_paused is True
        dev.resume()
        assert dev.is_paused is False
    finally:
        dev.stop()
        assert dev.is_running is False
