import type { RecordInput, RecordItem } from "./types";
import { normalizeRecordStatus, normalizeRecordType } from "./validation";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportRecordsToCsv(records: RecordItem[], filename?: string): void {
  const headers = [
    "id",
    "employee_code",
    "full_name",
    "email",
    "department",
    "role",
    "record_type",
    "status",
    "manager_name",
    "phone",
    "location",
    "start_date",
    "skills",
    "notes",
    "created_at",
  ];

  const rows = records.map((record) =>
    [
      record.id,
      record.employee_code ?? "",
      record.full_name,
      record.email,
      record.department,
      record.role,
      record.record_type,
      record.status,
      record.manager_name ?? "",
      record.phone ?? "",
      record.location ?? "",
      record.start_date ?? "",
      record.skills ?? "",
      record.notes ?? "",
      record.created_at,
    ]
      .map(escapeCsvCell)
      .join(",")
  );

  const csvContent = [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    filename ?? `zolvit-directory-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsvRecords(csvText: string): {
  records: RecordInput[];
  error?: string;
} {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    return {
      records: [],
      error: "CSV must include a header row and at least one data row.",
    };
  }

  const headers = parseCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]/g, "_")
  );

  const colIndex = (candidates: string[]) =>
    headers.findIndex((h) => candidates.includes(h));

  const codeIdx = colIndex(["employee_code", "emp_code", "code"]);
  const nameIdx = colIndex(["full_name", "fullname", "name"]);
  const emailIdx = colIndex(["email", "email_address"]);
  const deptIdx = colIndex(["department", "dept"]);
  const roleIdx = colIndex(["role", "title", "position"]);
  const typeIdx = colIndex(["record_type", "type", "category"]);
  const statusIdx = colIndex(["status", "state"]);
  const phoneIdx = colIndex(["phone", "telephone", "mobile"]);
  const locationIdx = colIndex(["location", "city", "office"]);
  const startDateIdx = colIndex(["start_date", "joined", "hire_date"]);
  const skillsIdx = colIndex(["skills", "tags"]);
  const notesIdx = colIndex(["notes", "bio", "description"]);

  if (nameIdx === -1 || emailIdx === -1 || deptIdx === -1 || roleIdx === -1) {
    return {
      records: [],
      error:
        "Missing required columns. Include headers: full_name, email, department, role.",
    };
  }

  const parsed: RecordInput[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const row = parseCsvLine(lines[i]);
    const record_type =
      typeIdx !== -1 ? normalizeRecordType(row[typeIdx]) ?? "Employee" : "Employee";
    const status =
      statusIdx !== -1 ? normalizeRecordStatus(row[statusIdx]) ?? "Active" : "Active";

    parsed.push({
      employee_code: codeIdx !== -1 && row[codeIdx] ? row[codeIdx] : null,
      full_name: row[nameIdx] ?? "",
      email: row[emailIdx] ?? "",
      department: row[deptIdx] ?? "",
      role: row[roleIdx] ?? "",
      record_type,
      status,
      phone: phoneIdx !== -1 && row[phoneIdx] ? row[phoneIdx] : null,
      location: locationIdx !== -1 && row[locationIdx] ? row[locationIdx] : null,
      start_date:
        startDateIdx !== -1 && row[startDateIdx] ? row[startDateIdx] : null,
      skills: skillsIdx !== -1 && row[skillsIdx] ? row[skillsIdx] : null,
      notes: notesIdx !== -1 && row[notesIdx] ? row[notesIdx] : null,
    });
  }

  return { records: parsed };
}
