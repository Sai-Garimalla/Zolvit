"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, PlusCircle, Save, X } from "lucide-react";
import {
  RECORD_STATUSES,
  RECORD_TYPES,
  type ManagerOption,
  type RecordInput,
  type RecordItem,
  type RecordStatus,
  type RecordType,
} from "@/lib/types";

interface RecordFormModalProps {
  isOpen: boolean;
  editingRecord: RecordItem | null;
  departments: string[];
  managers: ManagerOption[];
  onClose: () => void;
  onCreate: (input: RecordInput) => Promise<boolean>;
  onUpdate: (id: number, input: RecordInput) => Promise<boolean>;
}

const EMPTY_FORM: RecordInput = {
  employee_code: "",
  full_name: "",
  email: "",
  department: "",
  role: "",
  record_type: "Employee",
  status: "Active",
  phone: "",
  location: "",
  manager_id: null,
  start_date: "",
  skills: "",
  notes: "",
};

export default function RecordFormModal({
  isOpen,
  editingRecord,
  departments,
  managers,
  onClose,
  onCreate,
  onUpdate,
}: RecordFormModalProps) {
  const [form, setForm] = useState<RecordInput>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingRecord) {
      setForm({
        employee_code: editingRecord.employee_code ?? "",
        full_name: editingRecord.full_name,
        email: editingRecord.email,
        department: editingRecord.department,
        role: editingRecord.role,
        record_type: editingRecord.record_type,
        status: editingRecord.status,
        phone: editingRecord.phone ?? "",
        location: editingRecord.location ?? "",
        manager_id: editingRecord.manager_id ?? null,
        start_date: editingRecord.start_date ?? "",
        skills: editingRecord.skills ?? "",
        notes: editingRecord.notes ?? "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [isOpen, editingRecord]);

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const isEdit = Boolean(editingRecord);
  const availableManagers = managers.filter(
    (m) => !editingRecord || m.id !== editingRecord.id
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const payload: RecordInput = {
      employee_code: form.employee_code?.trim() || null,
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      department: form.department.trim(),
      role: form.role.trim(),
      record_type: form.record_type,
      status: form.status,
      phone: form.phone?.trim() || null,
      location: form.location?.trim() || null,
      manager_id: form.manager_id ?? null,
      start_date: form.start_date?.trim() || null,
      skills: form.skills?.trim() || null,
      notes: form.notes?.trim() || null,
    };

    setIsSubmitting(true);
    const ok = editingRecord
      ? await onUpdate(editingRecord.id, payload)
      : await onCreate(payload);
    setIsSubmitting(false);

    if (ok) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-modal-title"
    >
      <div className="surface-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2
              id="record-modal-title"
              className="font-display text-lg font-bold text-ink"
            >
              {isEdit
                ? `Edit ${editingRecord?.employee_code || `Record #${editingRecord?.id}`}`
                : "Add Person to Directory"}
            </h2>
            <p className="text-xs text-inkSecondary">
              {isEdit
                ? "Update profile attributes, reporting manager, and skills in MySQL."
                : "Create a complete profile with auto-generated code, reporting line, and skills."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-inkMuted transition hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-full-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Full Name *
              </label>
              <input
                id="modal-full-name"
                type="text"
                required
                maxLength={150}
                value={form.full_name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, full_name: e.target.value }))
                }
                placeholder="e.g. Priya Patel"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>

            <div>
              <label
                htmlFor="modal-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Email *
              </label>
              <input
                id="modal-email"
                type="email"
                required
                maxLength={150}
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="priya.patel@zolvit.edu"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>

            <div>
              <label
                htmlFor="modal-department"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Department *
              </label>
              <input
                id="modal-department"
                type="text"
                required
                maxLength={100}
                list="department-suggestions"
                value={form.department}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, department: e.target.value }))
                }
                placeholder="e.g. Engineering"
                disabled={isSubmitting}
                className="input-base w-full"
              />
              <datalist id="department-suggestions">
                {departments.map((dept) => (
                  <option key={dept} value={dept} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="modal-role"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Role / Title *
              </label>
              <input
                id="modal-role"
                type="text"
                required
                maxLength={100}
                value={form.role}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, role: e.target.value }))
                }
                placeholder="e.g. Graduate Researcher"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>

            <div>
              <label
                htmlFor="modal-type"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Category
              </label>
              <select
                id="modal-type"
                value={form.record_type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    record_type: e.target.value as RecordType,
                  }))
                }
                disabled={isSubmitting}
                className="input-base w-full"
              >
                {RECORD_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-status"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Status
              </label>
              <select
                id="modal-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value as RecordStatus,
                  }))
                }
                disabled={isSubmitting}
                className="input-base w-full"
              >
                {RECORD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-manager"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Reports To (Manager)
              </label>
              <select
                id="modal-manager"
                value={form.manager_id ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    manager_id: e.target.value ? Number(e.target.value) : null,
                  }))
                }
                disabled={isSubmitting}
                className="input-base w-full"
              >
                <option value="">No Manager (Top-Level Lead)</option>
                {availableManagers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} — {m.role} ({m.department})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-emp-code"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Directory Code
              </label>
              <input
                id="modal-emp-code"
                type="text"
                maxLength={32}
                value={form.employee_code ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, employee_code: e.target.value }))
                }
                placeholder="Auto-generated (e.g. ZLV-0007)"
                disabled={isSubmitting}
                className="input-base w-full font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="modal-phone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Phone
              </label>
              <input
                id="modal-phone"
                type="text"
                maxLength={40}
                value={form.phone ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="+1 (415) 555-0190"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>

            <div>
              <label
                htmlFor="modal-location"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Location
              </label>
              <input
                id="modal-location"
                type="text"
                maxLength={100}
                value={form.location ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="San Francisco, CA"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>

            <div>
              <label
                htmlFor="modal-start-date"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Start Date
              </label>
              <input
                id="modal-start-date"
                type="date"
                value={form.start_date ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, start_date: e.target.value }))
                }
                disabled={isSubmitting}
                className="input-base w-full font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="modal-skills"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Skills / Tags (comma separated)
              </label>
              <input
                id="modal-skills"
                type="text"
                maxLength={255}
                value={form.skills ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, skills: e.target.value }))
                }
                placeholder="TypeScript, MySQL, Architecture"
                disabled={isSubmitting}
                className="input-base w-full"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
            >
              Notes
            </label>
            <textarea
              id="modal-notes"
              rows={3}
              maxLength={1000}
              value={form.notes ?? ""}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="Optional team context, specialization, or onboarding notes..."
              disabled={isSubmitting}
              className="input-base w-full resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" />
                  Create Record
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
