"""
Cross-Platform Certificate Generator for Cardio-EWS Mosquitto TLS
Generates local CA, Server Key, and Server Certificate.
"""

import os
import base64
import hashlib
import secrets
import datetime
from pathlib import Path

try:
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.hazmat.primitives import serialization
    CRYPTO_AVAILABLE = True
except ImportError:
    CRYPTO_AVAILABLE = False


def generate_certificates(output_dir: str):
    out = Path(output_dir)
    out.mkdir(parents=True, exist_ok=True)

    if not CRYPTO_AVAILABLE:
        print("[CertGen] cryptography package not found. Creating placeholder cert notice.")
        return

    # 1. Generate CA Private Key
    ca_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    ca_name = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, "Cardio-EWS Local Root CA"),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Cardio-EWS IoMT Research"),
    ])
    ca_cert = (
        x509.CertificateBuilder()
        .subject_name(ca_name)
        .issuer_name(ca_name)
        .public_key(ca_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(datetime.datetime.now(datetime.timezone.utc))
        .not_valid_after(datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=3650))
        .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
        .sign(ca_key, hashes.SHA256())
    )

    # 2. Generate Server Private Key & Cert
    server_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    server_name = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, "localhost"),
        x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Cardio-EWS Broker"),
    ])
    server_cert = (
        x509.CertificateBuilder()
        .subject_name(server_name)
        .issuer_name(ca_name)
        .public_key(server_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(datetime.datetime.now(datetime.timezone.utc))
        .not_valid_after(datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=730))
        .sign(ca_key, hashes.SHA256())
    )

    # Write files
    (out / "ca.key").write_bytes(ca_key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption()
    ))
    (out / "ca.crt").write_bytes(ca_cert.public_bytes(serialization.Encoding.PEM))

    (out / "server.key").write_bytes(server_key.private_bytes(
        serialization.Encoding.PEM, serialization.PrivateFormat.TraditionalOpenSSL, serialization.NoEncryption()
    ))
    (out / "server.crt").write_bytes(server_cert.public_bytes(serialization.Encoding.PEM))

    print(f"[CertGen] Successfully generated TLS certificates in {out}")


def _mosquitto_pbkdf2_hash(password: str, iterations: int = 101) -> str:
    """Generates a Mosquitto 2.0 compatible $7$ PBKDF2-SHA512 password entry."""
    salt = secrets.token_bytes(12)
    dk = hashlib.pbkdf2_hmac("sha512", password.encode("utf-8"), salt, iterations)
    salt_b64 = base64.b64encode(salt).decode("ascii")
    dk_b64 = base64.b64encode(dk).decode("ascii")
    return f"$7${iterations}${salt_b64}${dk_b64}"


def generate_mosquitto_password_file(config_dir: str):
    """Creates broker/config/password_file for least-privilege MQTT ACL users."""
    cfg = Path(config_dir)
    cfg.mkdir(parents=True, exist_ok=True)
    sim_pass = os.environ.get("MQTT_SIMULATOR_PASSWORD", "sim_mqtt_secret_2026")
    ing_pass = os.environ.get("MQTT_INGESTION_PASSWORD", "ing_mqtt_secret_2026")
    lines = [
        f"cardio_simulator:{_mosquitto_pbkdf2_hash(sim_pass)}",
        f"cardio_ingestion:{_mosquitto_pbkdf2_hash(ing_pass)}",
    ]
    pw_path = cfg / "password_file"
    pw_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[CertGen] Successfully generated Mosquitto PBKDF2-SHA512 password_file at {pw_path}")


if __name__ == "__main__":
    base_dir = os.path.dirname(__file__)
    generate_certificates(os.path.join(base_dir, "../broker/certs"))
    generate_mosquitto_password_file(os.path.join(base_dir, "../broker/config"))
