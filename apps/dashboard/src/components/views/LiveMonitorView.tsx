'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { VitalSignCard } from '../ui/VitalSignCard';
import { EcgMonitor } from '../ui/EcgMonitor';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';
import { VIRTUAL_SUBJECTS_CATALOG } from '@/utils/syntheticTelemetry';

interface LiveMonitorViewProps {
  selectedSubjectId: string;
  currentVitals: any;
  ecgSamples: number[];
  currentAlert: any;
  simStatus: 'RUNNING' | 'PAUSED' | 'STOPPED';
  activeScenario: string;
  onAcknowledgeAlert: (alertId: string, note?: string) => void;
  onNavigateToSim: () => void;
  onQuickScenarioChange?: (scenarioId: string) => void;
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
  onQuickScenarioChange,
}) => {
  // Acknowledge Note Modal State
  const [ackModalOpen, setAckModalOpen] = useState(false);
  const [clinicianNote, setClinicianNote] = useState('');

  // Find metadata for current subject
  const subjectMeta = VIRTUAL_SUBJECTS_CATALOG.find((s) => s.id === selectedSubjectId) || {
    id: selectedSubjectId,
    name: `Pasien Virtual ${selectedSubjectId}`,
    age: 58,
    gender: 'Laki-laki',
    room: 'Bangsal Non-ICU · Pemulihan 01',
    diagnosis: 'Pasca Angioplasti Koroner & Hipertensi',
    baselineHr: 74,
    baselineBp: '120/80',
    baselineSpo2: 98,
    deviceId: 'DEV-ECG-001',
    attendingPhysician: 'dr. H. Prasetyo, Sp.JP(K)',
    admissionDate: '2026-11-20',
  };

  const clinicalPresets = [
    'Oksigen nasal kanul 4 Lpm terpasang, saturasi membaik',
    'Posisi pasien semi-fowler, verifikasi elektroda sadapan',
    'Instruksi dokter jaga: evaluasi EKG ulang dalam 15 menit',
    'Parameter hemodinamik diverifikasi oleh perawat jaga bangsal',
  ];

  const handleConfirmAck = () => {
    if (!currentAlert) return;
    onAcknowledgeAlert(currentAlert.id, clinicianNote || clinicalPresets[0]);
    setAckModalOpen(false);
    setClinicianNote('');
  };

  const quickScenarios = [
    { id: 'SC01_NORMAL', label: 'Normal', icon: 'check_circle' },
    { id: 'SC02_TACHYCARDIA', label: 'Takikardia', icon: 'speed' },
    { id: 'SC03_BRADYCARDIA', label: 'Bradikardia', icon: 'pause_circle' },
    { id: 'SC04_TACHYCARDIA_DESATURATION', label: 'Kritis (Desat)', icon: 'error' },
    { id: 'SC05_IRREGULAR_RHYTHM', label: 'Aritmia', icon: 'monitor_heart' },
    { id: 'SC06_HYPOTENSION_TACHYPNEA', label: 'Syok/Hipotensi', icon: 'trending_down' },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <PageHeader
        title={`Pantau Klinis Langsung: ${selectedSubjectId}`}
        subtitle="Osiloskop EKG 1-sadapan 250 Hz dan telemetri 6 parameter tanda vital ruang pemulihan non-ICU."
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
            <span>Kontrol Simulasi</span>
          </button>
        }
      />

      {/* Compact Bedside Patient Profile Card */}
      <div className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 flex items-center justify-center shrink-0">
            <MaterialIcon name="person" size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-heading font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                {subjectMeta.name}
              </h3>
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300">
                {subjectMeta.id}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium">
                {subjectMeta.room}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
              <span>{subjectMeta.age} Tahun &bull; {subjectMeta.gender}</span>
              <span className="hidden sm:inline">&bull;</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">Dx: {subjectMeta.diagnosis}</span>
              <span className="hidden sm:inline">&bull;</span>
              <span>DPJP: {subjectMeta.attendingPhysician}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
          <div className="text-right font-mono text-xs">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">Node IoMT</div>
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 justify-end">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>{subjectMeta.deviceId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Scenario Switcher Strip */}
      {onQuickScenarioChange && (
        <div className="px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft-sm flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0 text-xs font-bold text-slate-700 dark:text-slate-300">
            <MaterialIcon name="speed" size={16} className="text-brand-600 dark:text-brand-400" />
            <span className="hidden sm:inline">Uji Cepat:</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {quickScenarios.map((sc) => {
              const isActive = activeScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => onQuickScenarioChange(sc.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-soft font-bold'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <MaterialIcon name={sc.icon} size={14} filled={isActive} />
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Crisis Alert Banner */}
      {currentAlert && (
        <div className="p-4 rounded-2xl border border-rose-400 dark:border-rose-700/80 bg-rose-50/70 dark:bg-rose-950/40 shadow-glow-critical flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse-subtle">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0 shadow-soft">
              <MaterialIcon name="error" size={22} filled className="animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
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
              onClick={() => setAckModalOpen(true)}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft flex items-center justify-center gap-2 active:scale-95"
            >
              <MaterialIcon name="check_circle" size={16} />
              <span>Konfirmasi Peringatan</span>
            </button>
          </div>
        </div>
      )}

      {/* Oscilloscope ECG Waveform Monitor (Lead I) */}
      <EcgMonitor
        samples={ecgSamples}
        samplingRate={250}
        height={220}
        signalQuality={currentVitals?.signalQuality || 'good'}
        leadStatus={currentVitals?.deviceStatus === 'OFFLINE' ? 'DISCONNECTED' : 'ATTACHED'}
        heartRate={currentVitals?.heartRate}
        spO2={currentVitals?.spO2}
        subjectId={selectedSubjectId}
        patientName={subjectMeta.name}
      />

      {/* Vital Signs Grid (6 Dynamic Medical Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3.5">
        <VitalSignCard
          label="Denyut Jantung"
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
          label="Saturasi O₂ (SpO2)"
          value={currentVitals?.spO2}
          unit="%"
          normalRange="95 - 100"
          iconName="water_drop"
          status={
            currentVitals?.spO2 < 92
              ? currentVitals?.spO2 < 88
                ? 'CRITICAL'
                : 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.spO2 < 94 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="Laju Napas"
          value={currentVitals?.respiratoryRate}
          unit="rpm"
          normalRange="12 - 20"
          iconName="air"
          status={
            currentVitals?.respiratoryRate > 24 || currentVitals?.respiratoryRate < 10
              ? currentVitals?.respiratoryRate > 28 || currentVitals?.respiratoryRate < 8
                ? 'CRITICAL'
                : 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.respiratoryRate > 20 ? 'up' : currentVitals?.respiratoryRate < 12 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="Tekanan Darah"
          value={
            currentVitals?.systolicBp && currentVitals?.diastolicBp
              ? `${currentVitals.systolicBp}/${currentVitals.diastolicBp}`
              : '--/--'
          }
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
          trend={currentVitals?.systolicBp > 140 ? 'up' : currentVitals?.systolicBp < 100 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="Suhu Tubuh"
          value={currentVitals?.bodyTemperature}
          unit="°C"
          normalRange="36.5 - 37.5"
          iconName="thermostat"
          status={
            currentVitals?.bodyTemperature > 38.5 || currentVitals?.bodyTemperature < 35.0
              ? 'CRITICAL'
              : currentVitals?.bodyTemperature > 37.8 || currentVitals?.bodyTemperature < 36.0
              ? 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.bodyTemperature > 37.5 ? 'up' : currentVitals?.bodyTemperature < 36.0 ? 'down' : 'stable'}
        />

        <VitalSignCard
          label="Kualitas Sinyal"
          value={currentVitals?.signalQuality ? currentVitals.signalQuality.toUpperCase() : 'GOOD'}
          unit="SQI"
          normalRange="GOOD / FAIR"
          iconName="sensors"
          status={
            currentVitals?.signalQuality === 'unreliable'
              ? 'DATA_UNRELIABLE'
              : currentVitals?.signalQuality === 'poor'
              ? 'WARNING'
              : 'NORMAL'
          }
          trend={currentVitals?.signalQuality === 'unreliable' || currentVitals?.signalQuality === 'poor' ? 'down' : 'stable'}
        />
      </div>

      {/* Detailed Clinical Acknowledgment Modal */}
      {ackModalOpen && currentAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#111C2E] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-600 text-white">
                  <MaterialIcon name="clinical_notes" size={20} />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                    Konfirmasi Tinjauan Klinis (Acknowledge Alert)
                  </h3>
                  <span className="font-mono text-[11px] text-slate-400">
                    ID Peringatan: {currentAlert.id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setAckModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1 font-mono text-xs">
              <div className="text-slate-500">Ringkasan Anomali:</div>
              <div className="font-bold text-rose-600 dark:text-rose-400 font-sans">{currentAlert.summary}</div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Pilih Tindakan / Catatan Klinis Cepat:
              </label>
              <div className="space-y-1.5">
                {clinicalPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setClinicianNote(preset)}
                    className={`w-full text-left p-2.5 rounded-xl border text-xs transition ${
                      clinicianNote === preset
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    &bull; {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Catatan Tambahan Operator (Opsional):
              </label>
              <textarea
                value={clinicianNote}
                onChange={(e) => setClinicianNote(e.target.value)}
                placeholder="Tuliskan tindakan medis atau catatan verifikasi..."
                rows={2}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-brand-500 font-sans"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setAckModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmAck}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft flex items-center gap-2"
              >
                <MaterialIcon name="check" size={16} />
                <span>Simpan & Acknowledge</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
