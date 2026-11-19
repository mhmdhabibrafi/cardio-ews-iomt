'use client';

import React from 'react';
import { PageHeader } from '../ui/PageHeader';
import { VitalSignCard } from '../ui/VitalSignCard';
import { EcgMonitor } from '../ui/EcgMonitor';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface LiveMonitorViewProps {
  selectedSubjectId: string;
  currentVitals: any;
  ecgSamples: number[];
  currentAlert: any;
  simStatus: 'RUNNING' | 'PAUSED' | 'STOPPED';
  activeScenario: string;
  onAcknowledgeAlert: (alertId: string) => void;
  onNavigateToSim: () => void;
}

export const LiveMonitorView: React.FC<LiveMonitorViewProps> = ({
  selectedSubjectId,
  currentVitals,
  ecgSamples,
  currentAlert,
  simStatus,
  activeScenario,
  onAcknowledgeAlert,
  onNavigateToSim,
}) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={`Stasiun Pemantauan Klinis: ${selectedSubjectId}`}
        subtitle="Visualisasi osiloskop elektrokardiogram 250 Hz dan 6 kartu tanda vital waktu-nyata."
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={simStatus} label={`STATUS: ${simStatus}`} />
            <span className="hidden sm:inline-block font-mono text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {activeScenario}
            </span>
          </div>
        }
        actions={
          <button
            onClick={onNavigateToSim}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs transition shadow-soft-sm"
          >
            <MaterialIcon name="speed" size={16} />
            <span>Ubah Parameter Simulasi</span>
          </button>
        }
      />

      {/* Active Crisis Alert Banner (If present on selected subject) */}
      {currentAlert && (
        <div className="p-4 sm:p-5 rounded-2xl border border-rose-400 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/40 shadow-glow-critical flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse-subtle">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0 shadow-soft">
              <MaterialIcon name="error" size={24} filled className="animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-extrabold uppercase px-2 py-0.5 rounded bg-rose-600 text-white">
                  PERINGATAN {currentAlert.severity}
                </span>
                <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                  {selectedSubjectId} &bull; Sesi Aktif
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm font-semibold text-rose-900 dark:text-rose-200">
                {currentAlert.summary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => onAcknowledgeAlert(currentAlert.id)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft flex items-center justify-center gap-2"
            >
              <MaterialIcon name="check_circle" size={16} />
              <span>Acknowledge Alert</span>
            </button>
          </div>
        </div>
      )}

      {/* Oscilloscope ECG Waveform Monitor (Lead I) */}
      <EcgMonitor
        samples={ecgSamples}
        samplingRate={250}
        height={240}
        signalQuality={currentVitals?.signalQuality || 'good'}
        leadStatus={currentVitals?.deviceStatus === 'OFFLINE' ? 'DISCONNECTED' : 'ATTACHED'}
        heartRate={currentVitals?.heartRate}
        subjectId={selectedSubjectId}
      />

      {/* Vital Signs Grid (6 Dynamic Medical Cards - Adaptive 3-col on laptop, 6-col on 2xl) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4">
        <VitalSignCard
          label="Heart Rate"
          value={currentVitals?.heartRate}
          unit="bpm"
          normalRange="60 - 100"
          iconName="monitor_heart"
          status={
            currentVitals?.heartRate > 100 || currentVitals?.heartRate < 50
              ? currentVitals?.heartRate > 140 || currentVitals?.heartRate < 40
                ? 'CRITICAL'
                : 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.heartRate > 100 ? 'up' : currentVitals?.heartRate < 60 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="SpO2"
          value={currentVitals?.spO2}
          unit="%"
          normalRange="95 - 100"
          iconName="bolt"
          status={
            currentVitals?.spO2 < 92
              ? currentVitals?.spO2 < 88
                ? 'CRITICAL'
                : 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.spO2 < 92 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="Respiration"
          value={currentVitals?.respiratoryRate}
          unit="rpm"
          normalRange="12 - 20"
          iconName="speed"
          status={
            currentVitals?.respiratoryRate > 24 || currentVitals?.respiratoryRate < 10
              ? currentVitals?.respiratoryRate > 28 || currentVitals?.respiratoryRate < 8
                ? 'CRITICAL'
                : 'WARNING'
              : 'NORMAL'
          }
        />

        <VitalSignCard
          label="Blood Pressure"
          value={currentVitals?.systolicBp && currentVitals?.diastolicBp ? `${currentVitals.systolicBp}/${currentVitals.diastolicBp}` : '--/--'}
          unit="mmHg"
          normalRange="120/80"
          iconName="analytics"
          status={
            currentVitals?.systolicBp < 90 || currentVitals?.systolicBp > 180
              ? 'CRITICAL'
              : currentVitals?.systolicBp < 100 || currentVitals?.systolicBp > 140
              ? 'WARNING'
              : 'NORMAL'
          }
        />

        <VitalSignCard
          label="Temperature"
          value={currentVitals?.bodyTemperature}
          unit="°C"
          normalRange="36.5 - 37.5"
          iconName="monitoring"
          status={
            currentVitals?.bodyTemperature > 38.5 || currentVitals?.bodyTemperature < 35.0
              ? 'CRITICAL'
              : currentVitals?.bodyTemperature > 37.8 || currentVitals?.bodyTemperature < 36.0
              ? 'WARNING'
              : 'NORMAL'
          }
        />

        <VitalSignCard
          label="Signal Quality"
          value={currentVitals?.signalQuality ? currentVitals.signalQuality.toUpperCase() : 'GOOD'}
          unit="SQI"
          normalRange="good / fair"
          iconName="sensors"
          status={
            currentVitals?.signalQuality === 'unreliable'
              ? 'DATA_UNRELIABLE'
              : currentVitals?.signalQuality === 'poor'
              ? 'WARNING'
              : 'NORMAL'
          }
        />
      </div>
    </div>
  );
};
