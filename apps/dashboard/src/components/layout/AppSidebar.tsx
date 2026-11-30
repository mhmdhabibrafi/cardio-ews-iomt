'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

interface NavItem {
  id: NavTabId;
  label: string;
  icon: string;
  badge?: number;
}

interface NavGroup {
  groupName: string;
  items: NavItem[];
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
  const groups: NavGroup[] = [
    {
      groupName: 'OVERVIEW',
      items: [
        { id: 'overview', label: 'Dashboard', icon: 'dashboard' },
        { id: 'live-monitor', label: 'Live Monitoring', icon: 'monitor_heart' },
        { id: 'subjects', label: 'Subject Detail', icon: 'groups' },
      ],
    },
    {
      groupName: 'MONITORING',
      items: [
        { id: 'devices', label: 'Devices', icon: 'sensors' },
        { id: 'alerts', label: 'Alert Management', icon: 'notifications_active', badge: unacknowledgedAlertsCount },
        { id: 'ai-explanation', label: 'AI Explanation', icon: 'neurology' },
      ],
    },
    {
      groupName: 'RESEARCH',
      items: [
        { id: 'simulation-control', label: 'Simulation Controls', icon: 'speed' },
        { id: 'experiment-lab', label: 'Experiment Lab', icon: 'science' },
        { id: 'analytics', label: 'Analytics', icon: 'analytics' },
        { id: 'reports', label: 'Reports', icon: 'download' },
      ],
    },
    {
      groupName: 'SYSTEM',
      items: [
        { id: 'system-health', label: 'System Health', icon: 'monitoring' },
        { id: 'audit-logs', label: 'Audit Logs', icon: 'history' },
        { id: 'settings', label: 'Settings & Audit', icon: 'settings' },
      ],
    },
  ];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 md:static h-full border-r border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0E1626]/95 backdrop-blur-md flex flex-col shrink-0 transition-all duration-300 ${
        mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      } ${collapsed ? 'md:w-[76px] w-[256px]' : 'w-[256px]'}`}
    >
      {/* Sidebar Header: Brand & Collapse Toggle */}
      <div className={`h-[72px] border-b border-slate-200/80 dark:border-slate-800/80 flex items-center shrink-0 ${
        collapsed ? 'justify-center px-2' : 'justify-between px-4'
      }`}>
        {collapsed ? (
          <button
            id="sidebar-expand-btn"
            onClick={onToggleCollapse}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-teal-500 p-0.5 shadow-soft flex items-center justify-center text-white hover:scale-105 active:scale-95 transition"
            title="Klik untuk memperluas sidebar (CARDIO-EWS)"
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
                  <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-brand-500/10 text-brand-600 dark:text-blue-400 font-bold">
                    PRO
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 tracking-tight font-medium">
                  Cardiovascular Monitoring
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

      {/* Navigation Group Items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.groupName} className="space-y-1">
            {!collapsed && (
              <div className="px-3 mb-1.5 text-[11px] font-bold font-mono tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                {group.groupName}
              </div>
            )}

            {group.items.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <div key={item.id} className="relative group/navitem">
                  <button
                    id={`nav-tab-${item.id}`}
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile?.();
                    }}
                    className={`relative w-full flex items-center rounded-xl font-medium transition-all group ${collapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5 text-[13px]'
                      } ${isActive
                        ? 'bg-blue-50/90 dark:bg-blue-950/50 text-brand-700 dark:text-blue-300 font-semibold shadow-soft-sm ring-1 ring-brand-500/20'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                      }`}
                    title={collapsed ? item.label : undefined}
                  >
                    {/* Active Indicator Bar on left only when expanded */}
                    {isActive && !collapsed && (
                      <motion.div
                        layoutId="sidebarActiveIndicator"
                        className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-brand-600 dark:bg-blue-400"
                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                      />
                    )}

                    {/* Icon container with anchored notification dot */}
                    <div className="relative inline-flex items-center justify-center shrink-0">
                      <MaterialIcon
                        name={item.icon}
                        size={20}
                        filled={isActive}
                        className={`transition-transform group-hover:scale-105 ${
                          isActive ? 'text-brand-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      {collapsed && item.badge !== undefined && item.badge > 0 && (
                        <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900 animate-pulse"></span>
                      )}
                    </div>

                    {!collapsed && (
                      <span className="truncate flex-1 text-left">{item.label}</span>
                    )}

                    {!collapsed && item.badge !== undefined && item.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white shrink-0 shadow-soft-sm">
                        {item.badge}
                      </span>
                    )}
                  </button>

                  {/* Floating Tooltip in Collapsed Mode */}
                  {collapsed && (
                    <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-soft-lg pointer-events-none opacity-0 group-hover/navitem:opacity-100 transition-opacity z-50 flex items-center gap-1.5 border border-slate-700">
                      <span>{item.label}</span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-[10px] font-mono font-bold">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User Profile Card & Logout Footer (shrink-0 ensures never cut off at bottom) */}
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
              title="Keluar dari Stasiun Klinis"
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
                <div id="sidebar-user-role" className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>{user?.role || 'ADMIN'}</span>
                </div>
              </div>
            </div>

            <button
              id="sidebar-logout-btn"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              title="Keluar dari Stasiun Klinis"
            >
              <MaterialIcon name="logout" size={18} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

