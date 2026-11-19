'use client';

import React, { useState } from 'react';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { MaterialIcon } from '../ui/MaterialIcon';

interface DevicesViewProps {
  devices: any[];
  onSelectSubject?: (subjectId: string) => void;
  onNavigateToLive: () => void;
}

export const DevicesView: React.FC<DevicesViewProps> = ({
  devices,
  onSelectSubject,
  onNavigateToLive,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'ONLINE' | 'SIMULATED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Fallback default IoMT devices if devices array is empty
  const defaultDevices = [
    {
      id: 'DEV-ECG-001',
      name: 'Single-Lead ECG IoMT Patch A1',
      subjectId: 'SIM-001',
      status: 'ONLINE',
      battery: 94,
      samplingRate: 250,
      mqttTopic: 'cardio/telemetry/SIM-001',
      firmware: 'v1.4.2-iomt',
      leadStatus: 'ATTACHED',
      rssi: -58,
      lastHeartbeat: new Date().toISOString(),
    },
    {
      id: 'DEV-ECG-002',
      name: 'Single-Lead ECG IoMT Patch A2',
      subjectId: 'SIM-002',
      status: 'ONLINE',
      battery: 88,
      samplingRate: 250,
      mqttTopic: 'cardio/telemetry/SIM-002',
      firmware: 'v1.4.2-iomt',
      leadStatus: 'ATTACHED',
      rssi: -62,
      lastHeartbeat: new Date(Date.now() - 4000).toISOString(),
    },
    {
      id: 'DEV-ECG-003',
      name: 'Single-Lead ECG IoMT Patch B1',
      subjectId: 'SIM-003',
      status: 'ONLINE',
      battery: 92,
      samplingRate: 250,
      mqttTopic: 'cardio/telemetry/SIM-003',
      firmware: 'v1.4.2-iomt',
      leadStatus: 'ATTACHED',
      rssi: -55,
      lastHeartbeat: new Date(Date.now() - 10000).toISOString(),
    },
    {
      id: 'DEV-ECG-004',
      name: 'Single-Lead ECG IoMT Patch B2',
      subjectId: 'SIM-004',
      status: 'ONLINE',
      battery: 76,
      samplingRate: 250,
      mqttTopic: 'cardio/telemetry/SIM-004',
      firmware: 'v1.4.2-iomt',
      leadStatus: 'ATTACHED',
      rssi: -69,
      lastHeartbeat: new Date(Date.now() - 25000).toISOString(),
    },
    {
      id: 'DEV-ECG-005',
      name: 'Single-Lead ECG IoMT Patch C1',
      subjectId: 'SIM-005',
      status: 'ONLINE',
      battery: 82,
      samplingRate: 250,
      mqttTopic: 'cardio/telemetry/SIM-005',
      firmware: 'v1.4.2-iomt',
      leadStatus: 'ATTACHED',
      rssi: -60,
      lastHeartbeat: new Date(Date.now() - 2000).toISOString(),
    },
  ];

  const displayDevices = devices && devices.length > 0 ? devices : defaultDevices;

  const filteredDevices = displayDevices.filter((d) => {
    const matchesFilter = filter === 'ALL' || d.status === filter;
    const matchesSearch =
      d.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (d.name && d.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (d.subjectId && d.subjectId.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Perangkat Medis IoMT Terhubung"
        subtitle="Manajemen status koneksi telemetri, baterai perangkat simulasi, frekuensi sampling, dan saluran MQTT."
        badge={
          <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            {displayDevices.length} PERANGKAT AKTIF
          </span>
        }
        actions={
          <button
            onClick={onNavigateToLive}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs transition shadow-soft hover:shadow-soft-md"
          >
            <MaterialIcon name="monitor_heart" size={16} />
            <span>Lihat Live Waveform</span>
          </button>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft">
        <div className="flex items-center gap-2">
          {(['ALL', 'ONLINE', 'SIMULATED'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === mode
                  ? 'bg-brand-600 text-white shadow-soft-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {mode === 'ALL' ? 'Semua Perangkat' : mode}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <MaterialIcon
            name="search"
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            placeholder="Cari ID perangkat atau subjek..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-brand-500 font-mono transition"
          />
        </div>
      </div>

      {/* Devices Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDevices.map((dev) => (
          <div
            key={dev.id}
            className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111C2E] shadow-soft hover:shadow-soft-md transition flex flex-col justify-between group"
          >
            <div>
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 border border-teal-200 dark:border-teal-800 flex items-center justify-center">
                    <MaterialIcon name="sensors" size={22} />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 font-mono">{dev.id}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                      {dev.name || 'Single-Lead IoMT Patch'}
                    </p>
                  </div>
                </div>
                <StatusBadge status={dev.status === 'ONLINE' ? 'NORMAL' : 'WARNING'} label={dev.status} />
              </div>

              {/* Specs Grid */}
              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 font-mono text-xs my-3">
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Subjek Terpasang</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400">
                    {dev.subjectId || 'SIM-001'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Sampling Rate</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">
                    {dev.samplingRate || 250} Hz
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Status Sadapan</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {dev.leadStatus || 'ATTACHED'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase">Level Baterai</span>
                  <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                    <MaterialIcon
                      name={dev.battery > 50 ? 'battery_full' : 'battery_alert'}
                      size={14}
                      className={dev.battery > 50 ? 'text-emerald-500' : 'text-amber-500'}
                    />
                    <span>{dev.battery ?? 95}%</span>
                  </div>
                </div>
              </div>

              {/* Protocol & MQTT Topic */}
              <div className="space-y-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
                <div className="flex items-center justify-between">
                  <span>MQTT Saluran:</span>
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">{dev.mqttTopic || `cardio/telemetry/${dev.subjectId || 'SIM-001'}`}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Firmware / Protokol:</span>
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">{dev.firmware || 'v1.4.2-iomt'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Sinyal RF (RSSI):</span>
                  <span className="text-slate-700 dark:text-slate-300 font-semibold">{dev.rssi || -58} dBm (Kuat)</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-mono">
                Detak: {dev.lastHeartbeat ? new Date(dev.lastHeartbeat).toLocaleTimeString() : 'Baru saja'}
              </span>
              {onSelectSubject && (
                <button
                  onClick={() => onSelectSubject(dev.subjectId || 'SIM-001')}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition"
                >
                  Pilih Subjek
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
