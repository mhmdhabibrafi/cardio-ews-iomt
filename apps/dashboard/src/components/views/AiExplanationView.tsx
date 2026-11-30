'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface AiExplanationViewProps {
  apiUrl: string;
  selectedSubjectId: string;
  currentVitals: any;
  activeScenario: string;
  currentAlert?: any;
  signalFeatures?: any;
}

interface BackendExplainPayload {
  explanation: {
    summary: string;
    severity: string;
    observations: Array<{ metric: string; status: string; detail: string }>;
    triggeredRules: string[];
    limitations: string[];
    disclaimer: string;
  };
  audit: {
    id: string;
    alertId: string;
    modelName: string;
    modelVersion: string;
    promptVersion: string;
    inputHash: string;
    validationStatus: 'VALID' | 'SCHEMA_ERROR' | 'FALLBACK_GENERATED';
    latencyMs: number;
    createdAt: string;
  };
  evaluatedAlert: {
    id: string;
    subjectId: string;
    severity: string;
    triggeredRules: any[];
    vitalsSnapshot: any;
  };
  signalFeatures?: any;
  runtimeUsed: string;
  ollamaAttempted: boolean;
}

export const AiExplanationView: React.FC<AiExplanationViewProps> = ({
  apiUrl,
  selectedSubjectId,
  currentVitals,
  activeScenario,
  currentAlert,
  signalFeatures,
}) => {
  const [modelType, setModelType] = useState<'LOCAL_DETERMINISTIC' | 'LOCAL_OLLAMA'>('LOCAL_DETERMINISTIC');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<BackendExplainPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const requestExplanation = useCallback(
    async (mode: 'LOCAL_DETERMINISTIC' | 'LOCAL_OLLAMA') => {
      setIsGenerating(true);
      setError(null);
      try {
        const res = await fetch(`${apiUrl}/ai/explain`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            alertId: currentAlert?.id,
            subjectId: selectedSubjectId,
            vitals: currentVitals,
            mode: mode === 'LOCAL_OLLAMA' ? 'ollama' : 'deterministic',
          }),
        });
        if (!res.ok) {
          throw new Error(`Backend mengembalikan status HTTP ${res.status}`);
        }
        const json = await res.json();
        setResult(json.data);
      } catch (err: any) {
        setError(
          `Backend API (${apiUrl}/ai/explain) belum dapat dijangkau: ${err?.message || 'Network error'}. Jalankan API untuk inferensi & audit nyata.`
        );
      } finally {
        setIsGenerating(false);
      }
    },
    [apiUrl, currentAlert?.id, selectedSubjectId, currentVitals]
  );

  useEffect(() => {
    requestExplanation(modelType);
    // Re-run automatically when subject, alert ID, or runtime mode changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSubjectId, currentAlert?.id, modelType]);

  const effectiveVitals = result?.evaluatedAlert?.vitalsSnapshot || currentVitals || {};
  const effectiveFeatures = result?.signalFeatures || signalFeatures;
  const severity = result?.explanation?.severity || currentAlert?.severity || 'NORMAL';
  const hr = effectiveVitals.heartRate ?? 75;
  const spo2 = effectiveVitals.spO2 ?? 98;
  const bp = `${effectiveVitals.systolicBp ?? 120}/${effectiveVitals.diastolicBp ?? 80}`;
  const sqi = effectiveVitals.signalQuality ?? 'good';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penjelasan Naratif AI Lokal (Explainable AI)"
        subtitle="Narasi non-diagnostik terhubung ke backend LocalLlmService, Rule Engine v1.0.0, dan audit hash SHA-256."
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden xl:inline-flex font-mono text-[11px] px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {result?.runtimeUsed || (modelType === 'LOCAL_DETERMINISTIC' ? 'DETERMINISTIC_SAFE_FALLBACK' : 'OLLAMA_LOCAL')}
            </span>
            <button
              onClick={() => requestExplanation(modelType)}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft hover:shadow-soft-md disabled:opacity-50"
            >
              <MaterialIcon
                name={isGenerating ? 'progress_activity' : 'refresh'}
                size={16}
                className={isGenerating ? 'animate-spin' : ''}
              />
              <span>{isGenerating ? 'Memproses Inferensi...' : 'Perbarui Naratif'}</span>
            </button>
          </div>
        }
      />

      {/* Model Selection & Runtime Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 flex items-center justify-center">
            <MaterialIcon name="neurology" size={24} />
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">
              Inferensi Naratif Non-Diagnostik (Air-Gapped Local)
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Diproses melalui endpoint backend <code className="font-mono">POST /ai/explain</code> dengan validasi skema Zod &amp; fallback otomatis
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
            Deterministik (Rule Engine)
          </button>
          <button
            onClick={() => setModelType('LOCAL_OLLAMA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              modelType === 'LOCAL_OLLAMA'
                ? 'bg-brand-600 text-white shadow-soft-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            Ollama Local LLM
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <MaterialIcon name="error" size={18} />
          <span>{error}</span>
        </div>
      )}

      {result?.ollamaAttempted && result.audit.validationStatus === 'FALLBACK_GENERATED' && (
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
          <MaterialIcon name="warning" size={18} />
          <span>
            Daemon Ollama lokal (port 11434) tidak aktif/timeout. Sistem secara otomatis mengaktifkan{' '}
            <strong>Deterministic Safe Fallback</strong> tanpa downtime dan tetap mempertahankan tingkat keparahan Rule Engine.
          </span>
        </div>
      )}

      {/* Clinical Narrative Report Card */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft space-y-6">
        {/* Report Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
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
              Ringkasan Naratif Sistem (Backend LLM / Rule Engine Output)
            </span>
            <StatusBadge status={severity} label={`KEPARAHAN: ${severity}`} />
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-sm leading-relaxed font-sans shadow-inner space-y-3">
            <p>
              {result?.explanation?.summary ||
                'Memuat analisis kontekstual dari backend Rule Engine & LocalLlmService...'}
            </p>

            {result?.explanation?.observations && result.explanation.observations.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-[11px] font-mono font-bold uppercase text-slate-500">
                  Observasi Aturan Terpicu:
                </span>
                <ul className="list-disc list-inside text-xs space-y-1 text-slate-700 dark:text-slate-300">
                  {result.explanation.observations.map((obs, idx) => (
                    <li key={idx}>
                      <strong className="font-mono">{obs.metric}</strong> [{obs.status}]: {obs.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {result?.explanation?.triggeredRules && result.explanation.triggeredRules.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                {result.explanation.triggeredRules.map((ruleId) => (
                  <span
                    key={ruleId}
                    className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                  >
                    {ruleId}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Observation Telemetry & ECG Features Breakdown */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-3">
            Bukti Parameter Klinis &amp; Ekstraksi Sinyal ECG 1-Sadapan
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Heart Rate</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{hr} bpm</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 60–100</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">SpO2</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{spo2} %</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 95–100</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Tekanan Darah</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">{bp} mmHg</span>
              <span className="text-[10px] text-slate-500 block mt-1">Normal: 120/80</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">Kualitas (SQI)</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 text-base">
                {String(sqi).toUpperCase()}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">
                {effectiveFeatures?.leadOff ? 'Lead-Off Terdeteksi' : 'Lead I Aktif'}
              </span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">HRV RMSSD</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">
                {effectiveFeatures?.rmssdMs != null && effectiveFeatures.rmssdMs > 0
                  ? `${effectiveFeatures.rmssdMs} ms`
                  : 'Menunggu'}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Ambang: &gt; 80 ms</span>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <span className="text-slate-400 block text-[11px] mb-1">RR Std (SDNN)</span>
              <span className="font-bold text-slate-900 dark:text-slate-100 text-base">
                {effectiveFeatures?.rrStdMs != null && effectiveFeatures.rrStdMs > 0
                  ? `${effectiveFeatures.rrStdMs} ms`
                  : 'Menunggu'}
              </span>
              <span className="text-[10px] text-slate-500 block mt-1">Ambang: &gt; 90 ms</span>
            </div>
          </div>
        </div>

        {/* Cryptographic Audit Metadata from Backend */}
        {result?.audit && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 font-mono text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <span className="text-slate-400 block">Model / Engine</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{result.audit.modelName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Status Validasi Zod</span>
              <span className="font-bold text-brand-600 dark:text-brand-400">{result.audit.validationStatus}</span>
            </div>
            <div>
              <span className="text-slate-400 block">Latensi Inferensi</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{result.audit.latencyMs} ms</span>
            </div>
            <div>
              <span className="text-slate-400 block">Input SHA-256 Hash</span>
              <span className="font-bold text-slate-800 dark:text-slate-200" title={result.audit.inputHash}>
                {result.audit.inputHash.slice(0, 16)}...
              </span>
            </div>
          </div>
        )}

        {/* Safety Guardrails and Non-Clinical Disclaimer */}
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <MaterialIcon name="gavel" size={16} />
            <span>Batasan &amp; Penafian Penelitian (AI Safety Guardrails):</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-[11px] font-mono leading-relaxed pl-1">
            {(result?.explanation?.limitations || [
              'Penjelasan naratif dihasilkan berdasarkan data simulasi IoMT tanpa keterlibatan pasien nyata.',
              'Model AI dilarang secara ketat mengubah tingkat keparahan (severity) yang telah diputuskan oleh Rule Engine.',
            ]).map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
            <li>{result?.explanation?.disclaimer || 'PROTOTIPE PENELITIAN. DATA SIMULASI. BUKAN REKOMENDASI DIAGNOSTIK MEDIS.'}</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
