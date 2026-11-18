"""
Cardio-EWS Simulation Scenario Manager
Implements 10 mandatory clinical scenarios with time-evolving physiological trajectories.
"""

import math
from typing import Dict, Any, Tuple


class ScenarioManager:
    """
    Computes time-dependent vital signs and noise parameters based on active scenario.
    """

    @staticmethod
    def get_parameters_at_time(
        scenario_id: str,
        elapsed_seconds: float,
        baseline: Dict[str, Any],
        user_noise: float = 0.0
    ) -> Tuple[Dict[str, float], float, float, bool, str]:
        """
        Returns:
            (vitals_dict, calculated_noise, irregularity, lead_off, device_status)
        """
        # Baseline defaults
        hr = float(baseline.get("baseline_hr", 75))
        spo2 = float(baseline.get("baseline_spo2", 98))
        rr = float(baseline.get("baseline_rr", 16))
        sbp = float(baseline.get("baseline_sbp", 120))
        dbp = float(baseline.get("baseline_dbp", 80))
        temp = float(baseline.get("baseline_temp", 36.8))

        noise = user_noise
        irregularity = 0.0
        lead_off = False
        device_status = "ONLINE"

        t = elapsed_seconds

        if scenario_id == "SC01_NORMAL":
            # Normal small physiological fluctuations (respiratory sinus arrhythmia)
            hr += 2.0 * math.sin(t * 0.3)
            spo2 = min(100.0, spo2 + 0.5 * math.cos(t * 0.2))
            rr += 1.0 * math.sin(t * 0.2)
            sbp += 2.0 * math.cos(t * 0.1)

        elif scenario_id == "SC02_TACHYCARDIA":
            # Heart rate ramps up from baseline to 130 bpm over 30s
            progress = min(1.0, t / 30.0)
            hr = hr + (130.0 - hr) * progress + 2.0 * math.sin(t * 0.5)

        elif scenario_id == "SC03_BRADYCARDIA":
            # Heart rate decreases from baseline down to 42 bpm over 30s
            progress = min(1.0, t / 30.0)
            hr = hr - (hr - 42.0) * progress + 1.5 * math.sin(t * 0.3)

        elif scenario_id == "SC04_TACHYCARDIA_DESATURATION":
            # HR increases while SpO2 decreases (hypoxemic distress)
            progress = min(1.0, t / 25.0)
            hr = hr + (125.0 - hr) * progress
            spo2 = spo2 - (spo2 - 86.0) * progress
            rr = rr + (26.0 - rr) * progress

        elif scenario_id == "SC05_IRREGULAR_RHYTHM":
            # Arrhythmia: high RR variability and irregular rate
            irregularity = 0.65
            hr = 85.0 + 15.0 * math.sin(t * 0.8)

        elif scenario_id == "SC06_HYPOTENSION_TACHYPNEA":
            # SBP drops below 90 mmHg while RR rises above 26 rpm
            progress = min(1.0, t / 25.0)
            sbp = sbp - (sbp - 82.0) * progress
            dbp = dbp - (dbp - 52.0) * progress
            rr = rr + (28.0 - rr) * progress
            hr += 10.0 * progress  # Compensatory mild tachycardia

        elif scenario_id == "SC07_POOR_ECG_QUALITY":
            # Extreme noise, motion artifact, intermittent lead-off
            noise = max(0.8, user_noise)
            if (int(t) // 10) % 2 == 1:
                lead_off = True

        elif scenario_id == "SC08_NETWORK_DISTURBANCE":
            # Network drop simulation
            if 15.0 <= t <= 35.0:
                device_status = "OFFLINE"

        elif scenario_id == "SC09_PROGRESSIVE_DETERIORATION":
            # 0-15s: normal
            # 15-40s: tachycardia develops (HR -> 115)
            # 40-70s: desaturation and hypotension follow (SpO2 -> 88%, SBP -> 85)
            # 70s+: critical hemodynamic compromise
            if t > 15.0:
                p1 = min(1.0, (t - 15.0) / 25.0)
                hr += (125.0 - hr) * p1
            if t > 40.0:
                p2 = min(1.0, (t - 40.0) / 30.0)
                spo2 -= (spo2 - 86.0) * p2
                sbp -= (sbp - 84.0) * p2
                rr += (28.0 - rr) * p2

        elif scenario_id == "SC10_RECOVERY":
            # Starts in abnormal state (HR 125, SpO2 89, SBP 88) then returns to baseline over 40s
            progress = min(1.0, t / 40.0)
            initial_abnormal_hr = 125.0
            initial_abnormal_spo2 = 89.0
            initial_abnormal_sbp = 88.0

            hr = initial_abnormal_hr - (initial_abnormal_hr - hr) * progress
            spo2 = initial_abnormal_spo2 + (spo2 - initial_abnormal_spo2) * progress
            sbp = initial_abnormal_sbp + (sbp - initial_abnormal_sbp) * progress

        vitals = {
            "heartRate": round(max(30.0, min(240.0, hr)), 1),
            "spO2": round(max(50.0, min(100.0, spo2)), 1),
            "respiratoryRate": round(max(5.0, min(60.0, rr)), 1),
            "systolicBp": round(max(40.0, min(250.0, sbp)), 1),
            "diastolicBp": round(max(30.0, min(160.0, dbp)), 1),
            "bodyTemperature": round(max(32.0, min(42.0, temp)), 1),
        }

        return vitals, noise, irregularity, lead_off, device_status
