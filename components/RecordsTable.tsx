"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  GitBranch,
  LayoutGrid,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table2,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  RECORD_STATUSES,
  RECORD_TYPES,
  type PaginationMeta,
  type RecordItem,
  type RecordStats,
  type RecordStatus,
  type UserRole,
} from "@/lib/types";
import {
  formatShortDate,
  getAvatarTone,
  getInitials,
  StatusBadge,
  TypeBadge,
} from "./RecordBadges";

export type SortField =
  | "id"
  | "full_name"
  | "department"
  | "record_type"
  | "status"
  | "created_at";

export type DirectorySegment =
  | "all"
  | "onboarding"
  | "on_leave"
  | "no_manager"
  | "trash";

interface RecordsTableProps {
  records: RecordItem[];
  stats: RecordStats;
  pagination: PaginationMeta;
  userRole: UserRole;
  activeSegment: DirectorySegment;
  onSegmentChange: (segment: DirectorySegment) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  departments: string[];
  sortBy: SortField;
  sortDir: "asc" | "desc";
  onSortChange: (field: SortField) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  isLoading: boolean;
  onRefresh: () => void;
  onOpenCreate: () => void;
  onOpenEdit: (record: RecordItem) => void;
  onInspectRecord: (record: RecordItem) => void;
  onDelete: (id: number, permanent?: boolean) => Promise<boolean>;
  onRestore: (id: number) => Promise<boolean>;
  onBulkStatus: (ids: number[], status: RecordStatus) => Promise<boolean>;
  onBulkDelete: (ids: number[]) => Promise<boolean>;
  onBulkRestore: (ids: number[]) => Promise<boolean>;
  onBulkPurge: (ids: number[]) => Promise<boolean>;
  onExportCsv: () => void;
  onOpenImportCsv: () => void;
}

