import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Terminal,
  Server,
  Network,
  Grid,
  Compass,
  CloudSun,
  ArrowUpRight,
} from 'lucide-react';
import { SANCTUARY_STRUCTURES } from '../data/homelabData';
import type {
  EnvironmentSettings,
  HomelabService,
  InfraTask,
  StructureId,
  TimePhase,
  WorkspaceId,
} from '../types/kaminari';
import { computeLightingState } from '../utils/environmentTime';
import { StatusSeal } from './KaminariCrest';

interface WorldOverlayProps {
  settings: EnvironmentSettings;
  onUpdateSettings: (patch: Partial<EnvironmentSettings>) => void;
  effectiveHour: number;
  focusedStructure: StructureId | null;
  onFocusStructure: (id: StructureId | null) => void;
  onOpenWorkspace: (ws: WorkspaceId, tab?: string) => void;
  services: HomelabService[];
  tasks: InfraTask[];
  cpuPercent: number;
  ramUsedGb: number;
  ramTotalGb: number;
  storagePercent: number;
  netMbps: number;
}

const TIME_PRESETS: Array<{ id: 'auto' | TimePhase; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'morning', label: 'Morning' },
  { id: 'day', label: 'Day' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'bluehour', label: 'Blue Hour' },
  { id: 'night', label: 'Night' },
];

