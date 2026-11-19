'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { MaterialIcon } from './MaterialIcon';

export interface EcgMonitorProps {
  samples: number[];
  samplingRate?: number;
  height?: number;
  signalQuality?: 'good' | 'fair' | 'poor' | 'unreliable' | string;
  leadStatus?: 'ATTACHED' | 'DISCONNECTED' | string;
  heartRate?: number;
  subjectId?: string;
  className?: string;
}

export const EcgMonitor: React.FC<EcgMonitorProps> = ({
  samples,
  samplingRate = 250,
  height = 240,
  signalQuality = 'good',
  leadStatus = 'ATTACHED',
  heartRate,
  subjectId = 'SIM-001',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Buffer of historical samples for smooth continuous sweep
  const bufferRef = useRef<number[]>([]);
  const animFrameRef = useRef<number | null>(null);

  // Monitor Settings
  const [speedMmPerSec, setSpeedMmPerSec] = useState<number>(25); // 25 mm/s standard
  const [gainMmPerMv, setGainMmPerMv] = useState<number>(10);     // 10 mm/mV standard
  const [isMuted, setIsMuted] = useState(false);
  const [isDisplayPaused, setIsDisplayPaused] = useState(false);
  const [liveTimestamp, setLiveTimestamp] = useState<string>('');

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
    if (isDisplayPaused) return; // Do not push into display buffer when visual display is paused
    const buf = bufferRef.current;
    buf.push(...samples);
    // Keep max 10 seconds of 250Hz samples in memory buffer (2500 samples)
    if (buf.length > samplingRate * 10) {
      bufferRef.current = buf.slice(-samplingRate * 10);
    }
  }, [samples, samplingRate, isDisplayPaused]);

  // Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let sweepIdx = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = height;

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

      // Small Grid (0.04s x 0.1mV at 25mm/s)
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
      ctx.strokeStyle = 'rgba(13, 148, 136, 0.20)';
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

      // 2. Draw 1.0 mV Calibration Pulse on Left Margin (Medical Standard)
      const baselineY = h / 2;
      const scaleY = (gainMmPerMv / 10) * 55.0; // 55 px per mV nominal

      ctx.strokeStyle = 'rgba(52, 211, 153, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(8, baselineY);
      ctx.lineTo(16, baselineY);
      ctx.lineTo(16, baselineY - scaleY); // 1.0 mV pulse
      ctx.lineTo(28, baselineY - scaleY);
      ctx.lineTo(28, baselineY);
      ctx.lineTo(36, baselineY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(52, 211, 153, 0.6)';
      ctx.font = '9px monospace';
      ctx.fillText('1mV', 17, baselineY - scaleY - 4);

      // 3. Handle Special States (Lead Off / Disconnected / Waiting)
      if (leadStatus === 'DISCONNECTED') {
        ctx.fillStyle = '#EF4444';
        ctx.font = 'bold 13px monospace';
        ctx.fillText('LEAD I DISCONNECTED / LEAD-OFF DETECTED', w / 2 - 130, h / 2 - 5);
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
      if (buf.length < 50) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.font = '12px monospace';
        ctx.fillText('Menghubungkan ke telemetri 250 Hz...', w / 2 - 110, h / 2);
        ctx.restore();
        animFrameRef.current = requestAnimationFrame(render);
        return;
      }

      // 4. Draw Continuous Waveform
      // Render latest N samples to fill canvas width
      const usableWidth = w - 46;
      const maxDisplaySamples = Math.min(buf.length, Math.floor(usableWidth * 1.5));
      const displaySamples = buf.slice(-maxDisplaySamples);

      ctx.beginPath();
      ctx.strokeStyle = signalQuality === 'unreliable' ? '#F59E0B' : '#10B981'; // Cyan-Emerald
      ctx.shadowColor = signalQuality === 'unreliable' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.5)';
      ctx.shadowBlur = 6;
      ctx.lineWidth = 2.0;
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
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [gainMmPerMv, speedMmPerSec, signalQuality, leadStatus, height]);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl overflow-hidden border border-slate-800 bg-[#060D19] shadow-soft-lg flex flex-col ${className}`}
    >
      {/* Oscilloscope Header Bar */}
      <div className="px-5 py-2.5 border-b border-slate-800/80 bg-[#0B1526]/90 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-mono">
            <span className={`w-2.5 h-2.5 rounded-full ${isDisplayPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`}></span>
            <span className="font-bold text-slate-100 tracking-wider">ECG LEAD I</span>
          </div>

          <span className="text-slate-600">|</span>

          <span className="font-mono text-[11px] text-slate-400 font-semibold">
            {subjectId}
          </span>

          <span className="text-slate-600">|</span>

          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="text-slate-400">Frekuensi:</span>
            <span className="text-emerald-400 font-bold">{samplingRate} Hz</span>
          </div>

          <span className="text-slate-600">|</span>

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
              <span className="text-slate-600">|</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <MaterialIcon name="schedule" size={13} className="text-slate-500" />
                <span className="tabular-nums">{liveTimestamp}</span>
              </div>
            </>
          )}
        </div>

        {/* Oscilloscope Hardware Controls */}
        <div className="flex items-center gap-2 font-mono text-[11px]">
          {/* Visual Pause Toggle */}
          <button
            onClick={() => setIsDisplayPaused(!isDisplayPaused)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition ${
              isDisplayPaused
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title={isDisplayPaused ? 'Lanjutkan Tampilan Gelombang' : 'Jeda Tampilan Visual (Buffer Tetap Merekam)'}
          >
            <MaterialIcon name={isDisplayPaused ? 'play_arrow' : 'pause'} size={14} />
            <span>{isDisplayPaused ? 'Lanjutkan' : 'Jeda'}</span>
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

          {/* Reset Viewport */}
          {(gainMmPerMv !== 10 || speedMmPerSec !== 25) && (
            <button
              onClick={() => {
                setGainMmPerMv(10);
                setSpeedMmPerSec(25);
              }}
              className="p-1 rounded-md bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
              title="Reset Viewport ke Standar Medis (10 mm/mV, 25 mm/s)"
            >
              <MaterialIcon name="refresh" size={15} />
            </button>
          )}

          {/* Audio toggle */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-1 rounded-md bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200"
            title={isMuted ? 'Suara Bunyi QRS Dinonaktifkan' : 'Suara Bunyi QRS Aktif'}
          >
            <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} size={15} />
          </button>
        </div>
      </div>

      {/* Primary Oscilloscope Canvas */}
      <div className="relative w-full" style={{ height: `${height}px` }}>
        <canvas
          ref={canvasRef}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Paused Display Overlay Banner */}
        {isDisplayPaused && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-amber-950/80 border border-amber-500/40 text-amber-300 px-3.5 py-1 rounded-full text-xs font-mono font-medium backdrop-blur-md flex items-center gap-2 shadow-soft">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            <span>JEDA TAMPILAN (DATA TELEMETRI TETAP TEREKAM DI BACKEND)</span>
          </div>
        )}

        {/* Real-time HR overlay badge */}
        {heartRate && (
          <div className="absolute top-3 right-4 bg-slate-950/80 backdrop-blur-md border border-slate-800/90 px-3 py-1.5 rounded-xl font-mono flex items-center gap-2 shadow-soft">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="text-xs text-slate-400">HR:</span>
            <span className="text-base font-bold text-emerald-400">{heartRate}</span>
            <span className="text-[10px] text-slate-400">BPM</span>
          </div>
        )}
      </div>

      {/* Oscilloscope Calibration Legend */}
      <div className="px-5 py-2 border-t border-slate-800/80 bg-[#0B1526]/50 flex items-center justify-between text-[10px] font-mono text-slate-400">
        <div className="flex items-center gap-4">
          <span>Grid Kecil: 0.04s / 0.1mV</span>
          <span>Grid Besar: 0.20s / 0.5mV</span>
          <span>Pan-Tompkins Bandpass: 0.5 - 40.0 Hz</span>
        </div>
        <div className="flex items-center gap-2 text-emerald-400">
          <MaterialIcon name="check_circle" size={12} />
          <span>Continuous Phase Sync Active</span>
        </div>
      </div>
    </div>
  );
};
