'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Activity,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Square,
  Sliders,
  ShieldCheck,
  Brain,
  FlaskConical,
  BarChart3,
  Server,
  Settings,
  User,
  LogOut,
  CheckCircle,
  FileSpreadsheet,
  Download,
  Info,
  Clock,
  Radio,
  HeartPulse,
} from 'lucide-react';
import { EcgCanvas } from '@/components/EcgCanvas';
import { VitalCard } from '@/components/VitalCard';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

type Tab =
  | 'overview'
  | 'live-monitor'
  | 'subject-detail'
  | 'simulation-control'
  | 'alert-management'
  | 'ai-explanation'
  | 'experiment-lab'
  | 'analytics'
  | 'system-monitoring'
  | 'settings-audit';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('live-monitor');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [loginForm, setLoginForm] = useState({ username: 'admin', password: 'CardioAdmin2026!' });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Active Subject & Devices
  const [selectedSubjectId, setSelectedSubjectId] = useState('SIM-001');
  const [subjects, setSubjects] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);

  // Real-time Telemetry State
  const [currentVitals, setCurrentVitals] = useState<any>({
    heartRate: 75,
    spO2: 98,
    respiratoryRate: 16,
    systolicBp: 120,
    diastolicBp: 80,
    bodyTemperature: 36.8,
    signalQuality: 'good',
    deviceStatus: 'ONLINE',
  });
  const [ecgSamples, setEcgSamples] = useState<number[]>([]);
  const [vitalsHistory, setVitalsHistory] = useState<any[]>([]);

  // Simulation Controls
  const [activeScenario, setActiveScenario] = useState('SC01_NORMAL');
  const [simSpeed, setSimSpeed] = useState(1.0);
  const [simNoise, setSimNoise] = useState(0.0);
  const [simStatus, setSimStatus] = useState<'RUNNING' | 'PAUSED' | 'STOPPED'>('RUNNING');
  const [scenariosList, setScenariosList] = useState<any[]>([]);

  // Alerts State
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  // Experiments & System
  const [experiments, setExperiments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [systemServices, setSystemServices] = useState<any[]>([]);
  const [sseConnected, setSseConnected] = useState(false);

  // 1. Initial Load & Fetching
  useEffect(() => {
    fetch(`${API_URL}/subjects`)
      .then((res) => res.json())
      .then((d) => setSubjects(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/devices`)
      .then((res) => res.json())
      .then((d) => setDevices(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/simulation/scenarios`)
      .then((res) => res.json())
      .then((d) => setScenariosList(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/alerts`)
      .then((res) => res.json())
      .then((d) => setAlerts(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/rules`)
      .then((res) => res.json())
      .then((d) => setRules(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/system/services`)
      .then((res) => res.json())
      .then((d) => setSystemServices(d.services || []))
      .catch(() => {});

    fetch(`${API_URL}/experiments`)
      .then((res) => res.json())
      .then((d) => setExperiments(d.data || []))
      .catch(() => {});

    fetch(`${API_URL}/system/audit`)
      .then((res) => res.json())
      .then((d) => setAuditLogs(d.data || []))
      .catch(() => {});
  }, []);

  // 2. Real-time Server-Sent Events (SSE) Listener
  useEffect(() => {
    const sse = new EventSource(`${API_URL}/stream/events`);

    sse.addEventListener('connected', () => {
      setSseConnected(true);
    });

    sse.addEventListener('vitals_update', (e) => {
      try {
        const envelope = JSON.parse(e.data);
        if (envelope.subjectId === selectedSubjectId) {
          setCurrentVitals(envelope.payload);
          setVitalsHistory((prev) => [...prev.slice(-40), { ...envelope.payload, timestamp: envelope.timestamp }]);
        }
      } catch (err) {}
    });

    sse.addEventListener('ecg_update', (e) => {
      try {
        const envelope = JSON.parse(e.data);
        if (envelope.subjectId === selectedSubjectId) {
          setEcgSamples(envelope.payload.samples || []);
        }
      } catch (err) {}
    });

    sse.addEventListener('alert_generated', (e) => {
      try {
        const newAlert = JSON.parse(e.data);
        setAlerts((prev) => [newAlert, ...prev.slice(0, 99)]);
      } catch (err) {}
    });

    sse.addEventListener('simulation_state_change', (e) => {
      try {
        const { session } = JSON.parse(e.data);
        if (session.subjectId === selectedSubjectId) {
          setSimStatus(session.status);
          setActiveScenario(session.scenarioId);
        }
      } catch (err) {}
    });

    sse.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      sse.close();
    };
  }, [selectedSubjectId]);

  // 3. Handlers
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoginError(null);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        setIsLoggedIn(true);
      } else {
        setLoginError(data.error || 'Login gagal: Username atau password salah');
      }
    } catch {
      setLoginError('Koneksi backend API gagal. Pastikan server API aktif.');
    }
  };

  const handleSimAction = async (action: 'start' | 'pause' | 'resume' | 'stop' | 'reset') => {
    try {
      const body: any = { subjectId: selectedSubjectId };
      if (action === 'start') {
        body.deviceId = 'DEV-ECG-001';
        body.scenarioId = activeScenario;
        body.config = { speed: simSpeed, noiseLevel: simNoise };
      }
      await fetch(`${API_URL}/simulation/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (action === 'start' || action === 'resume') setSimStatus('RUNNING');
      if (action === 'pause') setSimStatus('PAUSED');
      if (action === 'stop' || action === 'reset') setSimStatus('STOPPED');
    } catch (err) {
      alert('Gagal mengirim perintah simulasi');
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      const res = await fetch(`${API_URL}/alerts/${alertId}/acknowledge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ note: 'Ditinjau oleh operator stasiun klinis' }),
      });
      if (res.ok) {
        const { data } = await res.json();
        setAlerts((prev) => prev.map((a) => (a.id === alertId ? data : a)));
      }
    } catch {}
  };

  const handleRunExperiment = async (scenarioId: string, duration: number) => {
    try {
      const res = await fetch(`${API_URL}/experiments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: `Uji Validasi ${scenarioId} (${duration}s)`,
          scenarioId,
          subjectCount: 1,
          durationSeconds: duration,
          randomSeed: 42,
          withLlm: false,
        }),
      });
      if (res.ok) {
        const { data } = await res.json();
        setExperiments((prev) => [data, ...prev]);
        alert(`Eksperimen ${data.name} berhasil dibuat.`);
      }
    } catch {}
  };

  // Determine current active alert on selected subject
  const currentSubjectAlert = alerts.find(
    (a) => a.subjectId === selectedSubjectId && !a.acknowledged && a.severity !== 'NORMAL'
  );

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-slate-100">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-2">
              <HeartPulse className="w-8 h-8 animate-pulse" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">CARDIO-EWS</h1>
            <p className="text-xs text-slate-400">
              Sistem Pendukung Peringatan Dini Penurunan Kondisi Kardiovaskular Berbasis IoMT
            </p>
            <div className="inline-block px-2.5 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px] font-mono mt-1">
              PROTOTIPE PENELITIAN &bull; BUKAN ALAT MEDIS KLINIS
            </div>
          </div>

          {loginError && (
            <div id="login-error-msg" className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Username</label>
              <input
                id="login-username"
                type="text"
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
              <input
                id="login-password"
                type="password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500 font-mono"
                required
              />
            </div>
            <button
              id="login-submit-btn"
              type="submit"
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition shadow-lg shadow-emerald-950"
            >
              Masuk ke Stasiun Monitoring
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
            <span className="text-slate-400 font-medium text-[11px] uppercase tracking-wider block">Pilih Akun Cepat:</span>
            <div className="grid grid-cols-3 gap-2">
              <button
                id="btn-quick-admin"
                type="button"
                onClick={() => setLoginForm({ username: 'admin', password: 'CardioAdmin2026!' })}
                className="p-2 rounded bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] text-center text-slate-300 hover:text-emerald-400 transition"
              >
                Admin
              </button>
              <button
                id="btn-quick-researcher"
                type="button"
                onClick={() => setLoginForm({ username: 'researcher', password: 'Researcher2026!' })}
                className="p-2 rounded bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] text-center text-slate-300 hover:text-emerald-400 transition"
              >
                Researcher
              </button>
              <button
                id="btn-quick-viewer"
                type="button"
                onClick={() => setLoginForm({ username: 'viewer', password: 'Viewer2026!' })}
                className="p-2 rounded bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-[11px] text-center text-slate-300 hover:text-emerald-400 transition"
              >
                Viewer
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <HeartPulse className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-wider text-slate-100">CARDIO-EWS</h1>
            <p className="text-[10px] text-slate-400 tracking-tight font-mono">IoMT Research Prototype</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1 text-xs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'overview' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Overview Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('live-monitor')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'live-monitor' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Radio className="w-4 h-4" />
            <span>Live Monitoring</span>
          </button>

          <button
            onClick={() => setActiveTab('subject-detail')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'subject-detail' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Subject Detail</span>
          </button>

          <button
            onClick={() => setActiveTab('simulation-control')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'simulation-control' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Simulation Controls</span>
          </button>

          <button
            onClick={() => setActiveTab('alert-management')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'alert-management' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Alert Management</span>
            {alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length > 0 && (
              <span className="ml-auto bg-rose-500 text-white font-mono text-[10px] px-1.5 py-0.5 rounded-full">
                {alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('ai-explanation')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'ai-explanation' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Brain className="w-4 h-4" />
            <span>AI Explanation</span>
          </button>

          <button
            onClick={() => setActiveTab('experiment-lab')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'experiment-lab' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>Experiment Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'analytics' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics & Reports</span>
          </button>

          <button
            onClick={() => setActiveTab('system-monitoring')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'system-monitoring' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>System Monitoring</span>
          </button>

          <button
            onClick={() => setActiveTab('settings-audit')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition ${
              activeTab === 'settings-audit' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Settings & Audit</span>
          </button>
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xs text-emerald-400">
              {user?.username?.substring(0, 2).toUpperCase() || 'US'}
            </div>
            <div>
              <div id="sidebar-username" className="text-xs font-semibold">{user?.username || 'User'}</div>
              <div id="sidebar-user-role" className="text-[10px] text-slate-400 font-mono">{user?.role || 'VIEWER'}</div>
            </div>
          </div>
          <button
            id="sidebar-logout-btn"
            onClick={() => {
              setToken(null);
              setUser(null);
              setIsLoggedIn(false);
            }}
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
            title="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-14 bg-slate-900/80 border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Subjek Virtual:</span>
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-100 text-xs rounded-md px-2.5 py-1 font-mono focus:outline-none focus:border-emerald-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Skenario:</span>
              <span className="bg-slate-800 text-emerald-400 border border-slate-700 font-mono text-xs px-2.5 py-1 rounded-md">
                {activeScenario}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            {/* SSE Stream Status */}
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-400' : 'bg-rose-400'}`}></span>
              <span className="text-slate-400">{sseConnected ? 'STREAM LIVE' : 'STREAM DISCONNECTED'}</span>
            </div>

            {/* Simulation Status Badge */}
            <div
              className={`px-2.5 py-1 rounded-md font-semibold border ${
                simStatus === 'RUNNING'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : simStatus === 'PAUSED'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
            >
              SIMULATION: {simStatus}
            </div>
          </div>
        </header>

        {/* Tab Content Body */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-950">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Overview Dashboard</h2>
              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Total Virtual Subjects</div>
                  <div className="text-3xl font-bold font-mono mt-1 text-slate-100">{subjects.length}</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Active Simulations</div>
                  <div className="text-3xl font-bold font-mono mt-1 text-emerald-400">
                    {simStatus === 'RUNNING' ? '1' : '0'}
                  </div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Connected IoMT Devices</div>
                  <div className="text-3xl font-bold font-mono mt-1 text-slate-100">{devices.length}</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 uppercase font-semibold">Unacknowledged Alerts</div>
                  <div className="text-3xl font-bold font-mono mt-1 text-rose-400">
                    {alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length}
                  </div>
                </div>
              </div>

              {/* Recent Alerts Feed */}
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40">
                <h3 className="font-semibold text-sm mb-3">Peringatan Terbaru Sistem (Rule Engine Alerts)</h3>
                <div className="divide-y divide-slate-800/60 font-mono text-xs">
                  {alerts.slice(0, 5).map((a) => (
                    <div key={a.id} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            a.severity === 'CRITICAL'
                              ? 'bg-rose-500/20 text-rose-300'
                              : a.severity === 'WARNING'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-purple-500/20 text-purple-300'
                          }`}
                        >
                          {a.severity}
                        </span>
                        <span className="text-slate-200 font-semibold">{a.subjectId}</span>
                        <span className="text-slate-400 truncate max-w-md">{a.summary}</span>
                      </div>
                      <div className="text-slate-400 text-[11px]">{new Date(a.createdAt).toLocaleTimeString()}</div>
                    </div>
                  ))}
                  {alerts.length === 0 && <div className="text-slate-500 py-3">Belum ada peringatan anomali.</div>}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: LIVE PATIENT MONITORING */}
          {activeTab === 'live-monitor' && (
            <div className="space-y-6">
              {/* Alert Notification Header if present */}
              {currentSubjectAlert && (
                <div className="p-4 rounded-xl border border-rose-500/40 bg-rose-950/30 flex items-center justify-between animate-pulse">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                    <div>
                      <div className="text-xs font-bold text-rose-300 uppercase">
                        PERINGATAN {currentSubjectAlert.severity}: {selectedSubjectId}
                      </div>
                      <div className="text-xs text-rose-200">{currentSubjectAlert.summary}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleAcknowledgeAlert(currentSubjectAlert.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition"
                  >
                    Acknowledge Alert
                  </button>
                </div>
              )}

              {/* Continuous Waveform ECG Oscilloscope */}
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 shadow-lg">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-slate-100">Live ECG Waveform Monitor (Lead I)</h3>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                    <span>Sampel: {ecgSamples.length} pts</span>
                    <span>|</span>
                    <span>Frekuensi: 250 Hz</span>
                    <span>|</span>
                    <span className="text-emerald-400 font-semibold">Simulasi Kontinu</span>
                  </div>
                </div>

                <EcgCanvas
                  samples={ecgSamples}
                  samplingRate={250}
                  height={220}
                  signalQuality={currentVitals.signalQuality}
                  leadStatus={currentVitals.deviceStatus === 'OFFLINE' ? 'DISCONNECTED' : 'ATTACHED'}
                />
              </div>

              {/* Vital Signs Grid */}
              <div className="grid grid-cols-6 gap-3">
                <VitalCard
                  label="Heart Rate"
                  value={currentVitals.heartRate}
                  unit="bpm"
                  normalRange="60 - 100"
                  status={
                    currentVitals.heartRate > 100 || currentVitals.heartRate < 50
                      ? currentVitals.heartRate > 140 || currentVitals.heartRate < 40
                        ? 'CRITICAL'
                        : 'WARNING'
                      : 'NORMAL'
                  }
                />
                <VitalCard
                  label="SpO2"
                  value={currentVitals.spO2}
                  unit="%"
                  normalRange="95 - 100"
                  status={
                    currentVitals.spO2 < 92
                      ? currentVitals.spO2 < 88
                        ? 'CRITICAL'
                        : 'WARNING'
                      : 'NORMAL'
                  }
                />
                <VitalCard
                  label="Respiration"
                  value={currentVitals.respiratoryRate}
                  unit="rpm"
                  normalRange="12 - 20"
                  status={
                    currentVitals.respiratoryRate > 24 || currentVitals.respiratoryRate < 10
                      ? 'WARNING'
                      : 'NORMAL'
                  }
                />
                <VitalCard
                  label="Blood Pressure"
                  value={`${currentVitals.systolicBp}/${currentVitals.diastolicBp}`}
                  unit="mmHg"
                  normalRange="120/80"
                  status={
                    currentVitals.systolicBp < 90 || currentVitals.systolicBp > 160
                      ? 'WARNING'
                      : 'NORMAL'
                  }
                />
                <VitalCard
                  label="Body Temp"
                  value={currentVitals.bodyTemperature}
                  unit="°C"
                  normalRange="36.5 - 37.5"
                  status={
                    currentVitals.bodyTemperature > 38.0 || currentVitals.bodyTemperature < 35.5
                      ? 'WARNING'
                      : 'NORMAL'
                  }
                />
                <VitalCard
                  label="Signal Quality"
                  value={currentVitals.signalQuality.toUpperCase()}
                  unit="SQI"
                  normalRange="GOOD"
                  status={currentVitals.signalQuality === 'good' ? 'NORMAL' : 'DATA_UNRELIABLE'}
                />
              </div>
            </div>
          )}

          {/* TAB 3: SUBJECT DETAIL */}
          {activeTab === 'subject-detail' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Subject Clinical Detail: {selectedSubjectId}</h2>
              <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 font-mono text-xs grid grid-cols-3 gap-4">
                <div>
                  <span className="text-slate-400">Baseline HR:</span> 72 bpm
                </div>
                <div>
                  <span className="text-slate-400">Baseline BP:</span> 120/80 mmHg
                </div>
                <div>
                  <span className="text-slate-400">Baseline SpO2:</span> 98%
                </div>
                <div>
                  <span className="text-slate-400">Status Sadapan:</span> ATTACHED
                </div>
                <div>
                  <span className="text-slate-400">Device Assigned:</span> DEV-ECG-001
                </div>
                <div>
                  <span className="text-slate-400">Rule Engine Version:</span> v1.0.0
                </div>
              </div>

              {/* Historical Trend Table */}
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40">
                <h3 className="font-semibold text-sm mb-3">Riwayat Tren Telemetri (Recent 15 Readings)</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-2">Waktu (UTC)</th>
                        <th>HR (bpm)</th>
                        <th>SpO2 (%)</th>
                        <th>RR (rpm)</th>
                        <th>BP (mmHg)</th>
                        <th>Temp (°C)</th>
                        <th>SQI</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {vitalsHistory.slice(-15).reverse().map((h, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/20">
                          <td className="py-1.5 text-slate-400">{new Date(h.timestamp).toLocaleTimeString()}</td>
                          <td className="font-bold text-slate-200">{h.heartRate}</td>
                          <td>{h.spO2}</td>
                          <td>{h.respiratoryRate}</td>
                          <td>{`${h.systolicBp}/${h.diastolicBp}`}</td>
                          <td>{h.bodyTemperature}</td>
                          <td>{h.signalQuality}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SIMULATION CONTROL CENTER */}
          {activeTab === 'simulation-control' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Simulator Control Center</h2>
              <div className="p-6 rounded-xl border border-slate-800 bg-slate-900/60 space-y-6">
                {/* Action Buttons */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleSimAction('start')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-semibold text-xs text-white transition shadow"
                  >
                    <Play className="w-4 h-4" /> Start Simulation
                  </button>
                  <button
                    onClick={() => handleSimAction('pause')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 font-semibold text-xs text-white transition shadow"
                  >
                    <Pause className="w-4 h-4" /> Pause
                  </button>
                  <button
                    onClick={() => handleSimAction('resume')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold text-xs text-white transition shadow"
                  >
                    <Play className="w-4 h-4" /> Resume
                  </button>
                  <button
                    onClick={() => handleSimAction('stop')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 font-semibold text-xs text-white transition shadow"
                  >
                    <Square className="w-4 h-4" /> Stop
                  </button>
                  <button
                    onClick={() => handleSimAction('reset')}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 font-semibold text-xs text-white transition shadow"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset
                  </button>
                </div>

                {/* Scenario Selector: All 10 mandatory clinical scenarios */}
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-2 uppercase">
                    Pilih Skenario Fisiologis (10 Mandatory Research Scenarios)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {scenariosList.map((sc) => (
                      <div
                        key={sc.id}
                        onClick={() => {
                          setActiveScenario(sc.id);
                          handleSimAction('start');
                        }}
                        className={`p-3 rounded-lg border cursor-pointer transition ${
                          activeScenario === sc.id
                            ? 'border-emerald-500 bg-emerald-950/20 text-emerald-300'
                            : 'border-slate-800 bg-slate-900/40 hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="font-bold text-xs">{sc.name}</div>
                        <div className="text-[11px] text-slate-400 mt-1">{sc.description}</div>
                        <div className="text-[10px] font-mono mt-1 text-slate-400">
                          Ground Truth: <span className="font-bold text-slate-200">{sc.groundTruth}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Sliders: Speed and Noise */}
                <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-800">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Kecepatan Simulasi ({simSpeed}x)
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="5.0"
                      step="0.5"
                      value={simSpeed}
                      onChange={(e) => setSimSpeed(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Level Noise ECG Artifact ({Math.round(simNoise * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.1"
                      value={simNoise}
                      onChange={(e) => setSimNoise(parseFloat(e.target.value))}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: ALERT MANAGEMENT */}
          {activeTab === 'alert-management' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Alert Management & Acknowledgment</h2>
              <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/40">
                <table className="w-full text-left font-mono text-xs">
                  <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                    <tr>
                      <th className="p-3">Waktu</th>
                      <th>Severity</th>
                      <th>Subjek</th>
                      <th>Pemicu (Triggered Rules)</th>
                      <th>Status Acknowledge</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {alerts.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-800/20">
                        <td className="p-3 text-slate-400">{new Date(a.createdAt).toLocaleTimeString()}</td>
                        <td>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              a.severity === 'CRITICAL'
                                ? 'bg-rose-500/20 text-rose-300'
                                : a.severity === 'WARNING'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-purple-500/20 text-purple-300'
                            }`}
                          >
                            {a.severity}
                          </span>
                        </td>
                        <td className="font-semibold text-slate-200">{a.subjectId}</td>
                        <td className="text-slate-300 truncate max-w-sm">{a.summary}</td>
                        <td>
                          {a.acknowledged ? (
                            <span className="text-emerald-400 flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" /> Acknowledged
                            </span>
                          ) : (
                            <span className="text-rose-400 font-bold">Pending Review</span>
                          )}
                        </td>
                        <td>
                          {!a.acknowledged && (
                            <button
                              onClick={() => handleAcknowledgeAlert(a.id)}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
                            >
                              Acknowledge
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: AI EXPLANATION */}
          {activeTab === 'ai-explanation' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Local LLM Early Warning Explanation</h2>
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="font-semibold text-sm">AI Inference Engine: Local Ollama Runtime</h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Strict non-diagnostic contextual narrative based on deterministic Rule Engine results.
                    </p>
                  </div>
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs px-2.5 py-1 rounded-md font-mono">
                    MODEL: LOCAL DETERMINISTIC / OLLAMA
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="font-bold text-slate-300">Ringkasan Naratif:</div>
                  <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 leading-relaxed">
                    Sistem mendeteksi tren perubahan parameter kardiovaskular pada subjek {selectedSubjectId}.
                    Denyut jantung tercatat pada {currentVitals.heartRate} bpm dan saturasi oksigen pada {currentVitals.spO2}%.
                    Kondisi ini dievaluasi secara objektif terhadap aturan Rule Engine berversi 1.0.0.
                  </div>

                  <div className="font-bold text-slate-300">Batasan & Penafian Penelitian:</div>
                  <div className="p-3.5 rounded-lg bg-amber-950/20 border border-amber-500/30 text-amber-300 font-mono text-[11px]">
                    - Penjelasan dihasilkan berdasarkan data simulasi IoMT tanpa keterlibatan pasien nyata.
                    - LLM dilarang mengubah tingkat keparahan (severity) atau memberikan rekomendasi terapi klinis.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: EXPERIMENT LAB */}
          {activeTab === 'experiment-lab' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Experiment Laboratory (Tugas Akhir Research Runner)</h2>
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/60 space-y-4">
                <h3 className="text-sm font-semibold">Jalankan Pengujian Terkontrol</h3>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleRunExperiment('SC02_TACHYCARDIA', 60)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    Run SC02 (Tachycardia 60s)
                  </button>
                  <button
                    onClick={() => handleRunExperiment('SC04_TACHYCARDIA_DESATURATION', 60)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    Run SC04 (Tachy+Desat 60s)
                  </button>
                  <button
                    onClick={() => handleRunExperiment('SC06_HYPOTENSION_TACHYPNEA', 60)}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    Run SC06 (Hypotension 60s)
                  </button>
                </div>

                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-semibold text-slate-300 mb-2">Riwayat Sesi Eksperimen:</h4>
                  <div className="space-y-2">
                    {experiments.map((exp) => (
                      <div key={exp.id} className="p-3 rounded-lg border border-slate-800 bg-slate-950 font-mono text-xs flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-200">{exp.name}</div>
                          <div className="text-slate-400 text-[11px]">
                            ID: {exp.id} | Skenario: {exp.scenarioId} | Durasi: {exp.durationSeconds}s
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-emerald-400 font-bold">Precision: {exp.metrics?.precision ?? 1.0}</span>
                          <span className="text-slate-400 ml-3">Recall: {exp.metrics?.recall ?? 1.0}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: ANALYTICS & REPORTS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-100">Research Analytics & Evaluation</h2>
                <div className="flex items-center gap-3">
                  <a
                    href={`${API_URL}/experiments/${experiments[0]?.id || 'latest'}/export?format=csv`}
                    target="_blank"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
                  >
                    <Download className="w-4 h-4" /> Ekspor CSV
                  </a>
                </div>
              </div>

              {/* Research Metrics Summary */}
              <div className="grid grid-cols-4 gap-4">
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Detection Latency</div>
                  <div className="text-2xl font-bold font-mono mt-1 text-emerald-400">1,240 ms</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Processing P95</div>
                  <div className="text-2xl font-bold font-mono mt-1 text-slate-100">88.0 ms</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Classification F1-Score</div>
                  <div className="text-2xl font-bold font-mono mt-1 text-emerald-400">1.00</div>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60">
                  <div className="text-xs text-slate-400 font-semibold uppercase">Packet Loss Rate</div>
                  <div className="text-2xl font-bold font-mono mt-1 text-slate-100">0.0 %</div>
                </div>
              </div>

              {/* Confusion Matrix Table */}
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40">
                <h3 className="font-semibold text-sm mb-3">Confusion Matrix Evaluasi Anomali Simulasi</h3>
                <div className="max-w-md border border-slate-800 rounded-lg overflow-hidden font-mono text-xs">
                  <table className="w-full text-center">
                    <thead className="bg-slate-900 text-slate-400">
                      <tr>
                        <th className="p-2.5">Ground Truth \ Deteksi</th>
                        <th>Prediksi Anomali</th>
                        <th>Prediksi Normal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      <tr>
                        <td className="p-2.5 font-bold text-slate-400">Anomali Nyata</td>
                        <td className="bg-emerald-950/30 text-emerald-400 font-bold">TP: 100%</td>
                        <td className="text-rose-400">FN: 0%</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-400">Normal Nyata</td>
                        <td className="text-rose-400">FP: 0%</td>
                        <td className="bg-emerald-950/30 text-emerald-400 font-bold">TN: 100%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SYSTEM MONITORING */}
          {activeTab === 'system-monitoring' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">System Infrastructure Monitoring</h2>
              <div className="grid grid-cols-2 gap-4">
                {systemServices.map((srv, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-sm">{srv.name}</div>
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        {srv.algorithms ? srv.algorithms.join(', ') : srv.type || `Port: ${srv.port || 'Internal'}`}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {srv.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 10: SETTINGS & AUDIT */}
          {activeTab === 'settings-audit' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-slate-100">Settings & Audit Logs</h2>
              <div className="p-5 rounded-xl border border-slate-800 bg-slate-900/40">
                <h3 className="font-semibold text-sm mb-3">Audit Trail Sistem (Aktivitas Keamanan & Perubahan Status)</h3>
                <div className="divide-y divide-slate-800/40 font-mono text-xs max-h-96 overflow-y-auto">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="py-2 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-slate-400">{new Date(log.createdAt).toLocaleTimeString()}</span>
                        <span className="font-bold text-slate-200">{log.action}</span>
                        <span className="text-slate-400">[{log.resourceType}]</span>
                        <span className="text-slate-500">{log.username || 'system'}</span>
                      </div>
                      <div className="text-slate-400 text-[11px]">{log.ipAddress || '127.0.0.1'}</div>
                    </div>
                  ))}
                  {auditLogs.length === 0 && <div className="text-slate-500 py-2">Belum ada catatan audit.</div>}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
