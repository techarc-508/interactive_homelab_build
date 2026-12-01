import React, { useEffect, useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { SANCTUARY_STRUCTURES } from '../data/homelabData';
import type {
  DockerContainer,
  HomelabService,
  NetworkDevice,
  ProxmoxWorkload,
  StructureId,
  WorkspaceId,
} from '../types/kaminari';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectWorkspace: (ws: WorkspaceId) => void;
  onFocusStructure: (id: StructureId) => void;
  workloads: ProxmoxWorkload[];
  containers: DockerContainer[];
  services: HomelabService[];
  devices: NetworkDevice[];
}

interface PaletteItem {
  id: string;
  label: string;
  meta: string;
  group: string;
  action: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onSelectWorkspace,
  onFocusStructure,
  workloads,
  containers,
  services,
  devices,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const items = useMemo<PaletteItem[]>(() => {
    const wsItems: PaletteItem[] = (
      [
        ['world', 'World Sanctuary Overview'],
        ['infrastructure', 'Infrastructure (Proxmox & Docker)'],
        ['network', 'Network Topology (OpenWrt)'],
        ['terminal', 'Terminal Command Chamber'],
        ['analytics', 'Analytics & Observability'],
        ['services', 'Service Catalogue (28 Apps)'],
        ['automation', 'Automation Workflows'],
        ['control', 'Control, Security & Design System'],
      ] as Array<[WorkspaceId, string]>
    ).map(([id, label]) => ({
      id: `ws-${id}`,
      label,
      meta: `Workspace · ${id.toUpperCase()}`,
      group: 'Workspaces',
      action: () => {
        onSelectWorkspace(id);
        onClose();
      },
    }));

    const structItems: PaletteItem[] = SANCTUARY_STRUCTURES.map((s) => ({
      id: `str-${s.id}`,
      label: s.name,
      meta: `${s.japaneseTitle} · ${s.role}`,
      group: '3D Sanctuary Structures',
      action: () => {
        onFocusStructure(s.id);
        onClose();
      },
    }));

    const vmItems: PaletteItem[] = workloads.map((w) => ({
      id: w.id,
      label: `${w.name} (${w.vmid})`,
      meta: `${w.type.toUpperCase()} · ${w.ip} · ${w.status}`,
      group: 'Proxmox VMs & LXC',
      action: () => {
        onSelectWorkspace('infrastructure');
        onClose();
      },
    }));

    const dockerItems: PaletteItem[] = containers.map((c) => ({
      id: c.id,
      label: c.name,
      meta: `Docker · ${c.stack} · ${c.status}`,
      group: 'Docker Containers',
      action: () => {
        onSelectWorkspace('infrastructure');
        onClose();
      },
    }));

    const svcItems: PaletteItem[] = services.map((s) => ({
      id: s.id,
      label: s.name,
      meta: `${s.category} · ${s.hostIp}:${s.port} · ${s.responseMs}ms`,
      group: 'Services',
      action: () => {
        onSelectWorkspace('services');
        onClose();
      },
    }));

    const netItems: PaletteItem[] = devices.map((d) => ({
      id: d.id,
      label: d.hostname,
      meta: `${d.ip} · ${d.vlan} · ${d.status}`,
      group: 'Network Devices',
      action: () => {
        onSelectWorkspace('network');
        onClose();
      },
    }));

    return [...wsItems, ...structItems, ...vmItems, ...dockerItems, ...svcItems, ...netItems];
  }, [workloads, containers, services, devices, onSelectWorkspace, onFocusStructure, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#111824] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#dcd4c3] dark:border-[#243040]">
          <Search className="w-4 h-4 text-stone-500 dark:text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to workspace, sanctuary structure, VM, container, IP, or service..."
            aria-label="Search sanctuary commands and resources"
            className="w-full bg-transparent text-sm text-[#1e2220] dark:text-[#ebe7dc] placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono-tabular text-stone-500 hover:text-stone-900 dark:text-slate-400 dark:hover:text-white"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/70">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-stone-500 dark:text-slate-400">
              No matching sanctuary resource found for "{query}".
            </div>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[#f0eadc] dark:hover:bg-[#192334] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#1e2220] dark:text-[#ebe7dc] truncate">
                    {item.label}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400 truncate">
                    {item.group} · {item.meta}
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
