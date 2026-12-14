"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  Database,
  Filter,
  Loader2,
  LogOut,
  UserCheck,
  Users,
} from "lucide-react";
import RecordForm from "./RecordForm";
import RecordsTable from "./RecordsTable";
import type { AuthUser, RecordInput, RecordItem } from "@/lib/types";
import type { ToastType } from "./ToastContainer";

interface DashboardViewProps {
  user: AuthUser;
  onLogout: () => void;
  onNotify: (type: ToastType, message: string) => void;
}

export default function DashboardView({
  user,
  onLogout,
  onNotify,
}: DashboardViewProps) {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  const fetchRecords = useCallback(
    async (showRefreshToast = false) => {
      setIsLoading(true);
      setErrorBanner(null);
      try {
        const response = await fetch("/api/records", {
          cache: "no-store",
        });

        if (response.status === 401) {
          onNotify("info", "Your session expired. Please sign in again.");
          onLogout();
          return;
        }

        const data = (await response.json()) as {
          records?: RecordItem[];
          error?: string;
        };

        if (!response.ok || !Array.isArray(data.records)) {
          const message = data.error || "Failed to load records from MySQL.";
          setErrorBanner(message);
          onNotify("error", message);
          return;
        }

        setRecords(data.records);
        if (showRefreshToast) {
          onNotify("info", `Loaded ${data.records.length} records from MySQL.`);
        }
      } catch {
        const message = "Network error while loading records.";
        setErrorBanner(message);
        onNotify("error", message);
      } finally {
        setIsLoading(false);
      }
    },
    [onLogout, onNotify]
  );

  useEffect(() => {
    void fetchRecords(false);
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
        onNotify("info", "Session expired. Please sign in again.");
        onLogout();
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

      setRecords((prev) => [data.record as RecordItem, ...prev]);
      onNotify("success", `Added record for ${data.record.full_name}.`);
      return true;
    } catch {
      const message = "Network error while adding record.";
      setErrorBanner(message);
      onNotify("error", message);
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
        onNotify("info", "Session expired. Please sign in again.");
        onLogout();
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

      setRecords((prev) =>
        prev.map((item) => (item.id === id ? (data.record as RecordItem) : item))
      );
      onNotify("success", `Updated record #${id} (${data.record.full_name}).`);
      return true;
    } catch {
      const message = "Network error while updating record.";
      setErrorBanner(message);
      onNotify("error", message);
      return false;
    }
  }

  async function handleDelete(id: number): Promise<boolean> {
    setErrorBanner(null);
    try {
      const response = await fetch(`/api/records/${id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        onNotify("info", "Session expired. Please sign in again.");
        onLogout();
        return false;
      }

      const data = (await response.json()) as {
        deleted?: boolean;
        error?: string;
      };

      if (!response.ok || !data.deleted) {
        const message = data.error || "Failed to delete record.";
        setErrorBanner(message);
        onNotify("error", message);
        return false;
      }

      onNotify("success", `Deleted record #${id}.`);
      await fetchRecords(false);
      return true;
    } catch {
      const message = "Network error while deleting record.";
      setErrorBanner(message);
      onNotify("error", message);
      return false;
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

  const departments = useMemo(() => {
    const unique = new Set(
      records.map((r) => r.department.trim()).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [records]);

  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return records.filter((record) => {
      if (departmentFilter && record.department !== departmentFilter) {
        return false;
      }
      if (!query) return true;
      return (
        record.full_name.toLowerCase().includes(query) ||
        record.email.toLowerCase().includes(query) ||
        record.department.toLowerCase().includes(query) ||
        record.role.toLowerCase().includes(query) ||
        String(record.id).includes(query)
      );
    });
  }, [records, searchQuery, departmentFilter]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                DirectoryHub
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Student &amp; Employee MySQL Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Signed in as</span>
              <span className="font-semibold text-slate-900">
                {user.username}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogoutClick}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {isLoggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Records
              </p>
              <p className="text-xl font-bold text-slate-900">
                {records.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Departments</p>
              <p className="text-xl font-bold text-slate-900">
                {departments.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Filter className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Matching View
              </p>
              <p className="text-xl font-bold text-slate-900">
                {filteredRecords.length}
              </p>
            </div>
          </div>
        </section>

        {errorBanner && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="text-xs font-semibold text-rose-700 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <RecordForm onCreate={handleCreate} />

        <RecordsTable
          records={records}
          filteredRecords={filteredRecords}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          departmentFilter={departmentFilter}
          onDepartmentFilterChange={setDepartmentFilter}
          departments={departments}
          isLoading={isLoading}
          onRefresh={() => void fetchRecords(true)}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
        />
      </main>
    </div>
  );
}
