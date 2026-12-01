import React, { useState } from 'react';
import { Bell, Search, Sun, Moon, Sunrise, Sunset, Sparkles } from 'lucide-react';
import type { TimePhase, WorkspaceId } from '../types/kaminari';
import { KaminariCrest, StatusSeal } from './KaminariCrest';

interface TopNavProps {
  activeWorkspace: WorkspaceId;
  onSelectWorkspace: (ws: WorkspaceId) => void;
  onOpenCommandPalette: () => void;
  phase: TimePhase;
  isDarkTheme: boolean;
  onToggleDayNight: () => void;
  alertCount: number;
  alerts: Array<{ id: string; title: string; detail: string; time: string }>;
}

const WORKSPACES: Array<{ id: WorkspaceId; label: string }> = [
  { id: 'world', label: 'WORLD' },
  { id: 'infrastructure', label: 'INFRASTRUCTURE' },
  { id: 'network', label: 'NETWORK' },
  { id: 'terminal', label: 'TERMINAL' },
  { id: 'analytics', label: 'ANALYTICS' },
  { id: 'services', label: 'SERVICES' },
  { id: 'automation', label: 'AUTOMATION' },
  { id: 'control', label: 'CONTROL' },
];

function PhaseIcon({ phase }: { phase: TimePhase }) {
  if (phase === 'morning') return <Sunrise className="w-3.5 h-3.5" />;
  if (phase === 'day') return <Sun className="w-3.5 h-3.5" />;
  if (phase === 'sunset') return <Sunset className="w-3.5 h-3.5" />;
  if (phase === 'bluehour') return <Sparkles className="w-3.5 h-3.5" />;
  return <Moon className="w-3.5 h-3.5" />;
}

export function TopNav({
  activeWorkspace,
  onSelectWorkspace,
  onOpenCommandPalette,
  phase,
  isDarkTheme,
  onToggleDayNight,
  alertCount,
  alerts,
}: TopNavProps) {
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-40 px-3 sm:px-5 pt-2.5 sm:pt-3 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-[1440px] rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/94 dark:bg-[#111824]/94 shadow-sm px-3 sm:px-4 h-12 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectWorkspace('world')}
          className="flex items-center gap-2 text-[#1e2220] dark:text-[#ebe7dc] hover:opacity-80 transition-opacity whitespace-nowrap shrink-0"
        >
          <KaminariCrest className="w-5 h-5 text-[#b83b2a] dark:text-[#d14d3b]" />
          <span className="font-display text-base sm:text-lg font-semibold tracking-wider">
            KAMINARI WORLDLINE
          </span>
        </button>

        {/* Primary Workspace Links (Desktop) */}
        <nav
          aria-label="Primary Workspaces"
          className="hidden lg:flex items-center gap-1 overflow-x-auto"
        >
          {WORKSPACES.map((ws) => {
            const active = activeWorkspace === ws.id;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => onSelectWorkspace(ws.id)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold tracking-[0.08em] rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                    : 'text-stone-600 dark:text-slate-300 hover:text-[#1e2220] dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-slate-800/70'
                }`}
              >
                {ws.label}
              </button>
            );
          })}
        </nav>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <span className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400 pr-1 whitespace-nowrap">
            <StatusSeal status="nominal" compact />
            <span>Simulated Link</span>
          </span>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open global search and command palette"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-xs text-stone-700 dark:text-slate-200 hover:border-[#b48a3e] transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden md:inline font-mono-tabular text-[10px] text-stone-500 dark:text-slate-400">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleDayNight}
            aria-label={isDarkTheme ? 'Switch to Daytime Sanctuary' : 'Switch to Nighttime Sanctuary'}
            title={isDarkTheme ? 'Switch to Daytime' : 'Switch to Nighttime'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-xs font-medium text-[#1e2220] dark:text-[#ebe7dc] hover:border-[#b48a3e] transition-colors whitespace-nowrap shrink-0"
          >
            <PhaseIcon phase={phase} />
            <span className="hidden md:inline capitalize">{isDarkTheme ? 'Night' : 'Day'}</span>
          </button>

          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={`Notifications (${alertCount} active)`}
            className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-stone-700 dark:text-slate-200 hover:border-[#b48a3e] transition-colors shrink-0"
          >
            <Bell className="w-3.5 h-3.5" />
            {alertCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded text-[10px] font-mono-tabular font-semibold bg-[#b83b2a] text-white flex items-center justify-center">
                {alertCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 w-80 rounded-xl border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#111824] shadow-xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#dcd4c3] dark:border-[#243040]">
                <span className="text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                  Sanctuary Notifications
                </span>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="text-xs text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                {alerts.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-lg border border-[#dcd4c3]/70 dark:border-[#243040] bg-[#f5f1e8]/70 dark:bg-[#17202e]/70 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                        {a.title}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-stone-500 dark:text-slate-400">
                        {a.time}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-600 dark:text-slate-400">
                      {a.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Mobile/Tablet Workspace Strip */}
      <nav
        aria-label="Mobile Workspaces"
        className="lg:hidden pointer-events-auto mt-1.5 mx-auto max-w-[1440px] rounded-lg border border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/94 dark:bg-[#111824]/94 px-2 py-1 flex items-center gap-1 overflow-x-auto"
      >
        {WORKSPACES.map((ws) => {
          const active = activeWorkspace === ws.id;
          return (
            <button
              key={ws.id}
              type="button"
              onClick={() => onSelectWorkspace(ws.id)}
              className={`px-2 py-1 text-[10px] font-semibold tracking-wider rounded transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                  : 'text-stone-600 dark:text-slate-300'
              }`}
            >
              {ws.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
