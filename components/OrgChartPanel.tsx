"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronRight,
  GitBranch,
  Plus,
  Users,
} from "lucide-react";
import type { RecordItem, UserRole } from "@/lib/types";
import {
  getAvatarTone,
  getInitials,
  StatusBadge,
  TypeBadge,
} from "./RecordBadges";

interface OrgChartPanelProps {
  records: RecordItem[];
  departments: string[];
  userRole: UserRole;
  onInspectRecord: (record: RecordItem) => void;
  onOpenCreate: () => void;
}

interface TreeNode {
  record: RecordItem;
  children: TreeNode[];
}

function OrgTreeBranch({
  node,
  depth,
  onInspect,
}: {
  node: TreeNode;
  depth: number;
  onInspect: (record: RecordItem) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div className={depth > 0 ? "ml-6 border-l border-[var(--border-strong)] pl-5" : ""}>
      <div className="elevated-card mb-3 flex flex-col justify-between gap-3 p-4 transition hover:border-teal-500/40 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-label={expanded ? "Collapse reports" : "Expand reports"}
              className="rounded-lg border border-[var(--border-subtle)] bg-canvas p-1 text-inkSecondary hover:text-ink"
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <span className="h-6 w-6 shrink-0" />
          )}

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-bold ${getAvatarTone(
              node.record.full_name
            )}`}
          >
            {getInitials(node.record.full_name)}
          </div>

          <button
            type="button"
            onClick={() => onInspect(node.record)}
            className="text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-ink hover:text-teal-400">
                {node.record.full_name}
              </span>
              {node.record.employee_code && (
                <span className="font-mono text-[11px] text-inkMuted">
                  {node.record.employee_code}
                </span>
              )}
            </div>
            <p className="text-xs text-inkSecondary">
              {node.record.role} · {node.record.department}
            </p>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pl-9 sm:pl-0">
          {hasChildren && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-canvas px-2 py-0.5 font-mono text-[11px] text-inkSecondary">
              <Users className="h-3 w-3 text-teal-400" />
              {node.children.length} report{node.children.length === 1 ? "" : "s"}
            </span>
          )}
          <TypeBadge type={node.record.record_type} />
          <StatusBadge status={node.record.status} />
        </div>
      </div>

      {hasChildren && expanded && (
        <div className="space-y-1">
          {node.children.map((child) => (
            <OrgTreeBranch
              key={child.record.id}
              node={child}
              depth={depth + 1}
              onInspect={onInspect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrgChartPanel({
  records,
  departments,
  userRole,
  onInspectRecord,
  onOpenCreate,
}: OrgChartPanelProps) {
  const [departmentFilter, setDepartmentFilter] = useState("");
  const canWrite = userRole === "admin" || userRole === "manager";

  const { roots, totalLinked } = useMemo(() => {
    const active = records.filter(
      (r) => !r.deleted_at && (!departmentFilter || r.department === departmentFilter)
    );
    const byId = new Map<number, TreeNode>();
    for (const rec of active) {
      byId.set(rec.id, { record: rec, children: [] });
    }

    const rootNodes: TreeNode[] = [];
    let linkedCount = 0;

    for (const rec of active) {
      const node = byId.get(rec.id);
      if (!node) continue;
      if (rec.manager_id && byId.has(rec.manager_id) && rec.manager_id !== rec.id) {
        byId.get(rec.manager_id)?.children.push(node);
        linkedCount += 1;
      } else {
        rootNodes.push(node);
      }
    }

    return { roots: rootNodes, totalLinked: linkedCount };
  }, [records, departmentFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            Reporting Hierarchy &amp; Org Chart
          </h2>
          <p className="text-sm text-inkSecondary">
            Interactive reporting tree built from MySQL{" "}
            <span className="font-mono text-ink">manager_id</span> links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-inkMuted" />
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter org chart by department"
              className="input-base py-2 pl-9 pr-8 text-xs"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Person
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card p-4">
          <p className="text-xs font-medium text-inkSecondary">Top-Level Nodes</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">
            {roots.length}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-medium text-inkSecondary">
            Reporting Lines Linked
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-teal-400">
            {totalLinked}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-medium text-inkSecondary">
            Departments Represented
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-400">
            {departmentFilter ? 1 : departments.length}
          </p>
        </div>
      </div>

      <section className="surface-card p-5 sm:p-6">
        {roots.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
            <GitBranch className="h-8 w-8 text-inkMuted" />
            <p className="font-display text-sm font-semibold text-ink">
              No people found in this hierarchy slice
            </p>
            <p className="text-xs text-inkSecondary">
              Assign managers in a person&apos;s profile to build nested reporting
              lines.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {roots.map((root) => (
              <OrgTreeBranch
                key={root.record.id}
                node={root}
                depth={0}
                onInspect={onInspectRecord}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