export default function RecordsTable({
  records,
  stats,
  pagination,
  userRole,
  activeSegment,
  onSegmentChange,
  searchQuery,
  onSearchChange,
  departmentFilter,
  onDepartmentFilterChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
  departments,
  sortBy,
  sortDir,
  onSortChange,
  onPageChange,
  onLimitChange,
  isLoading,
  onRefresh,
  onOpenCreate,
  onOpenEdit,
  onInspectRecord,
  onDelete,
  onRestore,
  onBulkStatus,
  onBulkDelete,
  onBulkRestore,
  onBulkPurge,
  onExportCsv,
  onOpenImportCsv,
}: RecordsTableProps) {
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkStatusTarget, setBulkStatusTarget] =
    useState<RecordStatus>("Active");
  const [isBulkBusy, setIsBulkBusy] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const canWrite = userRole === "admin" || userRole === "manager";
  const canAdmin = userRole === "admin";
  const isTrashView = activeSegment === "trash";

  useEffect(() => {
    setSelectedIds((prev) =>
      prev.filter((id) => records.some((r) => r.id === id))
    );
    setConfirmBulkDelete(false);
    setConfirmDeleteId(null);
  }, [records, activeSegment]);

  const allOnPageSelected =
    records.length > 0 && records.every((r) => selectedIds.includes(r.id));

  function toggleSelectAll() {
    if (allOnPageSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(records.map((r) => r.id));
    }
  }

  function toggleRow(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleConfirmDelete(id: number) {
    setDeletingId(id);
    const ok = await onDelete(id, isTrashView && canAdmin);
    setDeletingId(null);
    if (ok) setConfirmDeleteId(null);
  }

  async function handleRestoreRow(id: number) {
    setRestoringId(id);
    await onRestore(id);
    setRestoringId(null);
  }

  async function handleBulkApplyStatus() {
    if (selectedIds.length === 0 || isBulkBusy) return;
    setIsBulkBusy(true);
    const ok = await onBulkStatus(selectedIds, bulkStatusTarget);
    setIsBulkBusy(false);
    if (ok) setSelectedIds([]);
  }

  async function handleBulkDeleteConfirm() {
    if (selectedIds.length === 0 || isBulkBusy) return;
    setIsBulkBusy(true);
    const ok = isTrashView
      ? await onBulkPurge(selectedIds)
      : await onBulkDelete(selectedIds);
    setIsBulkBusy(false);
    if (ok) {
      setSelectedIds([]);
      setConfirmBulkDelete(false);
    }
  }

  async function handleBulkRestoreClick() {
    if (selectedIds.length === 0 || isBulkBusy) return;
    setIsBulkBusy(true);
    const ok = await onBulkRestore(selectedIds);
    setIsBulkBusy(false);
    if (ok) setSelectedIds([]);
  }

  function renderSortIcon(field: SortField) {
    if (sortBy !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-teal-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-teal-400" />
    );
  }

  const hasFilters = Boolean(
    searchQuery.trim() || departmentFilter || statusFilter || typeFilter
  );

  const startRow =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endRow = Math.min(pagination.total, pagination.page * pagination.limit);

  const segments: Array<{
    id: DirectorySegment;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "Active Directory", count: stats.total },
    { id: "onboarding", label: "Onboarding Queue", count: stats.onboarding },
    { id: "on_leave", label: "On Leave", count: stats.onLeave },
    {
      id: "no_manager",
      label: "Top-Level / No Manager",
      count: stats.unassignedManagerCount,
    },
    { id: "trash", label: "Archive / Trash", count: stats.trashedCount },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            People Directory
          </h2>
          <p className="text-sm text-inkSecondary">
            {canWrite
              ? "Search, filter, manage reporting lines, and recover archived records."
              : "Read-only directory view (Viewer role)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <button
              type="button"
              onClick={onOpenImportCsv}
              className="btn-secondary py-2 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              Import CSV
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          {canWrite && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Person
            </button>
          )}
        </div>
      </div>

      {/* Saved View Segments */}
      <div className="flex flex-wrap items-center gap-2">
        {segments.map((seg) => {
          const isActive = activeSegment === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => onSegmentChange(seg.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? seg.id === "trash"
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                    : "border-teal-500/40 bg-teal-500/15 text-teal-300"
                  : "border-[var(--border-subtle)] bg-surface text-inkSecondary hover:border-[var(--border-strong)] hover:text-ink"
              }`}
            >
              {seg.id === "trash" && <Archive className="h-3.5 w-3.5" />}
              <span>{seg.label}</span>
              <span className="rounded-md bg-canvas/70 px-1.5 py-0.5 font-mono text-[10px]">
                {seg.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters & View Switcher */}
      <section className="surface-card p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search name, skills, code, email..."
                aria-label="Search records"
                className="input-base w-full py-2 pl-9 text-xs"
              />
            </div>

            <select
              value={departmentFilter}
              onChange={(e) => onDepartmentFilterChange(e.target.value)}
              aria-label="Filter by department"
              className="input-base py-2 text-xs"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              aria-label="Filter by status"
              className="input-base py-2 text-xs"
            >
              <option value="">All Statuses</option>
              {RECORD_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => onTypeFilterChange(e.target.value)}
              aria-label="Filter by category"
              className="input-base py-2 text-xs"
            >
              <option value="">All Categories</option>
              {RECORD_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange("");
                  onDepartmentFilterChange("");
                  onStatusFilterChange("");
                  onTypeFilterChange("");
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-400 transition hover:bg-amber-500/20"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}

            <div className="inline-flex rounded-xl border border-[var(--border-strong)] bg-canvas p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-label="Table view"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  viewMode === "table"
                    ? "bg-elevated text-ink shadow-sm"
                    : "text-inkSecondary hover:text-ink"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  viewMode === "grid"
                    ? "bg-elevated text-ink shadow-sm"
                    : "text-inkSecondary hover:text-ink"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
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

        {/* Bulk Actions Bar */}
        {canWrite && selectedIds.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-2.5">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono font-bold text-teal-300">
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-inkSecondary underline hover:text-ink"
              >
                Clear selection
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isTrashView ? (
                <>
                  <button
                    type="button"
                    onClick={() => void handleBulkRestoreClick()}
                    disabled={isBulkBusy}
                    className="btn-primary py-1.5 text-xs"
                  >
                    {isBulkBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ArchiveRestore className="h-3.5 w-3.5" />
                    )}
                    Restore Selected
                  </button>
                  {canAdmin &&
                    (confirmBulkDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleBulkDeleteConfirm()}
                          disabled={isBulkBusy}
                          className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          Purge Permanently ({selectedIds.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmBulkDelete(false)}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(true)}
                        disabled={isBulkBusy}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Purge Permanently
                      </button>
                    ))}
                </>
              ) : (
                <>
                  <select
                    value={bulkStatusTarget}
                    onChange={(e) =>
                      setBulkStatusTarget(e.target.value as RecordStatus)
                    }
                    aria-label="Bulk target status"
                    disabled={isBulkBusy}
                    className="input-base py-1.5 text-xs"
                  >
                    {RECORD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        Set {status}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleBulkApplyStatus()}
                    disabled={isBulkBusy}
                    className="btn-primary py-1.5 text-xs"
                  >
                    {isBulkBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    Apply
                  </button>

                  {confirmBulkDelete ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleBulkDeleteConfirm()}
                        disabled={isBulkBusy}
                        className="rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-400"
                      >
                        Archive ({selectedIds.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(false)}
                        disabled={isBulkBusy}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDelete(true)}
                      disabled={isBulkBusy}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      Archive Selected
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Main Data Surface */}
      <section className="surface-card overflow-hidden">
        {isLoading && records.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-inkSecondary">
            <Loader2 className="h-8 w-8 animate-spin text-teal-400" />
            <p className="text-sm font-medium">Querying MySQL directory...</p>
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-elevated text-inkMuted">
              {isTrashView ? (
                <Archive className="h-6 w-6" />
              ) : (
                <Users className="h-6 w-6" />
              )}
            </div>
            <p className="font-display text-base font-semibold text-ink">
              {isTrashView
                ? "Archive / Trash is empty"
                : hasFilters
                ? "No records match your active filters"
                : "No records in this view"}
            </p>
            <p className="max-w-sm text-xs text-inkSecondary">
              {isTrashView
                ? "Archived people appear here so you can restore them anytime."
                : "Try clearing filters or adding a new person to the directory."}
            </p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {records.map((record) => {
              const isSelected = selectedIds.includes(record.id);
              return (
                <div
                  key={record.id}
                  className={`elevated-card flex flex-col justify-between p-4 transition hover:border-teal-500/40 ${
                    isSelected ? "border-teal-500/60 ring-1 ring-teal-500/30" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        {canWrite && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRow(record.id)}
                            aria-label={`Select ${record.full_name}`}
                            className="h-4 w-4 rounded border-[var(--border-strong)] bg-canvas accent-teal-500"
                          />
                        )}
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border font-display text-xs font-bold ${getAvatarTone(
                            record.full_name
                          )}`}
                        >
                          {getInitials(record.full_name)}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectRecord(record)}
                            className="truncate text-left font-display text-sm font-bold text-ink hover:text-teal-400"
                          >
                            {record.full_name}
                          </button>
                          <p className="truncate text-xs text-inkSecondary">
                            {record.role}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-inkMuted">
                        {record.employee_code || `#${record.id}`}
                      </span>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      <StatusBadge status={record.status} />
                      <TypeBadge type={record.record_type} />
                      <span className="rounded-md border border-[var(--border-subtle)] bg-canvas/60 px-2 py-0.5 text-[11px] text-inkSecondary">
                        {record.department}
                      </span>
                    </div>

                    <div className="mt-3.5 space-y-1.5 text-xs text-inkSecondary">
                      <p className="flex items-center gap-2 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-teal-400" />
                        <span className="truncate">{record.email}</span>
                      </p>
                      {record.manager_name && (
                        <p className="flex items-center gap-2 truncate">
                          <GitBranch className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                          <span className="truncate">
                            Reports to {record.manager_name}
                          </span>
                        </p>
                      )}
                      {record.location && (
                        <p className="flex items-center gap-2 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span className="truncate">{record.location}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <span className="font-mono text-[11px] text-inkMuted">
                      {formatShortDate(record.created_at)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onInspectRecord(record)}
                        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-inkSecondary transition hover:border-teal-500/40 hover:text-ink"
                      >
                        Inspect
                      </button>
                      {canWrite && !isTrashView && (
                        <button
                          type="button"
                          onClick={() => onOpenEdit(record)}
                          className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-inkSecondary transition hover:border-teal-500/40 hover:text-teal-400"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-sm">
              <thead className="bg-elevated/60 font-mono text-[11px] uppercase tracking-wider text-inkSecondary">
                <tr>
                  {canWrite && (
                    <th scope="col" className="w-10 px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all records on this page"
                        className="h-4 w-4 rounded border-[var(--border-strong)] bg-canvas accent-teal-500"
                      />
                    </th>
                  )}
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("id")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Code {renderSortIcon("id")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("full_name")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Person {renderSortIcon("full_name")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("department")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Department &amp; Manager {renderSortIcon("department")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("record_type")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Category {renderSortIcon("record_type")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("status")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Status {renderSortIcon("status")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onSortChange("created_at")}
                      className="inline-flex items-center gap-1 hover:text-ink"
                    >
                      Joined {renderSortIcon("created_at")}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {records.map((record) => {
                  const isSelected = selectedIds.includes(record.id);
                  const isConfirming = confirmDeleteId === record.id;
                  const isDeleting = deletingId === record.id;
                  const isRestoring = restoringId === record.id;

                  return (
                    <tr
                      key={record.id}
                      className={`transition ${
                        isConfirming
                          ? "bg-rose-500/10"
                          : isSelected
                          ? "bg-teal-500/10"
                          : "hover:bg-elevated/50"
                      }`}
                    >
                      {canWrite && (
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRow(record.id)}
                            aria-label={`Select ${record.full_name}`}
                            className="h-4 w-4 rounded border-[var(--border-strong)] bg-canvas accent-teal-500"
                          />
                        </td>
                      )}

                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-inkMuted">
                        {record.employee_code || `#${record.id}`}
                      </td>

                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => onInspectRecord(record)}
                          className="group flex items-center gap-3 text-left"
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-bold ${getAvatarTone(
                              record.full_name
                            )}`}
                          >
                            {getInitials(record.full_name)}
                          </div>
                          <div>
                            <p className="font-semibold text-ink transition group-hover:text-teal-400">
                              {record.full_name}
                            </p>
                            <p className="text-xs text-inkSecondary">
                              {record.email}
                            </p>
                          </div>
                        </button>
                      </td>

                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">
                          {record.department} · {record.role}
                        </p>
                        <p className="text-xs text-inkSecondary">
                          {record.manager_name
                            ? `Reports to ${record.manager_name}`
                            : "Top-Level Lead"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <TypeBadge type={record.record_type} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={record.status} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-inkSecondary">
                        {formatShortDate(record.created_at)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleConfirmDelete(record.id)}
                              disabled={isDeleting}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60"
                            >
                              {isDeleting && (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              )}
                              {isTrashView ? "Purge" : "Archive"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={isDeleting}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onInspectRecord(record)}
                              title="Inspect profile"
                              aria-label={`Inspect ${record.full_name}`}
                              className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-inkSecondary transition hover:border-teal-500/40 hover:text-teal-400"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>

                            {canWrite && isTrashView && (
                              <button
                                type="button"
                                onClick={() => void handleRestoreRow(record.id)}
                                disabled={isRestoring}
                                title="Restore from archive"
                                aria-label={`Restore ${record.full_name}`}
                                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-emerald-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
                              >
                                {isRestoring ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <ArchiveRestore className="h-3.5 w-3.5" />
                                )}
                              </button>
                            )}

                            {canWrite && !isTrashView && (
                              <button
                                type="button"
                                onClick={() => onOpenEdit(record)}
                                title="Edit record"
                                aria-label={`Edit ${record.full_name}`}
                                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-inkSecondary transition hover:border-amber-500/40 hover:text-amber-400"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}

                            {canWrite && (!isTrashView || canAdmin) && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(record.id)}
                                title={
                                  isTrashView
                                    ? "Permanently purge"
                                    : "Archive to trash"
                                }
                                aria-label={`Delete ${record.full_name}`}
                                className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-rose-400 transition hover:border-rose-500/40 hover:bg-rose-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Server-side Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-elevated/30 px-5 py-3.5 text-xs text-inkSecondary sm:flex-row">
          <div className="flex items-center gap-3 font-mono">
            <span>
              Showing {startRow}–{endRow} of {pagination.total}
            </span>
            <select
              value={pagination.limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="input-base py-1 pl-2.5 pr-6 text-xs"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 font-mono">
            <button
              type="button"
              disabled={pagination.page <= 1 || isLoading}
              onClick={() => onPageChange(pagination.page - 1)}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </button>
            <span className="px-2 text-ink">
              Page {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || isLoading}
              onClick={() => onPageChange(pagination.page + 1)}
              className="btn-secondary px-2.5 py-1.5 text-xs"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
