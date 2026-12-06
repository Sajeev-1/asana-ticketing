import {
  endOfMonth,
  endOfWeek,
  format,
  isWithinInterval,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { isOverdue, toDate } from "@/lib/date";
import { htmlToPlainText, truncate } from "@/lib/utils";
import type {
  Business,
  Project,
  Section,
  Tag,
  Task,
  User,
} from "@/types";

export type ReportPeriod =
  | "this-week"
  | "last-week"
  | "this-month"
  | "last-month"
  | "all";

export const PERIOD_LABELS: Record<ReportPeriod, string> = {
  "this-week": "This week",
  "last-week": "Last week",
  "this-month": "This month",
  "last-month": "Last month",
  all: "All time",
};

export function periodRange(period: ReportPeriod): { start: Date; end: Date } | null {
  const now = new Date();
  switch (period) {
    case "this-week":
      return {
        start: startOfWeek(now, { weekStartsOn: 1 }),
        end: endOfWeek(now, { weekStartsOn: 1 }),
      };
    case "last-week": {
      const ref = subWeeks(now, 1);
      return {
        start: startOfWeek(ref, { weekStartsOn: 1 }),
        end: endOfWeek(ref, { weekStartsOn: 1 }),
      };
    }
    case "this-month":
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case "last-month": {
      const ref = subMonths(now, 1);
      return { start: startOfMonth(ref), end: endOfMonth(ref) };
    }
    case "all":
    default:
      return null;
  }
}

export interface ReportFilters {
  period: ReportPeriod;
  projectId: string | "all";
  businessId: string | "all";
  assigneeId: string | "all";
}

export interface ReportContext {
  tasks: Task[];
  users: User[];
  projects: Project[];
  businesses: Business[];
  sections: Section[];
  tags: Tag[];
}

/**
 * A ticket counts toward a period if it was created, completed or is due
 * inside it — otherwise a weekly report would miss work that carried over.
 */
export function selectReportTasks(
  ctx: ReportContext,
  filters: ReportFilters,
): Task[] {
  const range = periodRange(filters.period);
  return ctx.tasks.filter((task) => {
    if (filters.projectId !== "all" && task.projectId !== filters.projectId)
      return false;
    if (filters.businessId !== "all" && task.businessId !== filters.businessId)
      return false;
    if (filters.assigneeId !== "all" && task.assigneeId !== filters.assigneeId)
      return false;
    if (!range) return true;
    const stamps = [task.createdAt, task.completedAt, task.dueDate].filter(
      (value): value is string => Boolean(value),
    );
    return stamps.some((value) =>
      isWithinInterval(toDate(value), { start: range.start, end: range.end }),
    );
  });
}

export interface ReportRow {
  [key: string]: string | number;
  Ticket: string;
  Title: string;
  Business: string;
  Project: string;
  Section: string;
  Assignee: string;
  Priority: string;
  Status: string;
  "Due date": string;
  Created: string;
  Completed: string;
  Subtasks: string;
  Tags: string;
  Description: string;
}

export function buildRows(ctx: ReportContext, tasks: Task[]): ReportRow[] {
  const name = <T extends { id: string; name: string }>(
    list: T[],
    id: string | null,
  ) => list.find((item) => item.id === id)?.name ?? "—";

  return tasks.map((task) => ({
    Ticket: task.id,
    Title: task.title,
    Business: name(ctx.businesses, task.businessId),
    Project: name(ctx.projects, task.projectId),
    Section: ctx.sections.find((s) => s.id === task.sectionId)?.name ?? "—",
    Assignee:
      ctx.users.find((u) => u.id === task.assigneeId)?.name ?? "Unassigned",
    Priority: task.priority,
    Status: task.completed
      ? "Completed"
      : isOverdue(task.dueDate)
        ? "Overdue"
        : "Open",
    "Due date": task.dueDate ? format(toDate(task.dueDate), "yyyy-MM-dd") : "",
    Created: format(toDate(task.createdAt), "yyyy-MM-dd"),
    Completed: task.completedAt
      ? format(toDate(task.completedAt), "yyyy-MM-dd")
      : "",
    Subtasks: `${task.subtasks.filter((s) => s.completed).length}/${task.subtasks.length}`,
    Tags: task.tagIds
      .map((id) => ctx.tags.find((tag) => tag.id === id)?.name)
      .filter(Boolean)
      .join(", "),
    Description: truncate(htmlToPlainText(task.description), 180),
  }));
}

export interface PersonSummary {
  [key: string]: string | number;
  Person: string;
  Assigned: number;
  Completed: number;
  Open: number;
  Overdue: number;
  "Completion %": number;
}

export function buildPersonSummary(
  ctx: ReportContext,
  tasks: Task[],
): PersonSummary[] {
  const rows = ctx.users
    .map((user) => {
      const owned = tasks.filter((task) => task.assigneeId === user.id);
      const completed = owned.filter((task) => task.completed).length;
      return {
        Person: user.name,
        Assigned: owned.length,
        Completed: completed,
        Open: owned.length - completed,
        Overdue: owned.filter((task) => isOverdue(task.dueDate, task.completed))
          .length,
        "Completion %": owned.length
          ? Math.round((completed / owned.length) * 100)
          : 0,
      };
    })
    .filter((row) => row.Assigned > 0);

  const unassigned = tasks.filter((task) => !task.assigneeId);
  if (unassigned.length) {
    rows.push({
      Person: "Unassigned",
      Assigned: unassigned.length,
      Completed: unassigned.filter((t) => t.completed).length,
      Open: unassigned.filter((t) => !t.completed).length,
      Overdue: unassigned.filter((t) => isOverdue(t.dueDate, t.completed)).length,
      "Completion %": 0,
    });
  }
  return rows.sort((a, b) => b.Assigned - a.Assigned);
}

export function buildGroupSummary(
  tasks: Task[],
  groups: { id: string; name: string }[],
  key: (task: Task) => string | null,
  label: string,
) {
  return groups
    .map((group) => {
      const owned = tasks.filter((task) => key(task) === group.id);
      const completed = owned.filter((task) => task.completed).length;
      return {
        [label]: group.name,
        Tickets: owned.length,
        Completed: completed,
        Open: owned.length - completed,
        Overdue: owned.filter((task) => isOverdue(task.dueDate, task.completed))
          .length,
        "Completion %": owned.length
          ? Math.round((completed / owned.length) * 100)
          : 0,
      };
    })
    .filter((row) => row.Tickets > 0)
    .sort((a, b) => b.Tickets - a.Tickets);
}

export function reportTitle(ctx: ReportContext, filters: ReportFilters) {
  const bits = [PERIOD_LABELS[filters.period]];
  if (filters.projectId !== "all")
    bits.push(ctx.projects.find((p) => p.id === filters.projectId)?.name ?? "");
  if (filters.businessId !== "all")
    bits.push(ctx.businesses.find((b) => b.id === filters.businessId)?.name ?? "");
  if (filters.assigneeId !== "all")
    bits.push(ctx.users.find((u) => u.id === filters.assigneeId)?.name ?? "");
  return bits.filter(Boolean).join(" · ");
}

export function reportFileName(filters: ReportFilters, ext: string) {
  const stamp = format(new Date(), "yyyy-MM-dd");
  return `tc-ticketing-report-${filters.period}-${stamp}.${ext}`;
}

export function rangeLabel(period: ReportPeriod) {
  const range = periodRange(period);
  if (!range) return "All time";
  return `${format(range.start, "d MMM yyyy")} – ${format(range.end, "d MMM yyyy")}`;
}
