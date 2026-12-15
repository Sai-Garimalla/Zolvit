import type { Pool } from "mysql2/promise";

export async function logActivity(
  pool: Pool,
  params: {
    actor: string;
    action: string;
    entityType?: string;
    entityId?: number | null;
    summary: string;
  }
): Promise<void> {
  try {
    const summary = params.summary.slice(0, 255);
    await pool.query(
      `INSERT INTO activity_logs (actor, action, entity_type, entity_id, summary)
       VALUES (?, ?, ?, ?, ?)`,
      [
        params.actor.slice(0, 100),
        params.action.slice(0, 50),
        (params.entityType ?? "record").slice(0, 50),
        params.entityId ?? null,
        summary,
      ]
    );
  } catch {
    // Activity logging should never fail the primary request
  }
}
