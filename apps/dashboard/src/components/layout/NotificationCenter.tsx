'use client';

import React, { useRef, useEffect } from 'react';
import { MaterialIcon } from '../ui/MaterialIcon';
import { StatusBadge } from '../ui/StatusBadge';

export interface AlertNotificationItem {
  id: string;
  subjectId: string;
  severity: string;
  summary: string;
  createdAt: string;
  acknowledged: boolean;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  alerts: AlertNotificationItem[];
  onAcknowledge: (alertId: string) => void;
  onViewAllAlerts: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  alerts,
  onAcknowledge,
  onViewAllAlerts,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const unreadAlerts = alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL');

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={popoverRef}
      className="absolute right-0 top-full mt-2 w-80 sm:w-96 max-h-[500px] flex flex-col bg-white dark:bg-[#111C2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
    >
      {/* Popover Header */}
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
        <div className="flex items-center gap-2">
          <MaterialIcon name="notifications" size={18} className="text-brand-600 dark:text-blue-400" />
          <h3 className="font-heading font-bold text-xs text-slate-900 dark:text-white">
            Clinical Notification Center
          </h3>
          {unreadAlerts.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white">
              {unreadAlerts.length}
            </span>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title="Tutup"
        >
          <MaterialIcon name="close" size={16} />
        </button>
      </div>

      {/* Notification List Scrollable */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 p-2 space-y-1">
        {alerts.length === 0 ? (
          <div className="py-10 flex flex-col items-center justify-center text-center p-4 text-slate-400">
            <MaterialIcon name="check_circle" size={32} className="text-emerald-500/40 mb-1.5" />
            <p className="text-xs font-medium">Tidak ada peringatan aktif saat ini.</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Sistem dalam status fisiologis normal.</p>
          </div>
        ) : (
          alerts.slice(0, 15).map((a) => (
            <div
              key={a.id}
              className={`p-3 rounded-xl transition text-left ${
                !a.acknowledged
                  ? 'bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={a.severity} size="sm" />
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    {a.subjectId}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {new Date(a.createdAt).toLocaleTimeString()}
                </span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 font-sans line-clamp-2 leading-relaxed">
                {a.summary}
              </p>

              {!a.acknowledged && (
                <div className="mt-2 flex items-center justify-end">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAcknowledge(a.id);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-mono text-[10px] font-bold transition shadow-soft-sm active:scale-95 flex items-center gap-1"
                  >
                    <MaterialIcon name="check" size={12} />
                    <span>Acknowledge</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Popover Footer Action */}
      <div className="p-2.5 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
        <button
          onClick={() => {
            onClose();
            onViewAllAlerts();
          }}
          className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-brand-600 dark:text-blue-400 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-700/60 transition shadow-soft-sm flex items-center justify-center gap-1.5"
        >
          <span>Lihat Semua di Alert Management</span>
          <MaterialIcon name="arrow_forward" size={14} />
        </button>
      </div>
    </div>
  );
};
