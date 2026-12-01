import React from 'react';
import { ArrowRight, Play } from 'lucide-react';
import type { AutomationLogEntry, AutomationRule } from '../types/kaminari';
import { PrivilegeLabel, StatusSeal } from './KaminariCrest';

interface AutomationWorkspaceProps {
  rules: AutomationRule[];
  logs: AutomationLogEntry[];
  onToggleRule: (id: string) => void;
  onRunRule: (id: string) => void;
}

export function AutomationWorkspace({
  rules,
  logs,
  onToggleRule,
  onRunRule,
}: AutomationWorkspaceProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#dcd4c3] dark:border-[#243040]">
        <div>
          <p className="text-xs font-medium text-stone-500 dark:text-slate-400">
            稲荷社 · Inari Automation Shrine · Scheduled & Event Orchestration (Simulated)
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
            Sanctuary Automation Workflows
          </h1>
        </div>
        <div className="font-mono-tabular text-xs text-stone-500 dark:text-slate-400">
          {rules.filter((r) => r.enabled).length} of {rules.length} workflows enabled
        </div>
      </div>

      {/* Workflow Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-slate-400">
                  <span>{rule.triggerType} Trigger</span>
                  <span aria-hidden="true">·</span>
                  <PrivilegeLabel privilege={rule.privilege} />
                </div>
                <h2 className="mt-0.5 text-base font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
                  {rule.name}
                </h2>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                aria-label={`Toggle ${rule.name}`}
                onClick={() => onToggleRule(rule.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  rule.enabled
                    ? 'bg-[#3d5a45] text-white'
                    : 'bg-stone-300 dark:bg-slate-700 text-stone-700 dark:text-slate-300'
                }`}
              >
                {rule.enabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Visual Trigger -> Action Flow */}
            <div className="rounded-lg border border-[#dcd4c3]/80 dark:border-[#243040] bg-[#fbf8f1] dark:bg-[#101722] p-3 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
              <div className="flex-1 text-stone-700 dark:text-slate-300">{rule.triggerDetail}</div>
              <ArrowRight className="w-4 h-4 text-[#b48a3e] shrink-0 hidden sm:block" />
              <div className="flex-1 font-medium text-[#1e2220] dark:text-[#ebe7dc]">{rule.actionDetail}</div>
            </div>

            <div className="flex items-center justify-between pt-1 text-xs">
              <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-slate-400">
                Last run: {rule.lastRun} · {rule.lastOutcome} · {rule.runCount} runs
              </div>
              <button
                type="button"
                onClick={() => onRunRule(rule.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#dcd4c3] dark:border-[#2a384c] hover:border-[#b48a3e] text-xs font-medium"
              >
                <Play className="w-3 h-3" />
                <span>Run Now</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Execution History Log */}
      <div className="rounded-xl border border-[#dcd4c3] dark:border-[#243040] bg-[#f5f1e8] dark:bg-[#161f2c] p-4 space-y-3">
        <h2 className="text-sm font-semibold text-[#1e2220] dark:text-[#ebe7dc]">
          Recent Execution Logs
        </h2>
        <div className="divide-y divide-[#dcd4c3]/60 dark:divide-[#243040]/60">
          {logs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular text-stone-500 dark:text-slate-400">{log.timestamp}</span>
                <span className="font-semibold text-[#1e2220] dark:text-[#ebe7dc]">{log.ruleName}</span>
                <span className="text-stone-600 dark:text-slate-300">{log.result}</span>
              </div>
              <StatusSeal status={log.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
