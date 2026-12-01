import React, { useState } from 'react';
import { ShieldCheck, Sliders, KeyRound, ScrollText, Palette } from 'lucide-react';
import type { AuditLogEntry, EnvironmentSettings, RbacUser, TimePhase } from '../types/kaminari';
import { KaminariCrest, PrivilegeLabel, StatusSeal } from './KaminariCrest';

interface ControlWorkspaceProps {
  settings: EnvironmentSettings;
  onUpdateSettings: (patch: Partial<EnvironmentSettings>) => void;
  effectiveHour: number;
  users: RbacUser[];
  auditLogs: AuditLogEntry[];
}

type ControlTab = 'environment' | 'security' | 'integrations' | 'audit' | 'design-system';

export function ControlWorkspace({
  settings,
  onUpdateSettings,
  effectiveHour,
  users,
  auditLogs,
}: ControlWorkspaceProps) {
  const [tab, setTab] = useState<ControlTab>('environment');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            KAMINARI WORLDLINE · Environment, Security & Design Language
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Sanctuary Control & Governance
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            ['environment', 'Environment & Time', Sliders],
            ['security', 'Authentik & RBAC', ShieldCheck],
            ['integrations', 'API Boundaries', KeyRound],
            ['audit', 'Audit Logs', ScrollText],
            ['design-system', 'Design System', Palette],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                  : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Environment & Theme Settings */}
      {tab === 'environment' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-5 space-y-4">
            <h2 className="text-sm font-semibold">Time-of-Day & Lighting Cycle</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ timeMode: 'auto' })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  settings.timeMode === 'auto'
                    ? 'bg-[#3d5a45] text-white'
                    : 'border border-[#dcd4c3] dark:border-[#2a384c]'
                }`}
              >
                Auto (Local Clock)
              </button>
              {(['morning', 'day', 'sunset', 'bluehour', 'night'] as TimePhase[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    const map: Record<TimePhase, number> = {
                      morning: 6.5,
                      day: 12.5,
                      sunset: 17.5,
                      bluehour: 19.5,
                      night: 23.0,
                    };
                    onUpdateSettings({ timeMode: 'manual', manualPhase: p, customHour: map[p] });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize ${
                    settings.timeMode === 'manual' && settings.manualPhase === p
                      ? 'bg-[#b83b2a] text-white'
                      : 'border border-[#dcd4c3] dark:border-[#2a384c]'
                  }`}
                >
                  {p === 'bluehour' ? 'Blue Hour' : p}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="ctrl-hour">Custom Solar Hour</label>
                <span className="font-mono-tabular">{effectiveHour.toFixed(1)}h</span>
              </div>
              <input
                id="ctrl-hour"
                type="range"
                min={0}
                max={23.9}
                step={0.1}
                value={effectiveHour}
                onChange={(e) => {
                  const v = parseFloat(e.target.value);
                  onUpdateSettings({ timeMode: 'manual', customHour: v });
                }}
                className="w-full accent-[#b83b2a]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="ctrl-env-int">Environment Lighting Intensity</label>
                <span className="font-mono-tabular">{Math.round(settings.environmentIntensity * 100)}%</span>
              </div>
              <input
                id="ctrl-env-int"
                type="range"
                min={0.4}
                max={1.3}
                step={0.05}
                value={settings.environmentIntensity}
                onChange={(e) => onUpdateSettings({ environmentIntensity: parseFloat(e.target.value) })}
                className="w-full accent-[#3d5a45]"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-5 space-y-4">
            <h2 className="text-sm font-semibold">Motion & Rendering Performance</h2>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="ctrl-motion-int">Atmospheric Motion Intensity</label>
                <span className="font-mono-tabular">{Math.round(settings.motionIntensity * 100)}%</span>
              </div>
              <input
                id="ctrl-motion-int"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.motionIntensity}
                onChange={(e) => onUpdateSettings({ motionIntensity: parseFloat(e.target.value) })}
                className="w-full accent-[#3d5a45]"
              />
            </div>

            <label className="flex items-center justify-between p-3 rounded-lg border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1] dark:bg-[#101722] cursor-pointer text-xs">
              <div>
                <div className="font-semibold">Reduced Motion Mode</div>
                <div className="text-stone-500 dark:text-slate-400">Freezes particle drift, clouds, and camera inertia</div>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => onUpdateSettings({ reducedMotion: e.target.checked })}
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-lg border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1] dark:bg-[#101722] cursor-pointer text-xs">
              <div>
                <div className="font-semibold">Low-Performance 2D Sanctuary Mode</div>
                <div className="text-stone-500 dark:text-slate-400">Replaces WebGL 3D canvas with lightweight architectural SVG</div>
              </div>
              <input
                type="checkbox"
                checked={settings.lowPerformanceMode}
                onChange={(e) => onUpdateSettings({ lowPerformanceMode: e.target.checked })}
              />
            </label>
          </div>
        </div>
      )}

      {/* Authentik & RBAC */}
      {tab === 'security' && (
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Authentik OIDC & Role-Based Access Control</h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                Issuer: https://auth.kaminari.home/application/o/worldline/ · Session TTL 8h · Hardware MFA Enforced
              </p>
            </div>
            <StatusSeal status="nominal" />
          </div>

          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                <th className="py-2 px-3 font-medium">Operator</th>
                <th className="py-2 px-3 font-medium">Role</th>
                <th className="py-2 px-3 font-medium">Provider</th>
                <th className="py-2 px-3 font-medium">MFA</th>
                <th className="py-2 px-3 font-medium text-right">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold">{u.name}</div>
                    <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">{u.email}</div>
                  </td>
                  <td className="py-2.5 px-3 font-medium">{u.role}</td>
                  <td className="py-2.5 px-3">{u.authProvider}</td>
                  <td className="py-2.5 px-3">{u.mfaEnabled ? 'WebAuthn + TOTP' : 'Disabled'}</td>
                  <td className="py-2.5 px-3 text-right font-mono-tabular">{u.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* API Integrations & Privilege Boundaries */}
      {tab === 'integrations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              name: 'Proxmox VE API (KAMINARI FUJI)',
              endpoint: 'https://192.168.0.113:8006/api2/json',
              auth: 'Server-side encrypted PVEAPIToken (Never exposed to browser)',
              privilege: 'destructive' as const,
            },
            {
              name: 'Docker Engine Proxy (Socket-Proxy)',
              endpoint: 'tcp://socket-proxy:2375 (Read + Container Lifecycle only)',
              auth: 'Backend mTLS · Unrestricted docker.sock blocked',
              privilege: 'admin' as const,
            },
            {
              name: 'OpenWrt ubus / LuCI RPC',
              endpoint: 'https://192.168.0.1/ubus',
              auth: 'Scoped read-only telemetry + WireGuard peer inspection',
              privilege: 'read' as const,
            },
            {
              name: 'SSH & Console WebSocket Gateway',
              endpoint: 'wss://worldline.kaminari.home/ws/tty',
              auth: 'Authentik JWT + Ephemeral SSH certificate · Full session audit',
              privilege: 'privileged' as const,
            },
          ].map((item) => (
            <div
              key={item.name}
              className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{item.name}</span>
                <PrivilegeLabel privilege={item.privilege} />
              </div>
              <div className="font-mono-tabular text-xs text-[#3d5a45] dark:text-[#75b085]">
                {item.endpoint}
              </div>
              <p className="text-xs text-stone-600 dark:text-slate-300">{item.auth}</p>
              <div className="text-[11px] text-stone-500 dark:text-slate-400">
                Prototype status: Simulated adapter active (configure server env vars to bind live node).
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'audit' && (
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                <th className="py-2.5 px-4 font-medium">Timestamp</th>
                <th className="py-2.5 px-4 font-medium">Actor</th>
                <th className="py-2.5 px-4 font-medium">Action</th>
                <th className="py-2.5 px-4 font-medium">Target</th>
                <th className="py-2.5 px-4 font-medium">Privilege</th>
                <th className="py-2.5 px-4 font-medium text-right">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 px-4 font-mono-tabular">{log.timestamp}</td>
                  <td className="py-2.5 px-4 font-mono-tabular">{log.actor}</td>
                  <td className="py-2.5 px-4 font-medium">{log.action}</td>
                  <td className="py-2.5 px-4 font-mono-tabular">{log.target}</td>
                  <td className="py-2.5 px-4">
                    <PrivilegeLabel privilege={log.privilege} />
                  </td>
                  <td className="py-2.5 px-4 text-right font-medium">{log.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Design System Specimen (Deliverable 6) */}
      {tab === 'design-system' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">KAMINARI Visual Design System</h2>
              <KaminariCrest className="w-6 h-6 text-[#b83b2a]" />
            </div>

            {/* Color Palette */}
            <div>
              <div className="text-xs font-semibold mb-2">Primary Architectural Palette</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 text-[11px]">
                {[
                  ['Forest', '#2c4434'],
                  ['Moss', '#3d5a45'],
                  ['Sumi Charcoal', '#1e2220'],
                  ['Midnight Navy', '#0b1017'],
                  ['Hinoki Wood', '#9b744f'],
                  ['Stone Grey', '#6f7370'],
                  ['Washi Ivory', '#f5f1e8'],
                  ['Vermilion', '#b83b2a'],
                  ['Kin Gold', '#b48a3e'],
                ].map(([name, hex]) => (
                  <div key={name} className="rounded-lg border border-[#dcd4c3] dark:border-[#243040] p-1.5 bg-[#fbf8f1] dark:bg-[#101722]">
                    <div className="h-8 rounded" style={{ backgroundColor: hex }} />
                    <div className="mt-1 font-medium truncate">{name}</div>
                    <div className="font-mono-tabular text-stone-500 dark:text-slate-400">{hex}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Typography + Status Seals */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#dcd4c3] dark:border-[#243040]">
              <div className="space-y-2">
                <div className="text-xs font-semibold">Typography Scale (2+1 Pairing)</div>
                <div className="font-display text-3xl font-semibold">Cormorant Garamond · 14:22</div>
                <div className="text-sm font-medium">Plus Jakarta Sans · Operational Prose & Controls</div>
                <div className="font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
                  JetBrains Mono · 192.168.0.113 · 99.98% SLA
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold">Hanko Status Seals (Non-Pulsing)</div>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <StatusSeal status="nominal" />
                  <StatusSeal status="degraded" />
                  <StatusSeal status="offline" />
                  <StatusSeal status="maintenance" />
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button type="button" className="px-3 py-1.5 rounded-lg bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017] text-xs font-medium">
                    Primary Action
                  </button>
                  <button type="button" className="px-3 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium">
                    Secondary Action
                  </button>
                  <button type="button" className="px-3 py-1.5 rounded-lg bg-[#b83b2a] text-white text-xs font-medium">
                    Destructive
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
