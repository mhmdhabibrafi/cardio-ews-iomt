'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { AppSidebar, NavTabId, WorkspaceId, getWorkspaceForTab } from '@/components/layout/AppSidebar';
import { AppTopbar } from '@/components/layout/AppTopbar';
import { MaterialIcon } from '@/components/ui/MaterialIcon';
import { LoginView } from '@/components/views/LoginView';
import { OverviewView } from '@/components/views/OverviewView';
import { LiveMonitorView } from '@/components/views/LiveMonitorView';
import { SubjectsView } from '@/components/views/SubjectsView';
import { DevicesView } from '@/components/views/DevicesView';
import { AlertManagementView } from '@/components/views/AlertManagementView';
import { AiExplanationView } from '@/components/views/AiExplanationView';
import { SimulationControlView } from '@/components/views/SimulationControlView';
import { ExperimentLabView, ExperimentRunConfig } from '@/components/views/ExperimentLabView';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ReportsView } from '@/components/views/ReportsView';
import { SystemHealthView } from '@/components/views/SystemHealthView';
import { AuditLogsView } from '@/components/views/AuditLogsView';
import { SettingsView } from '@/components/views/SettingsView';
import { useToast } from '@/components/ui/ToastNotification';
import {
  SyntheticEcgGenerator,
  getScenarioVitals,
  SCENARIOS_CATALOG,
  VIRTUAL_SUBJECTS_CATALOG,
  CONNECTED_DEVICES_CATALOG,
} from '@/utils/syntheticTelemetry';
import { audioTelemetry } from '@/utils/audioTelemetry';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function DashboardPage() {
  const { showToast } = useToast();

  // Navigation & View State
  const [activeTab, setActiveTab] = useState<NavTabId>('live-monitor');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Authentication State
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id?: string; username: string; role: string } | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Active Subject & Devices State (Populated with full catalog as default)
  const [selectedSubjectId, setSelectedSubjectId] = useState('SIM-001');
  const [subjects, setSubjects] = useState<any[]>(VIRTUAL_SUBJECTS_CATALOG);
  const [devices, setDevices] = useState<any[]>(CONNECTED_DEVICES_CATALOG);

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
  const [signalFeatures, setSignalFeatures] = useState<any>(null);

  // Simulation Controls State
  const [activeScenario, setActiveScenario] = useState('SC01_NORMAL');
  const [simSpeed, setSimSpeed] = useState(1.0);
  const [simNoise, setSimNoise] = useState(0.0);
  const [simStatus, setSimStatus] = useState<'RUNNING' | 'PAUSED' | 'STOPPED'>('RUNNING');
  const [scenariosList, setScenariosList] = useState<any[]>(SCENARIOS_CATALOG);

  // Alerts State
  const [alerts, setAlerts] = useState<any[]>([
    {
      id: 'ALT-INIT-001',
      subjectId: 'SIM-001',
      deviceId: 'DEV-ECG-001',
      sessionId: 'SES-INIT-01',
      severity: 'NORMAL',
      ruleVersion: 'v1.0.0',
      summary: 'Sistem diinisialisasi: Parameter fisiologis dasar subjek dalam rentang normal.',
      acknowledged: true,
      createdAt: new Date().toISOString(),
    },
  ]);

  // Research Experiments, Rules, System Health & Audit
  const [experiments, setExperiments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [systemServices, setSystemServices] = useState<any[]>([]);
  const [sseConnected, setSseConnected] = useState(false);

  // Client-side Synthetic ECG Generator reference
  const syntheticGenRef = useRef<SyntheticEcgGenerator>(new SyntheticEcgGenerator());
  const tickRef = useRef<number>(0);

  // 1. Initial Data Fetching from REST API
  const fetchServices = useCallback(() => {
    fetch(`${API_URL}/system/services`)
      .then((res) => res.json())
      .then((d) => {
        if (d.services && d.services.length > 0) setSystemServices(d.services);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/subjects`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setSubjects(d.data);
      })
      .catch(() => {});

    fetch(`${API_URL}/devices`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setDevices(d.data);
      })
      .catch(() => {});

    fetch(`${API_URL}/simulation/scenarios`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setScenariosList(d.data);
      })
      .catch(() => {});

    fetch(`${API_URL}/alerts`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setAlerts(d.data);
      })
      .catch(() => {});

    fetch(`${API_URL}/rules`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setRules(d.data);
      })
      .catch(() => {});

    fetchServices();

    fetch(`${API_URL}/experiments`)
      .then((res) => res.json())
      .then((d) => {
        if (d.data && d.data.length > 0) setExperiments(d.data);
      })
      .catch(() => {});
  }, [fetchServices]);

  // Fetch authenticated audit logs once logged in as ADMIN
  useEffect(() => {
    if (!token || user?.role !== 'ADMIN') return;
    fetch(`${API_URL}/system/audit`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.data) setAuditLogs(d.data);
      })
      .catch(() => {});
  }, [token, user?.role]);

  // Fetch latest ECG extracted signal features when subject changes
  useEffect(() => {
    fetch(`${API_URL}/subjects/${selectedSubjectId}/signal-features`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        setSignalFeatures(d?.data || null);
      })
      .catch(() => {});
  }, [selectedSubjectId]);

  // 2. Real-time Server-Sent Events (SSE) Listener (if Backend is available)
  useEffect(() => {
    let sse: EventSource | null = null;
    try {
      sse = new EventSource(`${API_URL}/stream/events`);

      sse.addEventListener('connected', () => {
        setSseConnected(true);
        showToast('SSE Terhubung', 'Menerima telemetri waktu-nyata 250 Hz dari backend', 'success');
      });

      sse.addEventListener('vitals_update', (e) => {
        try {
          const envelope = JSON.parse(e.data);
          if (envelope.subjectId === selectedSubjectId) {
            setCurrentVitals(envelope.payload);
            setVitalsHistory((prev) => [
              ...prev.slice(-40),
              { ...envelope.payload, timestamp: envelope.timestamp },
            ]);
          }
        } catch {}
      });

      sse.addEventListener('ecg_update', (e) => {
        try {
          const envelope = JSON.parse(e.data);
          if (envelope.subjectId === selectedSubjectId) {
            setEcgSamples(envelope.payload.samples || []);
          }
        } catch {}
      });

      sse.addEventListener('signal_features_update', (e) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.subjectId === selectedSubjectId && payload.features) {
            setSignalFeatures(payload.features);
          }
        } catch {}
      });

      sse.addEventListener('alert_generated', (e) => {
        try {
          const newAlert = JSON.parse(e.data);
          setAlerts((prev) => [newAlert, ...prev.filter((a) => a.id !== newAlert.id).slice(0, 99)]);
          if (newAlert.severity === 'CRITICAL') {
            audioTelemetry.playAlarmTone('CRITICAL');
            showToast('PERINGATAN KRITIS', newAlert.summary, 'error');
          } else if (newAlert.severity === 'WARNING') {
            audioTelemetry.playAlarmTone('WARNING');
            showToast('PERINGATAN PERHATIAN', newAlert.summary, 'warning');
          }
        } catch {}
      });

      sse.addEventListener('simulation_state_change', (e) => {
        try {
          const { session } = JSON.parse(e.data);
          if (session.subjectId === selectedSubjectId) {
            setSimStatus(session.status);
            setActiveScenario(session.scenarioId);
          }
        } catch {}
      });

      sse.onerror = () => {
        setSseConnected(false);
      };
    } catch {
      setSseConnected(false);
    }

    return () => {
      if (sse) sse.close();
    };
  }, [selectedSubjectId, showToast]);

  // 3. Fallback Synthetic Real-time ECG Generator (Active whenever SSE is disconnected)
  useEffect(() => {
    if (sseConnected) return; // Backend SSE takes precedence

    if (simStatus === 'STOPPED') {
      return;
    }

    // Interval generating 250 Hz samples in 20-sample batches every 80ms (250 samples/sec)
    const sampleBatchSize = 20;
    const intervalMs = 80;

    const ecgInterval = setInterval(() => {
      if (simStatus === 'PAUSED') return;

      const currentHr = currentVitals?.heartRate || 75;
      const newSamples = syntheticGenRef.current.generateSamples(sampleBatchSize, currentHr, activeScenario);
      setEcgSamples(newSamples);
    }, intervalMs);

    // Vitals rhythm tick every 1000ms
    const vitalsInterval = setInterval(() => {
      if (simStatus === 'PAUSED') return;

      tickRef.current += 1;
      const updatedVitals = getScenarioVitals(activeScenario, tickRef.current);
      setCurrentVitals(updatedVitals);

      setVitalsHistory((prev) => [
        ...prev.slice(-40),
        { ...updatedVitals, timestamp: new Date().toISOString() },
      ]);
    }, 1000);

    return () => {
      clearInterval(ecgInterval);
      clearInterval(vitalsInterval);
    };
  }, [sseConnected, simStatus, activeScenario, currentVitals?.heartRate]);

  // 4. Trigger Dynamic Realistic Alert when Scenario is changed in Demo Mode
  useEffect(() => {
    if (sseConnected) return; // Managed by backend when connected

    if (activeScenario === 'SC04_TACHYCARDIA_DESATURATION') {
      const alertId = `ALT-CRIT-${Date.now().toString().slice(-4)}`;
      const newAlert = {
        id: alertId,
        subjectId: selectedSubjectId,
        deviceId: 'DEV-ECG-001',
        sessionId: 'SES-SIM-001',
        severity: 'CRITICAL',
        ruleVersion: 'v1.0.0',
        summary: `Terdeteksi Takikardia Parah (HR: 132 bpm) disertai Desaturasi Oksigen Akut (SpO2: 88%). Pemicu aturan RULE-CRIT-01 aktif.`,
        acknowledged: false,
        createdAt: new Date().toISOString(),
      };
      setAlerts((prev) => [newAlert, ...prev.filter((a) => a.id !== alertId).slice(0, 99)]);
      audioTelemetry.playAlarmTone('CRITICAL');
      showToast('PERINGATAN KRITIS', newAlert.summary, 'error');
    } else if (activeScenario === 'SC02_TACHYCARDIA') {
      const alertId = `ALT-WARN-${Date.now().toString().slice(-4)}`;
      const newAlert = {
        id: alertId,
        subjectId: selectedSubjectId,
        deviceId: 'DEV-ECG-001',
        sessionId: 'SES-SIM-001',
        severity: 'WARNING',
        ruleVersion: 'v1.0.0',
        summary: `Terdeteksi Takikardia Sinus (HR: 125 bpm > 100 bpm). Pemicu aturan RULE-TACHY-01 aktif.`,
        acknowledged: false,
        createdAt: new Date().toISOString(),
      };
      setAlerts((prev) => [newAlert, ...prev.filter((a) => a.id !== alertId).slice(0, 99)]);
      audioTelemetry.playAlarmTone('WARNING');
      showToast('Peringatan Takikardia', newAlert.summary, 'warning');
    } else if (activeScenario === 'SC03_BRADYCARDIA') {
      const alertId = `ALT-WARN-${Date.now().toString().slice(-4)}`;
      const newAlert = {
        id: alertId,
        subjectId: selectedSubjectId,
        deviceId: 'DEV-ECG-001',
        sessionId: 'SES-SIM-001',
        severity: 'WARNING',
        ruleVersion: 'v1.0.0',
        summary: `Terdeteksi Bradikardia Simtomatik (HR: 44 bpm < 50 bpm). Pemicu aturan RULE-BRADY-01 aktif.`,
        acknowledged: false,
        createdAt: new Date().toISOString(),
      };
      setAlerts((prev) => [newAlert, ...prev.filter((a) => a.id !== alertId).slice(0, 99)]);
      audioTelemetry.playAlarmTone('WARNING');
      showToast('Peringatan Bradikardia', newAlert.summary, 'warning');
    }
  }, [activeScenario, selectedSubjectId, sseConnected, showToast]);

  // 5. User Authentication Handlers
  const handleLogin = async (credentials: { username: string; password: string }) => {
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.token);
        setUser(data.user);
        setIsLoggedIn(true);
        showToast('Login Berhasil', `Selamat datang, ${data.user.username} (${data.user.role})`, 'success');
      } else {
        setLoginError(data.error || 'Login gagal: Username atau password salah');
      }
    } catch {
      setLoginError('Koneksi backend API belum terdeteksi. Silakan gunakan Mode Demo Offline.');
      showToast('Backend Belum Terhubung', 'Gunakan Mode Demonstrasi Offline di bawah', 'warning');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleDemoLogin = (role: string = 'admin') => {
    const roleUpper = role.toUpperCase();
    setToken('demo-jwt-cardio-ews-2026');
    setUser({
      id: `USR-DEMO-${Date.now().toString().slice(-3)}`,
      username: role,
      role: roleUpper,
    });
    setIsLoggedIn(true);
    showToast('Mode Demonstrasi Offline Aktif', `Berhasil masuk sebagai ${roleUpper}. Generator 250 Hz siap.`, 'success');
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setIsLoggedIn(false);
    showToast('Sesi Berakhir', 'Anda telah keluar dari stasiun monitoring', 'info');
  };

  // 6. Simulation & Telemetry Action Handlers
  const handleSimAction = async (
    action: 'start' | 'pause' | 'resume' | 'stop' | 'reset',
    scenarioOverride?: string
  ) => {
    const targetScenario = scenarioOverride || activeScenario;

    // Update local state immediately for responsive feedback
    if (action === 'start' || action === 'resume') {
      setSimStatus('RUNNING');
      setActiveScenario(targetScenario);
      showToast('Simulasi Berjalan', `Skenario: ${targetScenario}`, 'info');
    }
    if (action === 'pause') {
      setSimStatus('PAUSED');
      showToast('Simulasi Dijeda', 'Penyangga data visual dijeda', 'info');
    }
    if (action === 'stop') {
      setSimStatus('STOPPED');
      showToast('Simulasi Dihentikan', 'Perangkat beralih status offline', 'warning');
    }
    if (action === 'reset') {
      setSimStatus('RUNNING');
      setActiveScenario('SC01_NORMAL');
      showToast('Simulasi Direset', 'Kondisi dikembalikan ke baseline normal', 'info');
    }

    // Try communicating with backend API if available
    try {
      const matchedDevice = devices.find(
        (d) => d.assignedSubjectId === selectedSubjectId || d.subjectId === selectedSubjectId
      );
      const targetDeviceId =
        matchedDevice?.id || `DEV-ECG-${selectedSubjectId.replace('SIM-', '') || '001'}`;
      const body: any = { subjectId: selectedSubjectId };
      if (action === 'start') {
        body.deviceId = targetDeviceId;
        body.scenarioId = targetScenario;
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
    } catch {}
  };

  const handleAcknowledgeAlert = async (alertId: string, note?: string) => {
    const noteText = note || 'Ditinjau dan dikonfirmasi oleh klinisi stasiun pemantau';

    // Optimistically update local alerts
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true, note: noteText } : a))
    );
    showToast('Alert Terkonfirmasi', 'Tinjauan klinis berhasil disimpan', 'success');

    // Notify backend if available
    try {
      await fetch(`${API_URL}/alerts/${alertId}/acknowledge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ note: noteText }),
      });
    } catch {}
  };

  const handleRunExperiment = async (config: ExperimentRunConfig) => {
    showToast(
      'Menjalankan Eksperimen',
      `Skenario ${config.scenarioId} (${config.subjectCount} subjek, ${config.durationSeconds}s, seed=${config.randomSeed})`,
      'info'
    );
    const res = await fetch(`${API_URL}/experiments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        name: `Uji Validasi ${config.scenarioId} (${config.subjectCount}x${config.durationSeconds}s)`,
        scenarioId: config.scenarioId,
        subjectCount: config.subjectCount,
        durationSeconds: config.durationSeconds,
        randomSeed: config.randomSeed,
        withLlm: config.withLlm,
      }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const msg = errJson.error || `Gagal menjalankan eksperimen (HTTP ${res.status})`;
      showToast('Eksperimen Gagal', msg, 'error');
      throw new Error(msg);
    }

    const { data } = await res.json();
    setExperiments((prev) => [data, ...prev]);
    showToast(
      'Eksperimen Selesai',
      `F1=${data.metrics?.f1Score?.toFixed(3) ?? '0.000'} | TP:${data.metrics?.confusionMatrix?.truePositive ?? 0} FP:${data.metrics?.confusionMatrix?.falsePositive ?? 0}`,
      'success'
    );
  };

  // Keyboard Navigation & Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === '1') setActiveTab('live-monitor');
      else if (e.key === '2') setActiveTab('alerts');
      else if (e.key === '3') setActiveTab('simulation-control');
      else if (e.key === '4') setActiveTab('subjects');
      else if (e.key === '5') setActiveTab('system-health');
      else if (e.key === 'a' || e.key === 'A') {
        // Quick acknowledge top alert
        const topUnack = alerts.find((a) => !a.acknowledged && a.severity !== 'NORMAL');
        if (topUnack) {
          handleAcknowledgeAlert(topUnack.id, 'Pintasan tombol A: Dikonfirmasi cepat');
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        handleSimAction(simStatus === 'RUNNING' ? 'pause' : 'resume');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alerts, simStatus]);

  // Determine current active unacknowledged alert for selected subject
  const currentSubjectAlert = useMemo(() => {
    return alerts.find(
      (a) => a.subjectId === selectedSubjectId && !a.acknowledged && a.severity !== 'NORMAL'
    );
  }, [alerts, selectedSubjectId]);

  const unackAlertsCount = useMemo(() => {
    return alerts.filter((a) => !a.acknowledged && a.severity !== 'NORMAL').length;
  }, [alerts]);

  // Page titles and breadcrumbs
  const pageTitle = useMemo(() => {
    switch (activeTab) {
      case 'overview':
        return 'Overview Dashboard';
      case 'live-monitor':
        return 'Live Patient Monitoring';
      case 'subjects':
        return 'Virtual Subjects';
      case 'devices':
        return 'Connected IoMT Devices';
      case 'alerts':
        return 'Alert Management';
      case 'ai-explanation':
        return 'Explainable AI Early Warning';
      case 'simulation-control':
        return 'Simulation Controls';
      case 'experiment-lab':
        return 'Experiment Laboratory';
      case 'analytics':
        return 'Research Analytics';
      case 'reports':
        return 'Research Reports & Exports';
      case 'system-health':
        return 'System Infrastructure Monitoring';
      case 'audit-logs':
        return 'Security Audit Trail';
      case 'settings':
        return 'Settings & Audit';
      default:
        return 'Clinical Station';
    }
  }, [activeTab]);

  const breadcrumbs = useMemo(() => {
    switch (activeTab) {
      case 'live-monitor':
        return ['Pantau Live', 'Monitor ECG & Vital'];
      case 'overview':
        return ['Pantau Live', 'Ringkasan Stasiun'];
      case 'alerts':
        return ['Peringatan & AI', 'Daftar Peringatan'];
      case 'ai-explanation':
        return ['Peringatan & AI', 'Penjelasan AI Lokal'];
      case 'simulation-control':
        return ['Simulasi & Uji TA', 'Kontrol Skenario'];
      case 'experiment-lab':
        return ['Simulasi & Uji TA', 'Lab Eksperimen'];
      case 'analytics':
        return ['Simulasi & Uji TA', 'Analitik'];
      case 'reports':
        return ['Simulasi & Uji TA', 'Laporan & Ekspor'];
      case 'subjects':
        return ['Pasien & Sensor', 'Daftar Pasien Virtual'];
      case 'devices':
        return ['Pasien & Sensor', 'Sensor IoMT'];
      case 'system-health':
        return ['Sistem & Keamanan', 'Kesehatan Layanan'];
      case 'audit-logs':
        return ['Sistem & Keamanan', 'Jejak Audit'];
      case 'settings':
        return ['Sistem & Keamanan', 'Aturan Rule Engine'];
      default:
        return ['Stasiun'];
    }
  }, [activeTab]);

  const activeWorkspace: WorkspaceId = useMemo(() => getWorkspaceForTab(activeTab), [activeTab]);

  const workspaceSubtabs: Record<
    WorkspaceId,
    Array<{ id: NavTabId; label: string; icon: string; badge?: number }>
  > = useMemo(
    () => ({
      monitor: [
        { id: 'live-monitor', label: 'Monitor ECG & Vital Live', icon: 'monitor_heart' },
        { id: 'overview', label: 'Ringkasan Stasiun', icon: 'dashboard' },
      ],
      'alerts-ai': [
        { id: 'alerts', label: 'Daftar Peringatan', icon: 'notifications_active', badge: unackAlertsCount },
        { id: 'ai-explanation', label: 'Penjelasan AI Lokal', icon: 'neurology' },
      ],
      research: [
        { id: 'simulation-control', label: 'Kontrol Skenario', icon: 'speed' },
        { id: 'experiment-lab', label: 'Lab Eksperimen', icon: 'science' },
        { id: 'analytics', label: 'Analitik', icon: 'analytics' },
        { id: 'reports', label: 'Laporan & Ekspor', icon: 'download' },
      ],
      patients: [
        { id: 'subjects', label: 'Daftar Pasien Virtual', icon: 'groups' },
        { id: 'devices', label: 'Perangkat Sensor IoMT', icon: 'sensors' },
      ],
      system: [
        { id: 'system-health', label: 'Kesehatan Layanan', icon: 'monitoring' },
        { id: 'audit-logs', label: 'Jejak Audit (RBAC)', icon: 'history' },
        { id: 'settings', label: 'Aturan Rule Engine', icon: 'rule' },
      ],
    }),
    [unackAlertsCount]
  );

  // Render Login View if not authenticated
  if (!isLoggedIn) {
    return (
      <LoginView
        onLogin={handleLogin}
        onDemoLogin={handleDemoLogin}
        error={loginError}
        isLoading={loginLoading}
      />
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#F7F9FC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      {/* Subtle Theme-Aware Clinical Disclaimer Banner */}
      <div className="bg-amber-50/90 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-500/20 text-amber-800 dark:text-amber-300/90 text-[11px] py-1 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-2 select-none shrink-0">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
        <span className="truncate">
          PROTOTIPE PENELITIAN · DATA SIMULASI IoMT · BUKAN PERANGKAT MEDIS RESMI ATAU DIAGNOSIS KLINIS
        </span>
      </div>

      <div className="flex flex-1 min-h-0 overflow-hidden">
      {/* Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        user={user}
        onLogout={handleLogout}
        unacknowledgedAlertsCount={unackAlertsCount}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <AppTopbar
          pageTitle={pageTitle}
          breadcrumbs={breadcrumbs}
          selectedSubjectId={selectedSubjectId}
          onSelectSubject={setSelectedSubjectId}
          subjects={subjects.map((s) => ({ id: s.id, name: s.name || s.id }))}
          activeScenario={activeScenario}
          simStatus={simStatus}
          sseConnected={sseConnected}
          alerts={alerts}
          user={user}
          onAcknowledgeAlert={handleAcknowledgeAlert}
          onNavigateToAlerts={() => setActiveTab('alerts')}
          onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        />

        {/* Workspace Sub-Navigation Strip */}
        <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0E1626]/80 backdrop-blur-sm px-4 sm:px-5 lg:px-6 py-1.5 flex items-center gap-1.5 overflow-x-auto shrink-0">
          {workspaceSubtabs[activeWorkspace].map((sub) => {
            const isSubActive = activeTab === sub.id;
            return (
              <button
                key={sub.id}
                id={`subtab-${sub.id}`}
                onClick={() => setActiveTab(sub.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  isSubActive
                    ? 'bg-brand-600 text-white shadow-soft-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <MaterialIcon name={sub.icon} size={15} filled={isSubActive} />
                <span>{sub.label}</span>
                {sub.badge !== undefined && sub.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                      isSubActive ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {sub.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* View Content Main Scrollable Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6 pb-10 space-y-5">
          {activeTab === 'overview' && (
            <OverviewView
              subjectsCount={subjects.length || 5}
              devicesCount={devices.length || 5}
              alerts={alerts}
              simStatus={simStatus}
              activeScenario={activeScenario}
              systemServices={systemServices}
              onNavigateToLive={() => setActiveTab('live-monitor')}
              onNavigateToAlerts={() => setActiveTab('alerts')}
              onNavigateToSim={() => setActiveTab('simulation-control')}
            />
          )}

          {activeTab === 'live-monitor' && (
            <LiveMonitorView
              selectedSubjectId={selectedSubjectId}
              currentVitals={currentVitals}
              ecgSamples={ecgSamples}
              currentAlert={currentSubjectAlert}
              simStatus={simStatus}
              activeScenario={activeScenario}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onNavigateToSim={() => setActiveTab('simulation-control')}
              onQuickScenarioChange={(scId) => {
                setActiveScenario(scId);
                handleSimAction('start', scId);
              }}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              subjects={subjects}
              selectedSubjectId={selectedSubjectId}
              onSelectSubject={setSelectedSubjectId}
              vitalsHistory={vitalsHistory}
              currentVitals={currentVitals}
              onNavigateToLive={() => setActiveTab('live-monitor')}
            />
          )}

          {activeTab === 'devices' && (
            <DevicesView
              devices={devices}
              onSelectSubject={setSelectedSubjectId}
              onNavigateToLive={() => setActiveTab('live-monitor')}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertManagementView
              alerts={alerts}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              userRole={user?.role}
            />
          )}

          {activeTab === 'ai-explanation' && (
            <AiExplanationView
              apiUrl={API_URL}
              selectedSubjectId={selectedSubjectId}
              currentVitals={currentVitals}
              activeScenario={activeScenario}
              currentAlert={currentSubjectAlert}
              signalFeatures={signalFeatures}
            />
          )}

          {activeTab === 'simulation-control' && (
            <SimulationControlView
              scenarios={scenariosList}
              activeScenario={activeScenario}
              simStatus={simStatus}
              simSpeed={simSpeed}
              simNoise={simNoise}
              selectedSubjectId={selectedSubjectId}
              userRole={user?.role}
              onSelectScenario={(scId) => {
                setActiveScenario(scId);
                handleSimAction('start', scId);
              }}
              onSimAction={handleSimAction}
              onChangeSpeed={setSimSpeed}
              onChangeNoise={setSimNoise}
            />
          )}

          {activeTab === 'experiment-lab' && (
            <ExperimentLabView
              experiments={experiments}
              scenarios={scenariosList}
              onRunExperiment={handleRunExperiment}
              apiUrl={API_URL}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              apiUrl={API_URL}
              experiments={experiments}
              onNavigateToExperiments={() => setActiveTab('experiment-lab')}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView apiUrl={API_URL} experiments={experiments} token={token} />
          )}

          {activeTab === 'system-health' && (
            <SystemHealthView
              systemServices={systemServices}
              onRefreshServices={fetchServices}
            />
          )}

          {activeTab === 'audit-logs' && (
            <AuditLogsView auditLogs={auditLogs} apiUrl={API_URL} />
          )}

          {activeTab === 'settings' && (
            <SettingsView rules={rules} />
          )}
        </main>
      </div>
      </div>
    </div>
  );
}
