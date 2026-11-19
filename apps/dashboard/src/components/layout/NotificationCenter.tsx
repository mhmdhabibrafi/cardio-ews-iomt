'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
  const unreadAlerts = alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL');

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 350 }}
            className="relative w-full max-w-sm sm:max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MaterialIcon name="notifications" size={20} className="text-brand-600 dark:text-blue-400" />
                <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                  Clinical Notification Center
                </h3>
                {unreadAlerts.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white">
                    {unreadAlerts.length}
                  </span>
                )}
              </div>

              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 p-2">
              {alerts.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <MaterialIcon name="check_circle" size={40} className="text-emerald-500/40 mb-2" />
                  <p className="text-xs font-medium">Tidak ada peringatan aktif saat ini.</p>
                  <p className="text-[11px] text-slate-500 mt-1">Sistem dalam status fisiologis normal.</p>
                </div>
              ) : (
                alerts.slice(0, 20).map((a) => (
                  <div
                    key={a.id}
                    className={`p-3.5 rounded-xl transition ${
                      !a.acknowledged
                        ? 'bg-rose-50/40 dark:bg-rose-950/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={a.severity} size="sm" />
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {a.subjectId}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400">
                        {new Date(a.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug line-clamp-2">
                      {a.summary}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-xs">
                      {a.acknowledged ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                          <MaterialIcon name="check_circle" size={13} />
                          <span>Acknowledged</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => onAcknowledge(a.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 dark:hover:bg-blue-600 text-white font-semibold text-[11px] transition"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
              <button
                onClick={() => {
                  onViewAllAlerts();
                  onClose();
                }}
                className="w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition text-center"
              >
                Lihat Semua di Alert Management
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
