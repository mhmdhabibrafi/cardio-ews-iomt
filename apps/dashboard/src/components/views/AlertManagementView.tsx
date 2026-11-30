'use client';

import React, { useState, useMemo } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

export interface AlertRecordItem {
  id: string;
  subjectId: string;
  deviceId: string;
  sessionId: string;
  severity: string;
  ruleVersion: string;
  triggeredRules?: any[];
  summary: string;
  vitalsSnapshot?: any;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  note?: string;
  createdAt: string;
}

interface AlertManagementViewProps {
  alerts: AlertRecordItem[];
  onAcknowledgeAlert: (alertId: string, note?: string) => Promise<void>;
  userRole?: string;
}

export const AlertManagementView: React.FC<AlertManagementViewProps> = ({
  alerts,
  onAcknowledgeAlert,
  userRole = 'ADMIN',
}) => {
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'PENDING' | 'ACKNOWLEDGED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAlert, setSelectedAlert] = useState<AlertRecordItem | null>(null);
  const [clinicianNote, setClinicianNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isViewer = userRole === 'VIEWER';

  // Metrics
  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL').length;
  const warningCount = alerts.filter((a) => a.severity === 'WARNING').length;
  const pendingCount = alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length;
  const ackCount = alerts.filter((a) => a.acknowledged).length;

  // Filtered List
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (selectedSeverity !== 'ALL' && a.severity !== selectedSeverity) return false;
      if (selectedStatus === 'PENDING' && (a.acknowledged || a.severity === 'NORMAL')) return false;
      if (selectedStatus === 'ACKNOWLEDGED' && !a.acknowledged) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchSubject = a.subjectId.toLowerCase().includes(q);
        const matchSummary = a.summary.toLowerCase().includes(q);
        if (!matchSubject && !matchSummary) return false;
      }
      return true;
    });
  }, [alerts, selectedSeverity, selectedStatus, searchQuery]);

  const handleConfirmAcknowledge = async () => {
    if (!selectedAlert) return;
    setIsSubmitting(true);
    try {
      await onAcknowledgeAlert(selectedAlert.id, clinicianNote || 'Ditinjau oleh operator stasiun klinis');
      setSelectedAlert(null);
      setClinicianNote('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <PageHeader
        title="Manajemen Peringatan Klinis"
        subtitle="Audit dan tinjauan peringatan dini kardiovaskular berbasis evaluasi deterministik Rule Engine v1.0.0."
        badge={
          pendingCount > 0 ? (
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1.5 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              <span>{pendingCount} Menunggu Tinjauan</span>
            </span>
          ) : (
            <StatusBadge status="NORMAL" label="Semua Peringatan Terkonfirmasi" />
          )
        }
      />

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase">Total Insiden</div>
          <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">{alerts.length}</div>
        </div>

        <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/30 dark:bg-rose-950/20 shadow-soft">
          <div className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase">Level Kritis</div>
          <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">{criticalCount}</div>
        </div>

        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/30 dark:bg-amber-950/20 shadow-soft">
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase">Level Waspada</div>
          <div className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-400 mt-1">{warningCount}</div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/20 shadow-soft">
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase">Sudah Ditinjau</div>
          <div className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1">{ackCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ID pasien atau kata kunci..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-brand-500 font-mono transition"
          />
          <div className="absolute left-3 top-2.5 text-slate-400">
            <MaterialIcon name="search" size={16} />
          </div>
        </div>

        {/* Severity Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Keparahan:</span>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {[
              { id: 'ALL', label: 'Semua' },
              { id: 'CRITICAL', label: 'Kritis' },
              { id: 'WARNING', label: 'Waspada' },
              { id: 'DATA_UNRELIABLE', label: 'Sinyal Buruk' },
              { id: 'DISCONNECTED', label: 'Terputus' },
            ].map((sev) => (
              <button
                key={sev.id}
                onClick={() => setSelectedSeverity(sev.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                  selectedSeverity === sev.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-soft-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sev.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Status:</span>
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            {[
              { id: 'ALL' as const, label: 'Semua' },
              { id: 'PENDING' as const, label: 'Menunggu' },
              { id: 'ACKNOWLEDGED' as const, label: 'Ditinjau' },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => setSelectedStatus(st.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition ${
                  selectedStatus === st.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-soft-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Modern Incident Data Table */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft overflow-hidden">
        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold uppercase text-[10px] z-10 shadow-sm">
              <tr>
                <th className="p-3.5">Waktu Kejadian</th>
                <th>Keparahan</th>
                <th>Subjek</th>
                <th>Pemicu &amp; Observasi Fisiologis</th>
                <th>Status Audit</th>
                <th className="text-right p-3.5">Tindakan / Pemeriksa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-sans">
                    <MaterialIcon name="check_circle" size={32} className="text-emerald-500/40 mb-2" />
                    <p className="text-xs">Tidak ada insiden peringatan yang cocok dengan filter.</p>
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => setSelectedAlert(a)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    <td className="p-3.5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleTimeString()}
                    </td>
                    <td>
                      <StatusBadge status={a.severity} size="sm" />
                    </td>
                    <td className="font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      {a.subjectId}
                    </td>
                    <td className="text-slate-700 dark:text-slate-300 font-sans max-w-md truncate">
                      {a.summary}
                    </td>
                    <td>
                      {a.acknowledged ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                          <MaterialIcon name="check_circle" size={13} />
                          <span>Ditinjau</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-rose-500 font-bold animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          <span>Menunggu</span>
                        </span>
                      )}
                    </td>
                    <td className="text-right p-3.5 whitespace-nowrap">
                      {!a.acknowledged ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAlert(a);
                          }}
                          disabled={isViewer}
                          className="px-3 py-1 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-semibold text-[11px] transition disabled:opacity-40"
                        >
                          Tinjau
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                          <MaterialIcon name="person" size={11} />
                          <span>Oleh {a.acknowledgedBy || 'admin'}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Detail & Acknowledgment Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setSelectedAlert(null)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />

          <div className="relative w-full max-w-lg p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft-lg z-10 space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={selectedAlert.severity} />
                <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white">
                  Rincian Insiden: {selectedAlert.subjectId}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 font-mono">Deskripsi Pemicu:</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5 leading-relaxed font-sans">
                  {selectedAlert.summary}
                </p>
              </div>

              {/* Vitals Snapshot */}
              {selectedAlert.vitalsSnapshot && (
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]">
                  <div className="font-bold text-slate-400 mb-2 uppercase text-[10px]">
                    Snapshot Tanda Vital Saat Kejadian:
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>HR: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.heartRate} bpm</strong></div>
                    <div>SpO2: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.spO2}%</strong></div>
                    <div>RR: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.respiratoryRate} rpm</strong></div>
                    <div>BP: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.systolicBp}/{selectedAlert.vitalsSnapshot.diastolicBp}</strong></div>
                    <div>Temp: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.bodyTemperature}°C</strong></div>
                    <div>SQI: <strong className="text-slate-900 dark:text-white">{selectedAlert.vitalsSnapshot.signalQuality}</strong></div>
                  </div>
                </div>
              )}

              {/* Clinician Action / Note */}
              {!selectedAlert.acknowledged ? (
                <div className="space-y-1.5 pt-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 font-sans">
                    Catatan Klinisi (Clinical Review Note)
                  </label>
                  <textarea
                    rows={2}
                    value={clinicianNote}
                    onChange={(e) => setClinicianNote(e.target.value)}
                    placeholder="Contoh: Pasien diberikan oksigen nasal kanul 4 lpm..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-brand-500 font-sans"
                  />
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 font-sans text-xs">
                  <div className="font-bold">Telah Dikonfirmasi oleh: {selectedAlert.acknowledgedBy || 'admin'}</div>
                  {selectedAlert.note && <div className="mt-1 text-[11px] italic">"{selectedAlert.note}"</div>}
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Tutup
              </button>

              {!selectedAlert.acknowledged && (
                <button
                  type="button"
                  onClick={handleConfirmAcknowledge}
                  disabled={isSubmitting || isViewer}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs uppercase tracking-wider transition shadow-soft disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Konfirmasi Acknowledge'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
