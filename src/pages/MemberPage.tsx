import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Mail, UserX } from "lucide-react";
import { useDataStore } from "@/store/data.store";
import { bucketMyTasks, progressOf } from "@/store/selectors";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { ProjectDot } from "@/components/common/Chips";
import { EmptyState } from "@/components/common/EmptyState";
import { StatTile } from "@/components/charts/ChartPrimitives";
import { TaskRow } from "@/components/task/TaskRow";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, CheckCircle2, ListTodo } from "lucide-react";

export function MemberPage() {
  const { memberId } = useParams();
  const users = useDataStore((state) => state.users);
  const teams = useDataStore((state) => state.teams);
  const projects = useDataStore((state) => state.projects);
  const tasks = useDataStore((state) => state.tasks);
  const { openTask } = useTaskDrawer();

  const user = users.find((item) => item.id === memberId);

  if (!user) {
    return (
      <div className="p-8">
        <EmptyState
          icon={UserX}
          title="Person not found"
          description="This teammate is no longer in the workspace."
        />
      </div>
    );
  }

  const owned = tasks.filter((task) => task.assigneeId === user.id);
  const progress = progressOf(owned);
  const buckets = bucketMyTasks(owned);
  const memberProjects = projects.filter((project) =>
    project.memberIds.includes(user.id),
  );
  const memberTeams = teams.filter((team) => team.memberIds.includes(user.id));

  const open = [
    ...buckets.overdue,
    ...buckets.today,
    ...buckets.upcoming,
    ...buckets.later,
  ];

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <Button variant="ghost" size="sm" asChild className="mb-3 -ml-2 gap-1.5">
          <Link to="/team">
            <ArrowLeft className="size-3.5" /> Team
          </Link>
        </Button>

        <header className="flex flex-wrap items-center gap-4">
          <Avatar user={user} size="xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold tracking-tight">{user.name}</h1>
            <p className="text-[13px] text-[var(--muted-foreground)]">
              {user.title}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[var(--muted-foreground)]">
              <Mail className="size-3.5" />
              {user.email}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {memberTeams.map((team) => (
              <span
                key={team.id}
                className="rounded-full bg-[var(--muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--muted-foreground)]"
              >
                {team.name}
              </span>
            ))}
          </div>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-3">
          <StatTile
            label="Assigned"
            value={progress.total}
            hint="Tasks assigned"
            icon={ListTodo}
          />
          <StatTile
            label="Completed"
            value={`${progress.percent}%`}
            hint={`${progress.completed} completed`}
            icon={CheckCircle2}
            tone="success"
          />
          <StatTile
            label="Overdue"
            value={progress.overdue}
            hint="Past due date"
            icon={AlertTriangle}
            tone={progress.overdue > 0 ? "danger" : "default"}
          />
        </div>

        <section className="mt-6">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            Projects
          </h2>
          <div className="flex flex-wrap gap-2">
            {memberProjects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}/board`}
                className="flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--accent)]/45"
              >
                <ProjectDot color={project.color} />
                {project.name}
              </Link>
            ))}
            {memberProjects.length === 0 && (
              <p className="text-[12px] text-[var(--muted-foreground)]">
                Not a member of any project yet.
              </p>
            )}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            Open tasks · {open.length}
          </h2>
          {open.length > 0 ? (
            <Card className="overflow-hidden">
              {open.map((task) => (
                <TaskRow key={task.id} task={task} onOpen={openTask} showProject />
              ))}
            </Card>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No open tasks"
              description={`${user.name.split(" ")[0]} has nothing outstanding.`}
            />
          )}
        </section>
      </div>
    </div>
  );
}
