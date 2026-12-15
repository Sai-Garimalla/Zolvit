"use client";

import type { RecordStatus, RecordType, UserRole } from "@/lib/types";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_TONES = [
  "bg-teal-500/15 text-teal-300 border-teal-500/30",
  "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  "bg-sky-500/15 text-sky-300 border-sky-500/30",
  "bg-rose-500/15 text-rose-300 border-rose-500/30",
];

export function getAvatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function StatusBadge({ status }: { status: RecordStatus }) {
  const map: Record<RecordStatus, { pill: string; dot: string }> = {
    Active: {
      pill: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
      dot: "bg-emerald-400",
    },
    Onboarding: {
      pill: "border-amber-500/30 bg-amber-500/10 text-amber-400",
      dot: "bg-amber-400",
    },
    "On Leave": {
      pill: "border-sky-500/30 bg-sky-500/10 text-sky-400",
      dot: "bg-sky-400",
    },
    Inactive: {
      pill: "border-slate-500/30 bg-slate-500/10 text-inkSecondary",
      dot: "bg-slate-400",
    },
  };

  const tone = map[status] ?? map.Active;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tone.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {status}
    </span>
  );
}

export function TypeBadge({ type }: { type: RecordType }) {
  const map: Record<RecordType, string> = {
    Employee: "border-teal-500/25 bg-teal-500/10 text-teal-400",
    Student: "border-amber-500/25 bg-amber-500/10 text-amber-400",
    Faculty: "border-sky-500/25 bg-sky-500/10 text-sky-400",
    Contractor: "border-rose-500/25 bg-rose-500/10 text-rose-400",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
        map[type] ?? map.Employee
      }`}
    >
      {type}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const map: Record<UserRole, string> = {
    admin: "border-amber-500/35 bg-amber-500/15 text-amber-300",
    manager: "border-teal-500/35 bg-teal-500/15 text-teal-300",
    viewer: "border-slate-500/35 bg-slate-500/15 text-inkSecondary",
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
        map[role] ?? map.manager
      }`}
    >
      {role}
    </span>
  );
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
