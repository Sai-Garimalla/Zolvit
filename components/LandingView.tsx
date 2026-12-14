"use client";

import {
  ArrowRight,
  Building2,
  Database,
  KeyRound,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

interface LandingViewProps {
  onSignIn: () => void;
  onRegister: () => void;
}

const FEATURES = [
  {
    icon: Users,
    title: "Centralized Directory",
    description:
      "Maintain organized student and employee records with full name, email, department, and role in one unified table.",
    accent: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Search,
    title: "Instant Search & Filters",
    description:
      "Quickly locate records by name, email, role, or ID, and filter across departments with zero page reloads.",
    accent: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Building2,
    title: "Inline Create, Edit & Delete",
    description:
      "Add new entries, edit existing rows directly inline, and safely confirm deletions with real-time notifications.",
    accent: "bg-amber-50 text-amber-600",
  },
  {
    icon: ShieldCheck,
    title: "Protected MySQL Backend",
    description:
      "Every record endpoint is secured behind signed HTTP-only session cookies and backed by relational MySQL storage.",
    accent: "bg-sky-50 text-sky-600",
  },
];

export default function LandingView({
  onSignIn,
  onRegister,
}: LandingViewProps) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-white to-indigo-50/70">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                DirectoryHub
              </span>
              <p className="hidden text-xs text-slate-500 sm:block">
                Student &amp; Employee Records Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRegister}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:inline-flex"
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </button>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <KeyRound className="h-4 w-4" />
              Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <Database className="h-3.5 w-3.5" />
              MySQL-Powered Records Portal
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Manage Student &amp; Employee Records in One Place
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              DirectoryHub brings your organization&apos;s directory together
              with fast search, department filtering, and direct inline editing
              backed by a MySQL database.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:w-auto"
              >
                Sign In to Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onRegister}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                <UserPlus className="h-4 w-4" />
                Create Account
              </button>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div
                    className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {feature.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>DirectoryHub — Student &amp; Employee Records Management</span>
          <span>Powered by Next.js, React &amp; MySQL</span>
        </div>
      </footer>
    </div>
  );
}
