"""
Cardio-EWS Simulator Service Entrypoint
Runs virtual devices, synchronizes live control commands from Backend API / MQTT,
and publishes continuous 250 Hz ECG & Vital Signs telemetry.
"""

import os
import time
from typing import Dict, Any
import requests
from simulator import VirtualMedicalDevice

try:
    import paho.mqtt.client as mqtt
    PAHO_AVAILABLE = True
except ImportError:
    PAHO_AVAILABLE = False


def sync_desired_state(
    api_url: str,
    devices: Dict[str, VirtualMedicalDevice],
    last_applied_seq: Dict[str, int],
) -> None:
    """
    Polls Backend API /internal/simulation/desired-state and applies any new
    START / PAUSE / RESUME / STOP / SCENARIO commands to matching virtual devices.
    """
    try:
        headers = {}
        internal_token = os.environ.get("INTERNAL_SERVICE_TOKEN")
        if internal_token:
            headers["X-Internal-Token"] = internal_token
        res = requests.get(f"{api_url}/internal/simulation/desired-state", headers=headers, timeout=1.0)
        if not res.ok:
            return
        data: Dict[str, Any] = res.json()
        for desired in data.get("devices", []):
            dev_id = desired.get("deviceId")
            cmd_seq = int(desired.get("commandSeq", 0))
            if not dev_id or dev_id not in devices:
                continue
            if cmd_seq <= last_applied_seq.get(dev_id, 0):
                continue

            dev = devices[dev_id]
            status = desired.get("status", "RUNNING")
            scenario_id = desired.get("scenarioId", "SC01_NORMAL")
            config = desired.get("config", {})

            if status == "RUNNING":
                if dev.is_running and dev.is_paused and dev.scenario_id == scenario_id:
                    dev.resume()
                else:
                    dev.start(scenario_id=scenario_id, config=config)
            elif status == "PAUSED":
                dev.pause()
            elif status == "STOPPED":
                dev.stop()

            last_applied_seq[dev_id] = cmd_seq
    except Exception:
        # Tolerate temporary API unavailability during startup
        pass


def main():
    mqtt_host = os.environ.get("MQTT_BROKER_HOST", "localhost")
    mqtt_port = int(os.environ.get("MQTT_BROKER_PORT", 1883))
    api_url = os.environ.get("API_URL", "http://localhost:4000")

    print("[Simulator Service] Starting Cardio-EWS Virtual IoMT Simulator...")
    print(f"[Simulator Service] API target: {api_url}")
    print(f"[Simulator Service] MQTT target: {mqtt_host}:{mqtt_port}")

    mqtt_client = None
    if PAHO_AVAILABLE:
        try:
            mqtt_client = mqtt.Client(client_id="cardio_simulator_service")
            mqtt_user = os.environ.get("MQTT_USERNAME")
            mqtt_pass = os.environ.get("MQTT_PASSWORD")
            if mqtt_user and mqtt_pass:
                mqtt_client.username_pw_set(mqtt_user, mqtt_pass)
            mqtt_client.connect_async(mqtt_host, mqtt_port, 60)
            mqtt_client.loop_start()
            print("[Simulator Service] MQTT client loop started.")
        except Exception as e:
            print(f"[Simulator Service] Note: MQTT broker not reachable ({e}). Direct API dispatch active.")

    # Initialize 5 virtual medical devices
    devices: Dict[str, VirtualMedicalDevice] = {}
    for i in range(1, 6):
        dev_id = f"DEV-ECG-00{i}"
        sub_id = f"SIM-00{i}"
        devices[dev_id] = VirtualMedicalDevice(
            device_id=dev_id,
            subject_id=sub_id,
            sampling_rate=250,
            random_seed=40 + i,
            api_base_url=api_url,
            mqtt_client=mqtt_client,
        )

    # Auto-start SIM-001 in Normal scenario by default until controlled by Dashboard
    devices["DEV-ECG-001"].start(scenario_id="SC01_NORMAL")
    last_applied_seq: Dict[str, int] = {}

    print("[Simulator Service] DEV-ECG-001 is streaming simulated ECG (250 Hz) and Vitals.")
    print("[Simulator Service] Live control sync active (/internal/simulation/desired-state). Press Ctrl+C to terminate.")

    try:
        while True:
            sync_desired_state(api_url, devices, last_applied_seq)
            time.sleep(1.0)
    except KeyboardInterrupt:
        print("[Simulator Service] Shutting down simulator devices...")
        for dev in devices.values():
            dev.stop()
        if mqtt_client:
            mqtt_client.loop_stop()
        print("[Simulator Service] Shutdown complete.")


if __name__ == "__main__":
    main()
