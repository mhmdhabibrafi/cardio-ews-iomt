'use client';

import React from 'react';
import { useTheme, ThemeMode } from '@/context/ThemeContext';
import { MaterialIcon } from './MaterialIcon';

export const ThemeToggle: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { theme, setTheme } = useTheme();

  if (compact) {
    return (
      <button
        id="theme-toggle-btn"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors shadow-soft-sm"
        title={`Tema saat ini: ${theme}. Klik untuk beralih.`}
        aria-label="Toggle theme"
      >
        <MaterialIcon
          name={theme === 'dark' ? 'light_mode' : 'dark_mode'}
          size={18}
          className="text-amber-500 dark:text-blue-400"
        />
      </button>
    );
  }

  const options: { mode: ThemeMode; label: string; icon: string }[] = [
    { mode: 'light', label: 'Light', icon: 'light_mode' },
    { mode: 'dark', label: 'Dark', icon: 'dark_mode' },
    { mode: 'system', label: 'Auto', icon: 'speed' },
  ];

  return (
    <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-inner">
      {options.map((opt) => {
        const active = theme === opt.mode;
        return (
          <button
            key={opt.mode}
            onClick={() => setTheme(opt.mode)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              active
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-soft font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title={`Mode ${opt.label}`}
          >
            <MaterialIcon
              name={opt.icon}
              size={15}
              filled={active}
              className={active ? 'text-brand-600 dark:text-blue-400' : ''}
            />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
