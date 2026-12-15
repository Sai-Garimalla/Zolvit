"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  BarChart3,
  Database,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Settings,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { exportRecordsToCsv } from "@/lib/csv";
import type {
  ActivityLogItem,
  AuthUser,
  PaginationMeta,
  RecordInput,
  RecordItem,
  RecordStats,
  RecordStatus,
} from "@/lib/types";
import ActivityPanel from "./ActivityPanel";
import CsvImportModal from "./CsvImportModal";
import OverviewPanel from "./OverviewPanel";
import RecordDrawer from "./RecordDrawer";
import RecordFormModal from "./RecordFormModal";
import RecordsTable, { type SortField } from "./RecordsTable";
import SettingsPanel from "./SettingsPanel";
import ThemeToggle from "./ThemeToggle";
import type { ToastType } from "./ToastContainer";

type WorkspaceTab = "overview" | "directory" | "activity" | "settings";

interface DashboardViewProps {
  user: AuthUser;
  onLogout: () => void;
  onNotify: (type: ToastType, message: string) => void;
}

const EMPTY_STATS: RecordStats = {
  total: 0,
  active: 0,
  onboarding: 0,
  onLeave: 0,
  inactive: 0,
  departmentsCount: 0,
  recentCount: 0,
  byDepartment: [],
  byStatus: [],
  byType: [],
};

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "directory", label: "Directory", icon: Users },
  { id: "activity", label: "Activity Log", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function DashboardView({
  user,
  onLogout,
  onNotify,
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<RecordItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [departments, setDepartments] = useState<string[]>([]);
  const [stats, setStats] = useState<RecordStats>(EMPTY_STATS);
  const [recentLogs, setRecentLogs] = useState<ActivityLogItem[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("id");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordItem | null>(null);
  const [inspectedRecord, setInspectedRecord] = useState<RecordItem | null>(
    null
  );
  const [csvImportOpen, setCsvImportOpen] = useState(false);

  const handleSessionExpired = useCallback(() => {
    onNotify("info", "Your session expired. Please sign in again.");
    onLogout();
  }, [onLogout, onNotify]);

  const fetchRecords = useCallback(
    async (showRefreshToast = false) => {
      setIsLoading(true);
      setErrorBanner(null);
      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          sortBy,
          sortDir,
        });
        if (searchQuery.trim()) qs.set("search", searchQuery.trim());
        if (departmentFilter) qs.set("department", departmentFilter);
        if (statusFilter) qs.set("status", statusFilter);
        if (typeFilter) qs.set("record_type", typeFilter);

        const [recordsRes, activityRes] = await Promise.all([
          fetch(`/api/records?${qs.toString()}`, { cache: "no-store" }),
          fetch("/api/activity?limit=8", { cache: "no-store" }),
        ]);

        if (recordsRes.status === 401 || activityRes.status === 401) {
          handleSessionExpired();
          return;
        }

        const data = (await recordsRes.json()) as {
          records?: RecordItem[];
          pagination?: PaginationMeta;
          departments?: string[];
          stats?: RecordStats;
          error?: string;
        };

        if (!recordsRes.ok || !Array.isArray(data.records)) {
          const message = data.error || "Failed to load records from MySQL.";
          setErrorBanner(message);
          onNotify("error", message);
          return;
        }

        setRecords(data.records);
        if (data.pagination) setPagination(data.pagination);
        if (Array.isArray(data.departments)) setDepartments(data.departments);
        if (data.stats) setStats(data.stats);

        setInspectedRecord((prev) =>
          prev ? data.records?.find((r) => r.id === prev.id) ?? null : null
        );

        if (activityRes.ok) {
          const actData = (await activityRes.json()) as {
            logs?: ActivityLogItem[];
          };
          if (Array.isArray(actData.logs)) {
            setRecentLogs(actData.logs);
          }
        }

        if (showRefreshToast) {
          onNotify(
            "info",
            `Synced ${data.pagination?.total ?? data.records.length} records from MySQL.`
          );
        }
      } catch {
        const message = "Network error while loading records.";
        setErrorBanner(message);
        onNotify("error", message);
      } finally {
        setIsLoading(false);
      }
    },
    [
      page,
      limit,
      sortBy,
      sortDir,
      searchQuery,
      departmentFilter,
      statusFilter,
      typeFilter,
      handleSessionExpired,
      onNotify,
    ]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRecords(false);
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  async function handleCreate(input: RecordInput): Promise<boolean> {
    setErrorBanner(null);
    try {
      const response = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        record?: RecordItem;
        error?: string;
      };

      if (!response.ok || !data.record) {
        const message = data.error || "Failed to add record.";
        setErrorBanner(message);
        onNotify("error", message);
        return false;
      }

      onNotify("success", `Added ${data.record.full_name} to directory.`);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error while adding record.");
      return false;
    }
  }

  async function handleUpdate(id: number, input: RecordInput): Promise<boolean> {
    setErrorBanner(null);
    try {
      const response = await fetch(`/api/records/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        record?: RecordItem;
        error?: string;
      };

      if (!response.ok || !data.record) {
        const message = data.error || "Failed to update record.";
        setErrorBanner(message);
        onNotify("error", message);
        return false;
      }

      onNotify("success", `Updated ${data.record.full_name}.`);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error while updating record.");
      return false;
    }
  }

  async function handleQuickStatus(
    id: number,
    status: RecordStatus
  ): Promise<boolean> {
    try {
      const response = await fetch(`/api/records/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        record?: RecordItem;
        error?: string;
      };

      if (!response.ok || !data.record) {
        onNotify("error", data.error || "Failed to update status.");
        return false;
      }

      onNotify("success", `Marked ${data.record.full_name} as ${status}.`);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error while updating status.");
      return false;
    }
  }

  async function handleDelete(id: number): Promise<boolean> {
    try {
      const response = await fetch(`/api/records/${id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !data.deleted) {
        onNotify("error", data.error || "Failed to delete record.");
        return false;
      }

      onNotify("success", `Deleted record #${id}.`);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error while deleting record.");
      return false;
    }
  }

  async function handleBulkStatus(
    ids: number[],
    status: RecordStatus
  ): Promise<boolean> {
    try {
      const response = await fetch("/api/records/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_status", ids, status }),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        affected?: number;
        error?: string;
      };

      if (!response.ok) {
        onNotify("error", data.error || "Bulk status update failed.");
        return false;
      }

      onNotify(
        "success",
        `Updated ${data.affected ?? ids.length} record(s) to ${status}.`
      );
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error during bulk status update.");
      return false;
    }
  }

  async function handleBulkDelete(ids: number[]): Promise<boolean> {
    try {
      const response = await fetch("/api/records/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", ids }),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        affected?: number;
        error?: string;
      };

      if (!response.ok) {
        onNotify("error", data.error || "Bulk delete failed.");
        return false;
      }

      onNotify("success", `Deleted ${data.affected ?? ids.length} record(s).`);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error during bulk delete.");
      return false;
    }
  }

  async function handleImportCsv(items: RecordInput[]): Promise<boolean> {
    try {
      const response = await fetch("/api/records/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ records: items }),
      });

      if (response.status === 401) {
        handleSessionExpired();
        return false;
      }

      const data = (await response.json()) as {
        imported?: number;
        error?: string;
      };

      if (!response.ok) {
        onNotify("error", data.error || "CSV import failed.");
        return false;
      }

      onNotify("success", `Imported ${data.imported ?? items.length} records.`);
      setPage(1);
      await fetchRecords(false);
      return true;
    } catch {
      onNotify("error", "Network error during CSV import.");
      return false;
    }
  }

  async function handleExportCsv() {
    try {
      const qs = new URLSearchParams({
        all: "true",
        sortBy,
        sortDir,
      });
      if (searchQuery.trim()) qs.set("search", searchQuery.trim());
      if (departmentFilter) qs.set("department", departmentFilter);
      if (statusFilter) qs.set("status", statusFilter);
      if (typeFilter) qs.set("record_type", typeFilter);

      const response = await fetch(`/api/records?${qs.toString()}`, {
        cache: "no-store",
      });
      if (response.status === 401) {
        handleSessionExpired();
        return;
      }

      const data = (await response.json()) as { records?: RecordItem[] };
      if (!response.ok || !Array.isArray(data.records)) {
        onNotify("error", "Failed to export CSV.");
        return;
      }

      exportRecordsToCsv(data.records);
      onNotify("success", `Exported ${data.records.length} record(s) to CSV.`);
    } catch {
      onNotify("error", "Network error while exporting CSV.");
    }
  }

  async function handleLogoutClick() {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      onNotify("info", "Signed out successfully.");
    } catch {
      onNotify("error", "Logout request failed; cleared local session.");
    } finally {
      setIsLoggingOut(false);
      onLogout();
    }
  }

  function handleSortChange(field: SortField) {
    setPage(1);
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "id" || field === "created_at" ? "desc" : "asc");
    }
  }

  function openCreateModal() {
    setEditingRecord(null);
    setModalOpen(true);
  }

  function openEditModal(record: RecordItem) {
    setInspectedRecord(null);
    setEditingRecord(record);
    setModalOpen(true);
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-surface lg:flex">
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-md shadow-teal-500/20">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-ink">
              Zolvit
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-teal-400">
              Directory v2.0
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 p-4" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border border-teal-500/30 bg-teal-500/15 text-teal-300"
                    : "border border-transparent text-inkSecondary hover:bg-elevated hover:text-ink"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.id === "directory" && (
                  <span className="rounded-md bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-inkSecondary">
                    {stats.total}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--border-subtle)] p-4">
          <div className="elevated-card p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-ink">
              <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span className="truncate">{user.username}</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-inkMuted">
              Signed MySQL Session
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleLogoutClick()}
            disabled={isLoggingOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-[var(--border-subtle)] bg-surface p-4">
            <div className="mb-6 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-ink">
                Zolvit
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-inkMuted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? "border border-teal-500/30 bg-teal-500/15 text-teal-300"
                        : "text-inkSecondary hover:bg-elevated hover:text-ink"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => void handleLogoutClick()}
              disabled={isLoggingOut}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="rounded-xl border border-[var(--border-strong)] bg-elevated p-2 text-inkSecondary lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-2 font-mono text-xs text-inkSecondary">
                <span>zolvit</span>
                <span>/</span>
                <span className="font-semibold capitalize text-ink">
                  {activeTab}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <button
                type="button"
                onClick={openCreateModal}
                className="btn-primary py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Add Person</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {errorBanner && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                <span>{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-xs font-semibold text-rose-300 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewPanel
              stats={stats}
              recentLogs={recentLogs}
              onFilterDepartment={(dept) => {
                setDepartmentFilter(dept);
                setStatusFilter("");
                setPage(1);
                setActiveTab("directory");
              }}
              onFilterStatus={(status) => {
                setStatusFilter(status);
                setDepartmentFilter("");
                setPage(1);
                setActiveTab("directory");
              }}
              onOpenDirectory={() => setActiveTab("directory")}
              onOpenActivity={() => setActiveTab("activity")}
              onOpenCreateModal={openCreateModal}
            />
          )}

          {activeTab === "directory" && (
            <RecordsTable
              records={records}
              pagination={pagination}
              searchQuery={searchQuery}
              onSearchChange={(val) => {
                setSearchQuery(val);
                setPage(1);
              }}
              departmentFilter={departmentFilter}
              onDepartmentFilterChange={(val) => {
                setDepartmentFilter(val);
                setPage(1);
              }}
              statusFilter={statusFilter}
              onStatusFilterChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              typeFilter={typeFilter}
              onTypeFilterChange={(val) => {
                setTypeFilter(val);
                setPage(1);
              }}
              departments={departments}
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
              isLoading={isLoading}
              onRefresh={() => void fetchRecords(true)}
              onOpenCreate={openCreateModal}
              onOpenEdit={openEditModal}
              onInspectRecord={setInspectedRecord}
              onDelete={handleDelete}
              onBulkStatus={handleBulkStatus}
              onBulkDelete={handleBulkDelete}
              onExportCsv={() => void handleExportCsv()}
              onOpenImportCsv={() => setCsvImportOpen(true)}
            />
          )}

          {activeTab === "activity" && (
            <ActivityPanel onUnauthorized={handleSessionExpired} />
          )}

          {activeTab === "settings" && (
            <SettingsPanel
              user={user}
              stats={stats}
              onNotify={onNotify}
              onUnauthorized={handleSessionExpired}
            />
          )}
        </main>
      </div>

      <RecordFormModal
        isOpen={modalOpen}
        editingRecord={editingRecord}
        departments={departments}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />

      <RecordDrawer
        record={inspectedRecord}
        onClose={() => setInspectedRecord(null)}
        onEdit={openEditModal}
        onStatusChange={handleQuickStatus}
        onDelete={handleDelete}
      />

      <CsvImportModal
        isOpen={csvImportOpen}
        onClose={() => setCsvImportOpen(false)}
        onImport={handleImportCsv}
      />
    </div>
  );
}
