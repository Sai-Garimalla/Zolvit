import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { canWriteRecords, getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { RecordInput } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
  validateRecordInput,
} from "@/lib/validation";

const MAX_IMPORT_ROWS = 250;

interface EmailPacket extends RowDataPacket {
  email: string;
}

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canWriteRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot import records." },
        { status: 403 }
      );
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const body = parsed.body as { records?: unknown };
    if (!Array.isArray(body.records) || body.records.length === 0) {
      return NextResponse.json(
        { error: "Provide at least 1 record to import." },
        { status: 400 }
      );
    }

    if (body.records.length > MAX_IMPORT_ROWS) {
      return NextResponse.json(
        { error: `Import is limited to ${MAX_IMPORT_ROWS} rows per batch.` },
        { status: 400 }
      );
    }

    const validated: RecordInput[] = [];
    const seenEmails = new Set<string>();
    for (let i = 0; i < body.records.length; i += 1) {
      const { data, error } = validateRecordInput(body.records[i]);
      if (error || !data) {
        return NextResponse.json(
          { error: `Row ${i + 1}: ${error || "Invalid record data."}` },
          { status: 400 }
        );
      }
      const lowerEmail = data.email.toLowerCase();
      if (seenEmails.has(lowerEmail)) {
        return NextResponse.json(
          { error: `Row ${i + 1}: Duplicate email ${data.email} inside CSV batch.` },
          { status: 400 }
        );
      }
      seenEmails.add(lowerEmail);
      validated.push(data);
    }

    const pool = await initDb();
    const emails = Array.from(seenEmails);
    const placeholders = emails.map(() => "?").join(", ");
    const [existingEmails] = await pool.query<EmailPacket[]>(
      `SELECT LOWER(email) AS email FROM records WHERE LOWER(email) IN (${placeholders}) AND deleted_at IS NULL`,
      emails
    );
    if (existingEmails.length > 0) {
      return NextResponse.json(
        {
          error: `Email already exists in directory: ${existingEmails[0].email}`,
        },
        { status: 409 }
      );
    }

    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      for (const item of validated) {
        const [res] = await connection.query<ResultSetHeader>(
          `INSERT INTO records
            (employee_code, full_name, email, department, role, record_type, status, phone, location, start_date, skills, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.employee_code ?? null,
            item.full_name,
            item.email,
            item.department,
            item.role,
            item.record_type,
            item.status,
            item.phone,
            item.location,
            item.start_date ?? null,
            item.skills ?? null,
            item.notes,
          ]
        );
        if (!item.employee_code) {
          const autoCode = `ZLV-${String(res.insertId).padStart(4, "0")}`;
          await connection.query(
            "UPDATE records SET employee_code = ? WHERE id = ?",
            [autoCode, res.insertId]
          );
        }
      }

      await connection.commit();
    } catch (txError) {
      await connection.rollback();
      throw txError;
    } finally {
      connection.release();
    }

    await logActivity(pool, {
      actor: session.username,
      action: "IMPORT_CSV",
      entityType: "record",
      summary: `Imported ${validated.length} record(s) via CSV batch`,
    });

    return NextResponse.json({ imported: validated.length }, { status: 201 });
  } catch (error) {
    logSanitizedError("POST /api/records/import", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to import records.") },
      { status: 500 }
    );
  }
}
