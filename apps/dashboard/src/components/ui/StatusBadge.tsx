'use client';

import React from 'react';
import { MaterialIcon } from './MaterialIcon';

export type StatusVariant =
  | 'NORMAL'
  | 'WARNING'
  | 'CRITICAL'
  | 'DATA_UNRELIABLE'
  | 'DISCONNECTED'
  | 'ONLINE'
  | 'OFFLINE'
  | 'DEGRADED'
  | 'RUNNING'
  | 'PAUSED'
  | 'STOPPED'
  | 'HEALTHY';

interface StatusBadgeProps {
  status: StatusVariant | string;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  label,
  size = 'md',
  showIcon = true,
  className = '',
}) => {
  const norm = (status || '').toUpperCase();

  let colorClasses = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
  let iconName = 'info';
  let pulse = false;

  switch (norm) {
    case 'NORMAL':
    case 'ONLINE':
    case 'RUNNING':
    case 'HEALTHY':
      colorClasses = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60';
      iconName = 'check_circle';
      break;
    case 'WARNING':
    case 'DEGRADED':
    case 'PAUSED':
    case 'FALLBACK_MODE':
      colorClasses = 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60';
      iconName = 'warning';
      break;
    case 'STANDBY':
      colorClasses = 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/60';
      iconName = 'schedule';
      break;
    case 'CRITICAL':
      colorClasses = 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700/80 shadow-glow-critical';
      iconName = 'error';
      pulse = true;
      break;
    case 'DATA_UNRELIABLE':
      colorClasses = 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60';
      iconName = 'bolt';
      break;
    case 'DISCONNECTED':
    case 'OFFLINE':
    case 'STOPPED':
      colorClasses = 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700';
      iconName = 'wifi_off';
      break;
  }

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  }[size];

  return (
    <span
      className={`inline-flex items-center font-mono font-medium rounded-full border transition-all ${sizeClasses} ${colorClasses} ${
        pulse ? 'animate-pulse' : ''
      } ${className}`}
    >
      {showIcon && (
        <MaterialIcon
          name={iconName}
          size={size === 'sm' ? 12 : size === 'md' ? 14 : 16}
          filled={norm === 'CRITICAL'}
          className={pulse ? 'animate-bounce' : ''}
        />
      )}
      <span>{label || norm}</span>
    </span>
  );
};
