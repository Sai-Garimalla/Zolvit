"use client";

import { useState } from "react";
import {
  ArchiveRestore,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Copy,
  GitBranch,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  RECORD_STATUSES,
  type RecordItem,
  type RecordStatus,
  type UserRole,
} from "@/lib/types";
import {
  formatDateTime,
  getAvatarTone,
  getInitials,
  StatusBadge,
  TypeBadge,
} from "./RecordBadges";

interface RecordDrawerProps {
  record: RecordItem | null;
  directReports: RecordItem[];
  userRole: UserRole;
  onClose: () => void;
  onInspectOther: (record: RecordItem) => void;
  onEdit: (record: RecordItem) => void;
  onStatusChange: (id: number, status: RecordStatus) => Promise<boolean>;
  onDelete: (id: number, permanent?: boolean) => Promise<boolean>;
  onRestore: (id: number) => Promise<boolean>;
}

export default function RecordDrawer({
  record,
  directReports,
  userRole,
  onClose,
  onInspectOther,
  onEdit,
  onStatusChange,
  onDelete,
  onRestore,
}: RecordDrawerProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState<RecordStatus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  if (!record) return null;

  const canWrite = userRole === "admin" || userRole === "manager";
  const canAdmin = userRole === "admin";
  const isArchived = Boolean(record.deleted_at);

  const skillList = (record.skills ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  async function handleCopyEmail() {
    if (!record) return;
    try {
      await navigator.clipboard.writeText(record.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard may be blocked in non-HTTPS contexts
    }
  }

  async function handleQuickStatus(nextStatus: RecordStatus) {
    if (!record || !canWrite || isArchived || record.status === nextStatus || updatingStatus) {
      return;
    }
    setUpdatingStatus(nextStatus);
    await onStatusChange(record.id, nextStatus);
    setUpdatingStatus(null);
  }

  async function handleDeleteConfirm() {
    if (!record || !canWrite || isDeleting) return;
    setIsDeleting(true);
    const ok = await onDelete(record.id, isArchived && canAdmin);
    setIsDeleting(false);
    if (ok) {
      setConfirmDelete(false);
      onClose();
    }
  }

  async function handleRestoreClick() {
    if (!record || !canWrite || isRestoring) return;
    setIsRestoring(true);
    const ok = await onRestore(record.id);
    setIsRestoring(false);
    if (ok) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <div className="flex items-center gap-2 font-mono text-xs text-inkSecondary">
            <span>{record.employee_code || `#${record.id}`}</span>
            {isArchived && (
              <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-rose-400">
                ARCHIVED
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-inkMuted transition hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border font-display text-lg font-bold ${getAvatarTone(
                record.full_name
              )}`}
            >
              {getInitials(record.full_name)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-xl font-bold text-ink">
                {record.full_name}
              </h3>
              <p className="text-sm text-inkSecondary">{record.role}</p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <StatusBadge status={record.status} />
                <TypeBadge type={record.record_type} />
              </div>
            </div>
          </div>

          {canWrite && !isArchived && (
            <div className="elevated-card p-4">
              <p className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-inkSecondary">
                Quick Status Switch
              </p>
              <div className="grid grid-cols-2 gap-2">
                {RECORD_STATUSES.map((status) => {
                  const isActive = record.status === status;
                  const isBusy = updatingStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      disabled={Boolean(updatingStatus)}
                      onClick={() => void handleQuickStatus(status)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        isActive
                          ? "border-teal-500/50 bg-teal-500/15 text-teal-300"
                          : "border-[var(--border-subtle)] bg-canvas/50 text-inkSecondary hover:border-teal-500/30 hover:text-ink"
                      }`}
                    >
                      {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Profile Attributes */}
          <div className="space-y-2.5">
            <div className="elevated-card flex items-center justify-between gap-2 p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-teal-400" />
                <div className="min-w-0">
                  <p className="text-[11px] text-inkMuted">Email</p>
                  <p className="truncate text-sm text-ink">{record.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs text-inkSecondary transition hover:text-ink"
              >
                {copiedEmail ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <Check className="h-3 w-3" /> Copied
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Copy className="h-3 w-3" /> Copy
                  </span>
                )}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="elevated-card flex items-center gap-2.5 p-3">
                <Building2 className="h-4 w-4 shrink-0 text-amber-400" />
                <div className="min-w-0">
                  <p className="text-[11px] text-inkMuted">Department</p>
                  <p className="truncate text-xs font-medium text-ink">
                    {record.department}
                  </p>
                </div>
              </div>
              <div className="elevated-card flex items-center gap-2.5 p-3">
                <Briefcase className="h-4 w-4 shrink-0 text-sky-400" />
                <div className="min-w-0">
                  <p className="text-[11px] text-inkMuted">Start Date</p>
                  <p className="truncate font-mono text-xs font-medium text-ink">
                    {record.start_date || "Not set"}
                  </p>
                </div>
              </div>
            </div>

            <div className="elevated-card flex items-center gap-3 p-3.5">
              <GitBranch className="h-4 w-4 shrink-0 text-teal-400" />
              <div>
                <p className="text-[11px] text-inkMuted">Reports To</p>
                <p className="text-sm text-ink">
                  {record.manager_name || "Top-Level Lead (No Manager)"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="elevated-card flex items-center gap-2.5 p-3">
                <Phone className="h-4 w-4 shrink-0 text-emerald-400" />
                <div className="min-w-0">
                  <p className="text-[11px] text-inkMuted">Phone</p>
                  <p className="truncate text-xs text-ink">
                    {record.phone || "Not set"}
                  </p>
                </div>
              </div>
              <div className="elevated-card flex items-center gap-2.5 p-3">
                <MapPin className="h-4 w-4 shrink-0 text-rose-400" />
                <div className="min-w-0">
                  <p className="text-[11px] text-inkMuted">Location</p>
                  <p className="truncate text-xs text-ink">
                    {record.location || "Remote"}
                  </p>
                </div>
              </div>
            </div>

            {skillList.length > 0 && (
              <div className="elevated-card p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] text-inkMuted">
                  <Sparkles className="h-3 w-3 text-amber-400" />
                  Skills &amp; Capabilities
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {skillList.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-teal-500/25 bg-teal-500/10 px-2 py-0.5 font-mono text-[11px] text-teal-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {directReports.length > 0 && (
              <div className="elevated-card p-3.5">
                <p className="mb-2 text-[11px] text-inkMuted">
                  Direct Reports ({directReports.length})
                </p>
                <div className="space-y-1.5">
                  {directReports.map((rep) => (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => onInspectOther(rep)}
                      className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-canvas/50 px-2.5 py-1.5 text-left text-xs transition hover:border-teal-500/40"
                    >
                      <span className="font-medium text-ink">
                        {rep.full_name}
                      </span>
                      <span className="text-[11px] text-inkSecondary">
                        {rep.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="elevated-card p-3.5">
              <p className="mb-1 text-[11px] text-inkMuted">Notes</p>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-inkSecondary">
                {record.notes || "No notes added for this record."}
              </p>
            </div>

            <div className="flex items-center justify-between px-1 font-mono text-[11px] text-inkMuted">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Created {formatDateTime(record.created_at)}
              </span>
              <span>Updated {formatDateTime(record.updated_at)}</span>
            </div>
          </div>
        </div>

        {canWrite && (
          <div className="border-t border-[var(--border-subtle)] p-5">
            {confirmDelete ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5">
                <span className="text-xs font-semibold text-rose-300">
                  {isArchived ? "Permanently purge?" : "Move to Archive?"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isDeleting}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteConfirm()}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60"
                  >
                    {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Confirm
                  </button>
                </div>
              </div>
            ) : isArchived ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleRestoreClick()}
                  disabled={isRestoring}
                  className="btn-primary flex-1"
                >
                  {isRestoring ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ArchiveRestore className="h-4 w-4" />
                  )}
                  Restore Record
                </button>
                {canAdmin && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                    Purge
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onEdit(record)}
                  className="btn-primary flex-1"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                  Archive
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
