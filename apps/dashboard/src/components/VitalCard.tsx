'use client';

import React from 'react';

interface VitalCardProps {
  label: string;
  value: number | string | null;
  unit: string;
  status?: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'DATA_UNRELIABLE';
  normalRange: string;
  icon?: React.ReactNode;
}

export const VitalCard: React.FC<VitalCardProps> = ({
  label,
  value,
  unit,
  status = 'NORMAL',
  normalRange,
  icon,
}) => {
  const getStatusColor = () => {
    switch (status) {
      case 'CRITICAL':
        return 'border-rose-600 bg-rose-950/20 text-rose-400';
      case 'WARNING':
        return 'border-amber-500 bg-amber-950/20 text-amber-400';
      case 'DATA_UNRELIABLE':
        return 'border-purple-500 bg-purple-950/20 text-purple-400';
      default:
        return 'border-slate-800 bg-slate-900/60 text-emerald-400';
    }
  };

  const getBadgeColor = () => {
    switch (status) {
      case 'CRITICAL':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse';
      case 'WARNING':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
      case 'DATA_UNRELIABLE':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/40';
      default:
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20';
    }
  };

  return (
    <div className={`p-4 rounded-xl border transition-all duration-300 shadow-sm ${getStatusColor()}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{label}</span>
        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${getBadgeColor()}`}>
          {status}
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-extrabold font-mono tracking-tight text-slate-100">
          {value !== null && value !== undefined ? value : '--'}
        </span>
        <span className="text-xs text-slate-400 font-medium">{unit}</span>
      </div>
      <div className="mt-2 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>Target:</span>
        <span>{normalRange}</span>
      </div>
    </div>
  );
};
