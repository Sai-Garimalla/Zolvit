"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Download,
  GitBranch,
  Plus,
  Search,
  Settings,
  Upload,
  Users,
  X,
} from "lucide-react";
import type { RecordItem, UserRole } from "@/lib/types";
import { getAvatarTone, getInitials, StatusBadge } from "./RecordBadges";

export type PaletteTab =
  | "overview"
  | "directory"
  | "orgchart"
  | "activity"
  | "settings";

interface CommandPaletteProps {
  isOpen: boolean;
  records: RecordItem[];
  userRole: UserRole;
  onClose: () => void;
  onNavigate: (tab: PaletteTab) => void;
  onInspectRecord: (record: RecordItem) => void;
  onOpenCreate: () => void;
  onOpenImportCsv: () => void;
  onExportCsv: () => void;
}

export default function CommandPalette({
  isOpen,
  records,
  userRole,
  onClose,
  onNavigate,
  onInspectRecord,
  onOpenCreate,
  onOpenImportCsv,
  onExportCsv,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const canWrite = userRole === "admin" || userRole === "manager";

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const matchedPeople = useMemo(() => {
    const q = query.trim().toLowerCase();
    const active = records.filter((r) => !r.deleted_at);
    if (!q) return active.slice(0, 5);
    return active
      .filter(
        (r) =>
          r.full_name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q) ||
          r.role.toLowerCase().includes(q) ||
          (r.employee_code ?? "").toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [records, query]);

  if (!isOpen) return null;

  const navActions: Array<{
    label: string;
    hint: string;
    icon: typeof BarChart3;
    run: () => void;
  }> = [
    {
      label: "Go to Overview",
      hint: "Analytics & KPIs",
      icon: BarChart3,
      run: () => onNavigate("overview"),
    },
    {
      label: "Go to Directory",
      hint: "Table, filters & bulk actions",
      icon: Users,
      run: () => onNavigate("directory"),
    },
    {
      label: "Go to Org Chart",
      hint: "Reporting hierarchy tree",
      icon: GitBranch,
      run: () => onNavigate("orgchart"),
    },
    {
      label: "Go to Activity Log",
      hint: "MySQL audit timeline",
      icon: Activity,
      run: () => onNavigate("activity"),
    },
    {
      label: "Go to Settings & RBAC",
      hint: "Security, access & DB health",
      icon: Settings,
      run: () => onNavigate("settings"),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="surface-card w-full max-w-xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-teal-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, departments, or jump to a section..."
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-inkMuted"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-inkMuted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-4">
          <div>
            <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-inkMuted">
              Quick Actions
            </p>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCreate();
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-elevated"
                >
                  <Plus className="h-4 w-4 text-teal-400" />
                  <span>Add New Person</span>
                </button>
              )}
              {canWrite && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenImportCsv();
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-elevated"
                >
                  <Upload className="h-4 w-4 text-amber-400" />
                  <span>Import CSV Batch</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExportCsv();
                }}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-elevated"
              >
                <Download className="h-4 w-4 text-emerald-400" />
                <span>Export Directory CSV</span>
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-inkMuted">
              Workspace Navigation
            </p>
            <div className="space-y-1">
              {navActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      onClose();
                      item.run();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition hover:bg-elevated"
                  >
                    <span className="flex items-center gap-2.5 font-medium text-ink">
                      <Icon className="h-4 w-4 text-teal-400" />
                      {item.label}
                    </span>
                    <span className="text-[11px] text-inkSecondary">
                      {item.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {matchedPeople.length > 0 && (
            <div>
              <p className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-inkMuted">
                People ({matchedPeople.length})
              </p>
              <div className="space-y-1">
                {matchedPeople.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onInspectRecord(person);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-elevated"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-7 w-7 items-center justify-center rounded-lg border font-display text-[10px] font-bold ${getAvatarTone(
                          person.full_name
                        )}`}
                      >
                        {getInitials(person.full_name)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-ink">
                          {person.full_name}
                        </p>
                        <p className="text-[11px] text-inkSecondary">
                          {person.role} · {person.department}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={person.status} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
