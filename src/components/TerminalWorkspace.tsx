import React, { useState } from 'react';
import { Columns, FolderOpen, Plus, X } from 'lucide-react';
import type {
  DockerContainer,
  NetworkDevice,
  ProxmoxWorkload,
  StoragePool,
  TerminalTab,
} from '../types/kaminari';
import { executeTerminalCommand, getAutocompleteSuggestion } from '../utils/terminalEngine';

interface TerminalWorkspaceProps {
  initialProfile?: string;
  workloads: ProxmoxWorkload[];
  containers: DockerContainer[];
  storagePools: StoragePool[];
  devices: NetworkDevice[];
}

const PROFILES: Array<{ key: string; title: string; target: string; prompt: string }> = [
  { key: 'pve', title: 'PVE Host · KAMINARI FUJI', target: 'root@192.168.0.113', prompt: 'root@kaminari-fuji:~#' },
  { key: 'lxc', title: 'LXC 104 · AdGuard DNS', target: 'pct enter 104', prompt: 'root@adguard-dns:~#' },
  { key: 'docker', title: 'Docker · Authentik', target: 'docker exec authentik', prompt: 'authentik@core:/app$' },
  { key: 'openwrt', title: 'OpenWrt Router SSH', target: 'ssh root@192.168.0.1', prompt: 'root@kaminari-gw:~#' },
];

type TerminalTheme = 'obsidian' | 'washi' | 'hinoki';

const THEME_CLASSES: Record<TerminalTheme, string> = {
  obsidian: 'bg-[#0e141c] text-[#e7e2d4] border-[#263345]',
  washi: 'bg-[#fbf8f1] text-[#1e2220] border-[#dcd4c3]',
  hinoki: 'bg-[#1c1612] text-[#f2dfc2] border-[#3d2e22]',
};

function makeTab(profileKey: string, idx: number): TerminalTab {
  const p = PROFILES.find((x) => x.key === profileKey) ?? PROFILES[0];
  return {
    id: `term-${Date.now()}-${idx}`,
    title: p.title,
    target: p.target,
    prompt: p.prompt,
    cwd: '~',
    history: [],
    lines: [
      {
        id: `sys-${idx}`,
        type: 'system',
        text: `Connected to ${p.target} (Simulated Interactive Shell — type "help" for commands, Tab to autocomplete).`,
      },
    ],
  };
}

