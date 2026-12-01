import React from 'react';
import type { ActionPrivilege, HealthStatus } from '../types/kaminari';

export function KaminariCrest({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="10.2" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.45" />
      <path
        d="M17.5 6.5L10.5 16.5H16L14.5 25.5L21.5 15.5H16L17.5 6.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const STATUS_META: Record<HealthStatus, { label: string; colorClass: string; sealChar: string }> = {
  nominal: {
    label: 'Nominal',
    colorClass: 'text-[#3d5a45] dark:text-[#75b085] border-[#3d5a45]/35 dark:border-[#75b085]/35',
    sealChar: '正',
  },
  degraded: {
    label: 'Degraded',
    colorClass: 'text-[#9e6b1d] dark:text-[#e3b256] border-[#b48a3e]/45',
    sealChar: '警',
  },
  offline: {
    label: 'Offline',
    colorClass: 'text-[#b83b2a] dark:text-[#e06a58] border-[#b83b2a]/45',
    sealChar: '止',
  },
  maintenance: {
    label: 'Maintenance',
    colorClass: 'text-stone-600 dark:text-slate-400 border-stone-400/45 dark:border-slate-600/50',
    sealChar: '整',
  },
};

export function StatusSeal({
  status,
  compact = false,
}: {
  status: HealthStatus;
  compact?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}>
      <span
        aria-hidden="true"
        className={`inline-flex items-center justify-center w-4 h-4 text-[10px] font-semibold border rounded-[3px] ${meta.colorClass}`}
      >
        {meta.sealChar}
      </span>
      {!compact && <span>{meta.label}</span>}
    </span>
  );
}

export function PrivilegeLabel({ privilege }: { privilege: ActionPrivilege }) {
  const styles: Record<ActionPrivilege, string> = {
    read: 'text-stone-600 dark:text-slate-400',
    admin: 'text-[#3d5a45] dark:text-[#75b085]',
    destructive: 'text-[#b83b2a] dark:text-[#e06a58]',
    privileged: 'text-[#9e6b1d] dark:text-[#e3b256]',
  };
  const labels: Record<ActionPrivilege, string> = {
    read: 'Read-Only',
    admin: 'Admin Action',
    destructive: 'Destructive',
    privileged: 'Privileged',
  };
  return (
    <span className={`text-xs font-medium tracking-tight whitespace-nowrap ${styles[privilege]}`}>
      {labels[privilege]}
    </span>
  );
}
