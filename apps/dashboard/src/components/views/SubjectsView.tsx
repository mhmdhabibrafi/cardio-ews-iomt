'use client';

import React from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface SubjectsViewProps {
  subjects: any[];
  selectedSubjectId: string;
  onSelectSubject: (id: string) => void;
  vitalsHistory: any[];
  currentVitals: any;
  onNavigateToLive: () => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  selectedSubjectId,
  onSelectSubject,
  vitalsHistory,
  currentVitals,
  onNavigateToLive,
}) => {
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId) || {
    id: selectedSubjectId,
    name: 'Pasien Virtual ' + selectedSubjectId,
    age: 58,
    gender: 'Laki-laki',
    baselineHr: 72,
    baselineBp: '120/80',
    baselineSpo2: 98,
    deviceId: 'DEV-ECG-001',
    ruleVersion: 'v1.0.0',
    leadStatus: 'ATTACHED',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjek Penelitian Virtual (Virtual Patients)"
        subtitle="Daftar profil subjek simulasi kardiovaskular, parameter dasar fisiologis, dan riwayat telemetri."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            {subjects.length || 5} SUBJEK TERDAFTAR
          </span>
        }
        actions={
          <button
            onClick={onNavigateToLive}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft hover:shadow-soft-md"
          >
            <MaterialIcon name="monitor_heart" size={16} />
            <span>Lihat Live Monitoring</span>
          </button>
        }
      />

      {/* Subject Selector Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {subjects.length > 0
          ? subjects.map((subj) => {
              const isSelected = subj.id === selectedSubjectId;
              return (
                <div
                  key={subj.id}
                  onClick={() => onSelectSubject(subj.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group flex flex-col justify-between ${
                    isSelected
                      ? 'border-brand-500 bg-brand-500/[0.04] dark:bg-brand-500/[0.08] shadow-soft-md ring-2 ring-brand-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] hover:border-slate-300 dark:hover:border-slate-700 shadow-soft-sm'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                          isSelected
                            ? 'bg-brand-600 text-white shadow-soft-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-brand-50 dark:group-hover:bg-brand-950/30 group-hover:text-brand-600'
                        }`}
                      >
                        <MaterialIcon name="person" size={20} />
                      </div>
                      <span
                        className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {subj.id}
                      </span>
                    </div>

                    <div className="font-bold text-[13px] text-slate-900 dark:text-slate-100 leading-snug mb-1">
                      {subj.name || `Subjek ${subj.id}`}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                      <span>{subj.age ? `${subj.age} thn` : '58 thn'}</span>
                      <span>&bull;</span>
                      <span>{subj.gender || 'Laki-laki'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-400">Baseline HR:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{subj.baselineHr || 72} bpm</span>
                  </div>
                </div>
              );
            })
          : ['SIM-001', 'SIM-002', 'SIM-003', 'SIM-004', 'SIM-005'].map((id) => {
              const isSelected = id === selectedSubjectId;
              return (
                <div
                  key={id}
                  onClick={() => onSelectSubject(id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${
                    isSelected
                      ? 'border-brand-500 bg-brand-500/[0.04] dark:bg-brand-500/[0.08] shadow-soft-md ring-2 ring-brand-500/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] hover:border-slate-300 dark:hover:border-slate-700 shadow-soft-sm'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs ${
                        isSelected
                          ? 'bg-brand-600 text-white shadow-soft-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-brand-50 group-hover:text-brand-600'
                      }`}
                    >
                      <MaterialIcon name="person" size={20} />
                    </div>
                    <span
                      className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        isSelected
                          ? 'bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {id}
                    </span>
                  </div>

                  <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate mb-1">
                    Pasien Virtual {id}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                    58 thn &bull; Kardiovaskular
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-slate-400">Baseline HR:</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">72 bpm</span>
                  </div>
                </div>
              );
            })}
      </div>

      {/* Active Subject Baseline Parameters Banner */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 flex items-center justify-center">
              <MaterialIcon name="badge" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                  {activeSubject.name || `Subjek ${selectedSubjectId}`}
                </h3>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {selectedSubjectId}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Parameter dasar fisiologis acuan deteksi anomali pada Rule Engine v1.0.0
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status="NORMAL" label="STATUS: TERHUBUNG" />
            <span className="font-mono text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              DEVICE: {activeSubject.deviceId || 'DEV-ECG-001'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5 font-mono text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">Baseline HR</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              {activeSubject.baselineHr ?? 72} bpm
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">Baseline Tensi</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              {activeSubject.baselineBp ||
                (activeSubject.baselineSbp && activeSubject.baselineDbp
                  ? `${activeSubject.baselineSbp}/${activeSubject.baselineDbp}`
                  : '120/80')}{' '}
              mmHg
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">Baseline SpO2</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
              {activeSubject.baselineSpo2 ?? 98} %
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">Status Sadapan</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">ATTACHED</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">IoMT Channel</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">MQTT QoS 1</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px] mb-1">Rule Engine Version</span>
            <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">v1.0.0</span>
          </div>
        </div>
      </div>

      {/* Historical Telemetry Readings Table */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MaterialIcon name="table_rows" size={20} className="text-brand-600 dark:text-brand-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Riwayat Tren Telemetri ({vitalsHistory.length > 0 ? vitalsHistory.length : 15} Pembacaan Terakhir)
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400">Pembaruan Waktu Nyata via SSE</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800/80 max-h-[420px] overflow-y-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="sticky top-0 bg-slate-50 dark:bg-[#0A1220] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 z-10 shadow-sm">
              <tr>
                <th className="p-3 font-semibold">WAKTU (LOKAL)</th>
                <th className="p-3 font-semibold">HEART RATE</th>
                <th className="p-3 font-semibold">SpO2</th>
                <th className="p-3 font-semibold">RESPIRATION</th>
                <th className="p-3 font-semibold">BLOOD PRESSURE</th>
                <th className="p-3 font-semibold">TEMP</th>
                <th className="p-3 font-semibold">SQI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-[#111C2E]">
              {vitalsHistory.length > 0 ? (
                vitalsHistory
                  .slice(-15)
                  .reverse()
                  .map((h, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition">
                      <td className="p-3 text-slate-500 dark:text-slate-400">
                        {h.timestamp ? new Date(h.timestamp).toLocaleTimeString() : 'Live'}
                      </td>
                      <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{h.heartRate} bpm</td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">{h.spO2} %</td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">{h.respiratoryRate} rpm</td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">
                        {h.systolicBp}/{h.diastolicBp} mmHg
                      </td>
                      <td className="p-3 text-slate-700 dark:text-slate-300">{h.bodyTemperature} °C</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            h.signalQuality === 'good'
                              ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {String(h.signalQuality || 'good').toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition">
                  <td className="p-3 text-slate-500 dark:text-slate-400">{new Date().toLocaleTimeString()}</td>
                  <td className="p-3 font-bold text-slate-900 dark:text-slate-100">{currentVitals.heartRate} bpm</td>
                  <td className="p-3 text-slate-700 dark:text-slate-300">{currentVitals.spO2} %</td>
                  <td className="p-3 text-slate-700 dark:text-slate-300">{currentVitals.respiratoryRate} rpm</td>
                  <td className="p-3 text-slate-700 dark:text-slate-300">
                    {currentVitals.systolicBp}/{currentVitals.diastolicBp} mmHg
                  </td>
                  <td className="p-3 text-slate-700 dark:text-slate-300">{currentVitals.bodyTemperature} °C</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                      GOOD
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
