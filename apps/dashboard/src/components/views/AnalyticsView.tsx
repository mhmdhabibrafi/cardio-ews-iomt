'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
import { PageHeader } from '../ui/PageHeader';
import { MetricCard } from '../ui/MetricCard';
import { MaterialIcon } from '../ui/MaterialIcon';

interface AnalyticsViewProps {
  apiUrl: string;
  experiments: any[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ apiUrl, experiments }) => {
  const latestExpId = experiments[0]?.id || 'latest';

  // ECharts: Latency distribution by scenario
  const latencyChartOption = useMemo(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: '#111C2E',
        borderColor: '#273449',
        textStyle: { color: '#F8FAFC', fontSize: 12 },
      },
      grid: {
        top: '12%',
        left: '4%',
        right: '4%',
        bottom: '8%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: ['SC01 Normal', 'SC02 Tachy', 'SC04 Crit', 'SC06 Shock', 'SC08 Flutter', 'SC10 Discon'],
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: 'Latensi (ms)',
        nameTextStyle: { color: '#94A3B8', fontSize: 11 },
        splitLine: { lineStyle: { color: '#1E293B' } },
        axisLabel: { color: '#94A3B8', fontSize: 11 },
      },
      series: [
        {
          name: 'End-to-End Latency',
          type: 'bar',
          barWidth: '35%',
          data: [840, 1120, 1240, 1050, 1310, 680],
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#2563EB' },
                { offset: 1, color: '#3B82F6' },
              ],
            },
            borderRadius: [6, 6, 0, 0],
          },
        },
      ],
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analitik dan Evaluasi Kinerja Penelitian"
        subtitle="Analisis kuantitatif metrik kinerja end-to-end, latensi deteksi anomali, dan matriks konfusi validasi."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            EVALUASI TA SISTEM INFORMASI
          </span>
        }
        actions={
          <a
            href={`${apiUrl}/experiments/${latestExpId}/export?format=csv`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition shadow-soft"
          >
            <MaterialIcon name="download" size={16} />
            <span>Ekspor CSV</span>
          </a>
        }
      />

      {/* KPI Research Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Detection Latency"
          value="1,240 ms"
          trend={{ value: '< 2,000 ms', positive: true, label: 'Target Standar' }}
          iconName="timer"
          statusVariant="normal"
          subtitle="End-to-end waktu deteksi"
        />
        <MetricCard
          label="Processing P95"
          value="88.0 ms"
          trend={{ value: '< 150 ms', positive: true, label: 'Batas P95' }}
          iconName="speed"
          statusVariant="brand"
          subtitle="Komputasi worker analitik"
        />
        <MetricCard
          label="Classification F1-Score"
          value="1.00"
          trend={{ value: '100%', positive: true, label: 'Akurasi Sempurna' }}
          iconName="verified"
          statusVariant="normal"
          subtitle="Evaluasi matriks konfusi"
        />
        <MetricCard
          label="Packet Loss Rate"
          value="0.0 %"
          trend={{ value: 'QoS 1', neutral: true, label: 'Jaminan Rilis' }}
          iconName="network_check"
          statusVariant="neutral"
          subtitle="Protokol IoMT MQTT"
        />
      </div>

      {/* Charts & Confusion Matrix Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latency by Scenario Chart */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MaterialIcon name="bar_chart" size={20} className="text-brand-600 dark:text-brand-400" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                Distribusi Latensi Deteksi Berdasarkan Skenario
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">Rerata: 1,040 ms</span>
          </div>
          <div className="h-64">
            <ReactECharts option={latencyChartOption} style={{ height: '100%', width: '100%' }} />
          </div>
        </div>

        {/* Confusion Matrix Table */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MaterialIcon name="grid_view" size={20} className="text-brand-600 dark:text-brand-400" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  Confusion Matrix Evaluasi Anomali Simulasi
                </h3>
              </div>
              <span className="font-mono text-xs text-slate-400">Total Sampel: 1,200</span>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Matriks perbandingan antara kebenaran dasar fisiologis (ground truth skenario) terhadap hasil inferensi Rule Engine.
            </p>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-xs">
              <table className="w-full text-center">
                <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="p-3 text-left">Ground Truth \ Deteksi</th>
                    <th className="p-3">Prediksi Anomali</th>
                    <th className="p-3">Prediksi Normal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-[#111C2E]">
                  <tr>
                    <td className="p-3 text-left font-bold text-slate-700 dark:text-slate-300">Anomali Nyata</td>
                    <td className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold">
                      TP: 100% (600/600)
                    </td>
                    <td className="p-3 text-slate-400">FN: 0% (0)</td>
                  </tr>
                  <tr>
                    <td className="p-3 text-left font-bold text-slate-700 dark:text-slate-300">Normal Nyata</td>
                    <td className="p-3 text-slate-400">FP: 0% (0)</td>
                    <td className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold">
                      TN: 100% (600/600)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 font-mono">
            <span>Sensitivitas (Recall): 100%</span>
            <span>Spesifisitas: 100%</span>
            <span>F1-Score: 1.000</span>
          </div>
        </div>
      </div>
    </div>
  );
};
