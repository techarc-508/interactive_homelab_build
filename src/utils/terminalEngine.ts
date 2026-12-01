import type { DockerContainer, NetworkDevice, ProxmoxWorkload, StoragePool } from '../types/kaminari';

export interface TerminalContextState {
  workloads: ProxmoxWorkload[];
  containers: DockerContainer[];
  storagePools: StoragePool[];
  devices: NetworkDevice[];
  targetHost: string;
}

export const TERMINAL_COMMANDS = [
  'help',
  'pveversion',
  'qm list',
  'pct list',
  'docker ps',
  'docker stats',
  'ip addr',
  'ip neigh',
  'df -h',
  'free -h',
  'uptime',
  'uname -a',
  'whoami',
  'systemctl status pve-cluster',
  'ping -c 3 192.168.0.1',
  'cat /etc/pve/storage.cfg',
  'ls -la',
  'date',
  'clear',
];

export function getAutocompleteSuggestion(partial: string): string | null {
  const trimmed = partial.trimStart();
  if (!trimmed) return null;
  const match = TERMINAL_COMMANDS.find((cmd) => cmd.startsWith(trimmed) && cmd !== trimmed);
  return match ?? null;
}

export function executeTerminalCommand(
  rawInput: string,
  ctx: TerminalContextState
): { output: string[]; clear?: boolean } {
  const cmd = rawInput.trim();
  if (!cmd) return { output: [] };

  const parts = cmd.split(/\s+/);
  const base = parts[0].toLowerCase();

  if (base === 'clear') {
    return { output: [], clear: true };
  }

  if (base === 'help') {
    return {
      output: [
        'KAMINARI SANCTUARY SHELL — Simulated Session (Bind SSH/WS backend in Control)',
        'Available commands:',
        '  pveversion            Display Proxmox VE release info',
        '  qm list               List QEMU virtual machines on kaminari-fuji',
        '  pct list              List LXC containers on kaminari-fuji',
        '  docker ps             List running and stopped Docker containers',
        '  docker stats          Show live container CPU/Memory snapshot',
        '  df -h                 Display ZFS & NVMe storage pool utilization',
        '  free -h               Show host memory and swap summary',
        '  ip addr / ip neigh    Inspect local bridge & ARP neighbor table',
        '  ping -c 3 <host>      Probe latency to OpenWrt or LAN device',
        '  systemctl status ...  Inspect core daemon state',
        '  uptime | uname -a | whoami | ls -la | date | clear',
      ],
    };
  }

  if (base === 'whoami') {
    return { output: ['root'] };
  }

  if (base === 'date') {
    return { output: [new Date().toUTCString()] };
  }

  if (base === 'uname') {
    return {
      output: [
        'Linux kaminari-fuji 6.8.12-4-pve #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux',
      ],
    };
  }

  if (base === 'uptime') {
    return {
      output: [
        ' 14:22:08 up 47 days,  6:14,  2 users,  load average: 1.18, 1.09, 0.94',
      ],
    };
  }

  if (base === 'pveversion') {
    return {
      output: ['pve-manager/8.2.7/6b1a4e91 (running kernel: 6.8.12-4-pve)'],
    };
  }

  if (cmd === 'qm list') {
    const qemus = ctx.workloads.filter((w) => w.type === 'qemu');
    const header = '      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID';
    const rows = qemus.map((vm) => {
      const id = String(vm.vmid).padStart(10, ' ');
      const name = vm.name.padEnd(20, ' ').slice(0, 20);
      const status = vm.status.padEnd(10, ' ');
      const mem = String(Math.round(vm.ramTotalGb * 1024)).padStart(10, ' ');
      const disk = vm.diskGb.toFixed(2).padStart(14, ' ');
      const pid = vm.status === 'running' ? String(14000 + vm.vmid) : '0';
      return `${id} ${name} ${status} ${mem} ${disk} ${pid}`;
    });
    return { output: [header, ...rows] };
  }

  if (cmd === 'pct list') {
    const lxcs = ctx.workloads.filter((w) => w.type === 'lxc');
    const header = 'VMID       Status     Lock         Name';
    const rows = lxcs.map((ct) => {
      const id = String(ct.vmid).padEnd(10, ' ');
      const status = ct.status.padEnd(10, ' ');
      return `${id} ${status}              ${ct.name}`;
    });
    return { output: [header, ...rows] };
  }

  if (cmd === 'docker ps' || cmd === 'docker ps -a') {
    const header = 'CONTAINER ID   IMAGE                          STATUS              NAMES';
    const rows = ctx.containers.slice(0, 12).map((c) => {
      const id = c.id.slice(0, 12).padEnd(14, ' ');
      const img = c.image.padEnd(30, ' ').slice(0, 30);
      const st = (c.status === 'running' ? `Up ${c.uptime}` : 'Exited (0)').padEnd(19, ' ');
      return `${id} ${img} ${st} ${c.name}`;
    });
    return { output: [header, ...rows] };
  }

  if (cmd === 'docker stats') {
    const header = 'NAME                  CPU %     MEM USAGE / LIMIT     NET I/O';
    const rows = ctx.containers
      .filter((c) => c.status === 'running')
      .slice(0, 8)
      .map((c) => {
        const name = c.name.padEnd(21, ' ').slice(0, 21);
        const cpu = `${c.cpuPercent.toFixed(1)}%`.padEnd(9, ' ');
        const mem = `${c.ramMb}MiB / ${c.ramLimitMb}MiB`.padEnd(21, ' ');
        return `${name} ${cpu} ${mem} 1.4MB / 820kB`;
      });
    return { output: [header, ...rows] };
  }

  if (cmd === 'df -h') {
    const header = 'Filesystem            Size  Used Avail Use% Mounted on';
    const rows = ctx.storagePools.map((p) => {
      const fs = p.name.padEnd(21, ' ').slice(0, 21);
      const size = `${p.totalTb.toFixed(1)}T`.padStart(4, ' ');
      const used = `${p.usedTb.toFixed(1)}T`.padStart(5, ' ');
      const avail = `${(p.totalTb - p.usedTb).toFixed(1)}T`.padStart(5, ' ');
      const pct = `${Math.round((p.usedTb / p.totalTb) * 100)}%`.padStart(4, ' ');
      return `${fs} ${size} ${used} ${avail} ${pct} ${p.mountPath}`;
    });
    return { output: [header, ...rows] };
  }

  if (cmd === 'free -h') {
    return {
      output: [
        '               total        used        free      shared  buff/cache   available',
        'Mem:           125Gi        74Gi        18Gi       2.1Gi        33Gi        49Gi',
        'Swap:           16Gi       1.2Gi        14Gi',
      ],
    };
  }

  if (cmd === 'ip addr' || cmd === 'ip a') {
    return {
      output: [
        '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN',
        '    inet 127.0.0.1/8 scope host lo',
        '2: enp6s0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 master vmbr0 state UP',
        '3: vmbr0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP',
        '    inet 192.168.0.113/24 scope global vmbr0',
        '    inet6 fe80::2e0:4cff:fe68:113/64 scope link',
      ],
    };
  }

  if (cmd === 'ip neigh') {
    return {
      output: ctx.devices.slice(0, 10).map(
        (d) => `${d.ip.padEnd(15, ' ')} dev vmbr0 lladdr ${d.mac} ${d.status === 'online' ? 'REACHABLE' : 'STALE'} # ${d.hostname}`
      ),
    };
  }

  if (base === 'ping') {
    const target = parts[parts.length - 1] || '192.168.0.1';
    const found = ctx.devices.find((d) => d.ip === target || d.hostname === target);
    const lat = found ? found.latencyMs : 1.4;
    return {
      output: [
        `PING ${target} (${target}) 56(84) bytes of data.`,
        `64 bytes from ${target}: icmp_seq=1 ttl=64 time=${lat.toFixed(2)} ms`,
        `64 bytes from ${target}: icmp_seq=2 ttl=64 time=${(lat + 0.12).toFixed(2)} ms`,
        `64 bytes from ${target}: icmp_seq=3 ttl=64 time=${(lat - 0.05).toFixed(2)} ms`,
        `--- ${target} ping statistics ---`,
        '3 packets transmitted, 3 received, 0% packet loss, time 2003ms',
      ],
    };
  }

  if (cmd.startsWith('systemctl status')) {
    const svc = parts[2] || 'pve-cluster';
    return {
      output: [
        `● ${svc}.service - Kaminari Sanctuary Node Service`,
        '     Loaded: loaded (/lib/systemd/system/' + svc + '.service; enabled)',
        '     Active: active (running) since Mon 2026-10-14 04:12:09 JST; 47 days ago',
        '   Main PID: 1842 (pmxcfs)',
        '      Tasks: 14 (limit: 154328)',
        '     Memory: 142.8M',
      ],
    };
  }

  if (cmd.startsWith('ls')) {
    return {
      output: [
        'drwxr-xr-x  6 root root 4096 Nov 30 09:14 .',
        'drwxr-xr-x 18 root root 4096 Oct 14 04:10 ..',
        '-rw-r--r--  1 root root 1824 Nov 29 22:40 docker-compose.yml',
        'drwxr-xr-x  3 root root 4096 Nov 28 19:12 kaminari-scripts',
        '-rw-------  1 root root  612 Oct 14 04:15 proxmox-token.enc',
        'drwxr-xr-x  4 root root 4096 Nov 30 03:00 zfs-snapshots',
      ],
    };
  }

  if (cmd.startsWith('cat /etc/pve/storage.cfg')) {
    return {
      output: [
        'dir: local',
        '    path /var/lib/vz',
        '    content iso,vztmpl,backup',
        '',
        'zfspool: zfs-sanctuary',
        '    pool rpool/sanctuary',
        '    content rootdir,images',
        '    sparse 1',
      ],
    };
  }

  return {
    output: [`zsh: command not found: ${parts[0]}. Type "help" for simulated commands.`],
  };
}
