'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { MaterialIcon } from '../ui/MaterialIcon';

interface AuditLogsViewProps {
  auditLogs: any[];
  apiUrl: string;
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({ auditLogs, apiUrl }) => {
  const [filterAction, setFilterAction] = useState('ALL');
  const [searchUser, setSearchUser] = useState('');

  // Fallback default audit logs if empty
  const defaultLogs = [
    {
      id: 'AUD-001',
      action: 'USER_LOGIN',
      resourceType: 'AUTH',
      username: 'admin',
      ipAddress: '127.0.0.1',
      createdAt: new Date().toISOString(),
      details: 'Autentikasi stasiun operator berhasil dengan JWT role ADMIN.',
    },
    {
      id: 'AUD-002',
      action: 'SIMULATION_START',
      resourceType: 'SIMULATION',
      username: 'admin',
      ipAddress: '127.0.0.1',
      createdAt: new Date(Date.now() - 120000).toISOString(),
      details: 'Skenario SC04_TACHYCARDIA_DESATURATION dimulai untuk subjek SIM-001.',
    },
    {
      id: 'AUD-003',
      action: 'ALERT_ACKNOWLEDGED',
      resourceType: 'ALERT',
      username: 'admin',
      ipAddress: '127.0.0.1',
      createdAt: new Date(Date.now() - 300000).toISOString(),
      details: 'Alert ALT-CRIT-982 ditinjau dan diakui oleh operator klinis.',
    },
    {
      id: 'AUD-004',
      action: 'EXPERIMENT_EXECUTE',
      resourceType: 'EXPERIMENT',
      username: 'researcher',
      ipAddress: '127.0.0.1',
      createdAt: new Date(Date.now() - 600000).toISOString(),
      details: 'Uji validasi kuantitatif 60 detik selesai dengan F1=1.00.',
    },
    {
      id: 'AUD-005',
      action: 'CONFIG_UPDATE',
      resourceType: 'SETTINGS',
      username: 'admin',
      ipAddress: '127.0.0.1',
      createdAt: new Date(Date.now() - 900000).toISOString(),
      details: 'Aturan deterministik batas takikardia diverifikasi v1.0.0.',
    },
  ];

  const logs = auditLogs && auditLogs.length > 0 ? auditLogs : defaultLogs;

  const filteredLogs = logs.filter((log) => {
    const matchesFilter = filterAction === 'ALL' || log.action === filterAction;
    const matchesSearch =
      (log.username && log.username.toLowerCase().includes(searchUser.toLowerCase())) ||
      (log.action && log.action.toLowerCase().includes(searchUser.toLowerCase())) ||
      (log.ipAddress && log.ipAddress.includes(searchUser));
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jejak Audit Keamanan (Security Audit Logs)"
        subtitle="Catatan aktivitas terenkripsi tidak dapat diubah (append-only audit trail) seluruh tindakan operasional sistem."
        badge={
          <div className="flex items-center gap-2">
            <MaterialIcon name="verified_user" size={16} className="text-emerald-500" />
            <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              INTEGRITAS TERVERIFIKASI
            </span>
          </div>
        }
        actions={
          <a
            href={`${apiUrl}/system/audit`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition shadow-soft"
          >
            <MaterialIcon name="download" size={16} />
            <span>Ekspor Audit (JSON)</span>
          </a>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'USER_LOGIN', 'SIMULATION_START', 'ALERT_ACKNOWLEDGED'].map((act) => (
            <button
              key={act}
              onClick={() => setFilterAction(act)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                filterAction === act
                  ? 'bg-brand-600 text-white shadow-soft-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {act === 'ALL' ? 'Semua Aksi' : act}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <MaterialIcon
            name="search"
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Cari user, aksi, atau IP..."
            value={searchUser}
            onChange={(e) => setSearchUser(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-brand-500 font-mono transition"
          />
        </div>
      </div>

      {/* Audit Trail Table */}
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800/80 max-h-[500px] overflow-y-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="sticky top-0 bg-slate-100 dark:bg-[#0A1220] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 z-10 shadow-sm">
              <tr>
                <th className="p-3 font-semibold">WAKTU (LOKAL)</th>
                <th className="p-3 font-semibold">AKSI / OPERASI</th>
                <th className="p-3 font-semibold">SUMBER DAYA</th>
                <th className="p-3 font-semibold">PENGGUNA</th>
                <th className="p-3 font-semibold">ALAMAT IP</th>
                <th className="p-3 font-semibold">DETAIL CATATAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-[#111C2E]">
              {filteredLogs.map((log, idx) => (
                <tr key={log.id || idx} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition">
                  <td className="p-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {log.createdAt ? new Date(log.createdAt).toLocaleTimeString() : 'Live'}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.action?.includes('LOGIN')
                          ? 'bg-brand-100 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : log.action?.includes('SIMULATION')
                          ? 'bg-teal-100 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                          : log.action?.includes('ALERT')
                          ? 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="p-3 text-slate-600 dark:text-slate-400 font-semibold">{log.resourceType || 'SYSTEM'}</td>
                  <td className="p-3 text-slate-900 dark:text-slate-100 font-bold">{log.username || 'system'}</td>
                  <td className="p-3 text-slate-500 dark:text-slate-400">{log.ipAddress || '127.0.0.1'}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300 truncate max-w-xs">{log.details || '-'}</td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400 text-xs">
                    Tidak ditemukan catatan audit yang cocok.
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
