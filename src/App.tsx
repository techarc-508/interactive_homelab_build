import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_AUTOMATIONS,
  INITIAL_AUTOMATION_LOGS,
  INITIAL_CONTAINERS,
  INITIAL_NETWORK_DEVICES,
  INITIAL_RBAC_USERS,
  INITIAL_SERVICES,
  INITIAL_STORAGE_POOLS,
  INITIAL_TASKS,
  INITIAL_WORKLOADS,
  SANCTUARY_STRUCTURES,
} from './data/homelabData';
import type {
  ActionPrivilege,
  AuditLogEntry,
  AutomationLogEntry,
  AutomationRule,
  DockerContainer,
  EnvironmentSettings,
  HomelabService,
  InfraTask,
  ProxmoxWorkload,
  StructureId,
  WorkspaceId,
} from './types/kaminari';
import { computeLightingState } from './utils/environmentTime';
import { SanctuaryCanvas } from './components/SanctuaryCanvas';
import { TopNav } from './components/TopNav';
import { WorldOverlay } from './components/WorldOverlay';
import { InfrastructureWorkspace } from './components/InfrastructureWorkspace';
import { NetworkWorkspace } from './components/NetworkWorkspace';
import { TerminalWorkspace } from './components/TerminalWorkspace';
import { AnalyticsWorkspace } from './components/AnalyticsWorkspace';
import { ServicesWorkspace } from './components/ServicesWorkspace';
import { AutomationWorkspace } from './components/AutomationWorkspace';
import { ControlWorkspace } from './components/ControlWorkspace';
import { CommandPalette } from './components/CommandPalette';
import { ConfirmModal } from './components/ConfirmModal';

const DEFAULT_SETTINGS: EnvironmentSettings = {
  timeMode: 'auto',
  manualPhase: 'day',
  customHour: 12.5,
  environmentIntensity: 1.0,
  motionIntensity: 0.85,
  reducedMotion: false,
  lowPerformanceMode: false,
  showWeatherWidget: true,
  showMetricsWidget: true,
  showFavoritesWidget: true,
  showActivityWidget: true,
};

