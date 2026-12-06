import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  CalendarRange,
  GanttChartSquare,
  LayoutList,
  ListChecks,
  PieChart,
  Star,
  Trello,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useProjectProgress } from "@/store/selectors";
import { AvatarGroup } from "@/components/common/Avatar";
import { HealthPill } from "@/components/common/Chips";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { SubtaskTemplateDialog } from "./SubtaskTemplateDialog";
import type { Project } from "@/types";

const TABS = [
  { to: "list", label: "List", icon: LayoutList },
  { to: "board", label: "Board", icon: Trello },
  { to: "calendar", label: "Calendar", icon: CalendarRange },
  { to: "timeline", label: "Timeline", icon: GanttChartSquare },
  { to: "dashboard", label: "Dashboard", icon: PieChart },
] as const;

export function ProjectHeader({ project }: { project: Project }) {
  const users = useDataStore((state) => state.users);
  const toggleFavorite = useDataStore((state) => state.toggleFavorite);
  const progress = useProjectProgress(project.id);
  const members = users.filter((user) => project.memberIds.includes(user.id));
  const owner = users.find((user) => user.id === project.ownerId);
  const [templateOpen, setTemplateOpen] = useState(false);

  return (
    <div className="shrink-0 border-b border-[var(--border)] bg-[var(--background)] px-4 pt-3">
      <div className="flex flex-wrap items-start gap-3">
        <span
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
          style={{ backgroundColor: project.color }}
        >
          {project.name.slice(0, 1)}
        </span>

        {/* A minimum width forces the action cluster to wrap to its own line
            rather than squeezing the project name down to nothing. */}
        <div className="min-w-[min(100%,11rem)] flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="truncate text-base font-semibold tracking-tight">
              {project.name}
            </h1>
            <button
              type="button"
              onClick={() => toggleFavorite(project.id)}
              aria-label={
                project.isFavorite ? "Remove from favorites" : "Add to favorites"
              }
            >
              <Star
                className={cn(
                  "size-4 transition-colors",
                  project.isFavorite
                    ? "fill-amber-400 text-amber-400"
                    : "text-[var(--muted-foreground)] hover:text-amber-400",
                )}
              />
            </button>
            <HealthPill health={project.health} />
          </div>
          <p className="mt-0.5 line-clamp-1 max-w-3xl text-[12px] text-[var(--muted-foreground)]">
            {project.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="hidden w-40 md:block">
            <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
              <span>{progress.percent}% complete</span>
              <span>
                {progress.completed}/{progress.total}
              </span>
            </div>
            <Progress value={progress.percent} indicatorColor={project.color} />
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="rounded-lg px-1 py-1 hover:bg-[var(--accent)]">
                <AvatarGroup users={members} max={4} size="md" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-2">
              <p className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                <Users className="size-3" /> Project members
              </p>
              <ul className="space-y-0.5">
                {members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-[var(--accent)]"
                  >
                    <span
                      className="flex size-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                      style={{ backgroundColor: member.color }}
                    >
                      {member.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">{member.name}</p>
                      <p className="truncate text-[11px] text-[var(--muted-foreground)]">
                        {member.title}
                      </p>
                    </div>
                    {member.id === project.ownerId && (
                      <span className="text-[10px] text-[var(--muted-foreground)]">
                        owner
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setTemplateOpen(true)}
            title="Subtasks added to every new ticket in this project"
          >
            <ListChecks className="size-3.5" />
            <span className="hidden sm:inline">Checklist</span>
            {project.subtaskTemplate.length > 0 && (
              <span className="rounded-full bg-[var(--primary)]/15 px-1.5 text-[10px] font-semibold text-[var(--primary)]">
                {project.subtaskTemplate.length}
              </span>
            )}
          </Button>

          <Button variant="outline" size="sm" className="hidden lg:inline-flex">
            Share
          </Button>
        </div>
      </div>

      <SubtaskTemplateDialog
        project={project}
        open={templateOpen}
        onOpenChange={setTemplateOpen}
      />

      <div className="mt-3 flex items-center justify-between gap-3">
        <nav className="-mb-px flex items-center gap-0.5 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={`/projects/${project.id}/${tab.to}`}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "border-[var(--primary)] text-[var(--primary)]"
                    : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]",
                )
              }
            >
              <tab.icon className="size-3.5" />
              {tab.label}
            </NavLink>
          ))}
        </nav>

        <p className="hidden shrink-0 pb-2 text-[11px] text-[var(--muted-foreground)] xl:block">
          Owner {owner?.name} · Due {formatShortDate(project.dueDate)}
        </p>
      </div>
    </div>
  );
}
