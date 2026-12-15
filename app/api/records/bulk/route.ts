import { NextResponse } from "next/server";
import type { ResultSetHeader } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import {
  getSafeErrorMessage,
  logSanitizedError,
  normalizeRecordStatus,
  parseIdArray,
  parseJsonBody,
} from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = await parseJsonBody(request);
    if (parsed.error || !parsed.body || typeof parsed.body !== "object") {
      return NextResponse.json(
        { error: parsed.error || "Invalid request payload." },
        { status: 400 }
      );
    }

    const body = parsed.body as {
      action?: unknown;
      ids?: unknown;
      status?: unknown;
    };

    const ids = parseIdArray(body.ids);
    if (!ids) {
      return NextResponse.json(
        { error: "Please select between 1 and 200 valid records." },
        { status: 400 }
      );
    }

    const placeholders = ids.map(() => "?").join(", ");
    const pool = await initDb();

    if (body.action === "delete") {
      const [result] = await pool.query<ResultSetHeader>(
        `DELETE FROM records WHERE id IN (${placeholders})`,
        ids
      );

      await logActivity(pool, {
        actor: session.username,
        action: "BULK_DELETE",
        entityType: "record",
        summary: `Bulk deleted ${result.affectedRows} record(s)`,
      });

      return NextResponse.json({
        action: "delete",
        affected: result.affectedRows,
      });
    }

    if (body.action === "update_status") {
      const status = normalizeRecordStatus(body.status);
      if (!status) {
        return NextResponse.json(
          { error: "Please choose a valid target status." },
          { status: 400 }
        );
      }

      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE records SET status = ? WHERE id IN (${placeholders})`,
        [status, ...ids]
      );

      await logActivity(pool, {
        actor: session.username,
        action: "BULK_STATUS",
        entityType: "record",
        summary: `Updated status to ${status} for ${result.affectedRows} record(s)`,
      });

      return NextResponse.json({
        action: "update_status",
        status,
        affected: result.affectedRows,
      });
    }

    return NextResponse.json(
      { error: "Unsupported bulk action." },
      { status: 400 }
    );
  } catch (error) {
    logSanitizedError("POST /api/records/bulk", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Bulk operation failed.") },
      { status: 500 }
    );
  }
}
