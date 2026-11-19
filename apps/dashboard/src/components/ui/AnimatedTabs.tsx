'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { MaterialIcon } from './MaterialIcon';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  iconName?: string;
  badgeCount?: number;
}

interface AnimatedTabsProps<T extends string = string> {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  className?: string;
}

export function AnimatedTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  className = '',
}: AnimatedTabsProps<T>) {
  return (
    <div
      className={`flex items-center gap-1 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 overflow-x-auto shadow-inner ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors shrink-0 z-10 ${
              isActive
                ? 'text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="activeTabPill"
                className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-soft -z-10 border border-slate-200/60 dark:border-slate-700/60"
                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
              />
            )}

            {tab.iconName && (
              <MaterialIcon
                name={tab.iconName}
                size={16}
                filled={isActive}
                className={isActive ? 'text-brand-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}
              />
            )}

            <span>{tab.label}</span>

            {tab.badgeCount !== undefined && tab.badgeCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-rose-500 text-white leading-tight">
                {tab.badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
