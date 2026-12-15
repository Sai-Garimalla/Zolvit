import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { RecordItem } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  normalizeRecordStatus,
  parseJsonBody,
  parseRecordId,
  validateRecordInput,
} from "@/lib/validation";

interface RecordPacket extends RowDataPacket, RecordItem {}

interface RouteContext {
  params: Promise<{ id: string }>;
}

const RECORD_SELECT_SQL =
  "SELECT id, full_name, email, department, role, record_type, status, phone, location, notes, created_at, updated_at FROM records";

export async function PUT(request: Request, context: RouteContext) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: idParam } = await context.params;
    const id = parseRecordId(idParam);
    if (!id) {
      return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const { data, error } = validateRecordInput(parsed.body);
    if (error || !data) {
      return NextResponse.json(
        { error: error || "Invalid record input." },
        { status: 400 }
      );
    }

    const pool = await initDb();
    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE records
       SET full_name = ?, email = ?, department = ?, role = ?, record_type = ?, status = ?, phone = ?, location = ?, notes = ?
       WHERE id = ?`,
      [
        data.full_name,
        data.email,
        data.department,
        data.role,
        data.record_type,
        data.status,
        data.phone,
        data.location,
        data.notes,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE id = ? LIMIT 1`,
      [id]
    );

    await logActivity(pool, {
      actor: session.username,
      action: "UPDATE",
      entityType: "record",
      entityId: id,
      summary: `Updated record #${id} (${data.full_name})`,
    });

    return NextResponse.json({ record: rows[0] });
  } catch (error) {
    logSanitizedError("PUT /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update record.") },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: idParam } = await context.params;
    const id = parseRecordId(idParam);
    if (!id) {
      return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const raw = parsed.body as { status?: unknown };
    const status = normalizeRecordStatus(raw.status);
    if (!status) {
      return NextResponse.json(
        { error: "Invalid record status value." },
        { status: 400 }
      );
    }

    const pool = await initDb();
    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE records SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE id = ? LIMIT 1`,
      [id]
    );

    await logActivity(pool, {
      actor: session.username,
      action: "STATUS_UPDATE",
      entityType: "record",
      entityId: id,
      summary: `Changed status of ${rows[0]?.full_name ?? `record #${id}`} to ${status}`,
    });

    return NextResponse.json({ record: rows[0] });
  } catch (error) {
    logSanitizedError("PATCH /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update record status.") },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: idParam } = await context.params;
    const id = parseRecordId(idParam);
    if (!id) {
      return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    }

    const pool = await initDb();
    const [existing] = await pool.query<RecordPacket[]>(
      "SELECT full_name FROM records WHERE id = ? LIMIT 1",
      [id]
    );

    const [result] = await pool.query<ResultSetHeader>(
      "DELETE FROM records WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    await logActivity(pool, {
      actor: session.username,
      action: "DELETE",
      entityType: "record",
      entityId: id,
      summary: `Deleted record #${id}${existing[0]?.full_name ? ` (${existing[0].full_name})` : ""}`,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    logSanitizedError("DELETE /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to delete record.") },
      { status: 500 }
    );
  }
}
