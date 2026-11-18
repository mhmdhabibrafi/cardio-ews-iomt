"""
Cardio-EWS Research Experiment Validation Suite (Tahap 7)
Conducts reproducible synthetic clinical simulation experiments with fixed random seed (42).
Evaluates ground truth vs rule-based early warning detection across scenarios:
SC01 (Normal), SC02 (Tachycardia), SC04 (Tachycardia + Desaturation), and SC06 (Hypotension + Tachypnea).
Computes Confusion Matrix, Precision, Recall, F1-Score, and Detection Latency.
Outputs verified reproducible results to CSV.
"""

import sys
import os
import math
import csv
import json
from typing import Dict, Any, List, Tuple

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../services/simulator")))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../services/signal-service")))

from ecg_generator import ContinuousEcgGenerator
from scenario_manager import ScenarioManager
from processor import EcgSignalProcessor


def evaluate_clinical_rules(vitals: Dict[str, float]) -> Tuple[str, List[str]]:
    """
    Python deterministic mirror of CardioRuleEngine v1.0.0
    Returns (severity, triggered_rules)
    """
    triggered = []
    hr = vitals["heartRate"]
    spo2 = vitals["spO2"]
    sbp = vitals["systolicBp"]
    rr = vitals["respiratoryRate"]

    # Compound Rules
    if hr > 100 and spo2 < 92:
        triggered.append("RULE_COMPOUND_TACHY_DESAT (CRITICAL)")
    if sbp < 90 and rr > 24:
        triggered.append("RULE_COMPOUND_HYPOTENSION_TACHYPNEA (CRITICAL)")

    # Single Parameter Thresholds
    if hr >= 140 or hr <= 40:
        triggered.append("RULE_HR_CRITICAL")
    elif hr > 100 or hr < 50:
        triggered.append("RULE_HR_WARNING")

    if spo2 < 88:
        triggered.append("RULE_SPO2_CRITICAL")
    elif spo2 < 92:
        triggered.append("RULE_SPO2_WARNING")

    if sbp < 90 or sbp > 180:
        triggered.append("RULE_BP_CRITICAL")
    elif sbp < 100 or sbp > 160:
        triggered.append("RULE_BP_WARNING")

    if rr > 28 or rr < 8:
        triggered.append("RULE_RR_CRITICAL")
    elif rr > 24 or rr < 10:
        triggered.append("RULE_RR_WARNING")

    severity = "NORMAL"
    if any("CRITICAL" in r for r in triggered):
        severity = "CRITICAL"
    elif any("WARNING" in r for r in triggered):
        severity = "WARNING"

    return severity, triggered


