import {
  differenceInCalendarDays,
  endOfWeek,
  format,
  formatDistanceToNowStrict,
  isSameDay,
  isThisYear,
  parseISO,
  startOfDay,
  startOfWeek,
} from "date-fns";

export function toDate(value: string | Date): Date {
  return typeof value === "string" ? parseISO(value) : value;
}

export function iso(value: Date): string {
  return value.toISOString();
}

/** Date-only ISO string (YYYY-MM-DD) rendered as a stable ISO timestamp. */
export function isoDay(value: Date): string {
  return startOfDay(value).toISOString();
}

export function daysFromNow(days: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function isOverdue(dueDate: string | null, completed = false): boolean {
  if (!dueDate || completed) return false;
  return differenceInCalendarDays(toDate(dueDate), new Date()) < 0;
}

export function isDueToday(dueDate: string | null): boolean {
  if (!dueDate) return false;
  return isSameDay(toDate(dueDate), new Date());
}

export function isDueThisWeek(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const d = toDate(dueDate);
  return (
    d >= startOfWeek(new Date(), { weekStartsOn: 1 }) &&
    d <= endOfWeek(new Date(), { weekStartsOn: 1 })
  );
}

/** Asana-style relative due label: Yesterday / Today / Tomorrow / Mar 14. */
export function formatDueLabel(dueDate: string | null): string {
  if (!dueDate) return "No due date";
  const d = toDate(dueDate);
  const diff = differenceInCalendarDays(d, new Date());
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff > 1 && diff < 7) return format(d, "EEEE");
  return format(d, isThisYear(d) ? "MMM d" : "MMM d, yyyy");
}

export function formatFullDate(value: string | Date): string {
  return format(toDate(value), "EEEE, MMMM d, yyyy");
}

export function formatShortDate(value: string | Date): string {
  const d = toDate(value);
  return format(d, isThisYear(d) ? "MMM d" : "MMM d, yyyy");
}

export function formatRelative(value: string | Date): string {
  return `${formatDistanceToNowStrict(toDate(value))} ago`;
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function todayHeading(): string {
  return format(new Date(), "EEEE, MMMM d");
}
