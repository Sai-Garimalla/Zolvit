"use client";

import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  KeyRound,
  Layers,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";

interface LandingViewProps {
  onSignIn: () => void;
  onRegister: () => void;
}

const CAPABILITIES = [
  {
    icon: BarChart3,
    title: "Live Directory Analytics",
    description:
      "Track headcount by department, onboarding velocity, and active status ratios in real time from MySQL aggregations.",
    badge: "Insights",
    accent: "text-teal-400 bg-teal-500/10 border-teal-500/20",
  },
  {
    icon: Layers,
    title: "Server-Side Scale & Filtering",
    description:
      "Paginated queries, multi-column sorting, status & category facets, and card or table views built for large directories.",
    badge: "Performance",
    accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
  },
  {
    icon: FileSpreadsheet,
    title: "Bulk Operations & CSV Pipelines",
    description:
      "Select multiple people to update status or archive in bulk, export filtered CSV reports, and batch-import records safely.",
    badge: "Workflows",
    accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  {
    icon: Activity,
    title: "Full Audit Activity Timeline",
    description:
      "Every create, edit, status change, CSV import, and sign-in is automatically recorded to a persistent MySQL audit log.",
    badge: "Governance",
    accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
  },
];

const PREVIEW_ROWS = [
  {
    name: "Maya Lin",
    role: "Staff Systems Engineer",
    dept: "Engineering",
    status: "Active",
    statusClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    name: "Elena Rostova",
    role: "Principal UX Designer",
    dept: "Product Design",
    status: "Onboarding",
    statusClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    name: "Aarav Sharma",
    role: "Senior Student",
    dept: "Computer Science",
    status: "Active",
    statusClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
];

export default function LandingView({
  onSignIn,
  onRegister,
}: LandingViewProps) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-canvas text-ink">
      {/* Ambient architectural grid & glow */}
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-teal-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-[360px] w-[420px] rounded-full bg-amber-500/10 blur-[120px]" />

      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg shadow-teal-500/20">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
                  Zolvit
                </span>
                <span className="rounded-md border border-teal-500/30 bg-teal-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-400">
                  v2.0
                </span>
              </div>
              <p className="hidden text-xs text-inkSecondary sm:block">
                People &amp; Operations Directory
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={onRegister}
              className="btn-secondary hidden sm:inline-flex"
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </button>
            <button type="button" onClick={onSignIn} className="btn-primary">
              <KeyRound className="h-4 w-4" />
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-400">
                <Sparkles className="h-3.5 w-3.5" />
                MySQL-Backed Directory Command Center
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Precision directory operations at{" "}
                <span className="bg-gradient-to-r from-teal-400 via-emerald-400 to-amber-300 bg-clip-text text-transparent">
                  organization scale.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-inkSecondary sm:text-lg">
                Manage students, employees, faculty, and contractors in one
                unified MySQL workspace—complete with server-side pagination,
                analytics, bulk workflows, CSV pipelines, and audit trails.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={onSignIn}
                  className="btn-primary px-6 py-3 text-sm"
                >
                  Open Workspace
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onRegister}
                  className="btn-secondary px-6 py-3 text-sm"
                >
                  <UserPlus className="h-4 w-4" />
                  Create Admin Account
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-inkSecondary">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                  HTTP-only HMAC sessions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                  Auto-migrating MySQL pool
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
                  CSV Import &amp; Export
                </span>
              </div>
            </div>

            {/* Interactive Workspace Preview Mockup */}
            <div className="lg:col-span-6">
              <div className="surface-card relative overflow-hidden p-5 shadow-2xl shadow-black/40 sm:p-6">
                <div className="mb-5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 font-mono text-xs text-inkSecondary">
                      zolvit://workspace/overview
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    MySQL Live
                  </span>
                </div>

                <div className="mb-5 grid grid-cols-3 gap-3">
                  <div className="elevated-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-inkSecondary">
                      <span>Directory</span>
                      <Users className="h-3.5 w-3.5 text-teal-400" />
                    </div>
                    <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                      1,248
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-emerald-400">
                      +12% this mo
                    </p>
                  </div>

                  <div className="elevated-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-inkSecondary">
                      <span>Active Rate</span>
                      <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                    </div>
                    <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                      94.2%
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-inkSecondary">
                      6 departments
                    </p>
                  </div>

                  <div className="elevated-card p-3.5">
                    <div className="flex items-center justify-between text-xs text-inkSecondary">
                      <span>Audit Events</span>
                      <Activity className="h-3.5 w-3.5 text-sky-400" />
                    </div>
                    <p className="mt-1.5 font-display text-2xl font-bold text-ink">
                      342
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-teal-400">
                      Verified log
                    </p>
                  </div>
                </div>

                <div className="elevated-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium text-inkSecondary">
                    <span>Recent Records</span>
                    <span className="font-mono text-[11px] text-teal-400">
                      6 indexed fields
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {PREVIEW_ROWS.map((row) => (
                      <div
                        key={row.name}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 font-display text-xs font-bold text-teal-300">
                            {row.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </div>
                          <div>
                            <p className="font-semibold text-ink">{row.name}</p>
                            <p className="text-[11px] text-inkSecondary">
                              {row.role} · {row.dept}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${row.statusClass}`}
                        >
                          {row.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8"
        >
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-teal-400">
                Platform Architecture
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                Built to scale beyond a simple table
              </h2>
            </div>
            <p className="max-w-md text-sm text-inkSecondary">
              Every query, bulk action, and CSV batch runs through validated
              serverless API routes backed by pooled MySQL connections.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="surface-card group p-6 transition duration-200 hover:-translate-y-0.5 hover:border-teal-500/40"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${feature.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-inkMuted">
                      {feature.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-ink">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-inkSecondary">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-surface/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-inkSecondary sm:flex-row sm:px-6 lg:px-8">
          <span>Zolvit Directory — People &amp; Operations Management</span>
          <span className="font-mono">Next.js 15 · React 19 · MySQL</span>
        </div>
      </footer>
    </div>
  );
}
