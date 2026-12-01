export type WorkspaceId =
  | 'world'
  | 'infrastructure'
  | 'network'
  | 'terminal'
  | 'analytics'
  | 'services'
  | 'automation'
  | 'control';

export type TimePhase = 'morning' | 'day' | 'sunset' | 'bluehour' | 'night';

export type TimeMode = 'auto' | 'manual';

export type StructureId =
  | 'fortress'
  | 'servers'
  | 'tower'
  | 'gateway'
  | 'chamber'
  | 'archive'
  | 'district'
  | 'shrine';

export type HealthStatus = 'nominal' | 'degraded' | 'offline' | 'maintenance';

export type ActionPrivilege = 'read' | 'admin' | 'destructive' | 'privileged';

export interface SanctuaryStructure {
  id: StructureId;
  name: string;
  japaneseTitle: string;
  role: string;
  workspace: WorkspaceId;
  workspaceTab?: string;
  description: string;
  status: HealthStatus;
  summaryMetric: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
  lookAtOffset: [number, number, number];
}

export interface ProxmoxWorkload {
  id: string;
  vmid: number;
  name: string;
  type: 'qemu' | 'lxc';
  status: 'running' | 'stopped' | 'paused';
  cpuUsage: number;
  cores: number;
  ramUsedGb: number;
  ramTotalGb: number;
  diskGb: number;
  ip: string;
  uptime: string;
  node: string;
  tags: string[];
  os: string;
}

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  stack: string;
  status: 'running' | 'exited' | 'restarting';
  health: HealthStatus;
  cpuPercent: number;
  ramMb: number;
  ramLimitMb: number;
  ports: string[];
  network: string;
  uptime: string;
  recentLogs: string[];
}

export interface StoragePool {
  id: string;
  name: string;
  type: 'NVMe LVM' | 'ZFS Mirror' | 'PBS Backup' | 'NFS Archive';
  usedTb: number;
  totalTb: number;
  tempC: number;
  health: HealthStatus;
  mountPath: string;
}

export interface InfraTask {
  id: string;
  timestamp: string;
  target: string;
  action: string;
  user: string;
  status: 'completed' | 'running' | 'warning';
  duration: string;
}

export type SubnetZoneId = 'router' | 'personal' | 'office' | 'iot' | 'infra';

export interface NetworkDevice {
  id: string;
  hostname: string;
  ip: string;
  mac: string;
  zone: SubnetZoneId;
  vendor: string;
  status: 'online' | 'idle' | 'offline';
  rxMbps: number;
  txMbps: number;
  latencyMs: number;
  vlan: string;
  leaseType: 'Static' | 'DHCP';
  lastSeen: string;
}

export interface DnsRuleSummary {
  domain: string;
  queries24h: number;
  status: 'allowed' | 'blocked' | 'local';
  upstream: string;
}

export interface FirewallRule {
  id: string;
  name: string;
  source: string;
  destination: string;
  port: string;
  action: 'ACCEPT' | 'DROP' | 'REJECT';
  hits24h: number;
}

export interface HomelabService {
  id: string;
  name: string;
  category: 'Infrastructure' | 'Media' | 'Productivity' | 'Security' | 'Automation' | 'Storage';
  description: string;
  url: string;
  hostIp: string;
  port: number;
  status: HealthStatus;
  responseMs: number;
  uptimePercent: number;
  pinned: boolean;
  recent: boolean;
  iconKey: string;
  runtime: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerType: 'Event' | 'Schedule' | 'Threshold';
  triggerDetail: string;
  actionDetail: string;
  privilege: ActionPrivilege;
  enabled: boolean;
  lastRun: string;
  lastOutcome: 'Success' | 'Skipped' | 'Alert Sent';
  runCount: number;
}

export interface AutomationLogEntry {
  id: string;
  timestamp: string;
  ruleName: string;
  result: string;
  status: 'nominal' | 'degraded';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  privilege: ActionPrivilege;
  outcome: 'Approved' | 'Blocked' | 'Completed';
}

export interface RbacUser {
  id: string;
  name: string;
  email: string;
  role: 'Clan Admin' | 'Infrastructure Operator' | 'Read-Only Observer';
  authProvider: 'Authentik OIDC';
  lastActive: string;
  mfaEnabled: boolean;
}

export interface EnvironmentSettings {
  timeMode: TimeMode;
  manualPhase: TimePhase;
  customHour: number; // 0 - 24
  environmentIntensity: number; // 0.3 - 1.2
  motionIntensity: number; // 0 - 1.0
  reducedMotion: boolean;
  lowPerformanceMode: boolean;
  showWeatherWidget: boolean;
  showMetricsWidget: boolean;
  showFavoritesWidget: boolean;
  showActivityWidget: boolean;
}

export interface TerminalTab {
  id: string;
  title: string;
  target: string;
  prompt: string;
  cwd: string;
  lines: Array<{ id: string; type: 'input' | 'output' | 'system'; text: string }>;
  history: string[];
}
