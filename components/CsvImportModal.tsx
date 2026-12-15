"use client";

import { useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { parseCsvRecords } from "@/lib/csv";
import type { RecordInput } from "@/lib/types";

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (records: RecordInput[]) => Promise<boolean>;
}

const SAMPLE_CSV = `full_name,email,department,role,record_type,status,phone,location,notes
Liam Chen,liam.chen@zolvit.edu,Engineering,Platform Engineer,Employee,Active,+1 (415) 555-0181,San Francisco,Core API reliability team
Nadia Okafor,nadia.okafor@zolvit.edu,Computer Science,PhD Fellow,Student,Onboarding,+1 (617) 555-0194,Boston,Distributed databases lab`;

export default function CsvImportModal({
  isOpen,
  onClose,
  onImport,
}: CsvImportModalProps) {
  const [csvText, setCsvText] = useState("");
  const [parsedRows, setParsedRows] = useState<RecordInput[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  function handleTextChange(value: string) {
    setCsvText(value);
    if (!value.trim()) {
      setParsedRows([]);
      setParseError(null);
      return;
    }
    const result = parseCsvRecords(value);
    setParsedRows(result.records);
    setParseError(result.error ?? null);
  }

  function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      handleTextChange(text);
    };
    reader.readAsText(file);
  }

  function downloadSampleTemplate() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zolvit-import-template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleSubmit() {
    if (isSubmitting || parsedRows.length === 0 || parseError) return;
    setIsSubmitting(true);
    const ok = await onImport(parsedRows);
    setIsSubmitting(false);
    if (ok) {
      setCsvText("");
      setParsedRows([]);
      setParseError(null);
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="surface-card max-h-[90vh] w-full max-w-3xl overflow-y-auto p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="csv-import-title"
                className="font-display text-lg font-bold text-ink"
              >
                Batch Import Records (CSV)
              </h2>
              <p className="text-xs text-inkSecondary">
                Upload or paste CSV rows with columns:{" "}
                <span className="font-mono text-ink">
                  full_name, email, department, role
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close CSV import"
            className="rounded-lg p-1.5 text-inkMuted transition hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="btn-secondary cursor-pointer py-2 text-xs">
              <Upload className="h-3.5 w-3.5" />
              Choose CSV File
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleTextChange(SAMPLE_CSV)}
                className="btn-secondary py-2 text-xs"
              >
                Load Sample Data
              </button>
              <button
                type="button"
                onClick={downloadSampleTemplate}
                className="btn-secondary py-2 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Template
              </button>
            </div>
          </div>

          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="Paste CSV text here..."
            className="input-base w-full font-mono text-xs"
          />

          {parseError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{parseError}</span>
            </div>
          )}

          {parsedRows.length > 0 && !parseError && (
            <div className="elevated-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 text-xs">
                <span className="font-semibold text-ink">
                  Preview ({parsedRows.length} rows ready)
                </span>
                <span className="font-mono text-teal-400">
                  Transactional MySQL Insert
                </span>
              </div>
              <div className="max-h-48 overflow-auto">
                <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-xs">
                  <thead className="bg-surface text-inkSecondary">
                    <tr>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">Email</th>
                      <th className="px-3 py-2">Department</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {parsedRows.slice(0, 10).map((row, index) => (
                      <tr key={`${row.email}-${index}`}>
                        <td className="px-3 py-2 font-medium text-ink">
                          {row.full_name}
                        </td>
                        <td className="px-3 py-2 text-inkSecondary">
                          {row.email}
                        </td>
                        <td className="px-3 py-2 text-inkSecondary">
                          {row.department}
                        </td>
                        <td className="px-3 py-2 font-mono text-teal-400">
                          {row.record_type}
                        </td>
                        <td className="px-3 py-2 text-inkSecondary">
                          {row.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || parsedRows.length === 0 || Boolean(parseError)}
            className="btn-primary"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Import {parsedRows.length > 0 ? `${parsedRows.length} Records` : "CSV"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
