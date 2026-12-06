import {
  CheckCircle2,
  CircleDot,
  Flag,
  MessageSquare,
  MoveRight,
  Pencil,
  PlusCircle,
  UserPlus,
  CalendarDays,
  ListPlus,
  ListChecks,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatDueLabel, formatRelative } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useTaskActivity } from "@/store/selectors";
import type { Activity, ActivityType } from "@/types";

const ICONS: Record<ActivityType, LucideIcon> = {
  created: PlusCircle,
  completed: CheckCircle2,
  reopened: CircleDot,
  assigned: UserPlus,
  unassigned: UserPlus,
  moved: MoveRight,
  "due-date": CalendarDays,
  priority: Flag,
  commented: MessageSquare,
  "subtask-added": ListPlus,
  description: Pencil,
  renamed: Pencil,
  "template-applied": ListChecks,
};

export function ActivityFeed({ taskId }: { taskId: string }) {
  const activities = useTaskActivity(taskId);
  const users = useDataStore((state) => state.users);

  const nameOf = (id: string | null | undefined) =>
    users.find((user) => user.id === id)?.name ?? "Someone";

  const describe = (item: Activity): string => {
    switch (item.type) {
      case "created":
        return "created this task";
      case "completed":
        return "marked this complete";
      case "reopened":
        return "reopened this task";
      case "assigned":
        return `assigned this to ${nameOf(item.to)}`;
      case "unassigned":
        return "removed the assignee";
      case "moved":
        return `moved this from ${item.from} to ${item.to}`;
      case "due-date":
        return item.to
          ? `set the due date to ${formatDueLabel(item.to)}`
          : "cleared the due date";
      case "priority":
        return `changed priority from ${item.from} to ${item.to}`;
      case "commented":
        return "left a comment";
      case "subtask-added":
        return `added the subtask “${item.to}”`;
      case "description":
        return "updated the description";
      case "renamed":
        return "renamed this task";
      case "template-applied":
        return `added ${item.to} subtask${item.to === "1" ? "" : "s"} from the project checklist`;
      default:
        return "updated this task";
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
        Activity
      </h3>
      <ul className="space-y-2.5">
        {activities.map((item) => {
          const Icon = ICONS[item.type] ?? CircleDot;
          return (
            <li key={item.id} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--muted)] text-[var(--muted-foreground)]">
                <Icon className="size-3" />
              </span>
              <p className="text-[12px] leading-relaxed text-[var(--muted-foreground)]">
                <span className="font-medium text-[var(--foreground)]">
                  {nameOf(item.actorId)}
                </span>{" "}
                {describe(item)}
                <span className="mx-1">·</span>
                {formatRelative(item.createdAt)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
