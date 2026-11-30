"""
Cardio-EWS Medical Device Simulator
Simulates continuous IoMT 1-Lead ECG and Vital Signs telemetry.
"""

import os
import time
import json
import uuid
import random
import datetime
import threading
from typing import Dict, Any, Optional

try:
    import paho.mqtt.client as mqtt
    PAHO_AVAILABLE = True
except ImportError:
    PAHO_AVAILABLE = False

import requests
from ecg_generator import ContinuousEcgGenerator
from scenario_manager import ScenarioManager


class VirtualMedicalDevice:
    """
    Simulates a single IoMT ECG patch attached to a virtual subject.
    """

    def __init__(
        self,
        device_id: str,
        subject_id: str,
        sampling_rate: int = 250,
        random_seed: int = 42,
        api_base_url: str = "http://localhost:4000",
        mqtt_client: Optional[Any] = None
    ):
        self.device_id = device_id
        self.subject_id = subject_id
        self.sampling_rate = sampling_rate
        self.api_base_url = api_base_url
        self.mqtt_client = mqtt_client

        self.generator = ContinuousEcgGenerator(sampling_rate=sampling_rate, random_seed=random_seed)
        self.sequence_number = 0
        self.session_id = str(uuid.uuid4())
        self.scenario_id = "SC01_NORMAL"

        self.is_running = False
        self.is_paused = False
        self.start_time: Optional[float] = None
        self.accumulated_pause_time = 0.0
        self.pause_start_time: Optional[float] = None

        self.speed = 1.0
        self.noise_level = 0.0
        self.network_delay_ms = 0
        self.packet_loss_rate = 0.0
        self.duplicate_rate = 0.0

        self.baseline = {
            "baseline_hr": 75,
            "baseline_spo2": 98,
            "baseline_rr": 16,
            "baseline_sbp": 120,
            "baseline_dbp": 80,
            "baseline_temp": 36.8,
        }

        self._thread: Optional[threading.Thread] = None
        self._stop_event = threading.Event()

    def start(self, scenario_id: str = "SC01_NORMAL", config: Optional[Dict[str, Any]] = None):
        if config:
            self.speed = max(0.1, float(config.get("speed", 1.0)))
            self.noise_level = float(config.get("noiseLevel", 0.0))
            self.network_delay_ms = int(config.get("networkDelayMs", 0))
            self.packet_loss_rate = float(config.get("packetLossRate", 0.0))
            self.duplicate_rate = float(config.get("duplicateRate", 0.0))

        self.scenario_id = scenario_id
        self.session_id = str(uuid.uuid4())
        self.start_time = time.time()
        self.accumulated_pause_time = 0.0
        self.pause_start_time = None
        self.is_paused = False

        if self.is_running:
            print(
                f"[Simulator] Reconfigured running device {self.device_id} ({self.subject_id}) -> "
                f"scenario={self.scenario_id}, speed={self.speed}x, noise={self.noise_level}"
            )
            return

        self.is_running = True
        self.sequence_number = 0
        self._stop_event.clear()

        self._thread = threading.Thread(target=self._run_loop, daemon=True)
        self._thread.start()
        print(f"[Simulator] Started device {self.device_id} for subject {self.subject_id} with scenario {self.scenario_id}")

    def pause(self):
        if self.is_running and not self.is_paused:
            self.is_paused = True
            self.pause_start_time = time.time()
            print(f"[Simulator] Paused device {self.device_id}")

    def resume(self):
        if self.is_running and self.is_paused:
            self.is_paused = False
            if self.pause_start_time:
                self.accumulated_pause_time += time.time() - self.pause_start_time
                self.pause_start_time = None
            print(f"[Simulator] Resumed device {self.device_id}")

    def stop(self):
        if not self.is_running:
            return
        self.is_running = False
        self.is_paused = False
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=2.0)
        print(f"[Simulator] Stopped device {self.device_id}")

    def set_scenario(self, scenario_id: str):
        self.scenario_id = scenario_id
        print(f"[Simulator] Switched scenario to {scenario_id} for {self.device_id}")

    def _get_elapsed_time(self) -> float:
        if not self.start_time:
            return 0.0
        current = self.pause_start_time if self.is_paused else time.time()
        real_elapsed = current - self.start_time - self.accumulated_pause_time
        return real_elapsed * self.speed

    def _run_loop(self):
        ecg_segment_duration = 2.0  # Stream ECG every 2s for lower dashboard latency
        last_vitals_time = 0.0
        last_ecg_time = 0.0

        while not self._stop_event.is_set():
            if self.is_paused:
                time.sleep(0.2)
                continue

            now = time.time()
            elapsed = self._get_elapsed_time()

            vitals, noise, irregularity, lead_off, device_status = ScenarioManager.get_parameters_at_time(
                self.scenario_id, elapsed, self.baseline, self.noise_level
            )

            # Send Vitals every ~1.0 second
            if now - last_vitals_time >= (1.0 / self.speed):
                self._publish_vitals(vitals, noise, lead_off, device_status)
                last_vitals_time = now

            # Send ECG segment every segment duration
            if now - last_ecg_time >= (ecg_segment_duration / self.speed):
                self._publish_ecg(ecg_segment_duration, vitals["heartRate"], noise, irregularity, lead_off)
                last_ecg_time = now

            time.sleep(0.05)

    def _publish_vitals(self, vitals: Dict[str, float], noise: float, lead_off: bool, device_status: str):
        self.sequence_number += 1
        quality = "unreliable" if (lead_off or noise >= 0.7) else ("poor" if noise >= 0.4 else "good")

        payload = {
            "heartRate": int(vitals["heartRate"]),
            "spO2": int(vitals["spO2"]),
            "respiratoryRate": int(vitals["respiratoryRate"]),
            "systolicBp": int(vitals["systolicBp"]),
            "diastolicBp": int(vitals["diastolicBp"]),
            "bodyTemperature": vitals["bodyTemperature"],
            "signalQuality": quality,
            "deviceStatus": device_status,
        }

        envelope = {
            "schemaVersion": "1.0",
            "messageId": str(uuid.uuid4()),
            "deviceId": self.device_id,
            "subjectId": self.subject_id,
            "simulationSessionId": self.session_id,
            "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "sequenceNumber": self.sequence_number,
            "payload": payload,
        }

        self._dispatch_telemetry("vitals", envelope)

    def _publish_ecg(self, duration: float, hr: float, noise: float, irregularity: float, lead_off: bool):
        self.sequence_number += 1
        samples, quality = self.generator.generate_segment(
            duration_seconds=duration,
            heart_rate=hr,
            noise_level=noise,
            irregularity=irregularity,
            lead_off=lead_off,
        )

        payload = {
            "samplingRate": self.sampling_rate,
            "amplitudeUnit": "mV",
            "sampleCount": len(samples),
            "samples": [round(float(s), 4) for s in samples],
            "leadStatus": "DISCONNECTED" if lead_off else "ATTACHED",
            "signalQuality": quality,
            "durationSeconds": duration,
        }

        envelope = {
            "schemaVersion": "1.0",
            "messageId": str(uuid.uuid4()),
            "deviceId": self.device_id,
            "subjectId": self.subject_id,
            "simulationSessionId": self.session_id,
            "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "sequenceNumber": self.sequence_number,
            "payload": payload,
        }

        self._dispatch_telemetry("ecg", envelope)

    def _dispatch_telemetry(self, telemetry_type: str, envelope: Dict[str, Any]):
        # Simulate packet loss if configured
        if self.packet_loss_rate > 0.0 and random.random() < self.packet_loss_rate:
            return

        # Simulate network delay if configured
        if self.network_delay_ms > 0:
            time.sleep(self.network_delay_ms / 1000.0)

        transmissions = 2 if (self.duplicate_rate > 0.0 and random.random() < self.duplicate_rate) else 1
        topic = f"cardio/v1/devices/{self.device_id}/{telemetry_type}"
        url = f"{self.api_base_url}/internal/telemetry/{telemetry_type}"

        for _ in range(transmissions):
            # 1. Try MQTT if client connected
            if self.mqtt_client and getattr(self.mqtt_client, "is_connected", lambda: False)():
                try:
                    self.mqtt_client.publish(topic, json.dumps(envelope), qos=1)
                except Exception:
                    pass

            # 2. Direct HTTP Dispatch to API internal endpoint (guarantees local dual-run operation)
            try:
                headers = {}
                internal_token = os.environ.get("INTERNAL_SERVICE_TOKEN")
                if internal_token:
                    headers["X-Internal-Token"] = internal_token
                requests.post(url, json={"envelope": envelope}, headers=headers, timeout=1.0)
            except Exception:
                pass