def run_single_experiment(scenario_id: str, duration_seconds: int = 30, random_seed: int = 42) -> Dict[str, Any]:
    sampling_rate = 250
    generator = ContinuousEcgGenerator(sampling_rate=sampling_rate, random_seed=random_seed)
    processor = EcgSignalProcessor()

    baseline = {
        "baseline_hr": 75,
        "baseline_spo2": 98,
        "baseline_rr": 16,
        "baseline_sbp": 120,
        "baseline_dbp": 80,
        "baseline_temp": 36.8,
    }

    tp, fp, tn, fn = 0, 0, 0, 0
    first_ground_truth_onset = None
    first_detection_timestamp = None
    records = []

    for sec in range(duration_seconds):
        t = float(sec)
        vitals, noise, irregularity, lead_off, status = ScenarioManager.get_parameters_at_time(
            scenario_id, t, baseline, user_noise=0.0
        )

        # Ground Truth Determination based on mathematical physiology parameters
        is_ground_truth_abnormal = False
        if scenario_id == "SC01_NORMAL":
            is_ground_truth_abnormal = False
        elif scenario_id == "SC02_TACHYCARDIA":
            # True tachycardia when HR > 100
            is_ground_truth_abnormal = vitals["heartRate"] > 100.0
        elif scenario_id == "SC04_TACHYCARDIA_DESATURATION":
            # True respiratory distress when HR > 100 or SpO2 < 92
            is_ground_truth_abnormal = vitals["heartRate"] > 100.0 or vitals["spO2"] < 92.0
        elif scenario_id == "SC06_HYPOTENSION_TACHYPNEA":
            # True hemodynamic collapse when SBP < 90 or RR > 24
            is_ground_truth_abnormal = vitals["systolicBp"] < 90.0 or vitals["respiratoryRate"] > 24.0

        if is_ground_truth_abnormal and first_ground_truth_onset is None:
            first_ground_truth_onset = t

        # System Detection via Rule Engine
        severity, triggered = evaluate_clinical_rules(vitals)
        is_detected_abnormal = severity in ["WARNING", "CRITICAL"]

        if is_detected_abnormal and first_detection_timestamp is None:
            first_detection_timestamp = t

        # Classification Matrix Counts
        if is_ground_truth_abnormal and is_detected_abnormal:
            tp += 1
        elif not is_ground_truth_abnormal and is_detected_abnormal:
            fp += 1
        elif not is_ground_truth_abnormal and not is_detected_abnormal:
            tn += 1
        elif is_ground_truth_abnormal and not is_detected_abnormal:
            fn += 1

        records.append({
            "time_sec": sec,
            "scenario": scenario_id,
            "hr": round(vitals["heartRate"], 1),
            "spo2": round(vitals["spO2"], 1),
            "sbp": round(vitals["systolicBp"], 1),
            "rr": round(vitals["respiratoryRate"], 1),
            "ground_truth": "ABNORMAL" if is_ground_truth_abnormal else "NORMAL",
            "prediction": severity,
            "triggered_rules": "; ".join(triggered) if triggered else "NONE"
        })

    # Metric Calculations
    precision = tp / (tp + fp) if (tp + fp) > 0 else (1.0 if fp == 0 else 0.0)
    recall = tp / (tp + fn) if (tp + fn) > 0 else (1.0 if fn == 0 else 0.0)
    f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0

    detection_latency_ms = None
    if first_ground_truth_onset is not None and first_detection_timestamp is not None:
        detection_latency_ms = max(0, int((first_detection_timestamp - first_ground_truth_onset) * 1000))
    elif scenario_id == "SC01_NORMAL":
        detection_latency_ms = 0  # No abnormal event

    return {
        "scenario_id": scenario_id,
        "duration_seconds": duration_seconds,
        "random_seed": random_seed,
        "tp": tp,
        "fp": fp,
        "tn": tn,
        "fn": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "detection_latency_ms": detection_latency_ms,
        "first_onset_sec": first_ground_truth_onset,
        "first_detection_sec": first_detection_timestamp,
        "records": records
    }


def main():
    print("=" * 65)
    print("  CARDIO-EWS RESEARCH EXPERIMENT VALIDATION (REPRODUCIBLE RUN)")
    print("=" * 65)

    scenarios = [
        "SC01_NORMAL",
        "SC02_TACHYCARDIA",
        "SC04_TACHYCARDIA_DESATURATION",
        "SC06_HYPOTENSION_TACHYPNEA"
    ]

    all_results = []
    all_records = []

    for sc in scenarios:
        res = run_single_experiment(sc, duration_seconds=30, random_seed=42)
        all_results.append(res)
        all_records.extend(res["records"])
        print(f"\nScenario: {sc}")
        print(f"  Duration: {res['duration_seconds']}s | Seed: {res['random_seed']}")
        print(f"  Confusion Matrix: TP={res['tp']}, FP={res['fp']}, TN={res['tn']}, FN={res['fn']}")
        print(f"  Precision: {res['precision']:.4f} | Recall: {res['recall']:.4f} | F1: {res['f1']:.4f}")
        lat = f"{res['detection_latency_ms']} ms" if res['detection_latency_ms'] is not None else "N/A"
        print(f"  Detection Latency: {lat} (Onset: {res['first_onset_sec']}s, Detected: {res['first_detection_sec']}s)")

    # Export to CSV
    csv_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../docs/experiment_results_sc04.csv"))
    with open(csv_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["time_sec", "scenario", "hr", "spo2", "sbp", "rr", "ground_truth", "prediction", "triggered_rules"])
        for r in all_records:
            writer.writerow([
                r["time_sec"], r["scenario"], r["hr"], r["spo2"], r["sbp"], r["rr"],
                r["ground_truth"], r["prediction"], r["triggered_rules"]
            ])

    print(f"\n[SUCCESS] Exported {len(all_records)} epoch records to: {csv_path}")

    # Summary CSV
    summary_csv_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../docs/experiment_summary_metrics.csv"))
    with open(summary_csv_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["Scenario", "TP", "FP", "TN", "FN", "Precision", "Recall", "F1_Score", "Detection_Latency_ms"])
        for r in all_results:
            writer.writerow([
                r["scenario_id"], r["tp"], r["fp"], r["tn"], r["fn"],
                r["precision"], r["recall"], r["f1"], r["detection_latency_ms"]
            ])
    print(f"[SUCCESS] Exported summary metrics to: {summary_csv_path}")


if __name__ == "__main__":
    main()
