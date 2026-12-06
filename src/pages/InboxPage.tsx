import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AtSign,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  MessageSquare,
  UserPlus,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { isToday, isYesterday } from "date-fns";
import { cn } from "@/lib/utils";
import { formatRelative, toDate } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useNotifications } from "@/store/selectors";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { ProjectDot } from "@/components/common/Chips";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AppNotification, NotificationType } from "@/types";

const ICONS: Record<NotificationType, LucideIcon> = {
  assigned: UserPlus,
  mentioned: AtSign,
  commented: MessageSquare,
  "due-soon": Clock,
  completed: CheckCircle2,
  "added-to-project": UserPlus,
};

function groupLabel(createdAt: string) {
  const date = toDate(createdAt);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return "Earlier";
}

export function InboxPage() {
  const currentUserId = useCurrentUserId();
  const notifications = useNotifications(currentUserId);
  const users = useDataStore((state) => state.users);
  const projects = useDataStore((state) => state.projects);
  const markRead = useDataStore((state) => state.markNotificationRead);
  const markAllRead = useDataStore((state) => state.markAllNotificationsRead);
  const clearNotification = useDataStore((state) => state.clearNotification);
  const { openTask } = useTaskDrawer();

  const [tab, setTab] = useState<"all" | "unread">("all");

  const visible = tab === "unread"
    ? notifications.filter((item) => !item.read)
    : notifications;

  const grouped = useMemo(() => {
    const groups: Record<string, AppNotification[]> = {};
    for (const item of visible) {
      (groups[groupLabel(item.createdAt)] ||= []).push(item);
    }
    return groups;
  }, [visible]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--border)] px-4 py-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight">Inbox</h1>
          <p className="text-[12px] text-[var(--muted-foreground)]">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
              : "You're all caught up"}
          </p>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as "all" | "unread")}
          className="ml-auto"
        >
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread</TabsTrigger>
          </TabsList>
        </Tabs>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => markAllRead(currentUserId)}
          disabled={unreadCount === 0}
        >
          <CheckCheck /> Mark all read
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
        <div className="mx-auto max-w-3xl space-y-5">
          {visible.length === 0 && (
            <EmptyState
              icon={Bell}
              title={tab === "unread" ? "No unread notifications" : "Inbox zero"}
              description="Updates on tasks you're assigned to or following will land here."
            />
          )}

          {["Today", "Yesterday", "Earlier"].map((label) => {
            const items = grouped[label];
            if (!items || items.length === 0) return null;
            return (
              <section key={label}>
                <h2 className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  {label}
                </h2>
                <Card className="overflow-hidden">
                  {items.map((notification) => {
                    const actor = users.find(
                      (user) => user.id === notification.actorId,
                    );
                    const project = projects.find(
                      (item) => item.id === notification.projectId,
                    );
                    const Icon = ICONS[notification.type];
                    return (
                      <div
                        key={notification.id}
                        className={cn(
                          "group flex items-start gap-3 border-b border-[var(--border)] px-3 py-3 transition-colors last:border-b-0 hover:bg-[var(--accent)]/45",
                          !notification.read && "bg-[var(--primary)]/[0.035]",
                        )}
                      >
                        <span className="relative mt-0.5">
                          <Avatar user={actor} size="md" />
                          <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-[var(--background)] text-[var(--muted-foreground)] ring-1 ring-[var(--border)]">
                            <Icon className="size-2.5" />
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            markRead(notification.id);
                            if (notification.taskId) openTask(notification.taskId);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="text-[13px] leading-snug">
                            {notification.message}
                          </p>
                          <p className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
                            {formatRelative(notification.createdAt)}
                            {project && (
                              <>
                                <span>·</span>
                                <Link
                                  to={`/projects/${project.id}/board`}
                                  className="inline-flex items-center gap-1 hover:text-[var(--foreground)]"
                                  onClick={(event) => event.stopPropagation()}
                                >
                                  <ProjectDot color={project.color} />
                                  {project.name}
                                </Link>
                              </>
                            )}
                          </p>
                        </button>

                        {!notification.read && (
                          <span
                            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--primary)]"
                            aria-label="Unread"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => clearNotification(notification.id)}
                          className="mt-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                          aria-label="Dismiss notification"
                        >
                          <X className="size-3.5 text-[var(--muted-foreground)]" />
                        </button>
                      </div>
                    );
                  })}
                </Card>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
