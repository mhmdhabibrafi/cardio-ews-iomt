'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface ScenarioMeta {
  id: string;
  name: string;
  description: string;
  groundTruth: string;
  category?: string;
}

interface SimulationControlViewProps {
  scenarios: ScenarioMeta[];
  activeScenario: string;
  simStatus: 'RUNNING' | 'PAUSED' | 'STOPPED';
  simSpeed: number;
  simNoise: number;
  selectedSubjectId: string;
  userRole?: string;
  onSelectScenario: (scenarioId: string) => void;
  onSimAction: (action: 'start' | 'pause' | 'resume' | 'stop' | 'reset') => void;
  onChangeSpeed: (val: number) => void;
  onChangeNoise: (val: number) => void;
}

export const SimulationControlView: React.FC<SimulationControlViewProps> = ({
  scenarios,
  activeScenario,
  simStatus,
  simSpeed,
  simNoise,
  selectedSubjectId,
  userRole = 'ADMIN',
  onSelectScenario,
  onSimAction,
  onChangeSpeed,
  onChangeNoise,
}) => {
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    action: 'stop' | 'reset';
    title: string;
    description: string;
  }>({
    isOpen: false,
    action: 'stop',
    title: '',
    description: '',
  });

  const isViewer = userRole === 'VIEWER';

  const triggerAction = (action: 'start' | 'pause' | 'resume' | 'stop' | 'reset') => {
    if (action === 'stop') {
      setConfirmDialog({
        isOpen: true,
        action: 'stop',
        title: 'Hentikan Sesi Simulasi?',
        description: `Sesi simulasi aktif pada subjek ${selectedSubjectId} akan dihentikan dan perangkat IoMT akan beralih ke status OFFLINE.`,
      });
    } else if (action === 'reset') {
      setConfirmDialog({
        isOpen: true,
        action: 'reset',
        title: 'Reset State Simulasi?',
        description: `Seluruh penyangga telemetri untuk subjek ${selectedSubjectId} akan dikosongkan dan parameter dikembalikan ke baseline normal.`,
      });
    } else {
      onSimAction(action);
    }
  };

  const scenarioIcons: Record<string, string> = {
    SC01_NORMAL: 'check_circle',
    SC02_TACHYCARDIA: 'speed',
    SC03_BRADYCARDIA: 'trending_down',
    SC04_TACHYCARDIA_DESATURATION: 'error',
    SC05_IRREGULAR_RHYTHM: 'monitor_heart',
    SC06_HYPOTENSION_TACHYPNEA: 'warning',
    SC07_POOR_ECG_QUALITY: 'bolt',
    SC08_NETWORK_DISTURBANCE: 'wifi_off',
    SC09_PROGRESSIVE_DETERIORATION: 'warning',
    SC10_RECOVERY: 'restore',
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title="Pusat Kendali Simulasi IoMT"
        subtitle="Kendali eksperimental pemodelan telemetri 10 skenario fisiologis pasien kardiovaskular."
        badge={<StatusBadge status={simStatus} label={`STATUS: ${simStatus}`} />}
      />

      {/* Role Restriction Banner for VIEWER */}
      {isViewer && (
        <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2.5 font-medium">
          <MaterialIcon name="warning" size={18} />
          <span>Akses Terbatas: Peran VIEWER hanya dapat memantau simulasi tanpa mengubah parameter kontrol (HTTP 403).</span>
        </div>
      )}

      {/* Primary Simulation Toolbar */}
      <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <MaterialIcon name="speed" size={24} filled />
          </div>
          <div>
            <div className="font-heading font-bold text-sm text-slate-900 dark:text-white">
              Eksekusi Perintah Simulator
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Subjek Sasaran: <strong className="text-slate-800 dark:text-slate-200">{selectedSubjectId}</strong> &bull; Skenario: <strong className="text-brand-600 dark:text-blue-400">{activeScenario}</strong>
            </div>
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-2">
          {simStatus !== 'RUNNING' && (
            <button
              id="btn-sim-start"
              onClick={() => triggerAction(simStatus === 'PAUSED' ? 'resume' : 'start')}
              disabled={isViewer}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft disabled:opacity-40"
            >
              <MaterialIcon name="play_arrow" size={18} filled />
              <span>{simStatus === 'PAUSED' ? 'Lanjutkan' : 'Mulai Simulasi'}</span>
            </button>
          )}

          {simStatus === 'RUNNING' && (
            <button
              onClick={() => triggerAction('pause')}
              disabled={isViewer}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft disabled:opacity-40"
            >
              <MaterialIcon name="pause" size={18} filled />
              <span>Jeda</span>
            </button>
          )}

          <button
            onClick={() => triggerAction('stop')}
            disabled={isViewer || simStatus === 'STOPPED'}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft disabled:opacity-40"
          >
            <MaterialIcon name="stop" size={18} filled />
            <span>Stop</span>
          </button>

          <button
            onClick={() => triggerAction('reset')}
            disabled={isViewer}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs uppercase tracking-wider transition shadow-soft-sm disabled:opacity-40"
          >
            <MaterialIcon name="refresh" size={18} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Scenario Selection Grid (10 Mandatory Research Scenarios) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <MaterialIcon name="science" size={20} className="text-teal-600 dark:text-teal-400" />
            <span>Pilih Skenario Fisiologis (10 Mandatory Research Scenarios)</span>
          </h3>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Terpilih: <strong className="text-brand-600 dark:text-blue-400">{activeScenario}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {scenarios.map((sc) => {
            const isSelected = activeScenario === sc.id;
            const iconName = scenarioIcons[sc.id] || 'experiment';
            return (
              <div
                key={sc.id}
                onClick={() => {
                  if (!isViewer) {
                    onSelectScenario(sc.id);
                  }
                }}
                className={`relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 shadow-soft-md ring-2 ring-brand-500/20'
                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-soft'
                } ${isViewer ? 'opacity-80 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2.5 rounded-xl border shrink-0 ${
                      isSelected
                        ? 'bg-brand-600 text-white border-transparent shadow-soft'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <MaterialIcon name={iconName} size={20} filled={isSelected} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-bold text-xs text-slate-900 dark:text-white truncate">
                        {sc.name}
                      </span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                        {sc.id.split('_')[0]}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                      {sc.description}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">Ground Truth:</span>
                      <span
                        className={`font-bold ${
                          sc.groundTruth === 'NORMAL'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : sc.groundTruth === 'WARNING'
                            ? 'text-amber-600 dark:text-amber-400'
                            : sc.groundTruth === 'DATA_UNRELIABLE'
                            ? 'text-purple-600 dark:text-purple-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {sc.groundTruth}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Simulator Parameters Sliders */}
      <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft space-y-4">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
          Parameter Dinamis Generator IoMT
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Speed Multiplier */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 font-sans">
                Kecepatan Aliran Waktu (Time Multiplier)
              </span>
              <span className="font-mono font-bold text-brand-600 dark:text-blue-400">
                {simSpeed}x Realtime
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.5"
              value={simSpeed}
              onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
              disabled={isViewer}
              className="w-full accent-brand-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0.5x (Lambat)</span>
              <span>1.0x (Normal)</span>
              <span>5.0x (Akselerasi)</span>
            </div>
          </div>

          {/* Noise Level */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300 font-sans">
                Level Kontaminasi Bising ECG (Artifacts)
              </span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                {Math.round(simNoise * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.0"
              step="0.1"
              value={simNoise}
              onChange={(e) => onChangeNoise(parseFloat(e.target.value))}
              disabled={isViewer}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>0% (Sinyal Bersih)</span>
              <span>50% (Bising Sedang)</span>
              <span>100% (Artefak Gerak Berat)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmVariant={confirmDialog.action === 'stop' ? 'danger' : 'primary'}
        onConfirm={() => onSimAction(confirmDialog.action)}
        onClose={() => setConfirmDialog({ ...confirmDialog, isOpen: false })}
      />
    </div>
  );
};
