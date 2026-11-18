"""
Cardio-EWS Continuous Synthetic 1-Lead ECG Generator
Uses a phase-continuous dynamical Gaussian model with NeuroKit2 integration
to guarantee seamless waveform transitions across streaming segments.
"""

import numpy as np
from typing import Tuple, List, Optional

try:
    import neurokit2 as nk
    NEUROKIT_AVAILABLE = True
except ImportError:
    NEUROKIT_AVAILABLE = False


class ContinuousEcgGenerator:
    """
    Generates realistic Lead-I ECG signals with continuity across multi-second streaming segments.
    """

    def __init__(self, sampling_rate: int = 250, random_seed: int = 42):
        self.sampling_rate = sampling_rate
        self.rng = np.random.default_rng(random_seed)
        self.phase = 0.0  # Phase angle in radians [0, 2*pi]
        self.current_time = 0.0  # Continuous time in seconds

        # Standard Lead-I P-QRS-T Gaussian parameters: (amplitude, width, center_phase_offset)
        # Centers relative to R-peak at 0
        self.p_params = (0.15, 0.09, -np.pi / 3)      # P wave
        self.q_params = (-0.15, 0.03, -np.pi / 12)    # Q wave
        self.r_params = (1.20, 0.04, 0.0)             # R peak (tall positive deflection)
        self.s_params = (-0.25, 0.04, np.pi / 14)     # S wave
        self.t_params = (0.28, 0.16, np.pi / 2.5)     # T wave

    def set_seed(self, seed: int):
        self.rng = np.random.default_rng(seed)

    def generate_segment(
        self,
        duration_seconds: float,
        heart_rate: float,
        noise_level: float = 0.0,
        irregularity: float = 0.0,
        lead_off: bool = False
    ) -> Tuple[np.ndarray, str]:
        """
        Generate a contiguous chunk of ECG samples.
        Returns: (samples array in mV, signal_quality string)
        """
        if lead_off:
            # Sinyal datar dengan sedikit noise termal jika sadapan lepas
            num_samples = int(duration_seconds * self.sampling_rate)
            noise = self.rng.normal(0, 0.02, num_samples)
            return noise, "unreliable"

        num_samples = int(duration_seconds * self.sampling_rate)
        dt = 1.0 / self.sampling_rate
        samples = np.zeros(num_samples)

        # Base angular velocity: omega = 2 * pi * f = 2 * pi * (HR / 60)
        base_omega = 2.0 * np.pi * (heart_rate / 60.0)

        for i in range(num_samples):
            # Dynamic RR irregularity for arrhythmia (SC05)
            if irregularity > 0:
                jitter = self.rng.normal(0, irregularity * 0.4)
                omega = max(0.5, base_omega * (1.0 + jitter))
            else:
                omega = base_omega

            self.phase = (self.phase + omega * dt) % (2.0 * np.pi)

            # Map phase to [-pi, pi] centered at R-peak
            theta = self.phase - np.pi

            # Sum of Gaussians for P, Q, R, S, T waves
            val = 0.0
            for a, b, theta_0 in [self.p_params, self.q_params, self.r_params, self.s_params, self.t_params]:
                # Wrap angular distance to [-pi, pi]
                d_theta = (theta - theta_0 + np.pi) % (2.0 * np.pi) - np.pi
                val += a * np.exp(- (d_theta ** 2) / (2.0 * b ** 2))

            samples[i] = val

        # Add Baseline Wander (respiration artifact: ~0.25 Hz sine wave) with continuous time
        t = self.current_time + np.arange(num_samples) * dt
        baseline_wander = 0.05 * np.sin(2 * np.pi * 0.25 * t)
        samples += baseline_wander
        self.current_time += duration_seconds

        # Add Noise (EMG, motion artifact, thermal)
        if noise_level > 0.0:
            high_freq_noise = self.rng.normal(0, noise_level * 0.35, num_samples)
            # Occasional low frequency motion baseline shift if noise is high
            if noise_level > 0.4:
                motion = self.rng.normal(0, noise_level * 0.6) * np.sin(2 * np.pi * 0.1 * t)
                samples += motion
            samples += high_freq_noise

        # Determine Signal Quality grade based on noise level
        if noise_level >= 0.7:
            quality = "unreliable"
        elif noise_level >= 0.4:
            quality = "poor"
        elif noise_level >= 0.15:
            quality = "fair"
        else:
            quality = "good"

        # Clip values to realistic sensor range (-3.0 mV to +3.0 mV)
        samples = np.clip(samples, -3.0, 3.0)

        return samples, quality
