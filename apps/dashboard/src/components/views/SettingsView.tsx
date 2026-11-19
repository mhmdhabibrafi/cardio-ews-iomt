'use client';

import React from 'react';
import { PageHeader } from '../ui/PageHeader';
import { ThemeToggle } from '../ui/ThemeToggle';
import { MaterialIcon } from '../ui/MaterialIcon';

interface SettingsViewProps {
  rules: any[];
}

function formatThreshold(val: any): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'object') {
    return Object.entries(val)
      .map(([k, v]: [string, any]) => `${k} ${v.operator || '='} ${v.value ?? ''}`)
      .join(' & ');
  }
  return String(val);
}

export const SettingsView: React.FC<SettingsViewProps> = ({ rules }) => {
  const defaultRules = [
    {
      code: 'RULE-TACHY-01',
      parameter: 'Heart Rate (HR)',
      threshold: '> 100 bpm',
      severity: 'WARNING',
      description: 'Mendeteksi takikardia sinus jika denyut melebihi 100 denyut per menit.',
    },
    {
      code: 'RULE-BRADY-01',
      parameter: 'Heart Rate (HR)',
      threshold: '< 50 bpm',
      severity: 'WARNING',
      description: 'Mendeteksi bradikardia jika denyut jantung di bawah 50 denyut per menit.',
    },
    {
      code: 'RULE-DESAT-01',
      parameter: 'Oxygen Saturation (SpO2)',
      threshold: '< 92 %',
      severity: 'WARNING',
      description: 'Mendeteksi hipoksemia jika saturasi oksigen perifer di bawah 92%.',
    },
    {
      code: 'RULE-HYPO-01',
      parameter: 'Blood Pressure (Systolic)',
      threshold: '< 90 mmHg',
      severity: 'WARNING',
      description: 'Mendeteksi hipotensi akut jika tekanan sistolik di bawah 90 mmHg.',
    },
    {
      code: 'RULE-CRIT-01',
      parameter: 'Compound (HR + SpO2)',
      threshold: 'HR > 120 bpm AND SpO2 < 90%',
      severity: 'CRITICAL',
      description: 'Kombinasi takikardia parah dengan desaturasi akut (Indikasi Kegawatan).',
    },
    {
      code: 'RULE-ASYST-01',
      parameter: 'ECG Amplitude & R-R',
      threshold: 'R-R > 3.0s OR Amp < 0.05 mV',
      severity: 'CRITICAL',
      description: 'Mendeteksi henti jantung (Asystole) atau tidak adanya detak selama 3 detik.',
    },
  ];

  const ruleList = rules && rules.length > 0 ? rules : defaultRules;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem dan Aturan Deteksi (Rule Configuration)"
        subtitle="Spesifikasi ambang batas deterministik Rule Engine v1.0.0, preferensi visual, dan parameter akuisisi."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            RULESET VERSION: v1.0.0-PROD
          </span>
        }
      />

      {/* Interface Preferences */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Preferensi Tampilan Antarmuka</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ubah skema warna antarmuka antara Clinical Dark Mode dan Hospital Light Mode
            </p>
          </div>
          <ThemeToggle />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase mb-1">Palet Utama</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">#0B1220 Clinical Slate</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase mb-1">Brand Accent</span>
            <span className="font-bold text-brand-600 dark:text-brand-400">#2563EB Clinical Blue</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[10px] uppercase mb-1">Ikonografi</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">Material Symbols Rounded</span>
          </div>
        </div>
      </div>

      {/* Rule Engine Specifications */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <MaterialIcon name="rule" size={20} className="text-brand-600 dark:text-brand-400" />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
              Katalog Aturan Deteksi Fisiologis (Cardio Rule Engine v1.0.0)
            </h3>
          </div>
          <span className="font-mono text-xs text-slate-400">Deterministic Threshold Matrix</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800/80">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="p-3 font-semibold">KODE ATURAN</th>
                <th className="p-3 font-semibold">PARAMETER</th>
                <th className="p-3 font-semibold">AMBANG BATAS</th>
                <th className="p-3 font-semibold">KEPARAHAN</th>
                <th className="p-3 font-semibold">DESKRIPSI LOGIKA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-[#111C2E]">
              {ruleList.map((r, idx) => (
                <tr key={r.ruleId || r.code || idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition">
                  <td className="p-3 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {r.ruleId || r.code || `RULE-${idx + 1}`}
                  </td>
                  <td className="p-3 text-slate-700 dark:text-slate-300 font-semibold">{r.parameter || r.name}</td>
                  <td className="p-3 font-bold text-brand-600 dark:text-brand-400 font-mono text-[11px]">
                    {formatThreshold(r.threshold ?? r.condition)}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.severity === 'CRITICAL'
                          ? 'bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400'
                          : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {r.severity}
                    </span>
                  </td>
                  <td className="p-3 text-slate-500 dark:text-slate-400 font-sans text-xs">{r.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Thesis Research Citation */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-3 mb-2">
          <MaterialIcon name="school" size={22} className="text-brand-600 dark:text-brand-400" />
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Identitas Penelitian Tugas Akhir S1 Sistem Informasi
          </h4>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
          &quot;Implementasi Sistem Pendukung Peringatan Dini Penurunan Kondisi Klinis Kardiovaskular Berbasis Internet of Medical Things melalui Integrasi Elektrokardiogram Satu Sadapan, Tanda Vital, dan Inferensi Model Bahasa Besar Lokal dengan Pelindungan Data.&quot;
        </p>
      </div>
    </div>
  );
};
