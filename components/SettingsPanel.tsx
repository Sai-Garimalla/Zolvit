"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Database,
  KeyRound,
  Loader2,
  RefreshCw,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import {
  USER_ROLES,
  type AuthUser,
  type RecordStats,
  type TeamUserItem,
  type UserRole,
} from "@/lib/types";
import { RoleBadge } from "./RecordBadges";
import type { ToastType } from "./ToastContainer";

interface SettingsPanelProps {
  user: AuthUser;
  stats: RecordStats;
  onNotify: (type: ToastType, message: string) => void;
  onUnauthorized: () => void;
}

export default function SettingsPanel({
  user,
  stats,
  onNotify,
  onUnauthorized,
}: SettingsPanelProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [healthStatus, setHealthStatus] = useState<"checking" | "ok" | "error">(
    "checking"
  );
  const [latencyMs, setLatencyMs] = useState<number | null>(null);

  const [teamUsers, setTeamUsers] = useState<TeamUserItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const isAdmin = user.role === "admin";

  async function checkHealth() {
    setHealthStatus("checking");
    const start = performance.now();
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setHealthStatus(res.ok ? "ok" : "error");
    } catch {
      setLatencyMs(null);
      setHealthStatus("error");
    }
  }

  const loadTeamUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { users?: TeamUserItem[] };
      if (res.ok && Array.isArray(data.users)) {
        setTeamUsers(data.users);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin, onUnauthorized]);

  useEffect(() => {
    void checkHealth();
    void loadTeamUsers();
  }, [loadTeamUsers]);

  async function handleUserAccessUpdate(
    targetId: number,
    patch: { role?: UserRole; is_active?: boolean }
  ) {
    setUpdatingUserId(targetId);
    try {
      const res = await fetch(`/api/users/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        user?: { id: number; role: UserRole; is_active: boolean };
        error?: string;
      };
      if (!res.ok || !data.user) {
        onNotify("error", data.error || "Failed to update user access.");
        return;
      }
      setTeamUsers((prev) =>
        prev.map((u) =>
          u.id === targetId
            ? {
                ...u,
                role: data.user?.role ?? u.role,
                is_active: data.user?.is_active ?? u.is_active,
              }
            : u
        )
      );
      onNotify("success", "Updated workspace user access.");
    } catch {
      onNotify("error", "Network error updating user access.");
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (newPassword.length < 6) {
      onNotify("error", "New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify("error", "New passwords do not match.");
      return;
    }

    setIsUpdating(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (res.status === 401) {
        const data = (await res.json()) as { error?: string };
        if (data.error === "Unauthorized") {
          onUnauthorized();
          return;
        }
        onNotify("error", data.error || "Current password is incorrect.");
        return;
      }

      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        onNotify("error", data.error || "Failed to update password.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onNotify("success", "Password updated and recorded in audit log.");
    } catch {
      onNotify("error", "Network error while updating password.");
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          Security, RBAC &amp; System Diagnostics
        </h2>
        <p className="text-sm text-inkSecondary">
          Manage your password, inspect MySQL pool latency, and govern team
          access roles.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="surface-card p-6 lg:col-span-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-500/30 bg-teal-500/10 text-teal-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  Update Password
                </h3>
                <p className="text-xs text-inkSecondary">
                  Account: <span className="font-mono text-ink">@{user.username}</span>
                </p>
              </div>
            </div>
            <RoleBadge role={user.role} />
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Current Password
              </label>
              <input
                id="current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isUpdating}
                className="input-base w-full"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                New Password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isUpdating}
                className="input-base w-full"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-new-password"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isUpdating}
                className="input-base w-full"
                placeholder="Re-enter new password"
              />
            </div>

            <button
              type="submit"
              disabled={isUpdating}
              className="btn-primary w-full sm:w-auto"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Update Password
                </>
              )}
            </button>
          </form>
        </section>

        <section className="surface-card flex flex-col justify-between p-6 lg:col-span-6">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
                  <Database className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">
                    MySQL Database Health
                  </h3>
                  <p className="text-xs text-inkSecondary">
                    Real-time check via <span className="font-mono">/api/health</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void checkHealth()}
                className="btn-secondary py-1.5 text-xs"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    healthStatus === "checking" ? "animate-spin" : ""
                  }`}
                />
                Ping
              </button>
            </div>

            <div className="space-y-3">
              <div className="elevated-card flex items-center justify-between p-4">
                <span className="text-xs font-medium text-inkSecondary">
                  Pool Status
                </span>
                {healthStatus === "checking" ? (
                  <span className="font-mono text-xs text-inkSecondary">
                    Checking...
                  </span>
                ) : healthStatus === "ok" ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Connected {latencyMs !== null ? `(${latencyMs}ms)` : ""}
                  </span>
                ) : (
                  <span className="font-mono text-xs font-semibold text-rose-400">
                    Disconnected
                  </span>
                )}
              </div>

              <div className="elevated-card flex items-center justify-between p-4">
                <span className="text-xs font-medium text-inkSecondary">
                  Active Session
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink">
                  <UserCheck className="h-3.5 w-3.5 text-teal-400" />
                  User #{user.id} · {user.role.toUpperCase()}
                </span>
              </div>

              <div className="elevated-card flex items-center justify-between p-4">
                <span className="text-xs font-medium text-inkSecondary">
                  Directory &amp; Archive
                </span>
                <span className="font-mono text-xs font-semibold text-ink">
                  {stats.total} active · {stats.trashedCount} archived
                </span>
              </div>
            </div>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-inkSecondary">
            Schema migrations and indexes are verified automatically by{" "}
            <span className="font-mono text-ink">initDb()</span> on pool boot.
          </p>
        </section>
      </div>

      {/* Admin RBAC Team Management */}
      <section className="surface-card p-6">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Team &amp; Role Access Control (RBAC)
              </h3>
              <p className="text-xs text-inkSecondary">
                Admins control directory permissions (`admin` full + purge,
                `manager` write/archive, `viewer` read-only).
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => void loadTeamUsers()}
              disabled={loadingUsers}
              className="btn-secondary py-1.5 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingUsers ? "animate-spin" : ""}`}
              />
              Refresh Team
            </button>
          )}
        </div>

        {!isAdmin ? (
          <div className="elevated-card flex items-center gap-3 p-4 text-xs text-inkSecondary">
            <Users className="h-4 w-4 text-teal-400" />
            <span>
              Your account has <strong className="text-ink">{user.role}</strong>{" "}
              permissions. Contact an <strong className="text-ink">admin</strong>{" "}
              to manage workspace team roles.
            </span>
          </div>
        ) : loadingUsers && teamUsers.length === 0 ? (
          <div className="flex items-center gap-2 py-8 text-xs text-inkSecondary">
            <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
            Loading workspace accounts...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[var(--border-subtle)] text-left text-xs">
              <thead className="font-mono uppercase text-inkSecondary">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Access Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {teamUsers.map((member) => {
                  const isSelf = member.id === user.id;
                  const busy = updatingUserId === member.id;
                  return (
                    <tr key={member.id}>
                      <td className="px-4 py-3 font-medium text-ink">
                        @{member.username}{" "}
                        {isSelf && (
                          <span className="ml-1 font-mono text-[10px] text-teal-400">
                            (you)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <RoleBadge role={member.role} />
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {member.is_active ? (
                          <span className="text-emerald-400">Active</span>
                        ) : (
                          <span className="text-rose-400">Suspended</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={member.role}
                            disabled={busy || isSelf}
                            aria-label={`Change role for ${member.username}`}
                            onChange={(e) =>
                              void handleUserAccessUpdate(member.id, {
                                role: e.target.value as UserRole,
                              })
                            }
                            className="input-base py-1 pl-2.5 pr-6 text-xs"
                          >
                            {USER_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busy || isSelf}
                            onClick={() =>
                              void handleUserAccessUpdate(member.id, {
                                is_active: !member.is_active,
                              })
                            }
                            className="btn-secondary py-1 px-2.5 text-xs"
                          >
                            {member.is_active ? "Suspend" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
