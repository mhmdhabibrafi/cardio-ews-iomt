'use client';

import React, { useState, useEffect } from 'react';
import { MaterialIcon } from '../ui/MaterialIcon';
import { ThemeToggle } from '../ui/ThemeToggle';
import { NotificationCenter, AlertNotificationItem } from './NotificationCenter';
import { KeyboardShortcutsModal } from '../ui/KeyboardShortcutsModal';
import { audioTelemetry } from '@/utils/audioTelemetry';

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
  onToggleAudioMute?: () => void;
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
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(audioTelemetry.getMuted());
  const unreadAlertsCount = alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length;

  const toggleMute = () => {
    const nextState = !isMuted;
    setIsMuted(nextState);
    audioTelemetry.setMuted(nextState);
  };

  // Keyboard shortcut listener for '?' and 'M'
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMuted]);

  return (
    <header className="h-[60px] border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0E1626]/95 backdrop-blur-md px-4 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-20 transition-colors">
      {/* Left: Mobile Toggle + Clean Single-line Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        {onToggleMobileSidebar && (
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Buka Navigasi"
          >
            <MaterialIcon name="menu" size={20} />
          </button>
        )}

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap overflow-hidden">
          <div className="hidden sm:flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold shrink-0">
            <MaterialIcon name="monitor_heart" size={16} className="text-brand-600 dark:text-blue-400" />
            <span>Cardio-EWS</span>
          </div>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              <span className={`text-slate-300 dark:text-slate-600 ${i === 0 ? 'hidden sm:inline' : ''}`}>/</span>
              <span className={`truncate ${i === breadcrumbs.length - 1 ? 'font-bold text-slate-900 dark:text-white' : 'hidden xl:inline'}`}>
                {b}
              </span>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Right: Controls & Status Indicators */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Compact Virtual Subject Selector */}
        <div className="hidden lg:flex items-center gap-1.5 bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs transition max-w-[230px]">
          <MaterialIcon name="account_circle" size={15} className="text-brand-600 dark:text-blue-400 shrink-0" />
          <select
            value={selectedSubjectId}
            onChange={(e) => onSelectSubject(e.target.value)}
            className="bg-transparent text-slate-900 dark:text-slate-100 font-mono font-semibold focus:outline-none cursor-pointer text-[11px] truncate max-w-[185px]"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                {s.id} · {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Live SSE Stream / Offline Demo Mode Pill */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-mono text-[11px] border whitespace-nowrap shrink-0 transition-colors ${
            sseConnected
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
          }`}
          title={
            sseConnected
              ? 'Terhubung langsung ke Fastify SSE & MQTT (250 Hz)'
              : 'Mode Simulasi Mandiri (Client 250 Hz Synthesizer Aktif)'
          }
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              sseConnected ? 'bg-emerald-500 animate-ping' : 'bg-amber-500 animate-pulse'
            }`}
          />
          <span className="font-bold">
            {sseConnected ? 'LIVE 250Hz' : 'DEMO LOKAL'}
          </span>
        </div>

        {/* Global Telemetry Audio Mute Toggle */}
        <button
          onClick={toggleMute}
          className={`p-2 rounded-xl border transition shadow-soft-sm active:scale-95 ${
            isMuted
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/40 text-rose-500'
              : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title={isMuted ? 'Bungkam Aktif. Klik untuk aktifkan audio beeper (Tekan M)' : 'Audio Beeper Aktif. Klik untuk bungkam (Tekan M)'}
        >
          <MaterialIcon name={isMuted ? 'volume_off' : 'volume_up'} size={18} />
        </button>

        {/* Notifications Bell Trigger */}
        <div className="relative">
          <button
            onClick={() => setNotificationOpen(true)}
            className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition shadow-soft-sm active:scale-95"
            title="Buka Pusat Notifikasi Peringatan"
          >
            <MaterialIcon name="notifications" size={18} />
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

        {/* Keyboard Shortcuts Help Button */}
        <button
          onClick={() => setShortcutsOpen(true)}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition shadow-soft-sm active:scale-95"
          title="Buka Daftar Pintasan Keyboard (?)"
        >
          <MaterialIcon name="keyboard" size={18} />
        </button>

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

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </header>
  );
};
