import { NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { logActivity } from "@/lib/activity";
import { canWriteRecords, getSessionFromCookies } from "@/lib/auth";
import { initDb } from "@/lib/db";
import {
  RECORD_STATUSES,
  RECORD_TYPES,
  type ManagerOption,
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
interface ManagerPacket extends RowDataPacket, ManagerOption {}
interface SummaryPacket extends RowDataPacket {
  total: number;
  active_count: number;
  onboarding_count: number;
  on_leave_count: number;
  inactive_count: number;
  trashed_count: number;
  unassigned_manager_count: number;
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
  id: "r.id",
  employee_code: "r.employee_code",
  full_name: "r.full_name",
  email: "r.email",
  department: "r.department",
  role: "r.role",
  record_type: "r.record_type",
  status: "r.status",
  created_at: "r.created_at",
  updated_at: "r.updated_at",
};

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
    const trashed = searchParams.get("trashed") === "true";
    const unassignedManager = searchParams.get("unassignedManager") === "true";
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

    const whereClauses: string[] = [
      trashed ? "r.deleted_at IS NOT NULL" : "r.deleted_at IS NULL",
    ];
    const params: (string | number)[] = [];

    if (search) {
      const like = `%${search}%`;
      if (/^\d+$/.test(search)) {
        whereClauses.push(
          "(r.id = ? OR r.full_name LIKE ? OR r.email LIKE ? OR r.department LIKE ? OR r.role LIKE ? OR COALESCE(r.employee_code, '') LIKE ? OR COALESCE(r.skills, '') LIKE ? OR COALESCE(r.location, '') LIKE ?)"
        );
        params.push(Number(search), like, like, like, like, like, like, like);
      } else {
        whereClauses.push(
          "(r.full_name LIKE ? OR r.email LIKE ? OR r.department LIKE ? OR r.role LIKE ? OR COALESCE(r.employee_code, '') LIKE ? OR COALESCE(r.skills, '') LIKE ? OR COALESCE(r.location, '') LIKE ?)"
        );
        params.push(like, like, like, like, like, like, like);
      }
    }

    if (department) {
      whereClauses.push("r.department = ?");
      params.push(department);
    }

    if (statusParam) {
      const normalizedStatus = normalizeRecordStatus(statusParam);
      if (normalizedStatus) {
        whereClauses.push("r.status = ?");
        params.push(normalizedStatus);
      }
    }

    if (typeParam) {
      const normalizedType = normalizeRecordType(typeParam);
      if (normalizedType) {
        whereClauses.push("r.record_type = ?");
        params.push(normalizedType);
      }
    }

    if (unassignedManager && !trashed) {
      whereClauses.push("r.manager_id IS NULL");
    }

    const whereSql = `WHERE ${whereClauses.join(" AND ")}`;
    const sortColumn = SORT_COLUMN_MAP[sortByParam] ?? "r.id";
    const orderSql = `ORDER BY ${sortColumn} ${sortDirParam}, r.id DESC`;

    const pool = await initDb();

    const [countRows] = await pool.query<CountPacket[]>(
      `SELECT COUNT(*) AS total FROM records r ${whereSql}`,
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

    const [managerRows] = await pool.query<ManagerPacket[]>(
      `SELECT id, full_name, role, department
       FROM records
       WHERE deleted_at IS NULL
       ORDER BY full_name ASC`
    );

    const [summaryRows] = await pool.query<SummaryPacket[]>(
      `SELECT
        SUM(CASE WHEN deleted_at IS NULL THEN 1 ELSE 0 END) AS total,
        SUM(CASE WHEN deleted_at IS NULL AND status = 'Active' THEN 1 ELSE 0 END) AS active_count,
        SUM(CASE WHEN deleted_at IS NULL AND status = 'Onboarding' THEN 1 ELSE 0 END) AS onboarding_count,
        SUM(CASE WHEN deleted_at IS NULL AND status = 'On Leave' THEN 1 ELSE 0 END) AS on_leave_count,
        SUM(CASE WHEN deleted_at IS NULL AND status = 'Inactive' THEN 1 ELSE 0 END) AS inactive_count,
        SUM(CASE WHEN deleted_at IS NOT NULL THEN 1 ELSE 0 END) AS trashed_count,
        SUM(CASE WHEN deleted_at IS NULL AND manager_id IS NULL THEN 1 ELSE 0 END) AS unassigned_manager_count,
        COUNT(DISTINCT CASE WHEN deleted_at IS NULL THEN department ELSE NULL END) AS departments_count,
        SUM(CASE WHEN deleted_at IS NULL AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) AS recent_count
       FROM records`
    );

    const [deptRows] = await pool.query<DeptGroupPacket[]>(
      `SELECT department, COUNT(*) AS count
       FROM records
       WHERE deleted_at IS NULL
       GROUP BY department
       ORDER BY count DESC, department ASC`
    );

    const [statusRows] = await pool.query<StatusGroupPacket[]>(
      `SELECT status, COUNT(*) AS count
       FROM records
       WHERE deleted_at IS NULL
       GROUP BY status`
    );

    const [typeRows] = await pool.query<TypeGroupPacket[]>(
      `SELECT record_type, COUNT(*) AS count
       FROM records
       WHERE deleted_at IS NULL
       GROUP BY record_type`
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
      trashedCount: Number(summary?.trashed_count ?? 0),
      unassignedManagerCount: Number(summary?.unassigned_manager_count ?? 0),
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
      managers: managerRows,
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
    if (!canWriteRecords(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Viewer role has read-only directory access." },
        { status: 403 }
      );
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

    const [dupRows] = await pool.query<CountPacket[]>(
      "SELECT COUNT(*) AS total FROM records WHERE LOWER(email) = ? AND deleted_at IS NULL",
      [data.email.toLowerCase()]
    );
    if (Number(dupRows[0]?.total ?? 0) > 0) {
      return NextResponse.json(
        { error: `An active record with email ${data.email} already exists.` },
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
      `INSERT INTO records
        (employee_code, full_name, email, department, role, record_type, status, phone, location, manager_id, start_date, skills, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      ]
    );

    if (!data.employee_code) {
      const autoCode = `ZLV-${String(result.insertId).padStart(4, "0")}`;
      await pool.query("UPDATE records SET employee_code = ? WHERE id = ?", [
        autoCode,
        result.insertId,
      ]);
    }

    const [rows] = await pool.query<RecordPacket[]>(
      `${RECORD_SELECT_SQL} WHERE r.id = ? LIMIT 1`,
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
