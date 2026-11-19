'use client';

import React from 'react';
import { PageHeader } from '../ui/PageHeader';
import { MaterialIcon } from '../ui/MaterialIcon';

interface ReportsViewProps {
  apiUrl: string;
  experiments: any[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ apiUrl, experiments }) => {
  const latestExpId = experiments[0]?.id || 'latest';

  const exportItems = [
    {
      title: 'Data Evaluasi Eksperimen (CSV)',
      desc: 'Dataset hasil pengujian skenario fisiologis, metrik presisi, recall, F1, dan latensi deteksi.',
      url: `${apiUrl}/experiments/${latestExpId}/export?format=csv`,
      format: 'CSV',
      icon: 'table_view',
      color: 'emerald',
    },
    {
      title: 'Dataset Telemetri Mentah Skenario (JSON)',
      desc: 'Sampel gelombang ECG 250 Hz dan riwayat tanda vital per detik untuk analisis lanjutan.',
      url: `${apiUrl}/experiments/${latestExpId}/export?format=json`,
      format: 'JSON',
      icon: 'code',
      color: 'brand',
    },
    {
      title: 'Audit Trail Keamanan & Akses (JSON)',
      desc: 'Catatan terenkripsi aktivitas operator, login, acknowledgment, dan riwayat simulasi.',
      url: `${apiUrl}/system/audit`,
      format: 'JSON',
      icon: 'security',
      color: 'purple',
    },
    {
      title: 'Katalog Aturan Deteksi (Rule Set v1.0.0)',
      desc: 'Spesifikasi aturan deterministik batas normal dan kriteria anomali kardiovaskular.',
      url: `${apiUrl}/rules`,
      format: 'JSON',
      icon: 'rule',
      color: 'teal',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan dan Ekspor Data Penelitian (Research Exports)"
        subtitle="Unduh dataset pengujian, metrik kuantitatif, log audit, dan konfigurasi evaluasi Tugas Akhir."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            DOKUMENTASI RISET
          </span>
        }
      />

      {/* Grid of Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {exportItems.map((item, idx) => (
          <div
            key={idx}
            className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft hover:shadow-soft-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 flex items-center justify-center">
                  <MaterialIcon name={item.icon} size={22} />
                </div>
                <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {item.format}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 mb-1">{item.title}</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-4">{item.desc}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[11px] font-mono text-slate-400">Endpoint: /api/{item.format.toLowerCase()}</span>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft"
              >
                <MaterialIcon name="download" size={16} />
                <span>Unduh File</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Ethical Statement & Data Integrity Banner */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-3 mb-2">
          <MaterialIcon name="verified_user" size={22} className="text-emerald-500" />
          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            Integritas Data dan Kepatuhan Etika Penelitian
          </h4>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Seluruh berkas data yang diekspor dari sistem ini merupakan data sintetis berbasis pemodelan komputasi simulator fisiologis virtual. Sistem tidak memproses, menyimpan, atau mentransmisikan rekaman medis pasien sungguhan. Setiap berkas ekspor dilengkapi dengan metadata cryptographic checksum (SHA-256) untuk menjamin validitas dan reproduksibilitas pengujian ilmiah.
        </p>
      </div>
    </div>
  );
};
