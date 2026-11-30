"""
Cardio-EWS ECG Signal Processor
Implements bandpass filtering, Pan-Tompkins R-peak detection, HRV extraction,
Signal Quality Index (SQI), and Lead-off detection using SciPy and NeuroKit2.
"""

import numpy as np
from scipy import signal
from typing import Dict, Any, List, Optional

try:
    import neurokit2 as nk
    NEUROKIT_AVAILABLE = True
except ImportError:
    NEUROKIT_AVAILABLE = False


class EcgSignalProcessor:
    def __init__(self, default_sampling_rate: int = 250):
        self.default_sampling_rate = default_sampling_rate

    def clean_ecg(self, samples: np.ndarray, fs: int) -> np.ndarray:
        """
        Applies a bandpass filter (0.5 - 40 Hz) and 50 Hz notch filter to remove baseline wander and EMG noise.
        """
        # 1. Bandpass filter: 0.5 - 40 Hz (Order 3 Butterworth)
        nyquist = 0.5 * fs
        low = 0.5 / nyquist
        high = min(40.0 / nyquist, 0.95)
        b, a = signal.butter(3, [low, high], btype='bandpass')
        filtered = signal.filtfilt(b, a, samples)

        # 2. Notch filter for 50 Hz powerline interference
        if fs > 100:
            notch_freq = 50.0
            q = 30.0
            b_notch, a_notch = signal.iirnotch(notch_freq, q, fs)
            filtered = signal.filtfilt(b_notch, a_notch, filtered)

        return filtered

    def detect_r_peaks_pan_tompkins(self, cleaned: np.ndarray, fs: int) -> List[int]:
        """
        Pan-Tompkins algorithm:
        1. Derivative filter
        2. Squaring
        3. Moving window integration
        4. Peak thresholding
        """
        # Try NeuroKit2 first if available (only for longer segments >= 4s where adaptive threshold converges)
        raw_peaks: List[int] = []
        if NEUROKIT_AVAILABLE and len(cleaned) >= 4 * fs:
            try:
                _, rpeaks = nk.ecg_peaks(cleaned, sampling_rate=fs, method='pantompkins1985')
                peaks = rpeaks.get('ECG_R_Peaks', [])
                if len(peaks) > 0:
                    raw_peaks = [int(p) for p in peaks if not np.isnan(p)]
            except Exception:
                raw_peaks = []

        # SciPy Pan-Tompkins implementation (robust for both short 2s streaming segments and long segments)
        if not raw_peaks:
            diff = np.diff(cleaned)
            squared = diff ** 2
            window_size = max(1, int(0.12 * fs))  # 120 ms moving integration window
            kernel = np.ones(window_size) / window_size
            integrated = np.convolve(squared, kernel, mode='same')

            min_distance = int(0.25 * fs)  # Minimum 250 ms between R peaks (max 240 bpm)
            threshold = 0.35 * np.max(integrated) if np.max(integrated) > 0 else 0.1

            peaks, _ = signal.find_peaks(integrated, distance=min_distance, height=threshold)
            raw_peaks = [int(p) for p in peaks]

        # Refine peaks to exact local maxima on cleaned ECG & reject low-amplitude T-wave false positives
        refined_peaks: List[int] = []
        search_radius = int(0.06 * fs)  # 60 ms search radius
        for p in raw_peaks:
            start = max(0, p - search_radius)
            end = min(len(cleaned), p + search_radius)
            if end > start:
                exact_peak = start + int(np.argmax(cleaned[start:end]))
                refined_peaks.append(exact_peak)

        refined_peaks = sorted(list(set(refined_peaks)))
        if not refined_peaks:
            return []

        peak_amps = [float(cleaned[p]) for p in refined_peaks]
        max_amp = max(peak_amps) if peak_amps else 0.0
        min_distance = int(0.25 * fs)

        filtered_peaks: List[int] = []
        for p in refined_peaks:
            if max_amp > 0 and float(cleaned[p]) < 0.45 * max_amp:
                continue  # Reject T-wave / P-wave false peaks
            if filtered_peaks and (p - filtered_peaks[-1]) < min_distance:
                # Keep the taller peak within refractory window
                if cleaned[p] > cleaned[filtered_peaks[-1]]:
                    filtered_peaks[-1] = p
            else:
                filtered_peaks.append(p)

        return filtered_peaks

    def assess_quality(self, raw_samples: np.ndarray, r_peaks: List[int], fs: int) -> Dict[str, Any]:
        """
        Assesses ECG quality and checks for lead disconnection.
        """
        std = float(np.std(raw_samples))
        max_val = float(np.max(raw_samples))
        min_val = float(np.min(raw_samples))
        peak_to_peak = max_val - min_val

        # 1. Lead-off check: flatline or sensor saturation
        if std < 0.035 or peak_to_peak < 0.08:
            return {"quality": "unreliable", "leadOff": True, "warning": "Lead-off detected: flatline signal"}
        if max_val >= 2.95 or min_val <= -2.95:
            return {"quality": "unreliable", "leadOff": True, "warning": "Lead-off/saturation detected"}

        # 2. Minimum peak count check
        duration = len(raw_samples) / fs
        expected_min_peaks = max(1, int(duration * 0.5))  # At least 30 bpm
        if len(r_peaks) < expected_min_peaks:
            return {"quality": "poor", "leadOff": False, "warning": "Insufficient R-peaks detected for reliable analysis"}

        # 3. Kurtosis-based SQI (QRS complexes give high kurtosis; noise flattens kurtosis)
        mean = np.mean(raw_samples)
        m4 = np.mean((raw_samples - mean) ** 4)
        m2 = np.mean((raw_samples - mean) ** 2)
        kurt = (m4 / (m2 ** 2)) if m2 > 0 else 0

        if kurt > 5.0 and std < 0.6:
            quality = "good"
        elif kurt > 3.0 and std < 0.9:
            quality = "fair"
        elif kurt > 2.0:
            quality = "poor"
        else:
            quality = "unreliable"

        return {"quality": quality, "leadOff": False, "warning": None}

    def process(self, samples: List[float], sampling_rate: Optional[int] = None) -> Dict[str, Any]:
        """
        Executes full ECG feature extraction pipeline.
        """
        fs = sampling_rate or self.default_sampling_rate
        raw = np.array(samples, dtype=float)

        warnings: List[str] = []

        if len(raw) < fs:
            return {
                "signalQuality": "unreliable",
                "samplingRate": fs,
                "rPeakIndices": [],
                "rrIntervalsMs": [],
                "heartRateBpm": None,
                "rrMeanMs": None,
                "rrStdMs": None,
                "rmssdMs": None,
                "leadOff": False,
                "valid": False,
                "warnings": ["Segment duration is too short for ECG analysis (< 1 second)"],
            }

        # 1. Clean ECG
        try:
            cleaned = self.clean_ecg(raw, fs)
        except Exception as e:
            cleaned = raw
            warnings.append(f"Cleaning filter warning: {str(e)}")

        # 2. Detect R Peaks
        r_peaks = self.detect_r_peaks_pan_tompkins(cleaned, fs)

        # 3. Assess Signal Quality & Lead Off
        qa = self.assess_quality(raw, r_peaks, fs)
        quality = qa["quality"]
        lead_off = qa["leadOff"]
        if qa["warning"]:
            warnings.append(qa["warning"])

        # 4. If lead is off or quality unreliable, do not force heart rate calculation
        if lead_off or quality == "unreliable" or len(r_peaks) < 2:
            return {
                "signalQuality": quality,
                "samplingRate": fs,
                "rPeakIndices": r_peaks,
                "rrIntervalsMs": [],
                "heartRateBpm": None,
                "rrMeanMs": None,
                "rrStdMs": None,
                "rmssdMs": None,
                "leadOff": lead_off,
                "valid": not lead_off,
                "warnings": warnings,
            }

        # 5. Calculate RR Intervals in milliseconds
        rr_samples = np.diff(r_peaks)
        rr_ms = (rr_samples / fs) * 1000.0

        rr_mean = float(np.mean(rr_ms))
        rr_std = float(np.std(rr_ms))

        # RMSSD (Root Mean Square of Successive Differences)
        if len(rr_ms) > 1:
            rmssd = float(np.sqrt(np.mean(np.diff(rr_ms) ** 2)))
        else:
            rmssd = 0.0

        # Estimated Heart Rate (bpm)
        hr_bpm = round(60000.0 / rr_mean, 1) if rr_mean > 0 else None

        return {
            "signalQuality": quality,
            "samplingRate": fs,
            "rPeakIndices": r_peaks,
            "rrIntervalsMs": [round(float(v), 1) for v in rr_ms],
            "heartRateBpm": hr_bpm,
            "rrMeanMs": round(rr_mean, 1),
            "rrStdMs": round(rr_std, 1),
            "rmssdMs": round(rmssd, 1),
            "leadOff": False,
            "valid": True,
            "warnings": warnings,
        }
