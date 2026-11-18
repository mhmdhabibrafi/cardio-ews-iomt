'use client';

import React, { useEffect, useRef } from 'react';

interface EcgCanvasProps {
  samples: number[];
  samplingRate?: number;
  height?: number;
  signalQuality?: string;
  leadStatus?: string;
}

export const EcgCanvas: React.FC<EcgCanvasProps> = ({
  samples,
  samplingRate = 250,
  height = 220,
  signalQuality = 'good',
  leadStatus = 'ATTACHED',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const h = canvas.height;

    // Clear Canvas
    ctx.clearRect(0, 0, width, h);

    // Draw ECG Grid (Standard medical 1mm / 5mm grid scale)
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 0.5;

    const smallGrid = 10;
    const largeGrid = 50;

    // Small grid
    ctx.beginPath();
    for (let x = 0; x < width; x += smallGrid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y < h; y += smallGrid) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Large grid
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let x = 0; x < width; x += largeGrid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y < h; y += largeGrid) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    if (leadStatus === 'DISCONNECTED') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('LEAD OFF / DISCONNECTED', width / 2 - 90, h / 2);
      return;
    }

    if (!samples || samples.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px monospace';
      ctx.fillText('Menunggu telemetri sinyal ECG...', width / 2 - 100, h / 2);
      return;
    }

    // Baseline at vertical center
    const baselineY = h / 2;
    // Scale: 1 mV = ~60 pixels
    const scaleY = 60.0;

    // Waveform stroke
    ctx.beginPath();
    ctx.strokeStyle = signalQuality === 'unreliable' ? '#f59e0b' : '#10b981';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const stepX = width / samples.length;

    for (let i = 0; i < samples.length; i++) {
      const x = i * stepX;
      // Invert Y because canvas Y points downwards
      const y = baselineY - samples[i] * scaleY;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Voltage calibration pulse marker on left (1 mV square wave standard)
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, baselineY);
    ctx.lineTo(15, baselineY);
    ctx.lineTo(15, baselineY - scaleY);
    ctx.lineTo(25, baselineY - scaleY);
    ctx.lineTo(25, baselineY);
    ctx.lineTo(30, baselineY);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = '10px monospace';
    ctx.fillText('1 mV', 12, baselineY - scaleY - 4);
    ctx.fillText('25 mm/s | 250 Hz Lead I', width - 140, h - 10);
  }, [samples, height, signalQuality, leadStatus]);

  return (
    <div className="relative rounded-lg overflow-hidden border border-emerald-950/80 shadow-inner bg-slate-950">
      <canvas
        ref={canvasRef}
        width={900}
        height={height}
        className="w-full h-auto block"
      />
      <div className="absolute top-2 left-3 flex items-center gap-3 text-xs font-mono">
        <span className="text-emerald-400 font-bold tracking-wider">ECG LEAD I</span>
        <span className="text-slate-400">|</span>
        <span className={signalQuality === 'good' ? 'text-emerald-400' : 'text-amber-400'}>
          SQI: {signalQuality.toUpperCase()}
        </span>
      </div>
    </div>
  );
};
