import type { RecordInput } from "./types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRecordInput(body: unknown): {
  data?: RecordInput;
  error?: string;
} {
  if (!body || typeof body !== "object") {
    return { error: "Invalid request payload." };
  }

  const raw = body as Record<string, unknown>;
  const full_name = typeof raw.full_name === "string" ? raw.full_name.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  const department = typeof raw.department === "string" ? raw.department.trim() : "";
  const role = typeof raw.role === "string" ? raw.role.trim() : "";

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

  return {
    data: { full_name, email, department, role },
  };
}

export function parseRecordId(idParam: string): number | null {
  if (!/^\d+$/.test(idParam)) {
    return null;
  }
  const id = Number(idParam);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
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
