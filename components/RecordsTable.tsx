"use client";

import { useState } from "react";
import {
  Check,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { RecordInput, RecordItem } from "@/lib/types";

interface RecordsTableProps {
  records: RecordItem[];
  filteredRecords: RecordItem[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  departmentFilter: string;
  onDepartmentFilterChange: (value: string) => void;
  departments: string[];
  isLoading: boolean;
  onRefresh: () => void;
  onUpdate: (id: number, input: RecordInput) => Promise<boolean>;
  onDelete: (id: number) => Promise<boolean>;
}

function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function RecordsTable({
  records,
  filteredRecords,
  searchQuery,
  onSearchChange,
  departmentFilter,
  onDepartmentFilterChange,
  departments,
  isLoading,
  onRefresh,
  onUpdate,
  onDelete,
}: RecordsTableProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<RecordInput>({
    full_name: "",
    email: "",
    department: "",
    role: "",
  });
  const [savingId, setSavingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  function startEdit(record: RecordItem) {
    setConfirmDeleteId(null);
    setEditingId(record.id);
    setEditDraft({
      full_name: record.full_name,
      email: record.email,
      department: record.department,
      role: record.role,
    });
  }

  function cancelEdit() {
    setEditingId(null);
  }

  async function saveEdit(id: number) {
    setSavingId(id);
    const updated = await onUpdate(id, {
      full_name: editDraft.full_name.trim(),
      email: editDraft.email.trim(),
      department: editDraft.department.trim(),
      role: editDraft.role.trim(),
    });
    setSavingId(null);
    if (updated) {
      setEditingId(null);
    }
  }

  async function confirmDelete(id: number) {
    setDeletingId(id);
    const deleted = await onDelete(id);
    setDeletingId(null);
    if (deleted) {
      setConfirmDeleteId(null);
    }
  }

  const hasFilters = Boolean(searchQuery.trim() || departmentFilter);

  return (
    <section
      aria-labelledby="records-table-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2
            id="records-table-heading"
            className="text-base font-semibold text-slate-900"
          >
            Directory Records
          </h2>
          <p className="text-xs text-slate-500">
            Showing {filteredRecords.length} of {records.length} total records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, email, role..."
              aria-label="Search records"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => onDepartmentFilterChange(e.target.value)}
            aria-label="Filter by department"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onDepartmentFilterChange("");
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {isLoading && records.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-slate-500">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Loading records from MySQL...</p>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Users className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-slate-800">
            {records.length === 0
              ? "No records in database yet"
              : "No records match your filters"}
          </p>
          <p className="max-w-sm text-xs text-slate-500">
            {records.length === 0
              ? "Use the form above to add your first student or employee record."
              : "Try adjusting your search query or department filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3.5">
                  ID
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Full Name
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Email
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Department
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Role
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Created
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredRecords.map((record) => {
                const isEditing = editingId === record.id;
                const isSaving = savingId === record.id;
                const isConfirmingDelete = confirmDeleteId === record.id;
                const isDeleting = deletingId === record.id;

                return (
                  <tr
                    key={record.id}
                    className={`transition ${
                      isEditing
                        ? "bg-indigo-50/40"
                        : isConfirmingDelete
                        ? "bg-rose-50/40"
                        : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500">
                      #{record.id}
                    </td>

                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Edit full name"
                          maxLength={150}
                          value={editDraft.full_name}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              full_name: e.target.value,
                            }))
                          }
                          disabled={isSaving}
                          className="w-full min-w-[140px] rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      ) : (
                        record.full_name
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-slate-600">
                      {isEditing ? (
                        <input
                          type="email"
                          aria-label="Edit email"
                          maxLength={150}
                          value={editDraft.email}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                          disabled={isSaving}
                          className="w-full min-w-[180px] rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      ) : (
                        record.email
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Edit department"
                          maxLength={100}
                          value={editDraft.department}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              department: e.target.value,
                            }))
                          }
                          disabled={isSaving}
                          className="w-full min-w-[130px] rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {record.department}
                        </span>
                      )}
                    </td>

                    <td className="px-5 py-3.5 text-slate-700">
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label="Edit role"
                          maxLength={100}
                          value={editDraft.role}
                          onChange={(e) =>
                            setEditDraft((prev) => ({
                              ...prev,
                              role: e.target.value,
                            }))
                          }
                          disabled={isSaving}
                          className="w-full min-w-[130px] rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                        />
                      ) : (
                        record.role
                      )}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatDate(record.created_at)}
                    </td>

                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      {isEditing ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => saveEdit(record.id)}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                          >
                            {isSaving ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        </div>
                      ) : isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="mr-1 text-xs font-medium text-rose-700">
                            Delete?
                          </span>
                          <button
                            type="button"
                            onClick={() => confirmDelete(record.id)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                          >
                            {isDeleting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(record)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setConfirmDeleteId(record.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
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
    </section>
  );
}
