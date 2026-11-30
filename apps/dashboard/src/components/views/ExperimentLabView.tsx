'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

export interface ExperimentRunConfig {
  scenarioId: string;
  durationSeconds: number;
  subjectCount: number;
  randomSeed: number;
  withLlm: boolean;
}

interface ExperimentLabViewProps {
  experiments: any[];
  scenarios: any[];
  onRunExperiment: (config: ExperimentRunConfig) => Promise<void>;
  apiUrl: string;
}

export const ExperimentLabView: React.FC<ExperimentLabViewProps> = ({
  experiments,
  scenarios,
  onRunExperiment,
  apiUrl,
}) => {
  const [selectedScenario, setSelectedScenario] = useState('SC04_TACHYCARDIA_DESATURATION');
  const [duration, setDuration] = useState(60);
  const [subjectCount, setSubjectCount] = useState(1);
  const [randomSeed, setRandomSeed] = useState(42);
  const [withLlm, setWithLlm] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runMessage, setRunMessage] = useState<string | null>(null);

  const executeRun = async (cfg: ExperimentRunConfig) => {
    setIsRunning(true);
    setRunMessage(null);
    try {
      await onRunExperiment(cfg);
      setRunMessage(
        `Sesi eksperimen terkontrol selesai untuk ${cfg.scenarioId} (${cfg.subjectCount} subjek, ${cfg.durationSeconds}s, seed=${cfg.randomSeed}).`
      );
    } catch (err: any) {
      setRunMessage(err?.message || 'Gagal menjalankan sesi eksperimen. Pastikan Backend API aktif dan login sebagai ADMIN/RESEARCHER.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleStartRun = () =>
    executeRun({
      scenarioId: selectedScenario,
      durationSeconds: duration,
      subjectCount,
      randomSeed,
      withLlm,
    });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laboratorium Eksperimen (Tugas Akhir Research Runner)"
        subtitle="Orkestrator pengujian evaluasi kuantitatif nyata: pengukuran TP/FP/TN/FN, presisi, recall, F1-score, dan latensi deteksi."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            {experiments.length} SESI TEREKAM
          </span>
        }
      />

      {/* Experiment Configuration Setup Card */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MaterialIcon name="tune" size={20} className="text-brand-600 dark:text-brand-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Konfigurasi Parameter Eksperimen Terkontrol
            </h3>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={withLlm}
              onChange={(e) => setWithLlm(e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>Sertakan Benchmark Inferensi LLM</span>
          </label>
        </div>

        {runMessage && (
          <div className="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs flex items-center gap-2">
            <MaterialIcon name="info" size={16} />
            <span>{runMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Scenario Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Skenario Uji Fisiologis
            </label>
            <select
              value={selectedScenario}
              onChange={(e) => setSelectedScenario(e.target.value)}
              className="w-full pl-3 pr-7 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-[11px] font-mono focus:outline-none focus:border-brand-500 truncate"
            >
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.id.split('_')[0]} · {sc.name.replace(/^SC\d+\.\s*/, '')}
                </option>
              ))}
              {scenarios.length === 0 && (
                <>
                  <option value="SC01_NORMAL">SC01_NORMAL (Kondisi Stabil)</option>
                  <option value="SC02_TACHYCARDIA">SC02_TACHYCARDIA (Takikardia Sinus)</option>
                  <option value="SC04_TACHYCARDIA_DESATURATION">SC04_TACHYCARDIA_DESATURATION (Kritis)</option>
                  <option value="SC05_IRREGULAR_RHYTHM">SC05_IRREGULAR_RHYTHM (Aritmia ECG)</option>
                  <option value="SC06_HYPOTENSION_TACHYPNEA">SC06_HYPOTENSION_TACHYPNEA (Syok)</option>
                </>
              )}
            </select>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Durasi Observasi
            </label>
            <select
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-brand-500"
            >
              <option value={30}>30 Detik (Pengujian Cepat)</option>
              <option value={60}>60 Detik (Standar Verifikasi TA)</option>
              <option value={120}>120 Detik (Observasi Sedang)</option>
              <option value={300}>300 Detik (Stress Test)</option>
            </select>
          </div>

          {/* Subject Count */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Jumlah Subjek Virtual
            </label>
            <select
              value={subjectCount}
              onChange={(e) => setSubjectCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-brand-500"
            >
              <option value={1}>1 Subjek (SIM-001)</option>
              <option value={3}>3 Subjek Terdistribusi</option>
              <option value={5}>5 Subjek Penuh</option>
            </select>
          </div>

          {/* Random Seed */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Random Seed (Reproducibility)
            </label>
            <input
              type="number"
              value={randomSeed}
              onChange={(e) => setRandomSeed(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Uji Cepat Langsung:</span>
            {[
              { id: 'SC02_TACHYCARDIA', label: 'Run SC02 (60s)' },
              { id: 'SC04_TACHYCARDIA_DESATURATION', label: 'Run SC04 (60s)' },
              { id: 'SC05_IRREGULAR_RHYTHM', label: 'Run SC05 Aritmia (60s)' },
              { id: 'SC06_HYPOTENSION_TACHYPNEA', label: 'Run SC06 (60s)' },
            ].map((btn) => (
              <button
                key={btn.id}
                disabled={isRunning}
                onClick={() =>
                  executeRun({
                    scenarioId: btn.id,
                    durationSeconds: 60,
                    subjectCount,
                    randomSeed,
                    withLlm,
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-mono font-semibold transition disabled:opacity-50"
              >
                {btn.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleStartRun}
            disabled={isRunning}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft hover:shadow-soft-md disabled:opacity-50"
          >
            <MaterialIcon
              name={isRunning ? 'progress_activity' : 'play_arrow'}
              size={18}
              className={isRunning ? 'animate-spin' : ''}
            />
            <span>{isRunning ? 'Menjalankan Evaluasi...' : 'Jalankan Sesi Eksperimen'}</span>
          </button>
        </div>
      </div>

      {/* Experiments History List */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MaterialIcon name="science" size={20} className="text-brand-600 dark:text-brand-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Riwayat dan Hasil Evaluasi Kuantitatif Sesi Eksperimen
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Kalkulasi Real-Time Rule Engine</span>
        </div>

        <div className="space-y-3">
          {experiments.map((exp) => {
            const cm = exp.metrics?.confusionMatrix;
            return (
              <div
                key={exp.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/60 flex flex-col lg:flex-row lg:items-center justify-between gap-4 font-mono text-xs hover:border-slate-300 dark:hover:border-slate-700 transition"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-slate-100 font-sans">
                      {exp.name || `Eksperimen ${exp.scenarioId}`}
                    </span>
                    <StatusBadge status={exp.status === 'COMPLETED' ? 'NORMAL' : 'WARNING'} label={exp.status} />
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 text-[11px] flex flex-wrap items-center gap-2">
                    <span>Skenario: <strong className="text-brand-600 dark:text-brand-400">{exp.scenarioId}</strong></span>
                    <span>&bull;</span>
                    <span>{exp.subjectCount || 1} Subjek &times; {exp.durationSeconds}s</span>
                    <span>&bull;</span>
                    <span>Seed: {exp.randomSeed ?? 42}</span>
                    {cm && (
                      <>
                        <span>&bull;</span>
                        <span>TP:{cm.truePositive} FP:{cm.falsePositive} TN:{cm.trueNegative} FN:{cm.falseNegative}</span>
                      </>
                    )}
                    <span>&bull;</span>
                    <span>
                      Deteksi: {exp.metrics?.detectionLatencyMs != null ? `${exp.metrics.detectionLatencyMs} ms` : 'N/A'}
                    </span>
                    <span>&bull;</span>
                    <span>P95: {exp.metrics?.p95ProcessingLatencyMs ?? 0} ms</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-w-[68px]">
                      <span className="text-[10px] text-slate-400 block">Precision</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {((exp.metrics?.precision ?? 0) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-w-[68px]">
                      <span className="text-[10px] text-slate-400 block">Recall</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {((exp.metrics?.recall ?? 0) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-w-[68px]">
                      <span className="text-[10px] text-slate-400 block">F1-Score</span>
                      <span className="font-bold text-brand-600 dark:text-brand-400">
                        {(exp.metrics?.f1Score ?? 0).toFixed(3)}
                      </span>
                    </div>
                  </div>

                  <a
                    href={`${apiUrl}/experiments/${exp.id}/export?format=csv`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition"
                    title="Ekspor CSV Hasil Eksperimen"
                  >
                    <MaterialIcon name="download" size={16} />
                  </a>
                </div>
              </div>
            );
          })}

          {experiments.length === 0 && (
            <div className="py-8 text-center text-slate-400 text-xs">
              Belum ada sesi eksperimen yang dijalankan. Pilih konfigurasi atau klik salah satu tombol Uji Cepat di atas untuk menjalankan evaluasi kuantitatif nyata.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
