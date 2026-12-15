import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import {
  RECORD_STATUSES,
  RECORD_TYPES,
  type RecordItem,
  type RecordStats,
  type RecordStatus,
  type RecordType,
} from "@/lib/types";
import {
  getSafeErrorMessage,
  logSanitizedError,
  normalizeRecordStatus,
  normalizeRecordType,
  parseJsonBody,
  validateRecordInput,
} from "@/lib/validation";

interface RecordPacket extends RowDataPacket, RecordItem {}
interface CountPacket extends RowDataPacket {
  total: number;
}
interface SummaryPacket extends RowDataPacket {
  total: number;
  active_count: number;
  onboarding_count: number;
  on_leave_count: number;
  inactive_count: number;
  departments_count: number;
  recent_count: number;
}
interface DeptGroupPacket extends RowDataPacket {
  department: string;
  count: number;
}
interface StatusGroupPacket extends RowDataPacket {
  status: string;
  count: number;
}
interface TypeGroupPacket extends RowDataPacket {
  record_type: string;
  count: number;
}

const SORT_COLUMN_MAP: Record<string, string> = {
  id: "id",
  full_name: "full_name",
  email: "email",
  department: "department",
  role: "role",
  record_type: "record_type",
  status: "status",
  created_at: "created_at",
  updated_at: "updated_at",
};

const RECORD_SELECT_SQL =
  "SELECT id, full_name, email, department, role, record_type, status, phone, location, notes, created_at, updated_at FROM records";

export async function GET(request: Request) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") ?? "").trim();
    const department = (searchParams.get("department") ?? "").trim();
    const statusParam = searchParams.get("status");
    const typeParam = searchParams.get("record_type");
    const sortByParam = searchParams.get("sortBy") ?? "id";
    const sortDirParam =
      (searchParams.get("sortDir") ?? "desc").toLowerCase() === "asc"
        ? "ASC"
        : "DESC";

    const exportAll = searchParams.get("all") === "true";
    const pageRaw = Number(searchParams.get("page") ?? "1");
    const limitRaw = Number(searchParams.get("limit") ?? "25");
    const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
    const limit = exportAll
      ? 1000
      : Number.isFinite(limitRaw) && limitRaw >= 1
      ? Math.min(200, Math.floor(limitRaw))
      : 25;

    const whereClauses: string[] = [];
    const params: (string | number)[] = [];

    if (search) {
      const like = `%${search}%`;
      if (/^\d+$/.test(search)) {
        whereClauses.push(
          "(id = ? OR full_name LIKE ? OR email LIKE ? OR department LIKE ? OR role LIKE ? OR COALESCE(location, '') LIKE ?)"
        );
        params.push(Number(search), like, like, like, like, like);
      } else {
        whereClauses.push(
          "(full_name LIKE ? OR email LIKE ? OR department LIKE ? OR role LIKE ? OR COALESCE(location, '') LIKE ?)"
        );
        params.push(like, like, like, like, like);
      }
    }

    if (department) {
      whereClauses.push("department = ?");
      params.push(department);
    }

    if (statusParam) {
      const normalizedStatus = normalizeRecordStatus(statusParam);
      if (normalizedStatus) {
        whereClauses.push("status = ?");
        params.push(normalizedStatus);
      }
    }

    if (typeParam) {
      const normalizedType = normalizeRecordType(typeParam);
      if (normalizedType) {
        whereClauses.push("record_type = ?");
        params.push(normalizedType);
      }
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
    const sortColumn = SORT_COLUMN_MAP[sortByParam] ?? "id";
    const orderSql = `ORDER BY ${sortColumn} ${sortDirParam}, id DESC`;

    const pool = await initDb();

    const [countRows] = await pool.query<CountPacket[]>(
      `SELECT COUNT(*) AS total FROM records ${whereSql}`,
      params
    );
    const total = Number(countRows[0]?.total ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} ${whereSql} ${orderSql} LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [summaryRows] = await pool.query<SummaryPacket[]>(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN status = 'Onboarding' THEN 1 ELSE 0 END) AS onboarding_count,
        SUM(CASE WHEN status = 'On Leave' THEN 1 ELSE 0 END) AS on_leave_count,
        SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactive_count,
        COUNT(DISTINCT department) AS departments_count,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS recent_count
       FROM records`
    );

    const [deptRows] = await pool.query<DeptGroupPacket[]>(
      `SELECT department, COUNT(*) AS count
       FROM records
       GROUP BY department
       ORDER BY count DESC, department ASC`
    );

    const [statusRows] = await pool.query<StatusGroupPacket[]>(
      `SELECT status, COUNT(*) AS count FROM records GROUP BY status`
    );

    const [typeRows] = await pool.query<TypeGroupPacket[]>(
      `SELECT record_type, COUNT(*) AS count FROM records GROUP BY record_type`
    );

    const summary = summaryRows[0];
    const statusMap = new Map<string, number>(
      statusRows.map((row) => [row.status, Number(row.count)])
    );
    const typeMap = new Map<string, number>(
      typeRows.map((row) => [row.record_type, Number(row.count)])
    );

    const stats: RecordStats = {
      total: Number(summary?.total ?? 0),
      active: Number(summary?.active_count ?? 0),
      onboarding: Number(summary?.onboarding_count ?? 0),
      onLeave: Number(summary?.on_leave_count ?? 0),
      inactive: Number(summary?.inactive_count ?? 0),
      departmentsCount: Number(summary?.departments_count ?? 0),
      recentCount: Number(summary?.recent_count ?? 0),
      byDepartment: deptRows.map((row) => ({
        department: row.department,
        count: Number(row.count),
      })),
      byStatus: RECORD_STATUSES.map((status: RecordStatus) => ({
        status,
        count: statusMap.get(status) ?? 0,
      })),
      byType: RECORD_TYPES.map((record_type: RecordType) => ({
        record_type,
        count: typeMap.get(record_type) ?? 0,
      })),
    };

    const departments = deptRows
      .map((row) => row.department)
      .sort((a, b) => a.localeCompare(b));

    return NextResponse.json({
      records: rows,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
      departments,
      stats,
    });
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
      `INSERT INTO records
        (full_name, email, department, role, record_type, status, phone, location, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      ]
    );

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE id = ? LIMIT 1`,
      [result.insertId]
    );

    await logActivity(pool, {
      actor: session.username,
      action: "CREATE",
      entityType: "record",
      entityId: result.insertId,
      summary: `Created ${data.record_type} record for ${data.full_name} (${data.department})`,
    });

    return NextResponse.json({ record: rows[0] }, { status: 201 });
  } catch (error) {
    logSanitizedError("POST /api/records", error);
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to create record.") },
      { status: 500 }
    );
  }
}
