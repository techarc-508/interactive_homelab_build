import React, { useMemo, useState } from 'react';
import { Globe, Router, Shield, Search } from 'lucide-react';
import { DNS_SUMMARY, FIREWALL_RULES } from '../data/homelabData';
import type { NetworkDevice, SubnetZoneId } from '../types/kaminari';
import { filterNetworkDevices, getSubnetZoneLabel } from '../utils/filters';
import { StatusSeal } from './KaminariCrest';

interface NetworkWorkspaceProps {
  devices: NetworkDevice[];
}

export function NetworkWorkspace({ devices }: NetworkWorkspaceProps) {
  const [selectedZone, setSelectedZone] = useState<SubnetZoneId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('dev-pve');
  const [subView, setSubView] = useState<'topology' | 'dns' | 'firewall'>('topology');

  const filteredDevices = useMemo(
    () => filterNetworkDevices(devices, search, selectedZone),
    [devices, search, selectedZone]
  );

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) ?? devices[0];

  const zoneCounts = useMemo(() => {
    const map: Record<SubnetZoneId, number> = {
      router: 0,
      personal: 0,
      office: 0,
      iot: 0,
      infra: 0,
    };
    for (const d of devices) map[d.zone]++;
    return map;
  }, [devices]);

  const subnets: Array<{ id: SubnetZoneId; title: string; range: string; vlan: string }> = [
    { id: 'personal', title: 'Personal & Family', range: '192.168.0.10–.49', vlan: 'VLAN 10' },
    { id: 'office', title: 'Office Workstations', range: '192.168.0.50–.59', vlan: 'VLAN 20' },
    { id: 'iot', title: 'Smart Home & Guest', range: '192.168.0.60–.99', vlan: 'VLAN 30/40' },
    { id: 'infra', title: 'Proxmox & LXC', range: '192.168.0.100–.199', vlan: 'VLAN 100' },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            朱門 · Vermilion Gate · OpenWrt 24.10 Live Subnet Map (Simulated)
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Sanctuary Network Control Centre
          </h1>
        </div>
        <div className="flex items-center gap-1.5">
          {(['topology', 'dns', 'firewall'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setSubView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                subView === v
                  ? 'bg-[#1e2220] text-[#fbf8f1] dark:bg-[#ebe7dc] dark:text-[#0b1017]'
                  : 'bg-[#f2ece0] dark:bg-[#17202e] text-stone-700 dark:text-slate-300'
              }`}
            >
              {v === 'dns' ? 'DNS & AdGuard' : v}
            </button>
          ))}
        </div>
      </div>

      {subView === 'topology' && (
        <>
          {/* Interactive Hierarchical Topology Map */}
          <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#141c28] p-5">
            <div className="flex flex-col items-center">
              {/* Tier 1: Internet & Cloudflare */}
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#101722] text-xs font-medium">
                <Globe className="w-4 h-4 text-[#3d5a45] dark:text-[#75b085]" />
                <span>INTERNET · Fiber WAN + Cloudflare Tunnel</span>
                <span className="font-mono-tabular text-stone-500 dark:text-slate-400">418 Mbps ↓ / 143 Mbps ↑</span>
              </div>

              <div className="w-px h-6 bg-[#b48a3e]/60" />

              {/* Tier 2: OpenWrt Router */}
              <button
                type="button"
                onClick={() => {
                  setSelectedZone('all');
                  setSelectedDeviceId('dev-router');
                }}
                className={`px-5 py-2.5 rounded-xl border text-left transition-colors ${
                  selectedDeviceId === 'dev-router'
                    ? 'border-[#b83b2a] bg-[#fbf8f1] dark:bg-[#182232]'
                    : 'border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#101722] hover:border-[#b48a3e]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Router className="w-4 h-4 text-[#b83b2a]" />
                  <div>
                    <div className="text-xs font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                      OPENWRT ROUTER · kaminari-openwrt-gw
                    </div>
                    <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                      192.168.0.1 · SQM Cake QoS · WireGuard Peer Hub
                    </div>
                  </div>
                  <StatusSeal status="nominal" />
                </div>
              </button>

              {/* Distribution Bus */}
              <div className="w-px h-5 bg-[#b48a3e]/60" />
              <div className="w-4/5 h-px bg-[#dcd4c3] dark:bg-[#2a384c]" />

              {/* Tier 3: 4 Subnet Zones */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
                {subnets.map((sub) => {
                  const active = selectedZone === sub.id;
                  const isInfra = sub.id === 'infra';
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setSelectedZone(active ? 'all' : sub.id);
                        if (isInfra) setSelectedDeviceId('dev-pve');
                      }}
                      className={`text-left rounded-xl border p-3.5 transition-colors ${
                        active
                          ? 'border-[#b83b2a] bg-[#fbf8f1] dark:bg-[#1b2636]'
                          : 'border-[#dcd4c3] dark:border-[#243040] bg-[#fbf8f1]/80 dark:bg-[#101722]/85 hover:border-[#b48a3e]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-500 dark:text-slate-400">
                        <span>{sub.vlan}</span>
                        <span>{zoneCounts[sub.id]} hosts</span>
                      </div>
                      <div className="mt-1 text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                        {sub.title}
                      </div>
                      <div className="mt-0.5 font-mono-tabular text-xs text-[#3d5a45] dark:text-[#75b085]">
                        {sub.range}
                      </div>
                      {isInfra && (
                        <div className="mt-2 pt-2 border-t border-[#dcd4c3]/60 dark:border-[#243040] font-mono-tabular text-[11px] text-stone-600 dark:text-slate-300">
                          PVE Host: 192.168.0.113
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Device Table + Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] overflow-hidden">
              <div className="p-3 border-b border-[#dcd4c3] dark:border-[#243040] flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by hostname, IP, MAC, or vendor..."
                    aria-label="Filter network devices"
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#101722] text-xs focus:outline-none focus:border-[#b48a3e]"
                  />
                </div>
                <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                  {selectedZone === 'all' ? 'All Subnets' : getSubnetZoneLabel(selectedZone)} · {filteredDevices.length} shown
                </span>
              </div>

              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                      <th className="py-2 px-3 font-medium">Hostname</th>
                      <th className="py-2 px-3 font-medium">IP Address</th>
                      <th className="py-2 px-3 font-medium">Status</th>
                      <th className="py-2 px-3 font-medium text-right">Down / Up</th>
                      <th className="py-2 px-3 font-medium text-right">RTT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
                    {filteredDevices.map((d) => (
                      <tr
                        key={d.id}
                        onClick={() => setSelectedDeviceId(d.id)}
                        className={`cursor-pointer transition-colors ${
                          d.id === selectedDevice?.id
                            ? 'bg-[#eae2d1] dark:bg-[#1f2b3d]'
                            : 'hover:bg-[#efe8d8] dark:hover:bg-[#1a2433]'
                        }`}
                      >
                        <td className="py-2 px-3">
                          <div className="font-medium text-[#1e2220] dark:text-[#ebe7dc]">{d.hostname}</div>
                          <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">{d.mac}</div>
                        </td>
                        <td className="py-2 px-3 font-mono-tabular">{d.ip}</td>
                        <td className="py-2 px-3">
                          <StatusSeal
                            status={
                              d.status === 'online'
                                ? 'nominal'
                                : d.status === 'idle'
                                ? 'maintenance'
                                : 'offline'
                            }
                          />
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {d.rxMbps.toFixed(1)} / {d.txMbps.toFixed(1)}M
                        </td>
                        <td className="py-2 px-3 text-right font-mono-tabular">
                          {d.latencyMs > 0 ? `${d.latencyMs.toFixed(1)}ms` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedDevice && (
              <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular text-xs text-stone-500 dark:text-slate-400">
                      {selectedDevice.vlan}
                    </div>
                    <h2 className="font-display text-2xl font-semibold text-[#1e2220] dark:text-[#ebe7dc] break-all">
                      {selectedDevice.hostname}
                    </h2>
                  </div>
                  <StatusSeal
                    status={
                      selectedDevice.status === 'online'
                        ? 'nominal'
                        : selectedDevice.status === 'idle'
                        ? 'maintenance'
                        : 'offline'
                    }
                  />
                </div>
                <dl className="space-y-2 text-xs border-t border-[#dcd4c3] dark:border-[#243040] pt-3">
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">IPv4 Address</dt>
                    <dd className="font-mono-tabular">{selectedDevice.ip}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">MAC Address</dt>
                    <dd className="font-mono-tabular">{selectedDevice.mac}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">Vendor / Role</dt>
                    <dd className="text-right">{selectedDevice.vendor}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">DHCP Lease</dt>
                    <dd className="font-mono-tabular">{selectedDevice.leaseType}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">Throughput</dt>
                    <dd className="font-mono-tabular">
                      ↓ {selectedDevice.rxMbps.toFixed(1)} Mbps · ↑ {selectedDevice.txMbps.toFixed(1)} Mbps
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-stone-500 dark:text-slate-400">Last Seen</dt>
                    <dd className="font-mono-tabular">{selectedDevice.lastSeen}</dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </>
      )}

      {subView === 'dns' && (
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">AdGuard Home DNS Filtering · 192.168.0.104</h2>
            <span className="font-mono-tabular text-xs text-stone-500 dark:text-slate-400">
              19.4% Blocked · Avg 4.2ms
            </span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                <th className="py-2 px-3 font-medium">Domain Pattern</th>
                <th className="py-2 px-3 font-medium">Policy</th>
                <th className="py-2 px-3 font-medium">Resolver / Upstream</th>
                <th className="py-2 px-3 font-medium text-right">24h Queries</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
              {DNS_SUMMARY.map((d) => (
                <tr key={d.domain}>
                  <td className="py-2.5 px-3 font-mono-tabular font-medium">{d.domain}</td>
                  <td className="py-2.5 px-3 capitalize">{d.status}</td>
                  <td className="py-2.5 px-3 text-stone-600 dark:text-slate-300">{d.upstream}</td>
                  <td className="py-2.5 px-3 text-right font-mono-tabular">{d.queries24h.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subView === 'firewall' && (
        <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="w-4 h-4 text-[#b83b2a]" />
            <span>OpenWrt nftables Ruleset</span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#dcd4c3] dark:border-[#243040] text-stone-500 dark:text-slate-400">
                <th className="py-2 px-3 font-medium">Rule</th>
                <th className="py-2 px-3 font-medium">Source</th>
                <th className="py-2 px-3 font-medium">Destination</th>
                <th className="py-2 px-3 font-medium">Action</th>
                <th className="py-2 px-3 font-medium text-right">Hits (24h)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
              {FIREWALL_RULES.map((fw) => (
                <tr key={fw.id}>
                  <td className="py-2.5 px-3 font-medium">{fw.name}</td>
                  <td className="py-2.5 px-3 font-mono-tabular">{fw.source}</td>
                  <td className="py-2.5 px-3 font-mono-tabular">{fw.destination}</td>
                  <td className="py-2.5 px-3 font-mono-tabular font-semibold">{fw.action}</td>
                  <td className="py-2.5 px-3 text-right font-mono-tabular">{fw.hits24h.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
