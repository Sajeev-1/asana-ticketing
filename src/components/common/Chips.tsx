import { CalendarDays, Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  HEALTH_CLASS,
  HEALTH_LABEL,
  PRIORITY_CLASS,
  PRIORITY_LABEL,
} from "@/lib/constants";
import { formatDueLabel, isDueToday, isOverdue } from "@/lib/date";
import type { Priority, ProjectHealth, Tag } from "@/types";

export function PriorityBadge({
  priority,
  className,
  showIcon = true,
}: {
  priority: Priority;
  className?: string;
  showIcon?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        PRIORITY_CLASS[priority],
        className,
      )}
    >
      {showIcon && <Flag className="size-3" />}
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function HealthPill({
  health,
  className,
}: {
  health: ProjectHealth;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
        HEALTH_CLASS[health],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {HEALTH_LABEL[health]}
    </span>
  );
}

export function DueDateChip({
  dueDate,
  completed = false,
  className,
  showIcon = true,
}: {
  dueDate: string | null;
  completed?: boolean;
  className?: string;
  showIcon?: boolean;
}) {
  if (!dueDate) return null;
  const overdue = isOverdue(dueDate, completed);
  const today = isDueToday(dueDate) && !completed;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-medium",
        overdue
          ? "bg-rose-500/12 text-rose-600 dark:text-rose-300"
          : today
            ? "bg-amber-500/12 text-amber-700 dark:text-amber-300"
            : "text-[var(--muted-foreground)]",
        completed && "line-through opacity-60",
        className,
      )}
    >
      {showIcon && <CalendarDays className="size-3" />}
      {formatDueLabel(dueDate)}
    </span>
  );
}

export function TagChip({ tag, className }: { tag: Tag; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        className,
      )}
      style={{ backgroundColor: `${tag.color}1f`, color: tag.color }}
    >
      {tag.name}
    </span>
  );
}

export function ProjectDot({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", className)}
      style={{ backgroundColor: color }}
    />
  );
}
