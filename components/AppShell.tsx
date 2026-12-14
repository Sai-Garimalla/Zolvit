"use client";

import { useCallback, useState } from "react";
import DashboardView from "./DashboardView";
import LandingView from "./LandingView";
import LoginView, { type AuthMode } from "./LoginView";
import ToastContainer, {
  type ToastMessage,
  type ToastType,
} from "./ToastContainer";
import type { AuthUser } from "@/lib/types";

interface AppShellProps {
  initialUser: AuthUser | null;
}

export default function AppShell({ initialUser }: AppShellProps) {
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [authView, setAuthView] = useState<"landing" | AuthMode>("landing");
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastType, message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4000);
    },
    [dismissToast]
  );

  return (
    <>
      {user ? (
        <DashboardView
          user={user}
          onLogout={() => {
            setUser(null);
            setAuthView("landing");
          }}
          onNotify={notify}
        />
      ) : authView === "landing" ? (
        <LandingView
          onSignIn={() => setAuthView("login")}
          onRegister={() => setAuthView("register")}
        />
      ) : (
        <LoginView
          initialMode={authView}
          onLoginSuccess={(authenticatedUser) => setUser(authenticatedUser)}
          onNotify={notify}
          onBack={() => setAuthView("landing")}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
