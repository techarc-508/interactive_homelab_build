import React, { useState } from 'react';
import { Play, Square, RotateCw, HardDrive, Cpu, Layers, Terminal } from 'lucide-react';
import type {
  ActionPrivilege,
  DockerContainer,
  InfraTask,
  ProxmoxWorkload,
  StoragePool,
} from '../types/kaminari';
import { PrivilegeLabel, StatusSeal } from './KaminariCrest';

interface InfrastructureWorkspaceProps {
  initialTab?: string;
  workloads: ProxmoxWorkload[];
  containers: DockerContainer[];
  storagePools: StoragePool[];
  tasks: InfraTask[];
  onWorkloadAction: (id: string, action: 'start' | 'stop' | 'restart') => void;
  onContainerAction: (id: string, action: 'start' | 'stop' | 'restart') => void;
  onRequestConfirm: (opts: {
    title: string;
    target: string;
    description: string;
    privilege: ActionPrivilege;
    confirmLabel: string;
    onConfirm: () => void;
  }) => void;
  onOpenTerminalTarget: (target: string) => void;
}

type InfraTab = 'proxmox' | 'workloads' | 'docker' | 'storage' | 'tasks';

export function InfrastructureWorkspace({
  initialTab,
  workloads,
  containers,
  storagePools,
  tasks,
  onWorkloadAction,
  onContainerAction,
  onRequestConfirm,
  onOpenTerminalTarget,
}: InfrastructureWorkspaceProps) {
  const validTab = (t?: string): InfraTab =>
    t === 'workloads' || t === 'docker' || t === 'storage' || t === 'tasks' ? t : 'proxmox';

  const [tab, setTab] = useState<InfraTab>(validTab(initialTab));
  const [selectedWorkloadId, setSelectedWorkloadId] = useState<string>(workloads[0]?.id ?? '');
  const [selectedContainerId, setSelectedContainerId] = useState<string>(containers[0]?.id ?? '');

  const selectedWorkload = workloads.find((w) => w.id === selectedWorkloadId) ?? workloads[0];
  const selectedContainer = containers.find((c) => c.id === selectedContainerId) ?? containers[0];

  const runningVms = workloads.filter((w) => w.status === 'running').length;
  const runningDockers = containers.filter((c) => c.status === 'running').length;
  const totalRamUsed = workloads.reduce((acc, w) => acc + w.ramUsedGb, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            雷城 · Kaminari Keep · Simulated Proxmox & Docker Telemetry
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Infrastructure Command — KAMINARI FUJI
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(['proxmox', 'workloads', 'docker', 'storage', 'tasks'] as InfraTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                  : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300 hover:border-[#b48a3e]'
              }`}
            >
              {t === 'proxmox' ? 'Node Overview' : t === 'workloads' ? 'VMs & LXC' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Node Overview Tab */}
      {tab === 'proxmox' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
              <div className="text-xs text-stone-500 dark:text-slate-400">Primary Node</div>
              <div className="mt-1 text-lg font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                KAMINARI FUJI
              </div>
              <div className="mt-1 font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
                192.168.0.113 · PVE 8.2.7
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
              <div className="text-xs text-stone-500 dark:text-slate-400">Compute Utilization</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                28.4% · 16 Cores
              </div>
              <div className="mt-1 font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
                Load 1.18 / 1.09 / 0.94
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
              <div className="text-xs text-stone-500 dark:text-slate-400">Memory Allocation</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                {totalRamUsed.toFixed(1)} / 128 GB
              </div>
              <div className="mt-1 font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
                ECC DDR5 · ZFS ARC 24 GB
              </div>
            </div>
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
              <div className="text-xs text-stone-500 dark:text-slate-400">Active Inventory</div>
              <div className="mt-1 font-mono-tabular text-lg font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                {runningVms} VMs/LXC · {runningDockers} Docker
              </div>
              <div className="mt-1 font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
                Uptime 47d 06h 14m
              </div>
            </div>
          </div>

          {/* Node Hardware & Bridge Config */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc] flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#3d5a45] dark:text-[#75b085]" />
                  <span>Hardware & Kernel Profile</span>
                </h2>
                <StatusSeal status="nominal" />
              </div>
              <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                <dt className="text-stone-500 dark:text-slate-400">Processor</dt>
                <dd className="font-mono-tabular text-[#1e2220] dark:text-[#ebe7dc]">AMD EPYC 4464P 12C/24T</dd>
                <dt className="text-stone-500 dark:text-slate-400">Kernel</dt>
                <dd className="font-mono-tabular text-[#1e2220] dark:text-[#ebe7dc]">6.8.12-4-pve</dd>
                <dt className="text-stone-500 dark:text-slate-400">Network Bridge</dt>
                <dd className="font-mono-tabular text-[#1e2220] dark:text-[#ebe7dc]">vmbr0 (2.5GbE) · 192.168.0.113</dd>
                <dt className="text-stone-500 dark:text-slate-400">API Auth Scope</dt>
                <dd className="font-mono-tabular text-[#1e2220] dark:text-[#ebe7dc]">PVEAPIToken (Least Privilege)</dd>
              </dl>
              <div className="pt-2 border-t border-[#dcd4c3] dark:border-[#243040] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenTerminalTarget('pve')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017] text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Open PVE Host Shell</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('workloads')}
                  className="px-3 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium text-[#1e2220] dark:text-[#ebe7dc] hover:border-[#b48a3e] transition-colors"
                >
                  Inspect VMs & LXC
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc] flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-[#b48a3e]" />
                  <span>Storage Pools Summary</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('storage')}
                  className="text-xs text-[#3d5a45] dark:text-[#75b085] hover:underline"
                >
                  Manage pools
                </button>
              </div>
              <div className="space-y-2.5">
                {storagePools.map((pool) => {
                  const pct = Math.round((pool.usedTb / pool.totalTb) * 100);
                  return (
                    <div key={pool.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#1e2220] dark:text-[#ebe7dc]">
                          {pool.name} <span className="text-stone-500 dark:text-slate-400">· {pool.type}</span>
                        </span>
                        <span className="font-mono-tabular text-stone-600 dark:text-slate-300">
                          {pool.usedTb.toFixed(1)} / {pool.totalTb.toFixed(1)} TB ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-300/70 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-[#3d5a45] dark:bg-[#5b8c69]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VMs & LXC Tab */}
      {tab === 'workloads' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 font-medium">VMID / Name</th>
                    <th className="py-2.5 px-3 font-medium">Type</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium text-right">CPU</th>
                    <th className="py-2.5 px-3 font-medium text-right">Memory</th>
                    <th className="py-2.5 px-3 font-medium text-right">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
                  {workloads.map((w) => {
                    const selected = w.id === selectedWorkload?.id;
                    return (
                      <tr
                        key={w.id}
                        onClick={() => setSelectedWorkloadId(w.id)}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#eae2d1] dark:bg-[#1f2b3d]'
                            : 'hover:bg-[#efe8d8] dark:hover:bg-[#1a2433]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#1e2220] dark:text-[#ebe7dc]">
                            {w.name}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                            ID {w.vmid} · {w.os}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tabular uppercase text-stone-600 dark:text-slate-300">
                          {w.type}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusSeal status={w.status === 'running' ? 'nominal' : 'offline'} />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {w.cpuUsage.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {w.ramUsedGb.toFixed(1)}/{w.ramTotalGb}G
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-stone-600 dark:text-slate-300">
                          {w.ip}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedWorkload && (
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-xs text-stone-500 dark:text-slate-400">
                    {selectedWorkload.type.toUpperCase()} {selectedWorkload.vmid}
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                    {selectedWorkload.name}
                  </h3>
                </div>
                <StatusSeal status={selectedWorkload.status === 'running' ? 'nominal' : 'offline'} />
              </div>

              <dl className="space-y-2 text-xs border-t border-[#dcd4c3] dark:border-[#243040] pt-3">
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Assigned IP</dt>
                  <dd className="font-mono-tabular">{selectedWorkload.ip}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Allocation</dt>
                  <dd className="font-mono-tabular">
                    {selectedWorkload.cores} vCPU · {selectedWorkload.ramTotalGb} GB RAM · {selectedWorkload.diskGb} GB
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500 dark:text-slate-400">Uptime</dt>
                  <dd className="font-mono-tabular">{selectedWorkload.uptime}</dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-[#dcd4c3] dark:border-[#243040] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-600 dark:text-slate-400">Workload Controls</span>
                  <PrivilegeLabel privilege="destructive" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={selectedWorkload.status === 'running'}
                    onClick={() => onWorkloadAction(selectedWorkload.id, 'start')}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#3d5a45] text-white text-xs font-medium disabled:opacity-40"
                  >
                    <Play className="w-3 h-3" />
                    <span>Start</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedWorkload.status !== 'running'}
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Restart Workload',
                        target: `${selectedWorkload.name} (${selectedWorkload.vmid})`,
                        description: 'Gracefully reboot this Proxmox workload via simulated PVE API.',
                        privilege: 'destructive',
                        confirmLabel: 'Confirm Restart',
                        onConfirm: () => onWorkloadAction(selectedWorkload.id, 'restart'),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium disabled:opacity-40 hover:border-[#b48a3e]"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Restart</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedWorkload.status !== 'running'}
                    onClick={() =>
                      onRequestConfirm({
                        title: 'Stop Workload',
                        target: `${selectedWorkload.name} (${selectedWorkload.vmid})`,
                        description: 'Halt this Proxmox workload. Active connections to this IP will drop.',
                        privilege: 'destructive',
                        confirmLabel: 'Stop Workload',
                        onConfirm: () => onWorkloadAction(selectedWorkload.id, 'stop'),
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-[#b83b2a]/50 text-[#b83b2a] dark:text-[#e06a58] text-xs font-medium disabled:opacity-40"
                  >
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTerminalTarget('lxc')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017] text-xs font-medium"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Attach Console Shell</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Docker Containers Tab */}
      {tab === 'docker' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 font-medium">Container / Stack</th>
                    <th className="py-2.5 px-3 font-medium">Health</th>
                    <th className="py-2.5 px-3 font-medium text-right">CPU</th>
                    <th className="py-2.5 px-3 font-medium text-right">Memory</th>
                    <th className="py-2.5 px-3 font-medium text-right">Ports</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
                  {containers.map((c) => {
                    const selected = c.id === selectedContainer?.id;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedContainerId(c.id)}
                        className={`cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#eae2d1] dark:bg-[#1f2b3d]'
                            : 'hover:bg-[#efe8d8] dark:hover:bg-[#1a2433]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-medium text-[#1e2220] dark:text-[#ebe7dc]">
                            {c.name}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                            {c.stack} · {c.image}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusSeal status={c.status === 'exited' ? 'offline' : c.health} />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {c.cpuPercent.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular">
                          {c.ramMb}M
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-stone-600 dark:text-slate-300">
                          {c.ports.join(', ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedContainer && (
            <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tabular text-xs text-stone-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>{selectedContainer.stack}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                    {selectedContainer.name}
                  </h3>
                </div>
                <StatusSeal status={selectedContainer.status === 'exited' ? 'offline' : selectedContainer.health} />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={selectedContainer.status === 'running'}
                  onClick={() => onContainerAction(selectedContainer.id, 'start')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#3d5a45] text-white text-xs font-medium disabled:opacity-40"
                >
                  Start
                </button>
                <button
                  type="button"
                  disabled={selectedContainer.status !== 'running'}
                  onClick={() =>
                    onRequestConfirm({
                      title: 'Restart Container',
                      target: selectedContainer.name,
                      description: `Restart Docker container ${selectedContainer.name} in stack ${selectedContainer.stack}.`,
                      privilege: 'destructive',
                      confirmLabel: 'Restart Container',
                      onConfirm: () => onContainerAction(selectedContainer.id, 'restart'),
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium disabled:opacity-40"
                >
                  Restart
                </button>
                <button
                  type="button"
                  disabled={selectedContainer.status !== 'running'}
                  onClick={() =>
                    onRequestConfirm({
                      title: 'Stop Container',
                      target: selectedContainer.name,
                      description: `Stop Docker container ${selectedContainer.name}. Dependent endpoints may become unreachable.`,
                      privilege: 'destructive',
                      confirmLabel: 'Stop Container',
                      onConfirm: () => onContainerAction(selectedContainer.id, 'stop'),
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#b83b2a]/50 text-[#b83b2a] dark:text-[#e06a58] text-xs font-medium disabled:opacity-40"
                >
                  Stop
                </button>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-stone-500 dark:text-slate-400 mb-1.5">
                  Recent Container Logs
                </div>
                <div className="rounded-lg bg-[#141a22] text-[#e2dfd5] p-3 font-mono-tabular text-[11px] space-y-1 max-h-44 overflow-y-auto">
                  {selectedContainer.recentLogs.map((line, i) => (
                    <div key={i} className="leading-relaxed">
                      {line}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Storage Tab */}
      {tab === 'storage' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {storagePools.map((pool) => {
            const pct = Math.round((pool.usedTb / pool.totalTb) * 100);
            return (
              <div
                key={pool.id}
                className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1e2220] dark:text-[#ebe7dc]">
                    {pool.name}
                  </span>
                  <StatusSeal status={pool.health} />
                </div>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  {pool.type} · {pool.mountPath}
                </div>
                <div className="font-mono-tabular text-2xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                  {pool.usedTb.toFixed(2)} <span className="text-sm font-normal text-stone-500">/ {pool.totalTb} TB</span>
                </div>
                <div className="h-2 rounded-full bg-stone-300/70 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-[#3d5a45] dark:bg-[#5b8c69]" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-xs font-mono-tabular text-stone-600 dark:text-slate-400">
                  <span>{pct}% allocated</span>
                  <span>Drive Temp {pool.tempC}°C</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tasks History Tab */}
      {tab === 'tasks' && (
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                <th className="py-2.5 px-4 font-medium">Time</th>
                <th className="py-2.5 px-4 font-medium">Target</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
                <th className="py-2.5 px-4 font-medium">Actor</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 px-4 font-mono-tabular">{t.timestamp}</td>
                  <td className="py-2.5 px-4 font-medium">{t.target}</td>
                  <td className="py-2.5 px-4">{t.action}</td>
                  <td className="py-2.5 px-4 font-mono-tabular text-stone-500 dark:text-slate-400">{t.user}</td>
                  <td className="py-2.5 px-4">
                    <StatusSeal status={t.status === 'warning' ? 'degraded' : 'nominal'} />
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular">{t.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