export default function App() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>('world');
  const [infraInitialTab, setInfraInitialTab] = useState<string | undefined>(undefined);
  const [terminalInitialProfile, setTerminalInitialProfile] = useState<string | undefined>(undefined);
  const [focusedStructure, setFocusedStructure] = useState<StructureId | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [settings, setSettings] = useState<EnvironmentSettings>(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    return { ...DEFAULT_SETTINGS, reducedMotion: Boolean(prefersReduced) };
  });

  const [clockHour, setClockHour] = useState(() => {
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const d = new Date();
      setClockHour(d.getHours() + d.getMinutes() / 60);
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  const effectiveHour = settings.timeMode === 'auto' ? clockHour : settings.customHour;
  const lighting = useMemo(() => computeLightingState(effectiveHour), [effectiveHour]);

  // Synchronize HTML .dark class with environmental lighting phase
  useEffect(() => {
    const root = document.documentElement;
    if (lighting.isDarkTheme) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [lighting.isDarkTheme]);

  // Global Cmd+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Simulated Infrastructure State
  const [workloads, setWorkloads] = useState<ProxmoxWorkload[]>(INITIAL_WORKLOADS);
  const [containers, setContainers] = useState<DockerContainer[]>(INITIAL_CONTAINERS);
  const [services, setServices] = useState<HomelabService[]>(INITIAL_SERVICES);
  const [automations, setAutomations] = useState<AutomationRule[]>(INITIAL_AUTOMATIONS);
  const [automationLogs, setAutomationLogs] = useState<AutomationLogEntry[]>(INITIAL_AUTOMATION_LOGS);
  const [tasks, setTasks] = useState<InfraTask[]>(INITIAL_TASKS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    target: string;
    description: string;
    privilege: ActionPrivilege;
    confirmLabel: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    target: '',
    description: '',
    privilege: 'destructive',
    confirmLabel: 'Confirm',
    onConfirm: () => {},
  });

  const updateSettings = (patch: Partial<EnvironmentSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleDayNight = () => {
    if (lighting.isDarkTheme) {
      updateSettings({ timeMode: 'manual', manualPhase: 'day', customHour: 12.5 });
    } else {
      updateSettings({ timeMode: 'manual', manualPhase: 'night', customHour: 23.0 });
    }
  };

  const openWorkspace = (ws: WorkspaceId, tab?: string) => {
    if (ws === 'infrastructure') setInfraInitialTab(tab);
    setActiveWorkspace(ws);
  };

  const handleSelectStructure = (id: StructureId) => {
    setFocusedStructure(id);
    const struct = SANCTUARY_STRUCTURES.find((s) => s.id === id);
    if (struct) {
      openWorkspace(struct.workspace, struct.workspaceTab);
    }
  };

  const appendAuditAndTask = (
    action: string,
    target: string,
    privilege: ActionPrivilege
  ) => {
    const nowTime = new Date().toLocaleTimeString([], { hour12: false });
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        timestamp: nowTime,
        actor: 'kenji@kaminari.home',
        role: 'Clan Admin',
        action,
        target,
        privilege,
        outcome: 'Completed',
      },
      ...prev,
    ]);
    setTasks((prev) => [
      {
        id: `task-${Date.now()}`,
        timestamp: nowTime,
        target,
        action,
        user: 'kenji@authentik',
        status: 'completed',
        duration: '1.2s',
      },
      ...prev,
    ]);
  };

  const handleWorkloadAction = (id: string, action: 'start' | 'stop' | 'restart') => {
    const target = workloads.find((w) => w.id === id);
    setWorkloads((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (action === 'stop') {
          return { ...w, status: 'stopped', cpuUsage: 0, ramUsedGb: 0, uptime: '—' };
        }
        return {
          ...w,
          status: 'running',
          cpuUsage: w.cpuUsage > 0 ? w.cpuUsage : 6.4,
          ramUsedGb: w.ramUsedGb > 0 ? w.ramUsedGb : Number((w.ramTotalGb * 0.25).toFixed(1)),
          uptime: action === 'restart' ? '0d 00h' : '0d 01h',
        };
      })
    );
    if (target) {
      appendAuditAndTask(
        `PVE ${action.toUpperCase()}`,
        `${target.name} (${target.vmid})`,
        action === 'start' ? 'admin' : 'destructive'
      );
    }
  };

  const handleContainerAction = (id: string, action: 'start' | 'stop' | 'restart') => {
    const target = containers.find((c) => c.id === id);
    const nowTime = new Date().toLocaleTimeString([], { hour12: false });
    setContainers((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        if (action === 'stop') {
          return {
            ...c,
            status: 'exited',
            health: 'maintenance',
            cpuPercent: 0,
            ramMb: 0,
            uptime: '—',
            recentLogs: [...c.recentLogs, `${nowTime} INF Container stopped via Kaminari Control`],
          };
        }
        return {
          ...c,
          status: 'running',
          health: 'nominal',
          cpuPercent: c.cpuPercent > 0 ? c.cpuPercent : 1.4,
          ramMb: c.ramMb > 0 ? c.ramMb : 180,
          uptime: action === 'restart' ? 'Just restarted' : 'Up 1m',
          recentLogs: [...c.recentLogs, `${nowTime} INF Container ${action}ed via Kaminari Control`],
        };
      })
    );
    if (target) {
      appendAuditAndTask(
        `Docker ${action.toUpperCase()}`,
        target.name,
        action === 'start' ? 'admin' : 'destructive'
      );
    }
  };

  const handleTogglePinService = (id: string) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, pinned: !s.pinned } : s)));
  };

  const handleProbeService = (id: string) => {
    const target = services.find((s) => s.id === id);
    setServices((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const nextLatency = s.status === 'degraded' ? 42 : Math.max(4, s.responseMs + ((Date.now() % 7) - 3));
        return {
          ...s,
          status: s.status === 'maintenance' ? 'maintenance' : 'nominal',
          responseMs: s.status === 'maintenance' ? 0 : nextLatency,
        };
      })
    );
    if (target) {
      appendAuditAndTask('Service Health Probe', target.name, 'read');
    }
  };

  const handleToggleRule = (id: string) => {
    setAutomations((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const handleRunRule = (id: string) => {
    const rule = automations.find((r) => r.id === id);
    if (!rule) return;
    const nowTime = new Date().toLocaleTimeString([], { hour12: false });
    setAutomations((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, lastRun: 'Just now', lastOutcome: 'Success', runCount: r.runCount + 1 } : r
      )
    );
    setAutomationLogs((prev) => [
      {
        id: `alog-${Date.now()}`,
        timestamp: nowTime,
        ruleName: rule.name,
        result: `Manual execution completed · ${rule.actionDetail}`,
        status: 'nominal',
      },
      ...prev,
    ]);
    appendAuditAndTask('Manual Automation Run', rule.name, rule.privilege);
  };

  const alerts = [
    ...services
      .filter((s) => s.status === 'degraded')
      .map((s) => ({
        id: `al-${s.id}`,
        title: `${s.name} Elevated Latency`,
        detail: `Response ${s.responseMs}ms on ${s.hostIp}:${s.port}`,
        time: '09:50',
      })),
    {
      id: 'al-backup',
      title: 'ZFS & PBS Vault Verified',
      detail: 'Nightly incremental snapshot completed with zero checksum errors.',
      time: '03:00',
    },
  ];

  const totalRamUsed = workloads.reduce((acc, w) => acc + w.ramUsedGb, 0);
  const avgCpu = workloads.reduce((acc, w) => acc + w.cpuUsage, 0) / Math.max(1, workloads.length) + 18;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden"
      data-workspace={activeWorkspace}
      data-theme={lighting.isDarkTheme ? 'night' : 'day'}
    >
      {/* Persistent Living 3D Sanctuary Environment */}
      <SanctuaryCanvas
        settings={settings}
        effectiveHour={effectiveHour}
        focusedStructure={focusedStructure}
        onSelectStructure={handleSelectStructure}
      />

      {/* Global Floating Navigation */}
      <TopNav
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={(ws) => {
          if (ws === 'world') setFocusedStructure(null);
          setActiveWorkspace(ws);
        }}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        phase={lighting.phase}
        isDarkTheme={lighting.isDarkTheme}
        onToggleDayNight={handleToggleDayNight}
        alertCount={alerts.length}
        alerts={alerts}
      />

      {/* WORLD Landing HUD vs Dedicated Workspace Container */}
      {activeWorkspace === 'world' ? (
        <WorldOverlay
          settings={settings}
          onUpdateSettings={updateSettings}
          effectiveHour={effectiveHour}
          focusedStructure={focusedStructure}
          onFocusStructure={(id) => setFocusedStructure(id)}
          onOpenWorkspace={openWorkspace}
          services={services}
          tasks={tasks}
          cpuPercent={avgCpu}
          ramUsedGb={totalRamUsed}
          ramTotalGb={128}
          storagePercent={57}
          netMbps={418}
        />
      ) : (
        <main className="relative z-20 pt-24 lg:pt-20 pb-10 px-3 sm:px-6">
          <div className="mx-auto max-w-[1280px] rounded-2xl border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/95 dark:bg-[#0e141e]/95 shadow-2xl p-4 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setFocusedStructure(null);
                  setActiveWorkspace('world');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-xs font-medium text-[#1e2220] dark:text-[#ebe7dc] hover:border-[#b48a3e] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to 3D Sanctuary</span>
              </button>

              <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                Simulated Homelab Telemetry · {lighting.phaseLabel}
              </span>
            </div>

            {activeWorkspace === 'infrastructure' && (
              <InfrastructureWorkspace
                key={infraInitialTab || 'default'}
                initialTab={infraInitialTab}
                workloads={workloads}
                containers={containers}
                storagePools={INITIAL_STORAGE_POOLS}
                tasks={tasks}
                onWorkloadAction={handleWorkloadAction}
                onContainerAction={handleContainerAction}
                onRequestConfirm={(opts) => setConfirmState({ ...opts, open: true })}
                onOpenTerminalTarget={(profile) => {
                  setTerminalInitialProfile(profile);
                  setActiveWorkspace('terminal');
                }}
              />
            )}

            {activeWorkspace === 'network' && (
              <NetworkWorkspace devices={INITIAL_NETWORK_DEVICES} />
            )}

            {activeWorkspace === 'terminal' && (
              <TerminalWorkspace
                key={terminalInitialProfile || 'default'}
                initialProfile={terminalInitialProfile}
                workloads={workloads}
                containers={containers}
                storagePools={INITIAL_STORAGE_POOLS}
                devices={INITIAL_NETWORK_DEVICES}
              />
            )}

            {activeWorkspace === 'analytics' && <AnalyticsWorkspace />}

            {activeWorkspace === 'services' && (
              <ServicesWorkspace
                services={services}
                onTogglePin={handleTogglePinService}
                onProbeService={handleProbeService}
              />
            )}

            {activeWorkspace === 'automation' && (
              <AutomationWorkspace
                rules={automations}
                logs={automationLogs}
                onToggleRule={handleToggleRule}
                onRunRule={handleRunRule}
              />
            )}

            {activeWorkspace === 'control' && (
              <ControlWorkspace
                settings={settings}
                onUpdateSettings={updateSettings}
                effectiveHour={effectiveHour}
                users={INITIAL_RBAC_USERS}
                auditLogs={auditLogs}
              />
            )}
          </div>
        </main>
      )}

      {/* Global Search & Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectWorkspace={openWorkspace}
        onFocusStructure={(id) => {
          setActiveWorkspace('world');
          setFocusedStructure(id);
        }}
        workloads={workloads}
        containers={containers}
        services={services}
        devices={INITIAL_NETWORK_DEVICES}
      />

      {/* Destructive / Privileged Action Confirmation Modal */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        target={confirmState.target}
        description={confirmState.description}
        privilege={confirmState.privilege}
        confirmLabel={confirmState.confirmLabel}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={() => {
          confirmState.onConfirm();
          setConfirmState((s) => ({ ...s, open: false }));
        }}
      />
    </div>
  );
}
