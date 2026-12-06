import { Loader2 } from "lucide-react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/auth.store";

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  const location = useLocation();

  // Session restore is async. Without this gate every hard refresh would
  // bounce to /login before /auth/me resolves, destroying the deep link.
  if (status === "checking") {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-5 animate-spin text-[var(--muted-foreground)]" />
        <span className="sr-only">Restoring your session…</span>
      </div>
    );
  }

  if (status === "anonymous") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
}
