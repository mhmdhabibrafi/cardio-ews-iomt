'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { MaterialIcon } from '../ui/MaterialIcon';

export type NavTabId =
  | 'overview'
  | 'live-monitor'
  | 'subjects'
  | 'devices'
  | 'alerts'
  | 'ai-explanation'
  | 'simulation-control'
  | 'experiment-lab'
  | 'analytics'
  | 'reports'
  | 'system-health'
  | 'audit-logs'
  | 'settings';

export type WorkspaceId = 'monitor' | 'alerts-ai' | 'research' | 'patients' | 'system';

export function getWorkspaceForTab(tab: NavTabId): WorkspaceId {
  switch (tab) {
    case 'live-monitor':
    case 'overview':
      return 'monitor';
    case 'alerts':
    case 'ai-explanation':
      return 'alerts-ai';
    case 'simulation-control':
    case 'experiment-lab':
    case 'analytics':
    case 'reports':
      return 'research';
    case 'subjects':
    case 'devices':
      return 'patients';
    case 'system-health':
    case 'audit-logs':
    case 'settings':
      return 'system';
  }
}

interface WorkspaceItem {
  workspaceId: WorkspaceId;
  defaultTab: NavTabId;
  label: string;
  subtitle: string;
  icon: string;
  hotkey: string;
  badge?: number;
}

