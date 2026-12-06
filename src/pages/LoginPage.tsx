import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CircleCheckBig, Loader2, LogIn } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { authApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Messages for the ?error= codes the API redirects with after a failed SSO handoff. */
const SSO_ERRORS: Record<string, string> = {
  sso_expired: "That sign-in link has expired. Please sign in below.",
  sso_replay: "That sign-in link has already been used. Please sign in below.",
  sso_invalid: "That sign-in link is not valid. Please sign in below.",
};

export function LoginPage() {
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);
  const login = useAuthStore((state) => state.login);
  const clearError = useAuthStore((state) => state.clearError);

  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [companies, setCompanies] = useState<string[]>([]);
  const [company, setCompany] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);

  const ssoError = SSO_ERRORS[searchParams.get("error") ?? ""];

  useEffect(() => {
    let cancelled = false;
    authApi
      .companies()
      .then((result) => {
        if (cancelled) return;
        setCompanies(result.companies);
        setCompany((current) => current || result.default);
      })
      .catch(() => {
        // The API may be down; the user can still type a company below.
        if (!cancelled) setCompanies([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "authenticated") return <Navigate to="/home" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      await login(company, username, password);
      // Return to the page the guard intercepted, not always /home.
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? "/home", { replace: true });
    } catch {
      // The store holds the message; keep the form mounted so it can be shown.
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)]">
              <CircleCheckBig className="size-5" />
            </span>
            <div>
              <p className="text-base font-semibold tracking-tight">TC Ticketing Tool</p>
              <p className="text-[11px] text-[var(--muted-foreground)]">
                Work management for teams
              </p>
            </div>
          </div>

          <h1 className="text-xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Sign in with your BackOffice username and password.
          </p>

          {(error || ssoError) && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--destructive)]/30 bg-[var(--destructive)]/8 px-3 py-2.5 text-sm text-[var(--destructive)]"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error ?? ssoError}</span>
            </div>
          )}

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="company">Company</Label>
              {companies.length > 0 ? (
                <Select value={company} onValueChange={setCompany}>
                  <SelectTrigger id="company">
                    <SelectValue placeholder="Select a company" />
                  </SelectTrigger>
                  <SelectContent>
                    {companies.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="company"
                  required
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                  placeholder="techcube"
                  autoCapitalize="none"
                  autoCorrect="off"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                required
                // tblUsers.userName is char(10); the API rejects anything longer.
                maxLength={10}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (error) clearError();
                }}
                placeholder="username"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) clearError();
                }}
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full gap-2" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <LogIn className="size-4" />}
              {pending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>
      </div>

      {/* Marketing panel */}
      <div className="relative hidden overflow-hidden bg-[var(--primary)] lg:block">
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white,transparent_45%),radial-gradient(circle_at_80%_60%,white,transparent_40%)]" />
        <div className="relative flex h-full flex-col justify-center px-14 text-[var(--primary-foreground)]">
          <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Every ticket, every deadline, one shared view.
          </h2>
          <p className="mt-4 max-w-md text-sm opacity-85">
            Plan work on a board, track it on a timeline, and see exactly where a
            project stands — without chasing anyone for a status update.
          </p>
          <ul className="mt-8 space-y-3 text-sm opacity-90">
            {[
              "Kanban board with drag-and-drop",
              "List, calendar, timeline and dashboard views",
              "Task detail with subtasks, comments and activity",
              "My Tasks and an inbox that actually fills up",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CircleCheckBig className="size-4 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
