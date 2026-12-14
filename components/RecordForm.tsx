"use client";

import { useState, type FormEvent } from "react";
import { Loader2, PlusCircle } from "lucide-react";
import type { RecordInput } from "@/lib/types";

interface RecordFormProps {
  onCreate: (input: RecordInput) => Promise<boolean>;
}

const EMPTY_FORM: RecordInput = {
  full_name: "",
  email: "",
  department: "",
  role: "",
};

export default function RecordForm({ onCreate }: RecordFormProps) {
  const [form, setForm] = useState<RecordInput>(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const created = await onCreate({
      full_name: form.full_name.trim(),
      email: form.email.trim(),
      department: form.department.trim(),
      role: form.role.trim(),
    });
    setIsSubmitting(false);

    if (created) {
      setForm(EMPTY_FORM);
    }
  }

  return (
    <section
      aria-labelledby="add-record-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="add-record-heading"
            className="text-base font-semibold text-slate-900"
          >
            Add New Record
          </h2>
          <p className="text-xs text-slate-500">
            Insert a new student or employee entry directly into MySQL.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div>
          <label
            htmlFor="new-full-name"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Full Name
          </label>
          <input
            id="new-full-name"
            type="text"
            required
            maxLength={150}
            value={form.full_name}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, full_name: e.target.value }))
            }
            placeholder="e.g. Priya Patel"
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="new-email"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="new-email"
            type="email"
            required
            maxLength={150}
            value={form.email}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder="priya.patel@example.edu"
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="new-department"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Department
          </label>
          <input
            id="new-department"
            type="text"
            required
            maxLength={100}
            value={form.department}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, department: e.target.value }))
            }
            placeholder="e.g. Engineering"
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
          />
        </div>

        <div>
          <label
            htmlFor="new-role"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Role
          </label>
          <input
            id="new-role"
            type="text"
            required
            maxLength={100}
            value={form.role}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, role: e.target.value }))
            }
            placeholder="e.g. Graduate Student"
            disabled={isSubmitting}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <PlusCircle className="h-4 w-4" />
                Add Record
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
