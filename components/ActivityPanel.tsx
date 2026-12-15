"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Filter,
  Loader2,
  RefreshCw,
  User,
} from "lucide-react";
import type { ActivityLogItem } from "@/lib/types";
import { formatDateTime } from "./RecordBadges";

const ACTION_OPTIONS = [
  { value: "", label: "All Events" },
  { value: "CREATE", label: "Created" },
  { value: "UPDATE", label: "Updated" },
  { value: "STATUS_UPDATE", label: "Status Changed" },
  { value: "DELETE", label: "Deleted" },
  { value: "BULK_STATUS", label: "Bulk Status" },
  { value: "BULK_DELETE", label: "Bulk Delete" },
  { value: "IMPORT_CSV", label: "CSV Import" },
  { value: "AUTH_LOGIN", label: "Sign In" },
];

function getActionBadgeClass(action: string): string {
  if (action.includes("DELETE")) {
    return "border-rose-500/30 bg-rose-500/10 text-rose-400";
  }
  if (action.includes("CREATE") || action.includes("IMPORT") || action === "SEED") {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
  }
  if (action.includes("UPDATE") || action.includes("STATUS")) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-400";
  }
  return "border-teal-500/30 bg-teal-500/10 text-teal-400";
}

export default function ActivityPanel({
  onUnauthorized,
}: {
  onUnauthorized: () => void;
}) {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ limit: "60" });
      if (actionFilter) qs.set("action", actionFilter);

      const res = await fetch(`/api/activity?${qs.toString()}`, {
        cache: "no-store",
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json()) as {
        logs?: ActivityLogItem[];
        error?: string;
      };

      if (!res.ok || !Array.isArray(data.logs)) {
        setError(data.error || "Failed to fetch activity timeline.");
        return;
      }

      setLogs(data.logs);
    } catch {
      setError("Network error while loading activity logs.");
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, onUnauthorized]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Audit Activity Timeline
          </h2>
          <p className="text-sm text-inkSecondary">
            Chronological log of all directory mutations, CSV imports, and auth
            events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-inkMuted" />
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              aria-label="Filter activity by event type"
              className="input-base py-2 pl-9 pr-8 text-xs"
            >
              {ACTION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => void loadLogs()}
            disabled={isLoading}
            className="btn-secondary py-2 text-xs"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      <section className="surface-card overflow-hidden">
        {error ? (
          <div className="p-6 text-sm text-rose-400">{error}</div>
        ) : isLoading && logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-inkSecondary">
            <Loader2 className="h-7 w-7 animate-spin text-teal-400" />
            <p className="text-sm">Loading MySQL audit timeline...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <Activity className="h-8 w-8 text-inkMuted" />
            <p className="text-sm font-semibold text-ink">
              No activity events matched
            </p>
            <p className="text-xs text-inkSecondary">
              Try clearing the event filter or performing a record update.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-elevated/50 sm:flex-row sm:items-center sm:px-6"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`mt-0.5 shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${getActionBadgeClass(
                      log.action
                    )}`}
                  >
                    {log.action}
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink">{log.summary}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-[11px] text-inkSecondary">
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3 text-teal-400" />
                        {log.actor}
                      </span>
                      {log.entity_id !== null && (
                        <span>
                          {log.entity_type} #{log.entity_id}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 font-mono text-xs text-inkSecondary">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatDateTime(log.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