export function TerminalWorkspace({
  initialProfile,
  workloads,
  containers,
  storagePools,
  devices,
}: TerminalWorkspaceProps) {
  const [tabs, setTabs] = useState<TerminalTab[]>(() => [
    makeTab(initialProfile || 'pve', 1),
    makeTab('docker', 2),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [splitMode, setSplitMode] = useState(false);
  const [theme, setTheme] = useState<TerminalTheme>('obsidian');
  const [showFiles, setShowFiles] = useState(false);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const secondaryTab = tabs.find((t) => t.id !== activeTab.id) ?? tabs[0];

  const handleRunCommand = (tabId: string, rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    const result = executeTerminalCommand(trimmed, {
      workloads,
      containers,
      storagePools,
      devices,
      targetHost: 'kaminari-fuji',
    });

    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        if (result.clear) {
          return {
            ...t,
            lines: [],
            history: [...t.history, trimmed],
          };
        }
        const nextLines = [
          ...t.lines,
          { id: `in-${Date.now()}`, type: 'input' as const, text: `${t.prompt} ${trimmed}` },
          ...result.output.map((line, idx) => ({
            id: `out-${Date.now()}-${idx}`,
            type: 'output' as const,
            text: line,
          })),
        ];
        return {
          ...t,
          lines: nextLines,
          history: [...t.history, trimmed],
        };
      })
    );
  };

  const addProfileTab = (key: string) => {
    const newTab = makeTab(key, tabs.length + 1);
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) return;
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== id);
      if (activeTabId === id && remaining.length > 0) {
        setActiveTabId(remaining[0].id);
      }
      return remaining;
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            地下室 · Chika Shell Chamber · Multi-Session SSH & Console (Simulated)
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Integrated Command Environment
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Terminal color profile"
            value={theme}
            onChange={(e) => setTheme(e.target.value as TerminalTheme)}
            className="px-2.5 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-xs"
          >
            <option value="obsidian">Obsidian Ink</option>
            <option value="washi">Washi Paper</option>
            <option value="hinoki">Hinoki Cedar</option>
          </select>

          <button
            type="button"
            onClick={() => setSplitMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              splitMode
                ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017] border-transparent'
                : 'border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e]'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Split Pane</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFiles((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showFiles
                ? 'bg-[#3d5a45] text-white border-transparent'
                : 'border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e]'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>SFTP Files</span>
          </button>
        </div>
      </div>

      {/* Session Tabs & Quick Profile Launchers */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {tabs.map((t) => (
            <div
              key={t.id}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs transition-colors ${
                t.id === activeTab.id
                  ? 'border-[#b48a3e] bg-[#fbf8f1] dark:bg-[#182232] font-semibold'
                  : 'border-[#dcd4c3] dark:border-[#243040] bg-[#f2ece0] dark:bg-[#121923] text-stone-600 dark:text-slate-400'
              }`}
            >
              <button type="button" onClick={() => setActiveTabId(t.id)} className="whitespace-nowrap">
                {t.title}
              </button>
              {tabs.length > 1 && (
                <button
                  type="button"
                  aria-label={`Close ${t.title}`}
                  onClick={() => closeTab(t.id)}
                  className="hover:text-[#b83b2a]"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {PROFILES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => addProfileTab(p.key)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#dcd4c3] dark:border-[#2a384c] text-[11px] hover:border-[#b48a3e] whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              <span>{p.key.toUpperCase()}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Command Snippets */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-stone-500 dark:text-slate-400 mr-1">Quick run:</span>
        {['qm list', 'pct list', 'docker ps', 'df -h', 'ip addr', 'pveversion'].map((cmd) => (
          <button
            key={cmd}
            type="button"
            onClick={() => handleRunCommand(activeTab.id, cmd)}
            className="px-2 py-1 rounded border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] font-mono-tabular hover:border-[#b48a3e]"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Terminal Panes + Optional SFTP File Transfer Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className={`${showFiles ? 'lg:col-span-3' : 'lg:col-span-4'} grid gap-3 ${splitMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
          <TerminalPane
            tab={activeTab}
            themeClass={THEME_CLASSES[theme]}
            onExecute={(cmd) => handleRunCommand(activeTab.id, cmd)}
          />
          {splitMode && (
            <TerminalPane
              tab={secondaryTab}
              themeClass={THEME_CLASSES[theme]}
              onExecute={(cmd) => handleRunCommand(secondaryTab.id, cmd)}
            />
          )}
        </div>

        {showFiles && (
          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-3.5 space-y-2.5 text-xs">
            <div className="font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
              SFTP · /root (KAMINARI FUJI)
            </div>
            <div className="space-y-1.5 font-mono-tabular text-[11px]">
              {[
                ['docker-compose.yml', '1.8 KB'],
                ['proxmox-token.enc', '612 B'],
                ['kaminari-scripts/', 'dir'],
                ['zfs-snapshots/', 'dir'],
                ['/etc/pve/storage.cfg', '940 B'],
              ].map(([name, size]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleRunCommand(activeTab.id, name.startsWith('/') ? `cat ${name}` : 'ls -la')}
                  className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-[#eae2d1] dark:hover:bg-[#1e2a3b] text-left"
                >
                  <span className="truncate">{name}</span>
                  <span className="text-stone-500 dark:text-slate-400">{size}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TerminalPane({
  tab,
  themeClass,
  onExecute,
}: {
  tab: TerminalTab;
  themeClass: string;
  onExecute: (cmd: string) => void;
}) {
  const [input, setInput] = useState('');
  const [histIdx, setHistIdx] = useState<number>(-1);

  const suggestion = getAutocompleteSuggestion(input);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onExecute(input);
    setInput('');
    setHistIdx(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      setInput(suggestion);
    } else if (e.key === 'ArrowUp' && tab.history.length > 0) {
      e.preventDefault();
      const nextIdx = histIdx === -1 ? tab.history.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(nextIdx);
      setInput(tab.history[nextIdx]);
    } else if (e.key === 'ArrowDown' && histIdx !== -1) {
      e.preventDefault();
      const nextIdx = histIdx + 1;
      if (nextIdx >= tab.history.length) {
        setHistIdx(-1);
        setInput('');
      } else {
        setHistIdx(nextIdx);
        setInput(tab.history[nextIdx]);
      }
    }
  };

  return (
    <div className={`rounded-xl border p-4 font-mono-tabular text-xs flex flex-col h-[390px] ${themeClass}`}>
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-current/15 text-[11px] opacity-75">
        <span>{tab.title}</span>
        <span>{tab.target}</span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 pr-1">
        {tab.lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words font-mono-tabular leading-relaxed ${
              line.type === 'system'
                ? 'text-[#b48a3e]'
                : line.type === 'input'
                ? 'font-semibold opacity-95'
                : 'opacity-85'
            }`}
          >
            {line.text}
          </pre>
        ))}
      </div>

      <form onSubmit={submit} className="mt-2 pt-2 border-t border-current/15 flex items-center gap-2">
        <span className="text-[#5b8c69] font-semibold shrink-0">{tab.prompt}</span>
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter command (e.g. qm list, docker ps, help)..."
            aria-label={`Terminal command input for ${tab.title}`}
            className="w-full bg-transparent focus:outline-none font-mono-tabular"
          />
          {suggestion && (
            <span className="hidden sm:inline text-[11px] opacity-45 ml-2">
              Tab → {suggestion}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
