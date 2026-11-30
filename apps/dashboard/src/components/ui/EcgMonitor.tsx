'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MaterialIcon } from './MaterialIcon';
import { audioTelemetry } from '@/utils/audioTelemetry';

export interface EcgMonitorProps {
  samples: number[];
  samplingRate?: number;
  height?: number;
  signalQuality?: 'good' | 'fair' | 'poor' | 'unreliable' | string;
  leadStatus?: 'ATTACHED' | 'DISCONNECTED' | string;
  heartRate?: number;
  spO2?: number;
  subjectId?: string;
  patientName?: string;
  className?: string;
}

export const EcgMonitor: React.FC<EcgMonitorProps> = ({
  samples,
  samplingRate = 250,
  height = 260,
  signalQuality = 'good',
  leadStatus = 'ATTACHED',
  heartRate = 75,
  spO2 = 98,
  subjectId = 'SIM-001',
  patientName = 'Virtual Patient',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Buffer of historical samples for smooth continuous sweep
  const bufferRef = useRef<number[]>([]);
  const animFrameRef = useRef<number | null>(null);

  // Monitor Settings & Controls
  const [speedMmPerSec, setSpeedMmPerSec] = useState<number>(25); // 25 mm/s standard
  const [gainMmPerMv, setGainMmPerMv] = useState<number>(10);     // 10 mm/mV standard
  const [isMuted, setIsMuted] = useState(false);
  const [isDisplayPaused, setIsDisplayPaused] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCaliperActive, setIsCaliperActive] = useState(false);
  const [caliperPoints, setCaliperPoints] = useState<{ x: number; y: number }[]>([]);
  const [liveTimestamp, setLiveTimestamp] = useState<string>('');

  // Audio Sync: Trigger soft QRS beep when HR peak occurs
  const lastBeepTimeRef = useRef<number>(0);
  useEffect(() => {
    audioTelemetry.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (leadStatus === 'DISCONNECTED') return;
    const intervalMs = (60 / (heartRate || 75)) * 1000;
    const now = Date.now();
    if (now - lastBeepTimeRef.current >= intervalMs * 0.9) {
      lastBeepTimeRef.current = now;
      if (!isMuted && !isDisplayPaused) {
        audioTelemetry.playQrsBeep(spO2);
      }
    }
  }, [samples, heartRate, spO2, isMuted, isDisplayPaused, leadStatus]);

  // Live timestamp clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      const s = String(now.getSeconds()).padStart(2, '0');
      const ms = String(now.getMilliseconds()).padStart(3, '0');
      setLiveTimestamp(`${h}:${m}:${s}.${ms}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 100);
    return () => clearInterval(interval);
  }, []);

  // Maintain smooth ring buffer
  useEffect(() => {
    if (!samples || samples.length === 0) return;
    if (isDisplayPaused) return;
    const buf = bufferRef.current;
    buf.push(...samples);
    // Keep max 10 seconds of 250Hz samples in memory buffer (2500 samples)
    if (buf.length > samplingRate * 10) {
      bufferRef.current = buf.slice(-samplingRate * 10);
    }
  }, [samples, samplingRate, isDisplayPaused]);

  // Handle Fullscreen Toggle
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Handle Snapshot Capture
  const handleSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Create an offscreen canvas to watermark snapshot
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const expCtx = exportCanvas.getContext('2d');
    if (!expCtx) return;

    // Draw original canvas
    expCtx.drawImage(canvas, 0, 0);

    // Draw Medical Watermark & Metadata
    expCtx.fillStyle = 'rgba(11, 21, 38, 0.85)';
    expCtx.fillRect(10, 10, 420, 50);
    expCtx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    expCtx.lineWidth = 1;
    expCtx.strokeRect(10, 10, 420, 50);

    expCtx.fillStyle = '#10B981';
    expCtx.font = 'bold 13px sans-serif';
    expCtx.fillText(`CARDIO-EWS IoMT SNAPSHOT | ${subjectId} (${patientName})`, 20, 30);

    expCtx.fillStyle = '#94A3B8';
    expCtx.font = '11px monospace';
    expCtx.fillText(`HR: ${heartRate} bpm | SpO2: ${spO2}% | 25mm/s 10mm/mV | ${new Date().toLocaleString()}`, 20, 48);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `ECG_${subjectId}_${Date.now()}.png`;
    a.click();
  };

  // Canvas Click for Caliper Measurement
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isCaliperActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setCaliperPoints((prev) => {
      if (prev.length >= 2) return [{ x, y }];
      return [...prev, { x, y }];
    });
  };

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height || height;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // 1. Draw Medical Oscilloscope Grid (1mm small box, 5mm large box)
      const smallGridPx = 10;
      const largeGridPx = 50;

      // Small Grid (0.04s x 0.1mV)
      ctx.strokeStyle = 'rgba(13, 148, 136, 0.08)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += smallGridPx) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += smallGridPx) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Large Grid (0.20s x 0.5mV)
      ctx.strokeStyle = 'rgba(13, 148, 136, 0.22)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let x = 0; x <= w; x += largeGridPx) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += largeGridPx) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // 2. 1.0 mV Calibration Pulse on Left Margin
      const baselineY = h / 2;
      const scaleY = (gainMmPerMv / 10) * 55.0; // 55 px per mV nominal

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(8, baselineY);
      ctx.lineTo(16, baselineY);
      ctx.lineTo(16, baselineY - scaleY);
      ctx.lineTo(28, baselineY - scaleY);
      ctx.lineTo(28, baselineY);
      ctx.lineTo(36, baselineY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
      ctx.font = '9px monospace';
      ctx.fillText('1mV', 17, baselineY - scaleY - 4);

      // 3. Handle Disconnected State
      if (leadStatus === 'DISCONNECTED') {
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('LEAD I DISCONNECTED / LEAD-OFF DETECTED', w / 2 - 140, h / 2 - 8);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(40, baselineY);
        ctx.lineTo(w - 20, baselineY);
        ctx.stroke();
        ctx.restore();
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      const buf = bufferRef.current;
      if (buf.length < 20) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.font = '12px monospace';
        ctx.fillText('Menghubungkan telemetri 250 Hz...', w / 2 - 110, h / 2);
        ctx.restore();
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      // 4. Draw Continuous Waveform
      const usableWidth = w - 46;
      const maxDisplaySamples = Math.min(buf.length, Math.floor(usableWidth * 1.5));
      const displaySamples = buf.slice(-maxDisplaySamples);

      ctx.beginPath();
      const isUnreliable = signalQuality === 'unreliable' || signalQuality === 'poor';
      ctx.strokeStyle = isUnreliable ? '#F59E0B' : '#10B981';
      ctx.shadowColor = isUnreliable ? 'rgba(245, 158, 11, 0.5)' : 'rgba(16, 185, 129, 0.6)';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const stepX = usableWidth / displaySamples.length;

      for (let i = 0; i < displaySamples.length; i++) {
        const x = 44 + i * stepX;
        const val = displaySamples[i];
        const y = baselineY - val * scaleY;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // 5. Sweep Lead Head Blip
      if (displaySamples.length > 0) {
        const lastX = 44 + (displaySamples.length - 1) * stepX;
        const lastY = baselineY - displaySamples[displaySamples.length - 1] * scaleY;

        ctx.fillStyle = '#34D399';
        ctx.shadowColor = '#34D399';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Draw Digital Caliper Measurement (if points selected)
      if (isCaliperActive && caliperPoints.length > 0) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#38BDF8';
        ctx.fillStyle = '#38BDF8';
        ctx.lineWidth = 1.5;

        // Draw points
        caliperPoints.forEach((pt, idx) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
          ctx.fill();
          // Vertical guide line
          ctx.beginPath();
          ctx.setLineDash([3, 3]);
          ctx.moveTo(pt.x, 0);
          ctx.lineTo(pt.x, h);
          ctx.stroke();
          ctx.setLineDash([]);
        });

        // If 2 points, draw connecting measurement bar
        if (caliperPoints.length === 2) {
          const [p1, p2] = caliperPoints;
          ctx.beginPath();
          ctx.moveTo(p1.x, (p1.y + p2.y) / 2);
          ctx.lineTo(p2.x, (p1.y + p2.y) / 2);
          ctx.stroke();

          // Compute interval in ms and delta mV
          const pxDelta = Math.abs(p2.x - p1.x);
          const mmDistance = pxDelta / 10; // 10 px per small box (1mm)
          const seconds = (mmDistance / speedMmPerSec);
          const ms = Math.round(seconds * 1000);
          const calcHr = ms > 0 ? Math.round(60000 / ms) : 0;
          const deltaY = Math.abs(p2.y - p1.y);
          const deltaMv = (deltaY / scaleY).toFixed(2);

          // Caliper label tooltip box
          const midX = (p1.x + p2.x) / 2;
          const midY = (p1.y + p2.y) / 2 - 18;

          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.fillRect(midX - 70, midY - 14, 140, 24);
          ctx.strokeStyle = '#38BDF8';
          ctx.strokeRect(midX - 70, midY - 14, 140, 24);

          ctx.fillStyle = '#38BDF8';
          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Δt: ${ms} ms (${calcHr} bpm) | ΔV: ${deltaMv} mV`, midX, midY + 2);
          ctx.textAlign = 'left';
        }
      }

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [gainMmPerMv, speedMmPerSec, signalQuality, leadStatus, height, isCaliperActive, caliperPoints]);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl overflow-hidden border border-slate-800 bg-[#060D19] shadow-soft-lg flex flex-col transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : className
      }`}
    >
      {/* Oscilloscope Header Bar */}
      <div className="px-4 sm:px-5 py-2.5 border-b border-slate-800/80 bg-[#0B1526]/90 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2 font-mono">
            <span className={`w-2.5 h-2.5 rounded-full ${isDisplayPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`}></span>
            <span className="font-bold text-slate-100 tracking-wider">ECG LEAD I</span>
          </div>

          <span className="text-slate-600 hidden sm:inline">|</span>

          <span className="font-mono text-[11px] text-slate-300 font-semibold">
            {subjectId} <span className="text-slate-500 font-normal">({patientName})</span>
          </span>

          <span className="text-slate-600 hidden sm:inline">|</span>

          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-slate-400">Frekuensi:</span>
            <span className="text-emerald-400 font-bold">{samplingRate} Hz</span>
          </div>

          <span className="text-slate-600 hidden md:inline">|</span>

          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-slate-400">SQI:</span>
            <span
              className={`font-semibold uppercase ${
                signalQuality === 'good'
                  ? 'text-emerald-400'
                  : signalQuality === 'poor'
                  ? 'text-amber-400'
                  : 'text-rose-400'
              }`}
            >
              {signalQuality}
            </span>
          </div>

          {liveTimestamp && (
            <>
              <span className="text-slate-600 hidden lg:inline">|</span>
              <div className="hidden lg:flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <MaterialIcon name="schedule" size={13} className="text-slate-500" />
                <span className="tabular-nums">{liveTimestamp}</span>
              </div>
            </>
          )}
        </div>

        {/* Oscilloscope Tool Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-[11px] flex-wrap">
          {/* Caliper Tool Toggle */}
          <button
            onClick={() => {
              setIsCaliperActive(!isCaliperActive);
              setCaliperPoints([]);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
              isCaliperActive
                ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Digital Caliper: Klik 2 titik gelombang untuk mengukur interval (ms) dan voltase (mV)"
          >
            <MaterialIcon name="straighten" size={14} />
            <span className="hidden sm:inline">Caliper</span>
          </button>

          {/* Visual Pause Toggle */}
          <button
            onClick={() => setIsDisplayPaused(!isDisplayPaused)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
              isDisplayPaused
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title={isDisplayPaused ? 'Lanjutkan Tampilan Gelombang' : 'Jeda Tampilan Visual (Buffer Tetap Merekam)'}
          >
            <MaterialIcon name={isDisplayPaused ? 'play_arrow' : 'pause'} size={14} />
            <span className="hidden sm:inline">{isDisplayPaused ? 'Lanjut' : 'Jeda'}</span>
          </button>

          {/* Gain Selector */}
          <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-0.5 text-slate-300">
            <span className="text-slate-400">Gain:</span>
            <button
              onClick={() => setGainMmPerMv(gainMmPerMv === 10 ? 20 : gainMmPerMv === 20 ? 5 : 10)}
              className="text-emerald-400 font-bold hover:underline"
              title="Siklus Voltage Gain (5 / 10 / 20 mm/mV)"
            >
              {gainMmPerMv} mm/mV
            </button>
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-0.5 text-slate-300">
            <span className="text-slate-400">Sweep:</span>
            <button
              onClick={() => setSpeedMmPerSec(speedMmPerSec === 25 ? 50 : 25)}
              className="text-blue-400 font-bold hover:underline"
              title="Siklus Speed Sweep (25 / 50 mm/s)"
            >
              {speedMmPerSec} mm/s
            </button>
          </div>

          {/* Snapshot Button */}
          <button
            onClick={handleSnapshot}
            className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition"
            title="Ambil Snapshot Gelombang ECG (PNG Terwatermark)"
          >
            <MaterialIcon name="camera_alt" size={15} />
          </button>

          {/* Audio QRS toggle */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className={`p-1 rounded-lg border transition ${
              isMuted
                ? 'bg-rose-950/40 border-rose-800/80 text-rose-400'
                : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-emerald-400'
            }`}
            title={isMuted ? 'Suara Bunyi QRS Dinonaktifkan' : 'Suara Bunyi QRS Aktif (Web Audio API)'}
          >
            <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} size={15} />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            className="p-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800 transition"
            title={isFullscreen ? 'Keluar Fullscreen' : 'Layar Penuh (Medical Monitor Mode)'}
          >
            <MaterialIcon name={isFullscreen ? 'fullscreen_exit' : 'fullscreen'} size={15} />
          </button>
        </div>
      </div>

      {/* Primary Oscilloscope Canvas */}
      <div className="relative w-full flex-1" style={{ minHeight: isFullscreen ? 'calc(100vh - 80px)' : `${height}px` }}>
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`w-full h-full block ${isCaliperActive ? 'cursor-crosshair' : 'cursor-default'}`}
        />

        {/* Caliper Instructions Overlay */}
        {isCaliperActive && (
          <div className="absolute top-3 left-4 bg-sky-950/90 border border-sky-400/50 text-sky-200 px-3.5 py-1 rounded-full text-xs font-mono font-medium backdrop-blur-md flex items-center gap-2 shadow-soft">
            <MaterialIcon name="straighten" size={14} className="text-sky-400" />
            <span>
              {caliperPoints.length === 0
                ? 'Klik titik awal gelombang'
                : caliperPoints.length === 1
                ? 'Klik titik kedua untuk mengukur'
                : 'Pengukuran selesai. Klik ulang untuk mengukur kembali.'}
            </span>
          </div>
        )}

        {/* Paused Display Overlay Banner */}
        {isDisplayPaused && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-amber-950/80 border border-amber-500/40 text-amber-300 px-3.5 py-1 rounded-full text-xs font-mono font-medium backdrop-blur-md flex items-center gap-2 shadow-soft">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            <span>JEDA TAMPILAN VISUAL (BUFFER TETAP AKTIF)</span>
          </div>
        )}

        {/* Real-time HR overlay badge */}
        <div className="absolute top-3 right-4 bg-slate-950/85 backdrop-blur-md border border-slate-800/90 px-3.5 py-1.5 rounded-xl font-mono flex items-center gap-2.5 shadow-soft">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
          <div className="flex items-baseline gap-1">
            <span className="text-xs text-slate-400">HR:</span>
            <span className="text-lg font-bold text-emerald-400">{heartRate}</span>
            <span className="text-[10px] text-slate-400">BPM</span>
          </div>
          <span className="text-slate-700">|</span>
          <div className="flex items-baseline gap-1">
            <span className="text-xs text-slate-400">SpO2:</span>
            <span className={`text-lg font-bold ${spO2 < 92 ? 'text-rose-400' : 'text-sky-400'}`}>{spO2}</span>
            <span className="text-[10px] text-slate-400">%</span>
          </div>
        </div>
      </div>

      {/* Oscilloscope Calibration Legend */}
      <div className="px-4 sm:px-5 py-2 border-t border-slate-800/80 bg-[#0B1526]/50 flex items-center justify-between text-[10px] font-mono text-slate-400">
        <div className="flex items-center gap-4 flex-wrap">
          <span>Grid Kecil: 0.04s / 0.1mV</span>
          <span>Grid Besar: 0.20s / 0.5mV</span>
          <span className="hidden sm:inline">Pan-Tompkins Bandpass: 0.5 - 40.0 Hz</span>
          <span>Lead I Synthesizer 250 Hz</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-400">
          <MaterialIcon name="check_circle" size={12} />
          <span>Continuous Phase Sync Active</span>
        </div>
      </div>
    </div>
  );
};
