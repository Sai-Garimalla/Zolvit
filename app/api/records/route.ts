import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import type { RecordItem } from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  parseJsonBody,
  validateRecordInput,
} from "@/lib/validation";

interface RecordPacket extends RowDataPacket, RecordItem {}

export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const pool = await initDb();
    const [rows] = await pool.query<RecordPacket[]>(
      "SELECT id, full_name, email, department, role, created_at FROM records ORDER BY id DESC"
    );

    return NextResponse.json({ records: rows });
  } catch (error) {
    logSanitizedError("GET /api/records", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to fetch records.") },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      "INSERT INTO records (full_name, email, department, role) VALUES (?, ?, ?, ?)",
      [data.full_name, data.email, data.department, data.role]
    );

    const [rows] = await pool.query<RecordPacket[]>(
      "SELECT id, full_name, email, department, role, created_at FROM records WHERE id = ? LIMIT 1",
      [result.insertId]
    );

    return NextResponse.json({ record: rows[0] }, { status: 201 });
  } catch (error) {
    logSanitizedError("POST /api/records", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to create record.") },
      { status: 500 }
    );
  }
}
