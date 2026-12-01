import React, { useMemo, useState } from 'react';
import { Activity, Thermometer, Wifi, ShieldAlert } from 'lucide-react';
import { generateDeterministicSeries, type TimeSeriesPoint } from '../utils/filters';
import { StatusSeal } from './KaminariCrest';

type RangeKey = 'live' | '24h' | '7d' | '30d';

export function AnalyticsWorkspace() {
  const [range, setRange] = useState<RangeKey>('24h');

  const cpuSeries = useMemo(() => generateDeterministicSeries(range, 28.4, 18.2, 11, 1), [range]);
  const memSeries = useMemo(() => generateDeterministicSeries(range, 58.0, 22.0, 6, 2), [range]);
  const netSeries = useMemo(() => generateDeterministicSeries(range, 310, 125, 95, 3), [range]);
  const diskSeries = useMemo(() => generateDeterministicSeries(range, 145, 38, 42, 4), [range]);

  const events = [
    { time: '09:50:00', source: 'immich-server', message: 'Elevated API latency (312ms) during ML vector compaction', level: 'degraded' as const },
    { time: '08:04:11', source: 'traefik-edge-proxy', message: 'Cloudflare tunnel ingress verified · 0 packet loss', level: 'nominal' as const },
    { time: '03:10:00', source: 'searxng-private', message: 'Container stopped for scheduled digest verification', level: 'maintenance' as const },
    { time: '03:00:00', source: 'pbs-vault-sync', message: 'Nightly ZFS snapshot verified (14.2 GB delta)', level: 'nominal' as const },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            監視楼 · Kanshi Watchtower · Prometheus & Scrutiny Telemetry (Simulated)
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Infrastructure Observability & Analytics
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          {([
            ['live', 'Live (60s)'],
            ['24h', '24 Hours'],
            ['7d', '7 Days'],
            ['30d', '30 Days'],
          ] as Array<[RangeKey, string]>).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setRange(k)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                range === k
                  ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                  : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
            <span>Host Thermals</span>
            <Thermometer className="w-3.5 h-3.5 text-[#b48a3e]" />
          </div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold">44°C CPU · 38°C NVMe</div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">Quiet fan curve · 980 RPM</div>
        </div>
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
            <span>LAN Latency & Loss</span>
            <Wifi className="w-3.5 h-3.5 text-[#3d5a45] dark:text-[#75b085]" />
          </div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold">0.42 ms · 0.00%</div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">WAN RTT 11.4 ms via Fiber</div>
        </div>
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
            <span>Service Uptime SLA</span>
            <Activity className="w-3.5 h-3.5 text-[#3d5a45] dark:text-[#75b085]" />
          </div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold">99.94%</div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">27/28 endpoints nominal</div>
        </div>
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
            <span>Security Events (24h)</span>
            <ShieldAlert className="w-3.5 h-3.5 text-[#b83b2a]" />
          </div>
          <div className="mt-1 font-mono-tabular text-xl font-semibold">0 Breaches · 64 Drops</div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-slate-400">IoT VLAN isolation active</div>
        </div>
      </div>

      {/* 4 Telemetry Area Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SvgTelemetryChart
          title="CPU Utilization & Load"
          primaryLabel="PVE Host %"
          secondaryLabel="Docker VM %"
          unit="%"
          data={cpuSeries}
          primaryColor="#3d5a45"
          secondaryColor="#b48a3e"
        />
        <SvgTelemetryChart
          title="Memory & ZFS ARC Allocation"
          primaryLabel="RAM Used %"
          secondaryLabel="ZFS ARC %"
          unit="%"
          data={memSeries}
          primaryColor="#b83b2a"
          secondaryColor="#5b8c69"
        />
        <SvgTelemetryChart
          title="Network Throughput (vmbr0)"
          primaryLabel="Download"
          secondaryLabel="Upload"
          unit="Mbps"
          data={netSeries}
          primaryColor="#3d5a45"
          secondaryColor="#4f7a9e"
        />
        <SvgTelemetryChart
          title="Disk I/O & NVMe Temperature"
          primaryLabel="Throughput"
          secondaryLabel="Temp"
          unit="MB/s"
          data={diskSeries}
          primaryColor="#b48a3e"
          secondaryColor="#b83b2a"
        />
      </div>

      {/* Event Timeline */}
      <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
          Observability & Anomaly Timeline
        </h2>
        <div className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
          {events.map((ev, i) => (
            <div key={i} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono-tabular text-stone-500 dark:text-slate-400">{ev.time}</span>
                <span className="font-mono-tabular font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                  {ev.source}
                </span>
                <span className="text-stone-600 dark:text-slate-300 truncate">{ev.message}</span>
              </div>
              <StatusSeal status={ev.level} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SvgTelemetryChart({
  title,
  primaryLabel,
  secondaryLabel,
  unit,
  data,
  primaryColor,
  secondaryColor,
}: {
  title: string;
  primaryLabel: string;
  secondaryLabel: string;
  unit: string;
  data: TimeSeriesPoint[];
  primaryColor: string;
  secondaryColor: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 150;
  const padX = 12;
  const padY = 14;

  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.primary, d.secondary)),
    10
  ) * 1.15;

  const toX = (i: number) => padX + (i / Math.max(1, data.length - 1)) * (w - padX * 2);
  const toY = (v: number) => h - padY - (v / maxVal) * (h - padY * 2);

  const primaryPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.primary).toFixed(1)}`)
    .join(' ');
  const areaPath = `${primaryPath} L ${toX(data.length - 1).toFixed(1)} ${(h - padY).toFixed(1)} L ${toX(0).toFixed(1)} ${(h - padY).toFixed(1)} Z`;

  const secondaryPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.secondary).toFixed(1)}`)
    .join(' ');

  const activePoint = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];

  return (
    <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc]">{title}</h3>
        <div className="flex items-center gap-3 font-mono-tabular text-[11px]">
          <span style={{ color: primaryColor }}>
            {primaryLabel}: {activePoint?.primary}
            {unit}
          </span>
          <span style={{ color: secondaryColor }}>
            {secondaryLabel}: {activePoint?.secondary}
            {unit}
          </span>
          <span className="text-stone-500 dark:text-slate-400">{activePoint?.label}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-36 overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Grid lines */}
        {[0.25, 0.5, 0.75].map((f) => {
          const gy = padY + f * (h - padY * 2);
          return (
            <line
              key={f}
              x1={padX}
              y1={gy}
              x2={w - padX}
              y2={gy}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="3 3"
            />
          );
        })}

        <path d={areaPath} fill={primaryColor} fillOpacity="0.14" />
        <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2" />
        <path d={secondaryPath} fill="none" stroke={secondaryColor} strokeWidth="1.75" strokeDasharray="4 3" />

        {/* Interactive hover slices */}
        {data.map((_, i) => (
          <rect
            key={i}
            x={toX(i) - (w - padX * 2) / (data.length * 2)}
            y={0}
            width={(w - padX * 2) / data.length}
            height={h}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
          />
        ))}

        {hoverIdx !== null && (
          <circle
            cx={toX(hoverIdx)}
            cy={toY(data[hoverIdx].primary)}
            r="4"
            fill={primaryColor}
          />
        )}
      </svg>
    </div>
  );
}
