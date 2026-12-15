import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import {
  canAdminRecords,
  canWriteRecords,
  getSessionFromCookies,
} from "@/lib/auth";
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
interface CountPacket extends RowDataPacket {
  total: number;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

const RECORD_SELECT_SQL = `
  SELECT
    r.id,
    r.employee_code,
    r.full_name,
    r.email,
    r.department,
    r.role,
    r.record_type,
    r.status,
    r.phone,
    r.location,
    r.manager_id,
    m.full_name AS manager_name,
    r.start_date,
    r.skills,
    r.notes,
    r.deleted_at,
    r.created_at,
    r.updated_at
  FROM records r
  LEFT JOIN records m ON r.manager_id = m.id AND m.deleted_at IS NULL
`;

export async function PUT(request: Request, context: RouteContext) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canWriteRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Viewer role has read-only directory access." },
        { status: 403 }
      );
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

    if (data.manager_id === id) {
      return NextResponse.json(
        { error: "A person cannot report to themselves." },
        { status: 400 }
      );
    }

    const pool = await initDb();

    const [dupRows] = await pool.query<CountPacket[]>(
      "SELECT COUNT(*) AS total FROM records WHERE LOWER(email) = ? AND id <> ? AND deleted_at IS NULL",
      [data.email.toLowerCase(), id]
    );
    if (Number(dupRows[0]?.total ?? 0) > 0) {
      return NextResponse.json(
        { error: `Another active record already uses ${data.email}.` },
        { status: 409 }
      );
    }

    if (data.manager_id) {
      const [mgrRows] = await pool.query<CountPacket[]>(
        "SELECT COUNT(*) AS total FROM records WHERE id = ? AND deleted_at IS NULL",
        [data.manager_id]
      );
      if (Number(mgrRows[0]?.total ?? 0) === 0) {
        return NextResponse.json(
          { error: "Selected manager record was not found." },
          { status: 400 }
        );
      }
    }

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE records
       SET employee_code = COALESCE(?, employee_code),
           full_name = ?,
           email = ?,
           department = ?,
           role = ?,
           record_type = ?,
           status = ?,
           phone = ?,
           location = ?,
           manager_id = ?,
           start_date = ?,
           skills = ?,
           notes = ?
       WHERE id = ?`,
      [
        data.employee_code ?? null,
        data.full_name,
        data.email,
        data.department,
        data.role,
        data.record_type,
        data.status,
        data.phone,
        data.location,
        data.manager_id ?? null,
        data.start_date ?? null,
        data.skills ?? null,
        data.notes,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE r.id = ? LIMIT 1`,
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
    if (!canWriteRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Viewer role has read-only directory access." },
        { status: 403 }
      );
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

    const raw = parsed.body as { status?: unknown; restore?: unknown };
    const pool = await initDb();

    if (raw.restore === true) {
      const [result] = await pool.query<ResultSetHeader>(
        "UPDATE records SET deleted_at = NULL WHERE id = ? AND deleted_at IS NOT NULL",
        [id]
      );
      if (result.affectedRows === 0) {
        return NextResponse.json(
          { error: "Archived record not found." },
          { status: 404 }
        );
      }

      const [rows] = await pool.query<RecordPacket[]>(
        `${RECORD_SELECT_SQL} WHERE r.id = ? LIMIT 1`,
        [id]
      );

      await logActivity(pool, {
        actor: session.username,
        action: "RESTORE",
        entityType: "record",
        entityId: id,
        summary: `Restored ${rows[0]?.full_name ?? `record #${id}`} from archive`,
      });

      return NextResponse.json({ record: rows[0] });
    }

    const status = normalizeRecordStatus(raw.status);
    if (!status) {
      return NextResponse.json(
        { error: "Invalid record status value." },
        { status: 400 }
      );
    }

    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE records SET status = ? WHERE id = ? AND deleted_at IS NULL",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE r.id = ? LIMIT 1`,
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
      { error: getSafeErrorMessage(error, "Failed to update record.") },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canWriteRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot archive or delete records." },
        { status: 403 }
      );
    }

    const { id: idParam } = await context.params;
    const id = parseRecordId(idParam);
    if (!id) {
      return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get("permanent") === "true";

    if (permanent && !canAdminRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only admins can permanently purge records." },
        { status: 403 }
      );
    }

    const pool = await initDb();
    const [existing] = await pool.query<RecordPacket[]>(
      "SELECT full_name FROM records WHERE id = ? LIMIT 1",
      [id]
    );

    if (existing.length === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    if (permanent) {
      await pool.query("UPDATE records SET manager_id = NULL WHERE manager_id = ?", [
        id,
      ]);
      await pool.query<ResultSetHeader>("DELETE FROM records WHERE id = ?", [id]);

      await logActivity(pool, {
        actor: session.username,
        action: "PURGE",
        entityType: "record",
        entityId: id,
        summary: `Permanently purged record #${id} (${existing[0].full_name})`,
      });

      return NextResponse.json({ deleted: true, permanent: true, id });
    }

    const [result] = await pool.query<ResultSetHeader>(
      "UPDATE records SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { error: "Record is already archived." },
        { status: 404 }
      );
    }

    await logActivity(pool, {
      actor: session.username,
      action: "ARCHIVE",
      entityType: "record",
      entityId: id,
      summary: `Archived record #${id} (${existing[0].full_name}) to Trash`,
    });

    return NextResponse.json({ deleted: true, archived: true, id });
  } catch (error) {
    logSanitizedError("DELETE /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to delete record.") },
      { status: 500 }
    );
  }
}
