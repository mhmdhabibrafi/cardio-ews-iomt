'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });
import { useTheme } from '@/context/ThemeContext';
import { PageHeader } from '../ui/PageHeader';
import { MetricCard } from '../ui/MetricCard';
import { MaterialIcon } from '../ui/MaterialIcon';

interface AnalyticsViewProps {
  apiUrl: string;
  experiments: any[];
  onNavigateToExperiments?: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  apiUrl,
  experiments,
  onNavigateToExperiments,
}) => {
  const latestExp = experiments[0];
  const latestExpId = latestExp?.id;
  const { actualTheme } = useTheme();
  const isDark = actualTheme === 'dark';

  // Aggregate real quantitative metrics across all recorded experiments
  const aggregated = useMemo(() => {
    const valid = experiments.filter((e) => e?.metrics);
    if (valid.length === 0) {
      return null;
    }

    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    const detLatencies: number[] = [];
    const p95Latencies: number[] = [];
    const packetLosses: number[] = [];

    for (const exp of valid) {
      const m = exp.metrics;
      if (m.confusionMatrix) {
        tp += m.confusionMatrix.truePositive || 0;
        fp += m.confusionMatrix.falsePositive || 0;
        tn += m.confusionMatrix.trueNegative || 0;
        fn += m.confusionMatrix.falseNegative || 0;
      }
      if (typeof m.detectionLatencyMs === 'number') {
        detLatencies.push(m.detectionLatencyMs);
      }
      if (typeof m.p95ProcessingLatencyMs === 'number') {
        p95Latencies.push(m.p95ProcessingLatencyMs);
      }
      if (typeof m.packetLossRate === 'number') {
        packetLosses.push(m.packetLossRate * 100);
      }
    }

    const totalSamples = tp + fp + tn + fn;
    const precision = tp + fp > 0 ? tp / (tp + fp) : fp === 0 && fn === 0 ? 1 : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : fp === 0 && fn === 0 ? 1 : 0;
    const specificity = tn + fp > 0 ? tn / (tn + fp) : 1;
    const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    const avgDetLatency =
      detLatencies.length > 0
        ? Math.round(detLatencies.reduce((s, v) => s + v, 0) / detLatencies.length)
        : null;
    const avgP95 =
      p95Latencies.length > 0
        ? Number((p95Latencies.reduce((s, v) => s + v, 0) / p95Latencies.length).toFixed(3))
        : 0;
    const avgPacketLoss =
      packetLosses.length > 0
        ? Number((packetLosses.reduce((s, v) => s + v, 0) / packetLosses.length).toFixed(2))
        : 0;

    return {
      runCount: valid.length,
      tp,
      fp,
      tn,
      fn,
      totalSamples,
      precision,
      recall,
      specificity,
      f1Score,
      avgDetLatency,
      avgP95,
      avgPacketLoss,
      chartLabels: valid.slice(0, 8).map((e) => e.scenarioId.replace(/_/g, ' ').slice(0, 14)),
      chartDetectionData: valid
        .slice(0, 8)
        .map((e) => (typeof e.metrics.detectionLatencyMs === 'number' ? e.metrics.detectionLatencyMs : 0)),
      chartP95Data: valid.slice(0, 8).map((e) => e.metrics.p95ProcessingLatencyMs ?? 0),
    };
  }, [experiments]);

  const latencyChartOption = useMemo(() => {
    const labels = aggregated?.chartLabels || [];
    const values = aggregated?.chartDetectionData || [];
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: isDark ? '#111C2E' : '#FFFFFF',
        borderColor: isDark ? '#273449' : '#E2E8F0',
        textStyle: { color: isDark ? '#F8FAFC' : '#0F172A', fontSize: 12 },
      },
      grid: {
        top: '14%',
        left: '4%',
        right: '4%',
        bottom: '12%',
        containLabel: true,
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: isDark ? '#334155' : '#CBD5E1' } },
        axisLabel: { color: isDark ? '#94A3B8' : '#64748B', fontSize: 10, rotate: 12 },
      },
      yAxis: {
        type: 'value',
        name: 'Detection Latency (ms)',
        nameTextStyle: { color: isDark ? '#94A3B8' : '#64748B', fontSize: 11 },
        splitLine: { lineStyle: { color: isDark ? '#1E293B' : '#F1F5F9' } },
        axisLabel: { color: isDark ? '#94A3B8' : '#64748B', fontSize: 11 },
      },
      series: [
        {
          name: 'Detection Latency (ms)',
          type: 'bar',
          barWidth: '38%',
          data: values,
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
  }, [isDark, aggregated]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analitik dan Evaluasi Kinerja Penelitian"
        subtitle="Agregasi kuantitatif real-time dari seluruh sesi eksperimen terkontrol yang dieksekusi oleh Rule Engine."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            {aggregated ? `${aggregated.runCount} EKSPERIMEN TERUKUR` : 'MENUNGGU DATA EKSPERIMEN'}
          </span>
        }
        actions={
          latestExpId ? (
            <a
              href={`${apiUrl}/experiments/${latestExpId}/export?format=csv`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-xs transition shadow-soft"
            >
              <MaterialIcon name="download" size={16} />
              <span>Ekspor CSV Terbaru</span>
            </a>
          ) : undefined
        }
      />

      {!aggregated ? (
        <div className="p-10 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111C2E] text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center">
            <MaterialIcon name="analytics" size={28} />
          </div>
          <div className="space-y-1 max-w-lg mx-auto">
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Belum Ada Dataset Evaluasi Kuantitatif
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Halaman ini tidak menampilkan angka dummy statis. Jalankan minimal satu skenario pengujian pada{' '}
              <strong>Laboratorium Eksperimen</strong> untuk menghitung Confusion Matrix, F1-Score, dan Latensi Deteksi secara empiris.
            </p>
          </div>
          {onNavigateToExperiments && (
            <button
              onClick={onNavigateToExperiments}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft"
            >
              <MaterialIcon name="science" size={16} />
              <span>Buka Laboratorium Eksperimen</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* KPI Research Metric Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Detection Latency"
              value={aggregated.avgDetLatency != null ? `${aggregated.avgDetLatency.toLocaleString()} ms` : '0 ms (Normal)'}
              trend={{
                value: aggregated.avgDetLatency == null || aggregated.avgDetLatency < 5000 ? 'Sesuai Target' : 'Perlu Evaluasi',
                positive: aggregated.avgDetLatency == null || aggregated.avgDetLatency < 5000,
                label: 'Onset ke Alert',
              }}
              iconName="timer"
              statusVariant="normal"
              subtitle="Rerata latensi deteksi anomali"
            />
            <MetricCard
              label="Rule Processing P95"
              value={`${aggregated.avgP95} ms`}
              trend={{ value: '< 150 ms', positive: aggregated.avgP95 < 150, label: 'Batas P95' }}
              iconName="speed"
              statusVariant="brand"
              subtitle="Waktu komputasi evaluasi aturan"
            />
            <MetricCard
              label="Classification F1-Score"
              value={aggregated.f1Score.toFixed(3)}
              trend={{
                value: `${(aggregated.f1Score * 100).toFixed(1)}%`,
                positive: aggregated.f1Score >= 0.85,
                label: 'Agregasi Epoch',
              }}
              iconName="verified"
              statusVariant={aggregated.f1Score >= 0.85 ? 'normal' : 'warning'}
              subtitle={`Precision ${(aggregated.precision * 100).toFixed(1)}% / Recall ${(aggregated.recall * 100).toFixed(1)}%`}
            />
            <MetricCard
              label="Packet Loss Rate"
              value={`${aggregated.avgPacketLoss} %`}
              trend={{ value: `${aggregated.totalSamples} epoch`, neutral: true, label: 'Total Sampel' }}
              iconName="network_check"
              statusVariant="neutral"
              subtitle="Rerata kehilangan paket telemetri"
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
                    Distribusi Latensi Deteksi Berdasarkan Skenario Uji
                  </h3>
                </div>
                <span className="font-mono text-xs text-slate-400">
                  Rerata: {aggregated.avgDetLatency != null ? `${aggregated.avgDetLatency} ms` : 'N/A'}
                </span>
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
                  <span className="font-mono text-xs text-slate-400">
                    Total Epoch: {aggregated.totalSamples.toLocaleString()}
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  Perbandingan langsung ground truth fisiologis per detik terhadap keputusan Rule Engine v1.0.0 across {aggregated.runCount} sesi eksperimen.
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
                          TP: {aggregated.tp}
                        </td>
                        <td className="p-3 text-rose-500 font-semibold">FN: {aggregated.fn}</td>
                      </tr>
                      <tr>
                        <td className="p-3 text-left font-bold text-slate-700 dark:text-slate-300">Normal Nyata</td>
                        <td className="p-3 text-amber-500 font-semibold">FP: {aggregated.fp}</td>
                        <td className="p-3 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-bold">
                          TN: {aggregated.tn}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-mono">
                <span>Recall: {(aggregated.recall * 100).toFixed(1)}%</span>
                <span>Spesifisitas: {(aggregated.specificity * 100).toFixed(1)}%</span>
                <span>F1-Score: {aggregated.f1Score.toFixed(3)}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
