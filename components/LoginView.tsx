"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import type { AuthUser } from "@/lib/types";
import ThemeToggle from "./ThemeToggle";

export type AuthMode = "login" | "register";

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
  onNotify: (type: "success" | "error" | "info", message: string) => void;
  onBack?: () => void;
  initialMode?: AuthMode;
}

export default function LoginView({
  onLoginSuccess,
  onNotify,
  onBack,
  initialMode = "login",
}: LoginViewProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dbHealth, setDbHealth] = useState<"checking" | "ok" | "error">("checking");

  const isRegister = mode === "register";

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        setDbHealth(res.ok ? "ok" : "error");
      })
      .catch(() => {
        if (active) setDbHealth("error");
      });
    return () => {
      active = false;
    };
  }, []);

  function switchMode(nextMode: AuthMode) {
    if (isSubmitting || nextMode === mode) return;
    setMode(nextMode);
    setConfirmPassword("");
    setError(null);
  }

  function fillDemoCredentials() {
    setMode("login");
    setUsername("admin");
    setPassword("admin123");
    setError(null);
    onNotify("info", "Filled default admin credentials (admin / admin123).");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setError("Please enter both username and password.");
      return;
    }

    if (isRegister) {
      if (trimmedUsername.length < 3) {
        setError("Username must be at least 3 characters.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trimmedUsername, password }),
      });

      const data = (await response.json()) as {
        user?: AuthUser;
        error?: string;
      };

      if (!response.ok || !data.user) {
        const message =
          data.error ||
          (isRegister
            ? "Account creation failed. Please try again."
            : "Sign in failed. Please try again.");
        setError(message);
        onNotify("error", message);
        return;
      }

      onNotify(
        "success",
        isRegister
          ? `Account created! Signed in as ${data.user.username}.`
          : `Signed in as ${data.user.username}.`
      );
      onLoginSuccess(data.user);
    } catch {
      const message = isRegister
        ? "Network error while creating account. Please try again."
        : "Network error while signing in. Please try again.";
      setError(message);
      onNotify("error", message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-4 py-10 text-ink">
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-teal-500/10 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-5 flex items-center justify-between">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-inkSecondary transition hover:text-teal-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Overview
            </button>
          ) : (
            <span />
          )}
          <ThemeToggle compact />
        </div>

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-xl shadow-teal-500/20">
            <Database className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Zolvit Workspace
          </h1>
          <p className="mt-1 text-sm text-inkSecondary">
            People, Departments &amp; Operations Directory
          </p>

          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-surface px-3 py-1 font-mono text-[11px]">
            {dbHealth === "checking" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-inkSecondary" />
                <span className="text-inkSecondary">Checking MySQL pool...</span>
              </>
            ) : dbHealth === "ok" ? (
              <>
                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                <span className="text-emerald-400">MySQL Connected</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-3 w-3 text-amber-400" />
                <span className="text-amber-400">
                  MySQL Disconnected (check .env.local)
                </span>
              </>
            )}
          </div>
        </div>

        <div className="surface-card p-6 shadow-2xl shadow-black/40 sm:p-8">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mb-6 grid grid-cols-2 rounded-xl border border-[var(--border-subtle)] bg-canvas p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegister}
              onClick={() => switchMode("login")}
              disabled={isSubmitting}
              className={`rounded-lg py-2 text-xs font-semibold transition sm:text-sm ${
                !isRegister
                  ? "bg-elevated text-ink shadow-sm"
                  : "text-inkSecondary hover:text-ink"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegister}
              onClick={() => switchMode("register")}
              disabled={isSubmitting}
              className={`rounded-lg py-2 text-xs font-semibold transition sm:text-sm ${
                isRegister
                  ? "bg-elevated text-ink shadow-sm"
                  : "text-inkSecondary hover:text-ink"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="mb-5 flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                {isRegister ? "Create Workspace Account" : "Sign in to Continue"}
              </h2>
              <p className="text-xs text-inkSecondary">
                {isRegister
                  ? "Register credentials stored with bcrypt in MySQL"
                  : "Authenticated via signed HTTP-only session cookie"}
              </p>
            </div>
            {!isRegister && (
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-400 transition hover:bg-amber-500/20"
              >
                <Sparkles className="h-3 w-3" />
                Demo Admin
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  disabled={isSubmitting}
                  className="input-base w-full pl-10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? "At least 6 characters" : "Enter password"}
                  disabled={isSubmitting}
                  className="input-base w-full pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-inkMuted hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {isRegister && (
              <div>
                <label
                  htmlFor="confirm-password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-inkSecondary"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-inkMuted" />
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    disabled={isSubmitting}
                    className="input-base w-full pl-10"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary mt-2 w-full"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isRegister
                    ? "Creating Account..."
                    : "Authenticating & Initializing DB..."}
                </>
              ) : isRegister ? (
                <>
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </>
              ) : (
                <>
                  <KeyRound className="h-4 w-4" />
                  Sign In to Workspace
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
