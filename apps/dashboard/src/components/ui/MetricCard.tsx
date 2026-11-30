'use client';

import React from 'react';
import { MaterialIcon } from './MaterialIcon';

export interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  iconName: string;
  trend?: {
    value: string;
    positive?: boolean;
    neutral?: boolean;
    label?: string;
  };
  subtitle?: string;
  statusVariant?: 'normal' | 'warning' | 'critical' | 'brand' | 'neutral';
  onClick?: () => void;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  iconName,
  trend,
  subtitle,
  statusVariant = 'neutral',
  onClick,
  className = '',
}) => {
  const iconColors = {
    brand: 'text-brand-600 dark:text-blue-400 bg-brand-50 dark:bg-brand-950/40 border-brand-200 dark:border-brand-800/40',
    normal: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/40',
    warning: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/40',
    critical: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/40',
    neutral: 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/60',
  }[statusVariant];

  return (
    <div
      onClick={onClick}
      className={`group relative overflow-hidden p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-slate-900/90 shadow-soft hover:shadow-soft-md transition-all duration-300 ${
        onClick ? 'cursor-pointer hover:border-brand-500/40 dark:hover:border-blue-500/40' : ''
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <div className={`p-2 rounded-xl border transition-transform duration-300 group-hover:scale-105 ${iconColors}`}>
          <MaterialIcon name={iconName} size={20} filled />
        </div>
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="font-telemetry text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 font-medium">
            {unit}
          </span>
        )}
      </div>

      {(trend || subtitle) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
          {trend && (
            <span
              className={`inline-flex items-center gap-1 font-mono font-medium shrink-0 ${
                trend.neutral
                  ? 'text-slate-500 dark:text-slate-400'
                  : trend.positive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              <span>{trend.positive ? '↑' : trend.neutral ? '•' : '↓'}</span>
              <span>{trend.value}</span>
              {trend.label && <span className="text-slate-400 font-sans ml-1">{trend.label}</span>}
            </span>
          )}
          {subtitle && (
            <span className="text-slate-400 dark:text-slate-500 truncate text-[11px] text-right">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
