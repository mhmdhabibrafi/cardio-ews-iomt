'use client';

import React from 'react';
import { MaterialIcon } from './MaterialIcon';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  breadcrumbs,
  badge,
  actions,
  className = '',
}) => {
  return (
    <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer">
              Cardio-EWS
            </span>
            {breadcrumbs.map((b, i) => (
              <React.Fragment key={i}>
                <MaterialIcon name="chevron_right" size={14} className="text-slate-400" />
                <span className={b.active ? 'font-semibold text-slate-900 dark:text-slate-100' : 'hover:text-slate-800 dark:hover:text-slate-200'}>
                  {b.label}
                </span>
              </React.Fragment>
            ))}
          </nav>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading leading-tight">
            {title}
          </h1>
          {badge}
        </div>

        {subtitle && (
          <p className="mt-1 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};