export function WorldOverlay({
  settings,
  onUpdateSettings,
  effectiveHour,
  focusedStructure,
  onFocusStructure,
  onOpenWorkspace,
  services,
  tasks,
  cpuPercent,
  ramUsedGb,
  ramTotalGb,
  storagePercent,
  netMbps,
}: WorldOverlayProps) {
  const [now, setNow] = useState(() => new Date());
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [widgetConfigOpen, setWidgetConfigOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h' && !e.metaKey && !e.ctrlKey) {
        setHudCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const lighting = computeLightingState(effectiveHour);
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const secStr = now.toLocaleTimeString([], { second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const pinnedServices = services.filter((s) => s.pinned).slice(0, 6);
  const degradedCount = services.filter((s) => s.status === 'degraded' || s.status === 'offline').length;

  const formatHour = (h: number) => {
    const hh = Math.floor(h) % 24;
    const mm = Math.round((h - Math.floor(h)) * 60) % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between pt-24 sm:pt-18 pb-3 sm:pb-4 px-3 sm:px-6">
      {/* Upper Perimeter Cards — Leave center 3D sanctuary completely open */}
      {!hudCollapsed ? (
        <div className="mx-auto w-full max-w-[1440px] flex flex-col md:flex-row items-start justify-between gap-4">
          {/* Left Anchor: Large Serif Clock, Date, Mountain Weather & KAMINARI FUJI Telemetry */}
          <div className="pointer-events-auto w-full md:w-[316px] rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/92 dark:bg-[#101722]/92 p-3 sm:p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CloudSun className="w-3.5 h-3.5 text-[#b48a3e]" />
                <span>Kaminari Ridge · 14°C · {lighting.phaseLabel}</span>
              </span>
              <StatusSeal status={degradedCount > 0 ? 'degraded' : 'nominal'} />
            </div>

            <div className="mt-1.5 sm:mt-2 flex items-baseline gap-2">
              <time className="font-display text-4xl sm:text-6xl font-bold tracking-normal text-[#1e2220] dark:text-[#ebe7dc] leading-none">
                {timeStr}
              </time>
              <span className="font-mono-tabular text-xs sm:text-sm text-stone-500 dark:text-slate-400">
                :{secStr}
              </span>
            </div>
            <p className="mt-1 text-[11px] sm:text-xs text-stone-600 dark:text-slate-400">
              {dateStr}
            </p>

            {settings.showMetricsWidget && (
              <div className="mt-2.5 sm:mt-4 pt-2.5 sm:pt-3.5 border-t border-[#dcd4c3] dark:border-[#243040]">
                <div className="flex items-center justify-between text-xs mb-1.5 sm:mb-2">
                  <span className="font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                    KAMINARI FUJI
                  </span>
                  <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                    192.168.0.113 · Simulated
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 sm:gap-2 text-center">
                  <div className="rounded-lg bg-[#f2ece0] dark:bg-[#17202e] px-2 py-1 sm:py-1.5">
                    <div className="text-[10px] text-stone-500 dark:text-slate-400">CPU</div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                      {cpuPercent.toFixed(0)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f2ece0] dark:bg-[#17202e] px-2 py-1 sm:py-1.5">
                    <div className="text-[10px] text-stone-500 dark:text-slate-400">RAM</div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                      {Math.round((ramUsedGb / ramTotalGb) * 100)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f2ece0] dark:bg-[#17202e] px-2 py-1 sm:py-1.5">
                    <div className="text-[10px] text-stone-500 dark:text-slate-400">ZFS</div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                      {storagePercent}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f2ece0] dark:bg-[#17202e] px-2 py-1 sm:py-1.5">
                    <div className="text-[10px] text-stone-500 dark:text-slate-400">NET</div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                      {netMbps}M
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Administrative Shortcuts */}
            <div className="mt-2.5 sm:mt-3.5 pt-2.5 sm:pt-3 border-t border-[#dcd4c3] dark:border-[#243040] grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => onOpenWorkspace('infrastructure')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#f2ece0] dark:bg-[#17202e] hover:border-[#b48a3e] border border-transparent text-[11px] font-medium text-[#1e2220] dark:text-[#ebe7dc] transition-colors whitespace-nowrap"
              >
                <Server className="w-3 h-3" />
                <span>PVE</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenWorkspace('network')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#f2ece0] dark:bg-[#17202e] hover:border-[#b48a3e] border border-transparent text-[11px] font-medium text-[#1e2220] dark:text-[#ebe7dc] transition-colors whitespace-nowrap"
              >
                <Network className="w-3 h-3" />
                <span>LAN</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenWorkspace('terminal')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#f2ece0] dark:bg-[#17202e] hover:border-[#b48a3e] border border-transparent text-[11px] font-medium text-[#1e2220] dark:text-[#ebe7dc] transition-colors whitespace-nowrap"
              >
                <Terminal className="w-3 h-3" />
                <span>Shell</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenWorkspace('services')}
                className="flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#f2ece0] dark:bg-[#17202e] hover:border-[#b48a3e] border border-transparent text-[11px] font-medium text-[#1e2220] dark:text-[#ebe7dc] transition-colors whitespace-nowrap"
              >
                <Grid className="w-3 h-3" />
                <span>Apps</span>
              </button>
            </div>
          </div>

          {/* Right Anchor: Favorites, Recent Activity & Widget Customization */}
          <div className="pointer-events-auto hidden md:block w-[292px] rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/92 dark:bg-[#101722]/92 p-4 shadow-sm relative">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                Sanctuary Dispatch
              </span>
              <button
                type="button"
                onClick={() => setWidgetConfigOpen((v) => !v)}
                aria-label="Configure world widgets"
                className="inline-flex items-center gap-1 text-[11px] text-stone-600 dark:text-slate-400 hover:text-[#1e2220] dark:hover:text-white transition-colors"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Configure</span>
              </button>
            </div>

            {widgetConfigOpen && (
              <div className="mt-2.5 p-2.5 rounded-lg border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] space-y-1.5 text-xs">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>Node Metrics Strip</span>
                  <input
                    type="checkbox"
                    checked={settings.showMetricsWidget}
                    onChange={(e) => onUpdateSettings({ showMetricsWidget: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>Pinned Services</span>
                  <input
                    type="checkbox"
                    checked={settings.showFavoritesWidget}
                    onChange={(e) => onUpdateSettings({ showFavoritesWidget: e.target.checked })}
                  />
                </label>
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span>Recent Activity</span>
                  <input
                    type="checkbox"
                    checked={settings.showActivityWidget}
                    onChange={(e) => onUpdateSettings({ showActivityWidget: e.target.checked })}
                  />
                </label>
              </div>
            )}

            {settings.showFavoritesWidget && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400 mb-1.5">
                  <span>Pinned Applications</span>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('services')}
                    className="hover:underline"
                  >
                    View all 28
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {pinnedServices.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => onOpenWorkspace('services')}
                      className="flex items-center justify-between gap-1.5 rounded-lg bg-[#f2ece0] dark:bg-[#17202e] px-2.5 py-1.5 text-left hover:border-[#b48a3e] border border-transparent transition-colors"
                    >
                      <span className="text-xs font-medium text-[#1e2220] dark:text-[#ebe7dc] truncate">
                        {svc.name}
                      </span>
                      <ArrowUpRight className="w-3 h-3 text-stone-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {settings.showActivityWidget && (
              <div className="mt-3 pt-3 border-t border-[#dcd4c3] dark:border-[#243040]">
                <div className="text-[11px] text-stone-500 dark:text-slate-400 mb-1.5">
                  Recent Sanctuary Activity
                </div>
                <div className="space-y-1.5">
                  {tasks.slice(0, 3).map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#1e2220] dark:text-[#ebe7dc] truncate">
                        {t.action}
                      </span>
                      <span className="font-mono-tabular text-stone-500 dark:text-slate-400 shrink-0">
                        {t.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div />
      )}

      {/* Unified Collapsible Bottom Sanctuary Control Dock */}
      <div className="mx-auto w-full max-w-[1220px] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setHudCollapsed((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-b-0 border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/94 dark:bg-[#101722]/94 text-[11px] font-medium text-stone-700 dark:text-slate-300 hover:text-[#1e2220] dark:hover:text-white transition-colors"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Sanctuary Controls (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Zen View · Hide HUD (H)</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto w-full rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/94 dark:bg-[#101722]/94 px-3.5 py-2.5 shadow-lg space-y-2">
            {/* Row 1: Living Day/Night Atmosphere Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {TIME_PRESETS.map((preset) => {
                  const isActive =
                    preset.id === 'auto'
                      ? settings.timeMode === 'auto'
                      : settings.timeMode === 'manual' && settings.manualPhase === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        if (preset.id === 'auto') {
                          onUpdateSettings({ timeMode: 'auto' });
                        } else {
                          const presetHourMap: Record<TimePhase, number> = {
                            morning: 6.5,
                            day: 12.5,
                            sunset: 17.5,
                            bluehour: 19.5,
                            night: 23.0,
                          };
                          onUpdateSettings({
                            timeMode: 'manual',
                            manualPhase: preset.id,
                            customHour: presetHourMap[preset.id],
                          });
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#3d5a45] text-white dark:bg-[#5b8c69]'
                          : 'text-stone-600 dark:text-slate-300 hover:bg-stone-200/70 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <label
                  htmlFor="sanctuary-hour-slider"
                  className="font-mono-tabular text-[11px] text-stone-600 dark:text-slate-300 whitespace-nowrap"
                >
                  Solar {formatHour(effectiveHour)}
                </label>
                <input
                  id="sanctuary-hour-slider"
                  type="range"
                  min={0}
                  max={23.9}
                  step={0.1}
                  value={effectiveHour}
                  aria-label="Sanctuary time of day"
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    onUpdateSettings({
                      timeMode: 'manual',
                      customHour: val,
                      manualPhase: computeLightingState(val).phase,
                    });
                  }}
                  className="w-28 sm:w-36 accent-[#b83b2a] cursor-pointer"
                />
              </div>
            </div>

            {/* Row 2: Clickable 3D Architecture Focus Presets */}
            <div className="pt-2 border-t border-[#dcd4c3]/70 dark:border-[#243040] flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              <span className="inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-slate-400 pr-1 whitespace-nowrap shrink-0">
                <Compass className="w-3.5 h-3.5" />
                <span>Landmarks</span>
              </span>
              <button
                type="button"
                onClick={() => onFocusStructure(null)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  focusedStructure === null
                    ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                    : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300 hover:border-[#b48a3e]'
                }`}
              >
                Overview
              </button>
              {SANCTUARY_STRUCTURES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onFocusStructure(s.id)}
                  onDoubleClick={() => onOpenWorkspace(s.workspace, s.workspaceTab)}
                  title={`${s.role} — Click to focus camera, double-click or click in 3D to open`}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    focusedStructure === s.id
                      ? 'bg-[#b83b2a] text-white'
                      : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300 hover:text-[#1e2220] dark:hover:text-white'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
