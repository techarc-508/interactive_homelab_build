import React, { useMemo, useState } from 'react';
import {
  Search,
  Star,
  ExternalLink,
  RefreshCw,
  Server,
  Shield,
  Film,
  HardDrive,
  Workflow,
  FileText,
} from 'lucide-react';
import type { HomelabService } from '../types/kaminari';
import { filterServices } from '../utils/filters';
import { StatusSeal } from './KaminariCrest';

interface ServicesWorkspaceProps {
  services: HomelabService[];
  onTogglePin: (id: string) => void;
  onProbeService: (id: string) => void;
}

const CATEGORIES = [
  'All',
  'Infrastructure',
  'Security',
  'Media',
  'Productivity',
  'Automation',
  'Storage',
];

function CategoryGlyph({ category }: { category: HomelabService['category'] }) {
  if (category === 'Infrastructure') return <Server className="w-4 h-4" />;
  if (category === 'Security') return <Shield className="w-4 h-4" />;
  if (category === 'Media') return <Film className="w-4 h-4" />;
  if (category === 'Storage') return <HardDrive className="w-4 h-4" />;
  if (category === 'Automation') return <Workflow className="w-4 h-4" />;
  return <FileText className="w-4 h-4" />;
}

export function ServicesWorkspace({
  services,
  onTogglePin,
  onProbeService,
}: ServicesWorkspaceProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(services[0]?.id ?? '');

  const filtered = useMemo(
    () => filterServices(services, query, category, pinnedOnly),
    [services, query, category, pinnedOnly]
  );

  const selected = services.find((s) => s.id === selectedId) ?? filtered[0] ?? services[0];

  const nominalCount = services.filter((s) => s.status === 'nominal').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            町屋 · Machiya Service Row · {services.length} Registered Applications ({nominalCount} Nominal)
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Sanctuary Service Catalogue
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 28 services..."
              aria-label="Search homelab services"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e] text-xs focus:outline-none focus:border-[#b48a3e] w-52"
            />
          </div>
          <button
            type="button"
            onClick={() => setPinnedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              pinnedOnly
                ? 'bg-[#b48a3e] text-white border-transparent'
                : 'border-[#dcd4c3] dark:border-[#2a384c] bg-[#f5f1e8] dark:bg-[#17202e]'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>Pinned</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300 hover:border-[#b48a3e]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Service Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-8 text-center text-sm text-stone-500 dark:text-slate-400">
              No services match the current filter.
            </div>
          ) : (
            filtered.map((svc) => {
              const isSelected = svc.id === selected?.id;
              return (
                <div
                  key={svc.id}
                  className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-[#b83b2a] bg-[#fbf8f1] dark:bg-[#1a2434]'
                      : 'border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] hover:border-[#b48a3e]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(svc.id)}
                      className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                    >
                      <div className="w-8 h-8 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#101722] flex items-center justify-center text-[#3d5a45] dark:text-[#75b085] shrink-0">
                        <CategoryGlyph category={svc.category} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc] truncate">
                          {svc.name}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                          {svc.category} · {svc.runtime}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={svc.pinned ? `Unpin ${svc.name}` : `Pin ${svc.name}`}
                      onClick={() => onTogglePin(svc.id)}
                      className={`p-1 rounded hover:bg-stone-200/70 dark:hover:bg-slate-800 ${
                        svc.pinned ? 'text-[#b48a3e]' : 'text-stone-400'
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" fill={svc.pinned ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-slate-300 line-clamp-2">
                    {svc.description}
                  </p>

                  <div className="pt-2 border-t border-[#dcd4c3]/60 dark:border-[#243040] flex items-center justify-between text-[11px]">
                    <StatusSeal status={svc.status} />
                    <span className="font-mono-tabular text-stone-500 dark:text-slate-400">
                      {svc.responseMs > 0 ? `${svc.responseMs}ms` : '—'} · {svc.uptimePercent}%
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Service Detail Panel */}
        {selected && (
          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-4 h-fit">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  {selected.category} · {selected.runtime}
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                  {selected.name}
                </h2>
              </div>
              <StatusSeal status={selected.status} />
            </div>

            <p className="text-xs text-stone-700 dark:text-slate-300 leading-relaxed">
              {selected.description}
            </p>

            <dl className="space-y-2 text-xs border-t border-[#dcd4c3] dark:border-[#243040] pt-3">
              <div className="flex justify-between gap-2">
                <dt className="text-stone-500 dark:text-slate-400">Internal URL</dt>
                <dd className="font-mono-tabular truncate">{selected.url}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-stone-500 dark:text-slate-400">Endpoint</dt>
                <dd className="font-mono-tabular">
                  {selected.hostIp}:{selected.port}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-stone-500 dark:text-slate-400">Response Latency</dt>
                <dd className="font-mono-tabular">{selected.responseMs} ms</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-stone-500 dark:text-slate-400">30d Uptime</dt>
                <dd className="font-mono-tabular">{selected.uptimePercent}%</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-[#dcd4c3] dark:border-[#243040] flex items-center gap-2">
              <button
                type="button"
                onClick={() => onProbeService(selected.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017] text-xs font-medium"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Probe Health</span>
              </button>
              <a
                href={selected.url}
                onClick={(e) => {
                  e.preventDefault();
                  onProbeService(selected.id);
                }}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium hover:border-[#b48a3e]"
              >
                <span>Open</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
