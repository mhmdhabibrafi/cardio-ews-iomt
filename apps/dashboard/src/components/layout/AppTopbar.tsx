'use client';

import React, { useState } from 'react';
import { MaterialIcon } from '../ui/MaterialIcon';
import { ThemeToggle } from '../ui/ThemeToggle';
import { NotificationCenter, AlertNotificationItem } from './NotificationCenter';

interface SubjectOption {
  id: string;
  name: string;
}

interface AppTopbarProps {
  pageTitle: string;
  breadcrumbs?: string[];
  selectedSubjectId: string;
  onSelectSubject: (id: string) => void;
  subjects: SubjectOption[];
  activeScenario: string;
  simStatus: 'RUNNING' | 'PAUSED' | 'STOPPED';
  sseConnected: boolean;
  alerts: AlertNotificationItem[];
  user?: { username: string; role: string } | null;
  onAcknowledgeAlert: (alertId: string) => void;
  onNavigateToAlerts: () => void;
  onToggleMobileSidebar?: () => void;
}

export const AppTopbar: React.FC<AppTopbarProps> = ({
  breadcrumbs = [],
  selectedSubjectId,
  onSelectSubject,
  subjects,
  activeScenario,
  simStatus,
  sseConnected,
  alerts,
  user,
  onAcknowledgeAlert,
  onNavigateToAlerts,
  onToggleMobileSidebar,
}) => {
  const [notificationOpen, setNotificationOpen] = useState(false);
  const unreadAlertsCount = alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length;

  return (
    <header className="h-[68px] border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0E1626]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 z-20 transition-colors">
      {/* Left: Mobile Toggle + Clean Breadcrumb Navigation */}
      <div className="flex items-center gap-3">
        {onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Buka Navigasi"
          >
            <MaterialIcon name="menu" size={22} />
          </button>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-slate-500 dark:text-slate-400 font-medium">
          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
            <MaterialIcon name="monitor_heart" size={16} className="text-brand-600 dark:text-blue-400" />
            <span>Cardio-EWS</span>
          </div>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className={i === breadcrumbs.length - 1 ? 'font-bold text-slate-900 dark:text-white' : ''}>
                {b}
              </span>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Controls & Status Indicators */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        {/* Virtual Subject Selector */}
        <div className="hidden lg:flex items-center gap-2 bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs transition">
          <MaterialIcon name="account_circle" size={16} className="text-brand-600 dark:text-blue-400" />
          <span className="text-slate-500 dark:text-slate-400 text-[11px] font-medium">Subjek:</span>
          <select
            value={selectedSubjectId}
            onChange={(e) => onSelectSubject(e.target.value)}
            className="bg-transparent text-slate-900 dark:text-slate-100 font-mono font-semibold focus:outline-none cursor-pointer text-xs"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                {s.id} - {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Live SSE Stream Indicator */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-[11px] border transition-colors ${
            sseConnected
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
          }`}
          title={sseConnected ? 'Server-Sent Events aktif (250 Hz telemetri kontinu)' : 'Koneksi telemetri terputus'}
        >
          <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-500 animate-ping' : 'bg-rose-500'}`} />
          <span className="font-bold">{sseConnected ? 'LIVE 250Hz' : 'OFFLINE'}</span>
        </div>

        {/* Notifications Bell Trigger */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(true)}
            className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition shadow-soft-sm active:scale-95"
            title="Buka Pusat Notifikasi Peringatan"
          >
            <MaterialIcon name="notifications" size={19} />
            {unreadAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900 animate-pulse">
                {unreadAlertsCount}
              </span>
            )}
          </button>

          <NotificationCenter
            isOpen={notificationOpen}
            onClose={() => setNotificationOpen(false)}
            alerts={alerts}
            onAcknowledge={onAcknowledgeAlert}
            onViewAllAlerts={onNavigateToAlerts}
          />
        </div>

        {/* Theme Toggle */}
        <ThemeToggle compact />

        {/* User Profile Badge */}
        {user && (
          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-soft">
              {user.username ? user.username.substring(0, 2).toUpperCase() : 'AD'}
            </div>
            <div className="hidden xl:block text-left">
              <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                {user.username}
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                {user.role}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
