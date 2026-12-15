import type {
  RecordInput,
  RecordStatus,
  RecordType,
  UserRole,
} from "./types";
import { RECORD_STATUSES, RECORD_TYPES, USER_ROLES } from "./types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const STATUS_SET = new Set<string>(RECORD_STATUSES);
const TYPE_SET = new Set<string>(RECORD_TYPES);
const ROLE_SET = new Set<string>(USER_ROLES);

export function normalizeRecordStatus(value: unknown): RecordStatus | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return STATUS_SET.has(trimmed) ? (trimmed as RecordStatus) : null;
}

export function normalizeRecordType(value: unknown): RecordType | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return TYPE_SET.has(trimmed) ? (trimmed as RecordType) : null;
}

export function normalizeUserRole(value: unknown): UserRole | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().toLowerCase();
  return ROLE_SET.has(trimmed) ? (trimmed as UserRole) : null;
}

export function validateRecordInput(body: unknown): {
  data?: RecordInput;
  error?: string;
} {
  if (!body || typeof body !== "object") {
    return { error: "Invalid request payload." };
  }

  const raw = body as Record<string, unknown>;
  const full_name = typeof raw.full_name === "string" ? raw.full_name.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  const department = typeof raw.department === "string" ? raw.department.trim() : "";
  const role = typeof raw.role === "string" ? raw.role.trim() : "";

  const record_type =
    raw.record_type === undefined || raw.record_type === ""
      ? "Employee"
      : normalizeRecordType(raw.record_type);
  const status =
    raw.status === undefined || raw.status === ""
      ? "Active"
      : normalizeRecordStatus(raw.status);

  const employeeCodeRaw =
    typeof raw.employee_code === "string" ? raw.employee_code.trim().toUpperCase() : "";
  const phoneRaw = typeof raw.phone === "string" ? raw.phone.trim() : "";
  const locationRaw = typeof raw.location === "string" ? raw.location.trim() : "";
  const startDateRaw = typeof raw.start_date === "string" ? raw.start_date.trim() : "";
  const skillsRaw = typeof raw.skills === "string" ? raw.skills.trim() : "";
  const notesRaw = typeof raw.notes === "string" ? raw.notes.trim() : "";

  let manager_id: number | null = null;
  if (raw.manager_id !== undefined && raw.manager_id !== null && raw.manager_id !== "") {
    const parsedManager = Number(raw.manager_id);
    if (!Number.isSafeInteger(parsedManager) || parsedManager <= 0) {
      return { error: "Manager ID must be a valid positive record ID." };
    }
    manager_id = parsedManager;
  }

  if (!full_name || !email || !department || !role) {
    return {
      error: "Full Name, Email, Department, and Role are all required.",
    };
  }

  if (full_name.length > 150) {
    return { error: "Full Name must be 150 characters or fewer." };
  }
  if (email.length > 150 || !EMAIL_REGEX.test(email)) {
    return { error: "Please enter a valid email address (max 150 characters)." };
  }
  if (department.length > 100) {
    return { error: "Department must be 100 characters or fewer." };
  }
  if (role.length > 100) {
    return { error: "Role must be 100 characters or fewer." };
  }
  if (!record_type) {
    return {
      error: `Type must be one of: ${RECORD_TYPES.join(", ")}.`,
    };
  }
  if (!status) {
    return {
      error: `Status must be one of: ${RECORD_STATUSES.join(", ")}.`,
    };
  }
  if (employeeCodeRaw.length > 32) {
    return { error: "Employee Code must be 32 characters or fewer." };
  }
  if (phoneRaw.length > 40) {
    return { error: "Phone must be 40 characters or fewer." };
  }
  if (locationRaw.length > 100) {
    return { error: "Location must be 100 characters or fewer." };
  }
  if (startDateRaw && !DATE_REGEX.test(startDateRaw)) {
    return { error: "Start Date must follow YYYY-MM-DD format." };
  }
  if (skillsRaw.length > 255) {
    return { error: "Skills must be 255 characters or fewer." };
  }
  if (notesRaw.length > 1000) {
    return { error: "Notes must be 1000 characters or fewer." };
  }

  const normalizedSkills = skillsRaw
    ? skillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .join(", ")
    : null;

  return {
    data: {
      employee_code: employeeCodeRaw || null,
      full_name,
      email,
      department,
      role,
      record_type,
      status,
      phone: phoneRaw || null,
      location: locationRaw || null,
      manager_id,
      start_date: startDateRaw || null,
      skills: normalizedSkills,
      notes: notesRaw || null,
    },
  };
}

export function parseRecordId(idParam: string): number | null {
  if (!/^\d+$/.test(idParam)) {
    return null;
  }
  const id = Number(idParam);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function parseIdArray(raw: unknown, maxCount = 200): number[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > maxCount) {
    return null;
  }
  const ids = new Set<number>();
  for (const item of raw) {
    if (typeof item !== "number" || !Number.isSafeInteger(item) || item <= 0) {
      return null;
    }
    ids.add(item);
  }
  return Array.from(ids);
}

export async function parseJsonBody(
  request: Request
): Promise<{ body?: unknown; error?: string }> {
  try {
    const body: unknown = await request.json();
    return { body };
  } catch {
    return { error: "Invalid JSON request body." };
  }
}

export function logSanitizedError(context: string, error: unknown): void {
  if (error && typeof error === "object") {
    const err = error as { name?: unknown; code?: unknown };
    const details = {
      context,
      name: typeof err.name === "string" ? err.name : "Error",
      code: typeof err.code === "string" ? err.code : undefined,
    };
    console.error("[API Error]", JSON.stringify(details));
    return;
  }
  console.error("[API Error]", JSON.stringify({ context }));
}

export function getSafeErrorMessage(_error: unknown, fallback: string): string {
  return fallback;
}
