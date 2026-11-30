'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '../ui/PageHeader';
import { MetricCard } from '../ui/MetricCard';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface OverviewViewProps {
  subjectsCount: number;
  devicesCount: number;
  alerts: any[];
  simStatus: 'RUNNING' | 'PAUSED' | 'STOPPED';
  activeScenario: string;
  systemServices: any[];
  onNavigateToLive: () => void;
  onNavigateToAlerts: () => void;
  onNavigateToSim: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  subjectsCount,
  devicesCount,
  alerts,
  simStatus,
  activeScenario,
  systemServices,
  onNavigateToLive,
  onNavigateToAlerts,
  onNavigateToSim,
}) => {
  const { actualTheme } = useTheme();
  const isDark = actualTheme === 'dark';

  const unackAlerts = useMemo(() => alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL'), [alerts]);
  const criticalAlerts = useMemo(() => alerts.filter((a) => a.severity === 'CRITICAL'), [alerts]);
  const warningAlerts = useMemo(() => alerts.filter((a) => a.severity === 'WARNING'), [alerts]);
  const normalAlerts = useMemo(() => alerts.filter((a) => a.severity === 'NORMAL'), [alerts]);

  // ECharts: Alert Severity Distribution
  const alertChartOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)',
        backgroundColor: isDark ? '#111C2E' : '#FFFFFF',
        borderColor: isDark ? '#273449' : '#E2E8F0',
        textStyle: { color: isDark ? '#F8FAFC' : '#0F172A', fontSize: 12 },
      },
      legend: {
        bottom: '0%',
        left: 'center',
        textStyle: { color: isDark ? '#94A3B8' : '#64748B', fontSize: 11 },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          name: 'Distribusi Alert',
          type: 'pie',
          radius: ['52%', '78%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 6,
            borderColor: isDark ? '#0E1626' : '#FFFFFF',
            borderWidth: 2,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold',
              color: isDark ? '#F8FAFC' : '#0F172A',
            },
          },
          data: [
            { value: criticalAlerts.length, name: 'Critical', itemStyle: { color: '#DC2626' } },
            { value: warningAlerts.length, name: 'Warning', itemStyle: { color: '#D97706' } },
            { value: alerts.filter((a) => a.severity === 'DATA_UNRELIABLE').length, name: 'Unreliable', itemStyle: { color: '#7C3AED' } },
            { value: normalAlerts.length, name: 'Normal', itemStyle: { color: '#16A34A' } },
          ],
        },
      ],
    };
  }, [criticalAlerts.length, warningAlerts.length, normalAlerts.length, alerts, isDark]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title="Cardiovascular Overview"
        subtitle="Real-time clinical insights and telemetry summary from simulated physiological monitoring."
        badge={
          <StatusBadge
            status={simStatus}
            label={`SIMULATION: ${simStatus}`}
            size="md"
          />
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={onNavigateToLive}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-600 text-white font-semibold text-xs transition shadow-soft"
            >
              <MaterialIcon name="monitor_heart" size={16} filled />
              <span>Buka Live Monitor</span>
            </button>
            <button
              onClick={onNavigateToSim}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-xs transition shadow-soft-sm"
            >
              <MaterialIcon name="speed" size={16} />
              <span>Kontrol Skenario</span>
            </button>
          </div>
        }
      />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Active Virtual Subjects"
          value={subjectsCount}
          unit="Pasien"
          iconName="groups"
          statusVariant="brand"
          subtitle="Model IoMT SIM-001 s/d SIM-005"
        />

        <MetricCard
          label="Connected Devices"
          value={devicesCount}
          unit="Patches"
          iconName="sensors"
          statusVariant="normal"
          trend={{ value: '250 Hz', positive: true, label: 'Continuous Telemetry' }}
          subtitle="Protokol MQTT & TLS 1.3"
        />

        <MetricCard
          label="Unacknowledged Alerts"
          value={unackAlerts.length}
          unit="Peringatan"
          iconName="notifications_active"
          statusVariant={unackAlerts.length > 0 ? 'critical' : 'normal'}
          trend={unackAlerts.length > 0 ? { value: `${criticalAlerts.length} Kritis`, positive: false } : undefined}
          subtitle="Membutuhkan Konfirmasi Klinisi"
          onClick={onNavigateToAlerts}
        />

        <MetricCard
          label="Active Simulation State"
          value={simStatus}
          iconName="speed"
          statusVariant={simStatus === 'RUNNING' ? 'normal' : 'warning'}
          subtitle={`Skenario: ${activeScenario}`}
          onClick={onNavigateToSim}
        />
      </div>

      {/* Main Analytics: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Alerts Table (2 cols width) */}
        <div className="lg:col-span-2 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-soft space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                Peringatan Terkini (Rule Engine Feed)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Evaluasi deterministik anomali elektrokardiogram dan tanda vital
              </p>
            </div>
            <button
              onClick={onNavigateToAlerts}
              className="text-xs font-semibold text-brand-600 dark:text-blue-400 hover:underline flex items-center gap-1"
            >
              <span>Lihat Semua</span>
              <MaterialIcon name="chevron_right" size={16} />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono text-xs max-h-80 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <MaterialIcon name="check_circle" size={32} className="text-emerald-500/40 mb-2" />
                <p className="font-sans text-xs">Belum ada peringatan anomali.</p>
                <p className="font-sans text-[11px] text-slate-500">Seluruh tanda vital dalam batas normal.</p>
              </div>
            ) : (
              alerts.slice(0, 6).map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/40 px-2 rounded-lg transition">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <StatusBadge status={a.severity} size="sm" />
                    <span className="font-bold text-slate-900 dark:text-white shrink-0">
                      {a.subjectId}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 truncate font-sans">
                      {a.summary}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 text-slate-400 text-[11px]">
                    <span>{new Date(a.createdAt).toLocaleTimeString()}</span>
                    {a.acknowledged ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">ACK</span>
                    ) : (
                      <span className="text-rose-500 font-bold">PENDING</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Alert Distribution Chart */}
        <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-soft flex flex-col justify-between">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
              Distribusi Keparahan Alert
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Proporsi severity kejadian pada sesi saat ini
            </p>
          </div>

          <div className="my-2 h-56 flex items-center justify-center">
            {alerts.length === 0 ? (
              <div className="text-center text-slate-400 text-xs font-sans">
                <MaterialIcon name="analytics" size={32} className="text-slate-400/40 mb-1" />
                <p>Data alert masih kosong.</p>
              </div>
            ) : (
              <ReactECharts
                option={alertChartOption}
                style={{ height: '220px', width: '100%' }}
                opts={{ renderer: 'canvas' }}
              />
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Total Insiden: <strong className="text-slate-900 dark:text-white">{alerts.length}</strong></span>
            <span>Unack: <strong className="text-rose-500">{unackAlerts.length}</strong></span>
          </div>
        </div>
      </div>

      {/* System Service Health Status Strip */}
      <div className="p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 shadow-soft">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <MaterialIcon name="monitoring" size={18} className="text-brand-600 dark:text-blue-400" />
          <span>Status Layanan Inti Sistem (Real-time Topology)</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {systemServices.map((srv, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col justify-between"
            >
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 truncate">
                {srv.name}
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="font-mono text-[10px] text-slate-400">
                  {srv.port ? `:${srv.port}` : 'Internal'}
                </span>
                <StatusBadge status={srv.status} size="sm" showIcon={false} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
