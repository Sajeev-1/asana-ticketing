import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ListTodo,
  Star,
} from "lucide-react";
import { greeting, todayHeading } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import {
  bucketMyTasks,
  useMyTasks,
  useNotifications,
} from "@/store/selectors";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { EmptyState } from "@/components/common/EmptyState";
import { StatTile } from "@/components/charts/ChartPrimitives";
import { ProjectCard } from "@/components/project/ProjectCard";
import { TaskRow } from "@/components/task/TaskRow";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/date";

export function HomePage() {
  const currentUserId = useCurrentUserId();
  const users = useDataStore((state) => state.users);
  const projects = useDataStore((state) => state.projects);
  const me = users.find((user) => user.id === currentUserId);
  const myTasks = useMyTasks(currentUserId);
  const buckets = bucketMyTasks(myTasks);
  const notifications = useNotifications(currentUserId).slice(0, 5);
  const { openTask } = useTaskDrawer();

  const favorites = projects.filter((project) => project.isFavorite);
  // Falls through to `later` so the widget never reads empty while the
  // "open tasks" counter above it shows a number.
  const upNext = [
    ...buckets.overdue,
    ...buckets.today,
    ...buckets.upcoming,
    ...buckets.later,
  ].slice(0, 7);

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="text-center">
          <p className="text-[12px] font-medium text-[var(--muted-foreground)]">
            {todayHeading()}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">
            {greeting()}, {me?.name.split(" ")[0]}
          </h1>
        </header>

        <div className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-4">
          <StatTile
            label="Open tasks"
            value={myTasks.filter((task) => !task.completed).length}
            hint="Assigned to you"
            icon={ListTodo}
          />
          <StatTile
            label="Overdue"
            value={buckets.overdue.length}
            hint="Past due date"
            icon={AlertTriangle}
            tone={buckets.overdue.length > 0 ? "danger" : "default"}
          />
          <StatTile
            label="Due today"
            value={buckets.today.length}
            hint="Due today"
            icon={CalendarClock}
            tone="warning"
          />
          <StatTile
            label="Completed"
            value={buckets.completed.length}
            hint="Marked complete"
            icon={CheckCircle2}
            tone="success"
          />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          {/* Up next */}
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
              <Avatar user={me} size="md" />
              <div className="min-w-0 flex-1">
                <h2 className="text-[13px] font-semibold">My tasks</h2>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Overdue, due today and what's coming up
                </p>
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/my-tasks" className="gap-1">
                  View all <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
            {upNext.length > 0 ? (
              <div>
                {upNext.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    onOpen={openTask}
                    showProject
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="You're all caught up"
                description="Nothing overdue or due this week."
                className="m-4 border-none"
              />
            )}
          </Card>

          {/* Activity */}
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
              <h2 className="text-[13px] font-semibold">Recent activity</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/inbox" className="gap-1">
                  Inbox <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
            <ul className="divide-y divide-[var(--border)]">
              {notifications.map((notification) => {
                const actor = users.find(
                  (user) => user.id === notification.actorId,
                );
                return (
                  <li key={notification.id}>
                    <button
                      type="button"
                      onClick={() =>
                        notification.taskId && openTask(notification.taskId)
                      }
                      className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[var(--accent)]/45"
                    >
                      <Avatar user={actor} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[12px] leading-snug">
                          {notification.message}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                          {formatRelative(notification.createdAt)}
                        </p>
                      </div>
                      {!notification.read && (
                        <span className="mt-1 size-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
                      )}
                    </button>
                  </li>
                );
              })}
              {notifications.length === 0 && (
                <li className="px-4 py-8 text-center text-[12px] text-[var(--muted-foreground)]">
                  Nothing new.
                </li>
              )}
            </ul>
          </Card>
        </div>

        {/* Favorites */}
        <section className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <Star className="size-4 text-amber-400" />
            <h2 className="text-[13px] font-semibold">Favorite projects</h2>
            <Button variant="ghost" size="sm" asChild className="ml-auto">
              <Link to="/projects" className="gap-1">
                All projects <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
          {favorites.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {favorites.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Star}
              title="No favorites yet"
              description="Star a project to pin it here and to the sidebar."
            />
          )}
        </section>
      </div>
    </div>
  );
}
