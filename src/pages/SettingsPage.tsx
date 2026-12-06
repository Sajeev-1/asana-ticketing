import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Database, Moon, RotateCcw, Sun, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { useDataStore } from "@/store/data.store";
import { useAuthStore } from "@/store/auth.store";
import { useUiStore } from "@/store/ui.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar } from "@/components/common/Avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

export function SettingsPage() {
  const currentUserId = useCurrentUserId();
  const users = useDataStore((state) => state.users);
  const tasks = useDataStore((state) => state.tasks);
  const projects = useDataStore((state) => state.projects);
  const comments = useDataStore((state) => state.comments);
  const resetDemoData = useDataStore((state) => state.resetDemoData);
  const auth = useAuthStore((state) => state.auth);

  const theme = useUiStore((state) => state.theme);
  const setTheme = useUiStore((state) => state.setTheme);
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const me = users.find((user) => user.id === currentUserId);

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-3xl px-4 py-6">
        <h1 className="text-base font-semibold tracking-tight">Settings</h1>
        <p className="text-[12px] text-[var(--muted-foreground)]">
          Preferences for this browser. Everything is stored locally.
        </p>

        {/* Profile */}
        <Card className="mt-5 p-5">
          <h2 className="text-[13px] font-semibold">Profile</h2>
          <div className="mt-4 flex items-center gap-4">
            <Avatar user={me} size="xl" />
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full name</Label>
                <Input value={me?.name ?? ""} readOnly />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={me?.email ?? ""} readOnly />
              </div>
            </div>
          </div>

          <Separator className="my-4" />

          <div>
            <Label className="mb-2 block">Signed in as</Label>
            <dl className="grid gap-x-6 gap-y-2 text-[12px] sm:grid-cols-2">
              <div className="flex justify-between gap-3 sm:block">
                <dt className="text-[var(--muted-foreground)]">Username</dt>
                <dd className="font-medium">{auth?.username ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3 sm:block">
                <dt className="text-[var(--muted-foreground)]">Company</dt>
                <dd className="font-medium">{auth?.company ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3 sm:block">
                <dt className="text-[var(--muted-foreground)]">Group</dt>
                <dd className="font-medium">{auth?.group || "—"}</dd>
              </div>
            </dl>
          </div>
        </Card>

        {/* Appearance */}
        <Card className="mt-4 p-5">
          <h2 className="text-[13px] font-semibold">Appearance</h2>

          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium">Dark mode</p>
              <p className="text-[12px] text-[var(--muted-foreground)]">
                Switch between the light and dark palette.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="size-4 text-[var(--muted-foreground)]" />
              <Switch
                checked={theme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                aria-label="Toggle dark mode"
              />
              <Moon className="size-4 text-[var(--muted-foreground)]" />
            </div>
          </div>

          <Separator className="my-4" />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-[13px] font-medium">Collapsed sidebar</p>
              <p className="text-[12px] text-[var(--muted-foreground)]">
                Show icons only in the left navigation.
              </p>
            </div>
            <Switch
              checked={sidebarCollapsed}
              onCheckedChange={toggleSidebar}
              aria-label="Toggle collapsed sidebar"
            />
          </div>
        </Card>

        {/* Data */}
        <Card className="mt-4 p-5">
          <h2 className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Database className="size-4 text-[var(--muted-foreground)]" />
            Demo data
          </h2>
          <p className="mt-1 text-[12px] text-[var(--muted-foreground)]">
            This app is UI-only. All data lives in your browser's localStorage —
            no server, no network calls.
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Projects", projects.length],
              ["Tasks", tasks.length],
              ["Comments", comments.length],
              ["People", users.length],
            ].map(([label, value]) => (
              <div
                key={label as string}
                className="rounded-lg border border-[var(--border)] px-3 py-2"
              >
                <dd className="text-lg font-semibold leading-none">{value}</dd>
                <dt className="mt-1 text-[11px] text-[var(--muted-foreground)]">
                  {label}
                </dt>
              </div>
            ))}
          </dl>

          <Button
            variant="outline"
            className="mt-4 gap-1.5"
            onClick={() => setConfirmOpen(true)}
          >
            <RotateCcw /> Reset demo data
          </Button>
        </Card>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-4 text-[var(--destructive)]" />
              Reset demo data?
            </DialogTitle>
            <DialogDescription>
              Every task, comment and project you've created or edited will be
              discarded and the original seed data restored. This can't be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                resetDemoData();
                setConfirmOpen(false);
                toast.success("Demo data restored");
                navigate("/home");
              }}
            >
              Reset everything
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
