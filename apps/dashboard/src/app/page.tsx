'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AppSidebar, NavTabId } from '@/components/layout/AppSidebar';
import { AppTopbar } from '@/components/layout/AppTopbar';
import { LoginView } from '@/components/views/LoginView';
import { OverviewView } from '@/components/views/OverviewView';
import { LiveMonitorView } from '@/components/views/LiveMonitorView';
import { SubjectsView } from '@/components/views/SubjectsView';
import { DevicesView } from '@/components/views/DevicesView';
import { AlertManagementView } from '@/components/views/AlertManagementView';
import { AiExplanationView } from '@/components/views/AiExplanationView';
import { SimulationControlView } from '@/components/views/SimulationControlView';
import { ExperimentLabView } from '@/components/views/ExperimentLabView';
import { AnalyticsView } from '@/components/views/AnalyticsView';
import { ReportsView } from '@/components/views/ReportsView';
import { SystemHealthView } from '@/components/views/SystemHealthView';
import { AuditLogsView } from '@/components/views/AuditLogsView';
import { SettingsView } from '@/components/views/SettingsView';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function DashboardPage() {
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

  // Active Subject & Devices State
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

  // Simulation Controls State
  const [activeScenario, setActiveScenario] = useState('SC01_NORMAL');
  const [simSpeed, setSimSpeed] = useState(1.0);
  const [simNoise, setSimNoise] = useState(0.0);
  const [simStatus, setSimStatus] = useState<'RUNNING' | 'PAUSED' | 'STOPPED'>('RUNNING');
  const [scenariosList, setScenariosList] = useState<any[]>([]);

  // Alerts State
  const [alerts, setAlerts] = useState<any[]>([]);

  // Research Experiments, Rules, System Health & Audit
  const [experiments, setExperiments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [systemServices, setSystemServices] = useState<any[]>([]);
  const [sseConnected, setSseConnected] = useState(false);

  // 1. Initial Data Fetching
  const fetchServices = useCallback(() => {
    fetch(`${API_URL}/system/services`)
      .then((res) => res.json())
      .then((d) => setSystemServices(d.services || []))
      .catch(() => { });
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/subjects`)
      .then((res) => res.json())
      .then((d) => setSubjects(d.data || []))
      .catch(() => { });

    fetch(`${API_URL}/devices`)
      .then((res) => res.json())
      .then((d) => setDevices(d.data || []))
      .catch(() => { });

    fetch(`${API_URL}/simulation/scenarios`)
      .then((res) => res.json())
      .then((d) => setScenariosList(d.data || []))
      .catch(() => { });

    fetch(`${API_URL}/alerts`)
      .then((res) => res.json())
      .then((d) => setAlerts(d.data || []))
      .catch(() => { });

    fetch(`${API_URL}/rules`)
      .then((res) => res.json())
      .then((d) => setRules(d.data || []))
      .catch(() => { });

    fetchServices();

    fetch(`${API_URL}/experiments`)
      .then((res) => res.json())
      .then((d) => setExperiments(d.data || []))
      .catch(() => { });

    fetch(`${API_URL}/system/audit`)
      .then((res) => res.json())
      .then((d) => setAuditLogs(d.data || []))
      .catch(() => { });
  }, [fetchServices]);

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
          setVitalsHistory((prev) => [
            ...prev.slice(-40),
            { ...envelope.payload, timestamp: envelope.timestamp },
          ]);
        }
      } catch { }
    });

    sse.addEventListener('ecg_update', (e) => {
      try {
        const envelope = JSON.parse(e.data);
        if (envelope.subjectId === selectedSubjectId) {
          setEcgSamples(envelope.payload.samples || []);
        }
      } catch { }
    });

    sse.addEventListener('alert_generated', (e) => {
      try {
        const newAlert = JSON.parse(e.data);
        setAlerts((prev) => [newAlert, ...prev.filter((a) => a.id !== newAlert.id).slice(0, 99)]);
      } catch { }
    });

    sse.addEventListener('simulation_state_change', (e) => {
      try {
        const { session } = JSON.parse(e.data);
        if (session.subjectId === selectedSubjectId) {
          setSimStatus(session.status);
          setActiveScenario(session.scenarioId);
        }
      } catch { }
    });

    sse.onerror = () => {
      setSseConnected(false);
    };

    return () => {
      sse.close();
    };
  }, [selectedSubjectId]);

  // 3. User Handlers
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
      } else {
        setLoginError(data.error || 'Login gagal: Username atau password salah');
      }
    } catch {
      setLoginError('Koneksi backend API gagal. Pastikan server API aktif.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setIsLoggedIn(false);
  };

  const handleSimAction = async (
    action: 'start' | 'pause' | 'resume' | 'stop' | 'reset',
    scenarioOverride?: string
  ) => {
    try {
      const targetScenario = scenarioOverride || activeScenario;
      const body: any = { subjectId: selectedSubjectId };
      if (action === 'start') {
        body.deviceId = 'DEV-ECG-001';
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
      if (action === 'start' || action === 'resume') setSimStatus('RUNNING');
      if (action === 'pause') setSimStatus('PAUSED');
      if (action === 'stop' || action === 'reset') setSimStatus('STOPPED');
    } catch (err) {
      console.error('Gagal mengirim perintah simulasi:', err);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string, note?: string) => {
    try {
      const res = await fetch(`${API_URL}/alerts/${alertId}/acknowledge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ note: note || 'Ditinjau oleh operator stasiun klinis' }),
      });
      if (res.ok) {
        const { data } = await res.json();
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? (data || { ...a, acknowledged: true }) : a))
        );
      } else {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
        );
      }
    } catch {
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
      );
    }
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
      }
    } catch (err) {
      console.error('Gagal menjalankan eksperimen:', err);
    }
  };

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
      case 'overview':
        return ['Overview', 'Dashboard'];
      case 'live-monitor':
        return ['Monitoring', 'Live Waveform'];
      case 'subjects':
        return ['Overview', 'Virtual Subjects'];
      case 'devices':
        return ['Monitoring', 'IoMT Devices'];
      case 'alerts':
        return ['Monitoring', 'Alert Management'];
      case 'ai-explanation':
        return ['Monitoring', 'AI Explanation'];
      case 'simulation-control':
        return ['Research', 'Simulation Controls'];
      case 'experiment-lab':
        return ['Research', 'Experiment Lab'];
      case 'analytics':
        return ['Research', 'Analytics'];
      case 'reports':
        return ['Research', 'Exports & Reports'];
      case 'system-health':
        return ['System', 'System Health'];
      case 'audit-logs':
        return ['System', 'Audit Logs'];
      case 'settings':
        return ['System', 'Settings & Audit'];
      default:
        return ['Station'];
    }
  }, [activeTab]);

  // If user is not logged in, render the editorial Split-Screen Login View
  if (!isLoggedIn) {
    return (
      <LoginView
        onLogin={handleLogin}
        error={loginError}
        isLoading={loginLoading}
      />
    );
  }

  return (
    <div className="flex flex-1 min-h-0 bg-[#F7F9FC] dark:bg-[#0B1220] text-slate-900 dark:text-slate-100 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        user={user}
        onLogout={handleLogout}
        unacknowledgedAlertsCount={unackAlertsCount}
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

        {/* View Content Main Scrollable Container */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-12 space-y-6">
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
              selectedSubjectId={selectedSubjectId}
              currentVitals={currentVitals}
              activeScenario={activeScenario}
              currentAlert={currentSubjectAlert}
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
            <AnalyticsView apiUrl={API_URL} experiments={experiments} />
          )}

          {activeTab === 'reports' && (
            <ReportsView apiUrl={API_URL} experiments={experiments} />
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
  );
}
