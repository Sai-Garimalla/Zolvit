"use client";

import {
  Activity,
  ArrowUpRight,
  Building2,
  Clock,
  Layers,
  Plus,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import type { ActivityLogItem, RecordStats } from "@/lib/types";
import { formatDateTime } from "./RecordBadges";

interface OverviewPanelProps {
  stats: RecordStats;
  recentLogs: ActivityLogItem[];
  canWrite?: boolean;
  onFilterDepartment: (dept: string) => void;
  onFilterStatus: (status: string) => void;
  onOpenDirectory: () => void;
  onOpenActivity: () => void;
  onOpenCreateModal: () => void;
}

const BAR_COLORS = [
  "bg-teal-400",
  "bg-amber-400",
  "bg-emerald-400",
  "bg-sky-400",
  "bg-rose-400",
];

export default function OverviewPanel({
  stats,
  recentLogs,
  canWrite = true,
  onFilterDepartment,
  onFilterStatus,
  onOpenDirectory,
  onOpenActivity,
  onOpenCreateModal,
}: OverviewPanelProps) {
  const activeRate =
    stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0;
  const maxDeptCount = Math.max(
    1,
    ...stats.byDepartment.map((item) => item.count)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Workspace Overview
          </h2>
          <p className="text-sm text-inkSecondary">
            Live organizational metrics, department capacity, and recent MySQL
            activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDirectory}
            className="btn-secondary"
          >
            Browse Directory
            <ArrowUpRight className="h-4 w-4" />
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="btn-primary"
            >
              <Plus className="h-4 w-4" />
              Add Person
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-inkSecondary">
              Total People
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/25 bg-teal-500/10 text-teal-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.total}
          </p>
          <p className="mt-1 font-mono text-xs text-inkSecondary">
            +{stats.recentCount} added in 30d
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-inkSecondary">
              Active Members
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.active}
          </p>
          <p className="mt-1 font-mono text-xs text-emerald-400">
            {activeRate}% active ratio
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-inkSecondary">
              Departments
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.departmentsCount}
          </p>
          <p className="mt-1 font-mono text-xs text-inkSecondary">
            Active org units
          </p>
        </div>

        <div className="surface-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-inkSecondary">
              Onboarding &amp; Leave
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-400">
              <Sparkles className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-ink">
            {stats.onboarding + stats.onLeave}
          </p>
          <p className="mt-1 font-mono text-xs text-inkSecondary">
            {stats.onboarding} onboarding · {stats.onLeave} leave
          </p>
        </div>
      </section>

      {/* Breakdown & Activity Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Department Distribution */}
        <section className="surface-card p-6 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Department Distribution
              </h3>
              <p className="text-xs text-inkSecondary">
                Click any department bar to open filtered records
              </p>
            </div>
            <Layers className="h-4 w-4 text-teal-400" />
          </div>

          {stats.byDepartment.length === 0 ? (
            <p className="py-10 text-center text-sm text-inkSecondary">
              No department data yet.
            </p>
          ) : (
            <div className="space-y-3.5">
              {stats.byDepartment.slice(0, 7).map((item, idx) => {
                const widthPct = Math.max(
                  8,
                  Math.round((item.count / maxDeptCount) * 100)
                );
                const sharePct =
                  stats.total > 0
                    ? Math.round((item.count / stats.total) * 100)
                    : 0;
                const barColor = BAR_COLORS[idx % BAR_COLORS.length];

                return (
                  <button
                    key={item.department}
                    type="button"
                    onClick={() => onFilterDepartment(item.department)}
                    className="group block w-full text-left"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink transition group-hover:text-teal-400">
                        {item.department}
                      </span>
                      <span className="font-mono text-inkSecondary">
                        {item.count} ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-mutedSurface">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Status & Category Split */}
        <section className="surface-card flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              Status &amp; Category Mix
            </h3>
            <p className="text-xs text-inkSecondary">
              Click a status tile to inspect matching people
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {stats.byStatus.map((item) => (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => onFilterStatus(item.status)}
                  className="elevated-card p-3.5 text-left transition hover:border-teal-500/40"
                >
                  <p className="text-xs font-medium text-inkSecondary">
                    {item.status}
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-ink">
                    {item.count}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-inkSecondary">
              By Record Type
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
              {stats.byType.map((item) => (
                <div
                  key={item.record_type}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-canvas/60 px-3 py-2 text-xs"
                >
                  <span className="text-inkSecondary">{item.record_type}</span>
                  <span className="font-mono font-bold text-ink">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="surface-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-teal-400" />
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Recent Audit Activity
              </h3>
              <p className="text-xs text-inkSecondary">
                Latest mutations synced to MySQL `activity_logs`
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenActivity}
            className="text-xs font-semibold text-teal-400 transition hover:underline"
          >
            View full timeline
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <p className="py-6 text-center text-sm text-inkSecondary">
            No recent activity logged yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentLogs.slice(0, 5).map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-md border border-[var(--border-strong)] bg-elevated px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-teal-400">
                    {log.action}
                  </span>
                  <span className="text-sm text-ink">{log.summary}</span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-inkSecondary">
                  <span>@{log.actor}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(log.created_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
