import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { useDataStore } from "@/store/data.store";
import { progressOf } from "@/store/selectors";
import { Avatar, AvatarGroup } from "@/components/common/Avatar";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function TeamPage() {
  const users = useDataStore((state) => state.users);
  const teams = useDataStore((state) => state.teams);
  const tasks = useDataStore((state) => state.tasks);
  const projects = useDataStore((state) => state.projects);

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <header>
          <h1 className="text-base font-semibold tracking-tight">Team</h1>
          <p className="text-[12px] text-[var(--muted-foreground)]">
            {users.length} people across {teams.length} teams
          </p>
        </header>

        <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => {
            const members = users.filter((user) =>
              team.memberIds.includes(user.id),
            );
            const teamProjects = projects.filter(
              (project) => project.teamId === team.id,
            );
            return (
              <Card key={team.id} className="p-4">
                <div className="flex items-start gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)]/12 text-[var(--primary)]">
                    <Users className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[14px] font-semibold">{team.name}</h2>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-[var(--muted-foreground)]">
                      {team.description}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <AvatarGroup users={members} max={5} size="sm" />
                  <span className="text-[11px] text-[var(--muted-foreground)]">
                    {teamProjects.length} project
                    {teamProjects.length === 1 ? "" : "s"}
                  </span>
                </div>
              </Card>
            );
          })}
        </section>

        <h2 className="mb-2 mt-8 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          People
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {users.map((user) => {
            const owned = tasks.filter((task) => task.assigneeId === user.id);
            const progress = progressOf(owned);
            return (
              <Link
                key={user.id}
                to={`/team/${user.id}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <Avatar user={user} size="lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold">
                      {user.name}
                    </p>
                    <p className="truncate text-[12px] text-[var(--muted-foreground)]">
                      {user.title}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                    <span>{progress.total} assigned</span>
                    <span>{progress.percent}% done</span>
                  </div>
                  <Progress value={progress.percent} indicatorColor={user.color} />
                </div>
                {progress.overdue > 0 && (
                  <p className="mt-2 text-[11px] text-rose-600 dark:text-rose-300">
                    {progress.overdue} overdue
                  </p>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
