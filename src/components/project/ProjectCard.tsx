import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { progressOf } from "@/store/selectors";
import { AvatarGroup } from "@/components/common/Avatar";
import { HealthPill } from "@/components/common/Chips";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Project } from "@/types";

export function ProjectCard({ project }: { project: Project }) {
  const users = useDataStore((state) => state.users);
  const allTasks = useDataStore((state) => state.tasks);
  const tasks = useMemo(
    () => allTasks.filter((task) => task.projectId === project.id),
    [allTasks, project.id],
  );
  const toggleFavorite = useDataStore((state) => state.toggleFavorite);

  const progress = progressOf(tasks);
  const members = users.filter((user) => project.memberIds.includes(user.id));

  return (
    <Card className="group relative overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-md">
      <span
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: project.color }}
      />
      <Link to={`/projects/${project.id}/board`} className="block p-4 pt-5">
        <div className="flex items-start gap-3">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ backgroundColor: project.color }}
          >
            {project.name.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[14px] font-semibold">{project.name}</h3>
            <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--muted-foreground)]">
              {project.description}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
            <span>{progress.percent}% complete</span>
            <span>
              {progress.completed}/{progress.total} tasks
            </span>
          </div>
          <Progress value={progress.percent} indicatorColor={project.color} />
        </div>

        <div className="mt-4 flex items-center gap-2">
          <HealthPill health={project.health} />
          {progress.overdue > 0 && (
            <span className="rounded-full bg-rose-500/12 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-300">
              {progress.overdue} overdue
            </span>
          )}
          <div className="ml-auto">
            <AvatarGroup users={members} max={3} size="sm" />
          </div>
        </div>

        <p className="mt-3 text-[11px] text-[var(--muted-foreground)]">
          Due {formatShortDate(project.dueDate)}
        </p>
      </Link>

      <button
        type="button"
        onClick={() => toggleFavorite(project.id)}
        className="absolute right-3 top-4 opacity-0 transition-opacity group-hover:opacity-100 data-[fav=true]:opacity-100"
        data-fav={project.isFavorite}
        aria-label={project.isFavorite ? "Remove from favorites" : "Add to favorites"}
      >
        <Star
          className={cn(
            "size-4",
            project.isFavorite
              ? "fill-amber-400 text-amber-400"
              : "text-[var(--muted-foreground)]",
          )}
        />
      </button>
    </Card>
  );
}
