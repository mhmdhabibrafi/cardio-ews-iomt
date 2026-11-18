"""
Cardio-EWS Simulator Service Entrypoint
Runs virtual devices, listens to simulation commands, and publishes telemetry.
"""

import os
import sys
import time
import json
from typing import Dict
from simulator import VirtualMedicalDevice

try:
    import paho.mqtt.client as mqtt
    PAHO_AVAILABLE = True
except ImportError:
    PAHO_AVAILABLE = False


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
            # Connect without blocking crash if broker is temporarily down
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

    # Auto-start SIM-001 in Normal scenario by default
    devices["DEV-ECG-001"].start(scenario_id="SC01_NORMAL")

    print("[Simulator Service] DEV-ECG-001 is streaming simulated ECG (250 Hz) and Vitals.")
    print("[Simulator Service] Waiting for simulation control events... Press Ctrl+C to terminate.")

    try:
        while True:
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
