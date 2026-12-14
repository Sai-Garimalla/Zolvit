import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { RecordItem } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
  parseRecordId,
  validateRecordInput,
} from "@/lib/validation";

interface RecordPacket extends RowDataPacket, RecordItem {}

interface RouteContext {
  params: Promise<{ id: string }>;
}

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
      "UPDATE records SET full_name = ?, email = ?, department = ?, role = ? WHERE id = ?",
      [data.full_name, data.email, data.department, data.role, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    const [rows] = await pool.query<RecordPacket[]>(
      "SELECT id, full_name, email, department, role, created_at FROM records WHERE id = ? LIMIT 1",
      [id]
    );

    return NextResponse.json({ record: rows[0] });
  } catch (error) {
    logSanitizedError("PUT /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update record.") },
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
    const [result] = await pool.query<ResultSetHeader>(
      "DELETE FROM records WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: "Record not found." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    logSanitizedError("DELETE /api/records/[id]", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to delete record.") },
      { status: 500 }
    );
  }
}
