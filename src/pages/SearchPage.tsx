import { Link, useSearchParams } from "react-router-dom";
import { SearchX } from "lucide-react";
import { useSearch } from "@/store/selectors";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { EmptyState } from "@/components/common/EmptyState";
import { ProjectCard } from "@/components/project/ProjectCard";
import { TaskRow } from "@/components/task/TaskRow";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const results = useSearch(query);
  const { openTask } = useTaskDrawer();

  const total =
    results.tasks.length + results.projects.length + results.users.length;

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <h1 className="text-base font-semibold tracking-tight">Search</h1>
        <Input
          autoFocus
          value={query}
          onChange={(event) => {
            const next = new URLSearchParams(searchParams);
            if (event.target.value) next.set("q", event.target.value);
            else next.delete("q");
            setSearchParams(next, { replace: true });
          }}
          placeholder="Search tasks, projects and people…"
          className="mt-3 h-10"
        />

        {query && (
          <p className="mt-2 text-[12px] text-[var(--muted-foreground)]">
            {total} result{total === 1 ? "" : "s"} for “{query}”
          </p>
        )}

        {query && total === 0 && (
          <EmptyState
            icon={SearchX}
            title="No matches"
            description="Try a shorter or different search term."
            className="mt-6"
          />
        )}

        {results.tasks.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Tasks · {results.tasks.length}
            </h2>
            <Card className="overflow-hidden">
              {results.tasks.map((task) => (
                <TaskRow key={task.id} task={task} onOpen={openTask} showProject />
              ))}
            </Card>
          </section>
        )}

        {results.projects.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Projects · {results.projects.length}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.projects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          </section>
        )}

        {results.users.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              People · {results.users.length}
            </h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {results.users.map((user) => (
                <Link
                  key={user.id}
                  to={`/team/${user.id}`}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] p-3 transition-colors hover:bg-[var(--accent)]/45"
                >
                  <Avatar user={user} size="lg" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold">
                      {user.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                      {user.title}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