interface AppSidebarProps {
  activeTab: NavTabId;
  onSelectTab: (id: NavTabId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  user?: { username: string; role: string } | null;
  onLogout: () => void;
  unacknowledgedAlertsCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  user,
  onLogout,
  unacknowledgedAlertsCount = 0,
  mobileOpen = false,
  onCloseMobile,
}) => {
  const activeWorkspace = getWorkspaceForTab(activeTab);

  const workspaces: WorkspaceItem[] = [
    {
      workspaceId: 'monitor',
      defaultTab: 'live-monitor',
      label: 'Pantau Live',
      subtitle: 'ECG 250 Hz & tanda vital',
      icon: 'monitor_heart',
      hotkey: '1',
    },
    {
      workspaceId: 'alerts-ai',
      defaultTab: 'alerts',
      label: 'Peringatan & AI',
      subtitle: 'Alarm dini & penjelasan lokal',
      icon: 'notifications_active',
      hotkey: '2',
      badge: unacknowledgedAlertsCount,
    },
    {
      workspaceId: 'research',
      defaultTab: 'simulation-control',
      label: 'Simulasi & Uji TA',
      subtitle: 'Skenario, eksperimen & grafik',
      icon: 'science',
      hotkey: '3',
    },
    {
      workspaceId: 'patients',
      defaultTab: 'subjects',
      label: 'Pasien & Sensor',
      subtitle: 'Subjek non-ICU & patch IoMT',
      icon: 'groups',
      hotkey: '4',
    },
    {
      workspaceId: 'system',
      defaultTab: 'system-health',
      label: 'Sistem & Keamanan',
      subtitle: 'Status server, audit & aturan',
      icon: 'shield',
      hotkey: '5',
    },
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 md:static h-full border-r border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0E1626]/95 backdrop-blur-md flex flex-col shrink-0 transition-all duration-300 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      } ${collapsed ? 'md:w-[76px] w-[264px]' : 'w-[264px]'}`}
    >
      {/* Sidebar Header: Brand & Collapse Toggle */}
      <div
        className={`h-[60px] border-b border-slate-200/80 dark:border-slate-800/80 flex items-center shrink-0 ${
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {collapsed ? (
          <button
            id="sidebar-expand-btn"
            onClick={onToggleCollapse}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 p-0.5 shadow-soft flex items-center justify-center text-white hover:scale-105 active:scale-95 transition"
            title="Perluas menu samping (CARDIO-EWS)"
          >
            <MaterialIcon name="monitor_heart" size={24} filled />
          </button>
        ) : (
          <>
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 p-0.5 shadow-soft shrink-0 flex items-center justify-center text-white">
                <MaterialIcon name="monitor_heart" size={24} filled />
              </div>

              <div className="overflow-hidden whitespace-nowrap">
                <div className="font-heading font-extrabold text-sm tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>CARDIO-EWS</span>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-brand-500/10 text-brand-600 dark:text-blue-400 font-bold">
                    IoMT
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tracking-tight font-medium">
                  Peringatan Dini Jantung
                </div>
              </div>
            </div>

            <button
              id="sidebar-collapse-btn"
              onClick={onToggleCollapse}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
              title="Ciutkan Sidebar"
            >
              <MaterialIcon name="chevron_left" size={18} />
            </button>
          </>
        )}
      </div>

      {/* Primary 5 Workspaces Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-2">
        {!collapsed && (
          <div className="px-3 mb-2 text-[11px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">
            Menu Utama
          </div>
        )}

        {workspaces.map((item) => {
          const isActive = activeWorkspace === item.workspaceId;
          return (
            <div key={item.workspaceId} className="relative group/navitem">
              <button
                id={`nav-tab-${item.defaultTab}`}
                onClick={() => {
                  onSelectTab(item.defaultTab);
                  onCloseMobile?.();
                }}
                className={`relative w-full flex items-center rounded-2xl transition-all group ${
                  collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-3'
                } ${
                  isActive
                    ? 'bg-blue-50/90 dark:bg-blue-950/50 text-brand-700 dark:text-blue-300 shadow-soft-sm ring-1 ring-brand-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
                title={collapsed ? `${item.label} — ${item.subtitle}` : undefined}
              >
                {isActive && !collapsed && (
                  <motion.div
                    layoutId="sidebarActiveIndicator"
                    className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-brand-600 dark:bg-blue-400"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}

                <div
                  className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition ${
                    isActive
                      ? 'bg-brand-600 text-white shadow-soft-sm'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:text-brand-600 dark:group-hover:text-blue-400'
                  }`}
                >
                  <MaterialIcon name={item.icon} size={20} filled={isActive} />
                  {collapsed && item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900 animate-pulse" />
                  )}
                </div>

                {!collapsed && (
                  <div className="flex-1 min-w-0 text-left">
                    <div className="text-[13px] font-bold leading-tight truncate">{item.label}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                )}

                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white shrink-0 shadow-soft-sm">
                    {item.badge}
                  </span>
                )}
              </button>

              {/* Floating Tooltip in Collapsed Mode */}
              {collapsed && (
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-soft-lg pointer-events-none opacity-0 group-hover/navitem:opacity-100 transition-opacity z-50 border border-slate-700">
                  <div>{item.label}</div>
                  <div className="text-[10px] font-normal text-slate-300">{item.subtitle}</div>
                </div>
              )}
            </div>
          );
        })}

        {/* Helpful Mini Flow Reminder for Sempro / First-time Users */}
        {!collapsed && (
          <div className="mt-6 mx-1 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-1.5">
            <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <MaterialIcon name="info" size={14} className="text-brand-600 dark:text-blue-400" />
              <span>Alur Kerja Sistem</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              1. Sensor IoMT kirim ECG &amp; vital &rarr; 2. Rule Engine deteksi dini &rarr; 3. AI lokal beri penjelasan aman &rarr; 4. Lab ukur F1-Score.
            </p>
          </div>
        )}
      </nav>

      {/* User Profile Card & Logout Footer */}
      <div className="p-3 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 shrink-0">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-soft cursor-pointer"
              title={`${user?.username || 'admin'} (${user?.role || 'ADMIN'})`}
            >
              {user?.username ? user.username.substring(0, 2).toUpperCase() : 'AD'}
            </div>
            <button
              id="sidebar-logout-btn"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Keluar"
            >
              <MaterialIcon name="logout" size={18} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-600 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-soft">
                {user?.username ? user.username.substring(0, 2).toUpperCase() : 'AD'}
              </div>

              <div className="overflow-hidden">
                <div id="sidebar-username" className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.username || 'admin'}
                </div>
                <div
                  id="sidebar-user-role"
                  className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{user?.role || 'ADMIN'}</span>
                </div>
              </div>
            </div>

            <button
              id="sidebar-logout-btn"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Keluar"
            >
              <MaterialIcon name="logout" size={18} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
