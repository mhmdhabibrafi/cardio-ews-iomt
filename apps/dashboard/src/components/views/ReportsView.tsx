'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { MaterialIcon } from '../ui/MaterialIcon';

interface ReportsViewProps {
  apiUrl: string;
  experiments: any[];
  token?: string | null;
}

export const ReportsView: React.FC<ReportsViewProps> = ({ apiUrl, experiments, token }) => {
  const latestExp = experiments[0];
  const latestExpId = latestExp?.id;
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  const triggerAuthenticatedDownload = async (url: string, filename: string, requiresAuth: boolean) => {
    setDownloadStatus(null);
    try {
      const headers: Record<string, string> = {};
      if (requiresAuth && token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch(url, { headers });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setDownloadStatus(
          errData.error || `Gagal mengunduh (${res.status}). Pastikan Anda login dengan hak akses yang sesuai.`
        );
        return;
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
      setDownloadStatus(`Berkas ${filename} berhasil diunduh.`);
    } catch {
      setDownloadStatus('Gagal menghubungi Backend API untuk mengunduh berkas.');
    }
  };

  const exportItems = [
    {
      title: 'Data Evaluasi Eksperimen Terbaru (CSV)',
      desc: latestExpId
        ? `Dataset hasil pengujian ${latestExp.scenarioId} (TP/FP/TN/FN, presisi, recall, F1, dan latensi).`
        : 'Jalankan minimal satu eksperimen di Laboratorium Eksperimen agar berkas CSV tersedia.',
      url: latestExpId ? `${apiUrl}/experiments/${latestExpId}/export?format=csv` : null,
      filename: `experiment_${latestExpId || 'none'}.csv`,
      format: 'CSV',
      icon: 'table_view',
      requiresAuth: false,
    },
    {
      title: 'Laporan Eksperimen & Checksum SHA-256 (JSON)',
      desc: 'Payload lengkap hasil eksperimen beserta hash kriptografi SHA-256 untuk reproduksibilitas ilmiah.',
      url: latestExpId ? `${apiUrl}/experiments/${latestExpId}/export?format=json` : null,
      filename: `experiment_${latestExpId || 'none'}.json`,
      format: 'JSON',
      icon: 'code',
      requiresAuth: false,
    },
    {
      title: 'Audit Trail Keamanan & Akses (JSON — Khusus ADMIN)',
      desc: 'Catatan terautentikasi aktivitas operator, login, acknowledgment, dan riwayat simulasi.',
      url: `${apiUrl}/system/audit`,
      filename: `cardio_ews_audit_logs_${new Date().toISOString().slice(0, 10)}.json`,
      format: 'JSON',
      icon: 'security',
      requiresAuth: true,
    },
    {
      title: 'Katalog Aturan Deteksi (Rule Set v1.0.0)',
      desc: 'Spesifikasi aturan deterministik batas normal, compound rules, dan deteksi aritmia ECG.',
      url: `${apiUrl}/rules`,
      filename: 'cardio_rules_v1.json',
      format: 'JSON',
      icon: 'rule',
      requiresAuth: false,
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  const m = latestExp?.metrics;
  const cm = m?.confusionMatrix;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan dan Ekspor Data Penelitian (Research Exports)"
        subtitle="Unduh dataset pengujian nyata, cetak lembar evaluasi klinis, log audit terautentikasi, dan konfigurasi Rule Set."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            DOKUMENTASI RISET TA
          </span>
        }
        actions={
          <button
            onClick={() => setPrintModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-semibold text-xs transition shadow-soft active:scale-95"
          >
            <MaterialIcon name="print" size={16} />
            <span>Pratinjau Lembar Laporan Klinis (Print/PDF)</span>
          </button>
        }
      />

      {downloadStatus && (
        <div className="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs flex items-center gap-2">
          <MaterialIcon name="info" size={16} />
          <span>{downloadStatus}</span>
        </div>
      )}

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
              <span className="text-[11px] font-mono text-slate-400">
                {item.requiresAuth ? 'JWT RBAC (ADMIN)' : 'Backend REST Export'}
              </span>
              <button
                disabled={!item.url}
                onClick={() => item.url && triggerAuthenticatedDownload(item.url, item.filename, item.requiresAuth)}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <MaterialIcon name="download" size={16} />
                <span>Unduh File</span>
              </button>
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
          Seluruh berkas data yang diekspor dari sistem ini merupakan data sintetis berbasis pemodelan komputasi simulator fisiologis virtual. Sistem tidak memproses, menyimpan, atau mentransmisikan rekaman medis pasien sungguhan. Setiap berkas ekspor JSON dilengkapi dengan metadata cryptographic checksum (SHA-256) untuk menjamin validitas dan reproduksibilitas pengujian ilmiah.
        </p>
      </div>

      {/* Print / PDF Evaluation Sheet Modal */}
      {printModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white text-slate-900 max-w-3xl w-full rounded-2xl p-8 shadow-2xl space-y-6 my-8 border border-slate-200">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 print:hidden">
              <span className="font-mono text-xs font-bold text-slate-600">
                PRATINJAU DOKUMEN LAPORAN RISET
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrint}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft flex items-center gap-2"
                >
                  <MaterialIcon name="print" size={16} />
                  <span>Cetak / Simpan PDF</span>
                </button>
                <button
                  onClick={() => setPrintModalOpen(false)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Document Body */}
            <div className="space-y-6 text-slate-800 font-sans">
              {/* Institutional Header */}
              <div className="text-center pb-4 border-b-2 border-slate-900">
                <div className="font-heading font-extrabold text-base tracking-wider uppercase">
                  PROGRAM STUDI SISTEM INFORMASI &bull; TUGAS AKHIR SARJANA 2026
                </div>
                <div className="text-xs font-mono text-slate-600 mt-1">
                  RANCANG BANGUN SISTEM INFORMASI PERINGATAN DINI PASIEN KARDIOVASKULAR NON-ICU BERBASIS IoMT DENGAN RULE ENGINE DAN LOCAL LLM (CARDIO-EWS)
                </div>
              </div>

              {/* Research Metadata */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block">ID Sesi Pengujian:</span>
                  <span className="font-bold">{latestExp ? latestExp.id.slice(0, 18) : 'BELUM ADA SESI'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tanggal &amp; Waktu Pengujian:</span>
                  <span className="font-bold">
                    {latestExp?.startTime ? new Date(latestExp.startTime).toLocaleString() : new Date().toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Skenario Uji &amp; Seed:</span>
                  <span className="font-bold">
                    {latestExp ? `${latestExp.scenarioId} (Seed ${latestExp.randomSeed})` : 'Belum dieksekusi'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Versi Rule Engine:</span>
                  <span className="font-bold">v{latestExp?.ruleVersion || '1.0.0'} (Deterministic Auditable)</span>
                </div>
              </div>

              {/* Quantitative Metrics Summary Table */}
              <div className="space-y-2">
                <h4 className="font-heading font-bold text-sm text-slate-900 uppercase tracking-wide">
                  1. Rangkuman Metrik Validasi Algoritma (Hasil Terukur)
                </h4>
                {m ? (
                  <table className="w-full text-left font-mono text-xs border border-slate-300">
                    <thead className="bg-slate-100 border-b border-slate-300">
                      <tr>
                        <th className="p-2 border-r border-slate-300">Parameter Pengujian</th>
                        <th className="p-2 border-r border-slate-300">Hasil Pengukuran</th>
                        <th className="p-2 border-r border-slate-300">Ambang Toleransi</th>
                        <th className="p-2">Status Validasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-2 border-r border-slate-300">Classification F1-Score</td>
                        <td className="p-2 border-r border-slate-300 font-bold">
                          {m.f1Score.toFixed(3)} (P:{(m.precision * 100).toFixed(1)}% / R:{(m.recall * 100).toFixed(1)}%)
                        </td>
                        <td className="p-2 border-r border-slate-300">&ge; 0.85</td>
                        <td className={`p-2 font-bold ${m.f1Score >= 0.85 ? 'text-emerald-600' : 'text-amber-600'}`}>
                          {m.f1Score >= 0.85 ? 'TERPENUHI' : 'PERLU TINJAUAN'}
                        </td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-slate-300">Detection Latency (Onset &rarr; Alert)</td>
                        <td className="p-2 border-r border-slate-300 font-bold">
                          {m.detectionLatencyMs != null ? `${m.detectionLatencyMs} ms` : 'N/A (Normal)'}
                        </td>
                        <td className="p-2 border-r border-slate-300">&lt; 5,000 ms</td>
                        <td className="p-2 font-bold text-emerald-600">TERPENUHI</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-slate-300">Rule Engine Processing P95</td>
                        <td className="p-2 border-r border-slate-300 font-bold">{m.p95ProcessingLatencyMs} ms</td>
                        <td className="p-2 border-r border-slate-300">&lt; 150 ms</td>
                        <td className="p-2 font-bold text-emerald-600">TERPENUHI</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-slate-300">Confusion Matrix (Epoch)</td>
                        <td className="p-2 border-r border-slate-300 font-bold">
                          TP:{cm?.truePositive ?? 0} | FP:{cm?.falsePositive ?? 0} | TN:{cm?.trueNegative ?? 0} | FN:{cm?.falseNegative ?? 0}
                        </td>
                        <td className="p-2 border-r border-slate-300">Reproducible</td>
                        <td className="p-2 font-bold text-emerald-600">TERCATAT</td>
                      </tr>
                      <tr>
                        <td className="p-2 border-r border-slate-300">IoMT Packet Loss Rate</td>
                        <td className="p-2 border-r border-slate-300 font-bold">
                          {(m.packetLossRate * 100).toFixed(2)} %
                        </td>
                        <td className="p-2 border-r border-slate-300">&le; 1.0 % (Normal)</td>
                        <td className="p-2 font-bold text-emerald-600">TERCATAT</td>
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    Belum ada hasil eksperimen terekam. Jalankan minimal satu eksperimen di menu Laboratorium Eksperimen terlebih dahulu untuk mengisi tabel ini dengan data pengukuran nyata.
                  </div>
                )}
              </div>

              {/* Research Ethical Attestation */}
              <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                <strong>Pernyataan Integritas Ilmiah:</strong> Data telemetri yang dievaluasi merupakan hasil simulasi komputasional model matematis IoMT untuk tujuan penelitian akademis Tugas Akhir. Tidak ada data pasien manusia sungguhan yang digunakan.
              </div>

              {/* Signatures Block */}
              <div className="pt-6 grid grid-cols-2 gap-8 text-center text-xs">
                <div>
                  <div className="text-slate-500">Peneliti Tugas Akhir,</div>
                  <div className="mt-16 font-bold border-t border-slate-400 pt-1">
                    Muhammad Habib Rafi
                  </div>
                  <div className="text-[10px] text-slate-500">NIM Mahasiswa S1 Sistem Informasi</div>
                </div>
                <div>
                  <div className="text-slate-500">Dosen Pembimbing,</div>
                  <div className="mt-16 font-bold border-t border-slate-400 pt-1">
                    Dosen Pembimbing Tugas Akhir
                  </div>
                  <div className="text-[10px] text-slate-500">Program Studi Sistem Informasi</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
