'use client';

import React from 'react';
import { MaterialIcon } from './MaterialIcon';

export interface VitalSignCardProps {
  label: string;
  value: number | string | null;
  unit: string;
  normalRange: string;
  status?: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'DATA_UNRELIABLE';
  iconName: string;
  trend?: 'up' | 'down' | 'stable';
  secondaryValue?: string;
  className?: string;
}

export const VitalSignCard: React.FC<VitalSignCardProps> = ({
  label,
  value,
  unit,
  normalRange,
  status = 'NORMAL',
  iconName,
  trend,
  secondaryValue,
  className = '',
}) => {
  const isCritical = status === 'CRITICAL';
  const isWarning = status === 'WARNING';
  const isUnreliable = status === 'DATA_UNRELIABLE';

  let borderClasses = 'border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900/95';
  let badgeColor = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/60';
  let valueColor = 'text-slate-900 dark:text-slate-50';
  let iconColor = 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40';

  if (isCritical) {
    borderClasses = 'border-rose-400 dark:border-rose-700/80 bg-rose-50/20 dark:bg-rose-950/30 shadow-glow-critical animate-pulse-subtle';
    badgeColor = 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700 animate-pulse';
    valueColor = 'text-rose-600 dark:text-rose-400';
    iconColor = 'text-rose-600 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/50';
  } else if (isWarning) {
    borderClasses = 'border-amber-300 dark:border-amber-700/80 bg-amber-50/15 dark:bg-amber-950/25';
    badgeColor = 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700';
    valueColor = 'text-amber-600 dark:text-amber-400';
    iconColor = 'text-amber-600 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/50';
  } else if (isUnreliable) {
    borderClasses = 'border-purple-300 dark:border-purple-700/80 bg-purple-50/15 dark:bg-purple-950/25';
    badgeColor = 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300 border-purple-300 dark:border-purple-700';
    valueColor = 'text-purple-600 dark:text-purple-400';
    iconColor = 'text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/50';
  }

  return (
    <div
      className={`relative overflow-hidden p-4 sm:p-5 rounded-2xl border transition-all duration-200 shadow-soft hover:shadow-soft-md hover:-translate-y-0.5 ${borderClasses} ${className}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className={`p-2 rounded-xl border border-transparent shrink-0 ${iconColor}`}>
            <MaterialIcon name={iconName} size={19} filled />
          </div>
          <span className="text-[13px] sm:text-sm font-semibold text-slate-800 dark:text-slate-200 tracking-tight truncate">
            {label}
          </span>
        </div>

        <span
          className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${badgeColor}`}
        >
          {status}
        </span>
      </div>

      <div className="flex items-baseline justify-between mt-1">
        <div className="flex items-baseline gap-1 overflow-hidden">
          <span className={`font-telemetry text-2xl sm:text-[32px] font-bold tracking-tight tabular-nums leading-none ${valueColor}`}>
            {value !== null && value !== undefined ? value : '--'}
          </span>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0 ml-1">
            {unit}
          </span>
        </div>

        {trend && (
          <div className="flex items-center gap-0.5 text-xs font-mono text-slate-400 dark:text-slate-500 shrink-0 ml-1">
            <span>{trend === 'up' ? '↗' : trend === 'down' ? '↘' : '→'}</span>
            <span className="text-[10px] uppercase font-sans font-medium">{trend}</span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-400 dark:text-slate-500 text-[11px] truncate">
          Target Simulasi: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{normalRange}</span>
        </span>
        {secondaryValue && (
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0 ml-1">
            {secondaryValue}
          </span>
        )}
      </div>
    </div>
  );
};
