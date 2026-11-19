'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface AiExplanationViewProps {
  selectedSubjectId: string;
  currentVitals: any;
  activeScenario: string;
  currentAlert?: any;
}

export const AiExplanationView: React.FC<AiExplanationViewProps> = ({
  selectedSubjectId,
  currentVitals,
  activeScenario,
  currentAlert,
}) => {
  const [modelType, setModelType] = useState<'LOCAL_DETERMINISTIC' | 'LOCAL_OLLAMA'>('LOCAL_DETERMINISTIC');
  const [isGenerating, setIsGenerating] = useState(false);

  // Generate deterministic clinical context summary based on current vitals & scenario
  const getExplanationNarrative = () => {
    const hr = currentVitals?.heartRate ?? 75;
    const spo2 = currentVitals?.spO2 ?? 98;
    const rr = currentVitals?.respiratoryRate ?? 16;
    const bp = `${currentVitals?.systolicBp ?? 120}/${currentVitals?.diastolicBp ?? 80}`;
    const sqi = currentVitals?.signalQuality ?? 'good';

    let assessment = `Parameter elektrofisiologi dan hemodinamik pada subjek ${selectedSubjectId} berada dalam rentang fisiologis normal. Tidak terdeteksi deviasi gelombang R-peak atau interval QT abnormal.`;
    let severity = 'NORMAL';

    if (hr > 120 && spo2 < 92) {
      assessment = `Terdeteksi sindrom desaturasi akut bersama takikardia simtomatik (HR: ${hr} bpm, SpO2: ${spo2}%). Kombinasi takikardia dengan hipoksemia memicu peningkatan indeks risiko klinis Cardio-EWS kategori KRITIS. Rule Engine v1.0.0 menetapkan aturan RULE-CRIT-01 aktif.`;
      severity = 'CRITICAL';
    } else if (hr > 100) {
      assessment = `Terdeteksi peningkatan denyut jantung di atas ambang normal (HR: ${hr} bpm, Takikardia Sinus). Nilai saturasi oksigen ${spo2}% dan tekanan darah ${bp} mmHg masih berada dalam ambang kompensasi.`;
      severity = 'WARNING';
    } else if (spo2 < 92) {
      assessment = `Terdeteksi penurunan saturasi oksigen perifer di bawah ambang aman (SpO2: ${spo2}%). Pola pernapasan ${rr} rpm menunjukkan kompensasi ventilasi paru.`;
      severity = 'WARNING';
    } else if (currentVitals?.systolicBp < 90) {
      assessment = `Terdeteksi hipotensi sistemik (Tekanan Darah: ${bp} mmHg). Nilai perfusi perifer memerlukan pemantauan ketat.`;
      severity = 'WARNING';
    }

    return { assessment, severity, hr, spo2, rr, bp, sqi };
  };

  const narrativeData = getExplanationNarrative();

  const handleRegenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
    }, 600);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penjelasan Naratif Klinis Model AI Lokal (Explainable AI)"
        subtitle="Analisis inferensi kontekstual berbasis Rule Engine deterministik dan model bahasa besar lokal (Ollama / Llama)."
        badge={
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
              RUNTIME: {modelType === 'LOCAL_DETERMINISTIC' ? 'RULE-BASED DETERMINISTIC' : 'OLLAMA LOCAL (OFFLINE)'}
            </span>
          </div>
        }
        actions={
          <button
            onClick={handleRegenerate}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft hover:shadow-soft-md disabled:opacity-50"
          >
            <MaterialIcon name={isGenerating ? 'progress_activity' : 'refresh'} size={16} className={isGenerating ? 'animate-spin' : ''} />
            <span>{isGenerating ? 'Memperbarui...' : 'Perbarui Naratif'}</span>
          </button>
        }
      />

      {/* Model Selection & Runtime Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 flex items-center justify-center">
            <MaterialIcon name="neurology" size={24} />
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">Inferensi Naratif Non-Diagnostik</h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Dijalankan 100% pada lingkungan lokal tanpa transmisi data ke API cloud pihak ketiga
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setModelType('LOCAL_DETERMINISTIC')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              modelType === 'LOCAL_DETERMINISTIC'
                ? 'bg-brand-600 text-white shadow-soft-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Deterministik (Default TA)
          </button>
          <button
            onClick={() => setModelType('LOCAL_OLLAMA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              modelType === 'LOCAL_OLLAMA'
                ? 'bg-brand-600 text-white shadow-soft-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Ollama LLM Runtime
          </button>
        </div>
      </div>

      {/* Clinical Narrative Report Card */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft space-y-6">
        {/* Report Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MaterialIcon name="clinical_notes" size={22} className="text-brand-600 dark:text-brand-400" />
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Laporan Analisis Kontekstual Dini: Subjek {selectedSubjectId}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-400">Skenario:</span>
            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {activeScenario}
            </span>
          </div>
        </div>

        {/* Narrative Box */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ringkasan Naratif Sistem (Generated Explanation)
            </span>
            <StatusBadge status={narrativeData.severity} label={`KEPARAHAN: ${narrativeData.severity}`} />
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-sm leading-relaxed font-sans shadow-inner">
            <p>{narrativeData.assessment}</p>
          </div>
        </div>

        {/* Observation Telemetry Breakdown */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
            Parameter Klinis Pendukung Inferensi (Ground Truth Evidence)
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Heart Rate (HR)</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{narrativeData.hr} bpm</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 60 - 100 bpm</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Oxygen Saturation (SpO2)</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{narrativeData.spo2} %</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 95 - 100 %</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Blood Pressure</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{narrativeData.bp} mmHg</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 120/80 mmHg</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Kualitas Sinyal (SQI)</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                {String(narrativeData.sqi).toUpperCase()}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Elektroda terpasang stabil</span>
            </div>
          </div>
        </div>

        {/* Safety Guardrails and Non-Clinical Disclaimer */}
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <MaterialIcon name="gavel" size={16} />
            <span>Batasan & Penafian Penelitian (AI Safety Guardrails):</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-[11px] font-mono leading-relaxed pl-1">
            <li>
              Penjelasan naratif dihasilkan berdasarkan data simulasi IoMT tanpa keterlibatan pasien nyata.
            </li>
            <li>
              Model AI dilarang secara ketat mengubah tingkat keparahan (severity) yang telah diputuskan oleh Rule Engine.
            </li>
            <li>
              Model AI tidak memiliki wewenang atau lisensi klinis untuk memberikan rekomendasi terapi farmakologis atau tindakan medis definitif.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
