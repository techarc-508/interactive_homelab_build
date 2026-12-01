import type { HomelabService, NetworkDevice, SubnetZoneId } from '../types/kaminari';

export function filterServices(
  services: HomelabService[],
  query: string,
  category: string,
  pinnedOnly: boolean
): HomelabService[] {
  const q = query.trim().toLowerCase();
  return services.filter((svc) => {
    if (pinnedOnly && !svc.pinned) return false;
    if (category !== 'All' && svc.category !== category) return false;
    if (!q) return true;
    return (
      svc.name.toLowerCase().includes(q) ||
      svc.description.toLowerCase().includes(q) ||
      svc.hostIp.includes(q) ||
      svc.category.toLowerCase().includes(q)
    );
  });
}

export function filterNetworkDevices(
  devices: NetworkDevice[],
  query: string,
  zone: SubnetZoneId | 'all'
): NetworkDevice[] {
  const q = query.trim().toLowerCase();
  return devices.filter((dev) => {
    if (zone !== 'all' && dev.zone !== zone) return false;
    if (!q) return true;
    return (
      dev.hostname.toLowerCase().includes(q) ||
      dev.ip.includes(q) ||
      dev.mac.toLowerCase().includes(q) ||
      dev.vendor.toLowerCase().includes(q)
    );
  });
}

export function getSubnetZoneLabel(zone: SubnetZoneId): string {
  switch (zone) {
    case 'router':
      return 'OpenWrt Gateway · 192.168.0.1';
    case 'personal':
      return 'Personal & Family · .10–.49';
    case 'office':
      return 'Office Workstations · .50–.59';
    case 'iot':
      return 'Smart Home & Guest · .60–.99';
    case 'infra':
      return 'Proxmox & LXC · .100–.199';
  }
}

export interface TimeSeriesPoint {
  label: string;
  primary: number;
  secondary: number;
}

export function generateDeterministicSeries(
  range: 'live' | '24h' | '7d' | '30d',
  basePrimary: number,
  baseSecondary: number,
  amplitude: number,
  seed = 1
): TimeSeriesPoint[] {
  const count = range === 'live' ? 20 : range === '24h' ? 24 : range === '7d' ? 14 : 30;
  const points: TimeSeriesPoint[] = [];

  for (let i = 0; i < count; i++) {
    const wave1 = Math.sin((i + seed * 3) * 0.62) * amplitude * 0.6;
    const wave2 = Math.cos((i + seed * 5) * 0.37) * amplitude * 0.4;
    const primary = Math.max(1, Number((basePrimary + wave1 + wave2).toFixed(1)));
    const secondary = Math.max(0.5, Number((baseSecondary + wave2 * 0.8 - wave1 * 0.3).toFixed(1)));

    let label = '';
    if (range === 'live') {
      label = `-${(count - 1 - i) * 3}s`;
    } else if (range === '24h') {
      label = `${String(i).padStart(2, '0')}:00`;
    } else if (range === '7d') {
      label = `D${Math.floor(i / 2) + 1} ${i % 2 === 0 ? 'AM' : 'PM'}`;
    } else {
      label = `Nov ${i + 1}`;
    }

    points.push({ label, primary, secondary });
  }

  return points;
}
