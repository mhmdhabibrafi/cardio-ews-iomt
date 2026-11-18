"""
Cardio-EWS Signal Processing Microservice
FastAPI endpoint for ECG feature extraction and signal analysis.
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional, Any
from processor import EcgSignalProcessor
import uvicorn
import os

app = FastAPI(
    title="Cardio-EWS Signal Processing Service",
    description="Microservice for 1-lead ECG filtering, Pan-Tompkins R-peak detection, and SQI calculation.",
    version="1.0.0"
)

processor = EcgSignalProcessor()


class ProcessEcgRequest(BaseModel):
    samples: List[float] = Field(..., description="ECG waveform samples in mV")
    samplingRate: int = Field(250, description="Sampling rate in Hz (default 250)")


class ProcessEcgResponse(BaseModel):
    signalQuality: str
    samplingRate: int
    rPeakIndices: List[int]
    rrIntervalsMs: List[float]
    heartRateBpm: Optional[float]
    rrMeanMs: Optional[float]
    rrStdMs: Optional[float]
    rmssdMs: Optional[float]
    leadOff: bool
    valid: bool
    warnings: List[str]


@app.get("/health")
def health():
    return {
        "status": "HEALTHY",
        "service": "signal-service",
        "algorithms": ["Butterworth 0.5-40Hz", "50Hz Notch", "Pan-Tompkins", "Kurtosis-SQI"]
    }


@app.post("/process-ecg", response_model=ProcessEcgResponse)
def process_ecg(req: ProcessEcgRequest):
    if len(req.samples) == 0:
        raise HTTPException(status_code=400, detail="Samples array cannot be empty")
    
    result = processor.process(req.samples, req.samplingRate)
    return result


if __name__ == "__main__":
    port = int(os.environ.get("SIGNAL_SERVICE_PORT", 8001))
    host = os.environ.get("SIGNAL_SERVICE_HOST", "127.0.0.1")
    uvicorn.run(app, host=host, port=port)
