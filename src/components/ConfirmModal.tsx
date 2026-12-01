import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ActionPrivilege } from '../types/kaminari';
import { PrivilegeLabel } from './KaminariCrest';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  target: string;
  description: string;
  privilege: ActionPrivilege;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  target,
  description,
  privilege,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[#dcd4c3] dark:border-[#2a384c] bg-[#fbf8f1] dark:bg-[#111824] p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg border border-[#b83b2a]/35 bg-[#b83b2a]/10 flex items-center justify-center text-[#b83b2a] dark:text-[#e06a58] shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="confirm-modal-title"
                className="font-display text-xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]"
              >
                {title}
              </h2>
              <PrivilegeLabel privilege={privilege} />
            </div>
            <p className="mt-1 font-mono-tabular text-xs text-stone-600 dark:text-slate-400">
              Target: {target}
            </p>
            <p className="mt-2.5 text-sm text-stone-700 dark:text-slate-300 leading-relaxed">
              {description}
            </p>
            <p className="mt-2 text-xs text-stone-500 dark:text-slate-400">
              Prototype safeguard: executes against simulated state and logs an audit entry.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-[#dcd4c3] dark:border-[#2a384c] text-xs font-medium text-stone-700 dark:text-slate-300 hover:bg-stone-200/60 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-[#b83b2a] hover:bg-[#9f3122] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
