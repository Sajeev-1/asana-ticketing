import { useMemo } from "react";
import {
  addDays,
  differenceInCalendarDays,
  eachWeekOfInterval,
  format,
  isSameDay,
  max as maxDate,
  min as minDate,
  startOfDay,
} from "date-fns";
import { GanttChartSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { toDate } from "@/lib/date";
import { PRIORITY_HEX } from "@/lib/constants";
import { useDataStore } from "@/store/data.store";
import { Avatar } from "@/components/common/Avatar";
import { EmptyState } from "@/components/common/EmptyState";
import { useProjectView } from "./useProjectView";

const DAY_WIDTH = 26;

export function TimelineView() {
  const { tasks, sections, openTask, project } = useProjectView();
  const users = useDataStore((state) => state.users);

  const scheduled = useMemo(
    () => tasks.filter((task) => task.dueDate),
    [tasks],
  );

  const range = useMemo(() => {
    if (scheduled.length === 0) return null;
    const starts = scheduled.map((task) =>
      startOfDay(toDate(task.startDate ?? task.dueDate!)),
    );
    const ends = scheduled.map((task) => startOfDay(toDate(task.dueDate!)));
    const start = addDays(minDate([...starts, ...ends, new Date()]), -3);
    const end = addDays(maxDate([...ends, ...starts, new Date()]), 4);
    return { start, end, days: differenceInCalendarDays(end, start) + 1 };
  }, [scheduled]);

  if (!range) {
    return (
      <div className="p-8">
        <EmptyState
          icon={GanttChartSquare}
          title="Nothing on the timeline"
          description="Give a few tasks a due date and they'll appear here as bars."
        />
      </div>
    );
  }

  const weeks = eachWeekOfInterval(
    { start: range.start, end: range.end },
    { weekStartsOn: 1 },
  );
  const totalWidth = range.days * DAY_WIDTH;
  const todayOffset = differenceInCalendarDays(new Date(), range.start) * DAY_WIDTH;

  return (
    <div className="h-full overflow-auto scrollbar-thin">
      <div className="flex min-w-max">
        {/* Sticky task-name gutter */}
        <div className="sticky left-0 z-10 w-[140px] shrink-0 border-r border-[var(--border)] bg-[var(--background)] sm:w-[240px]">
          <div className="h-11 border-b border-[var(--border)] px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
            Task
          </div>
          {sections.map((section) => {
            const sectionTasks = scheduled.filter(
              (task) => task.sectionId === section.id,
            );
            if (sectionTasks.length === 0) return null;
            return (
              <div key={section.id}>
                <div className="h-8 bg-[var(--muted)]/45 px-3 py-1.5 text-[11px] font-semibold">
                  {section.name}
                </div>
                {sectionTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => openTask(task.id)}
                    className="flex h-10 w-full items-center gap-2 px-3 text-left hover:bg-[var(--accent)]/50"
                  >
                    <Avatar
                      user={users.find((user) => user.id === task.assigneeId)}
                      size="xs"
                    />
                    <span
                      className={cn(
                        "truncate text-[12px]",
                        task.completed &&
                          "text-[var(--muted-foreground)] line-through",
                      )}
                    >
                      {task.title}
                    </span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>

        {/* Scrollable grid */}
        <div className="relative" style={{ width: totalWidth }}>
          <div className="flex h-11 border-b border-[var(--border)]">
            {weeks.map((week) => {
              const offset =
                differenceInCalendarDays(week, range.start) * DAY_WIDTH;
              return (
                <div
                  key={week.toISOString()}
                  className="absolute top-0 h-11 border-l border-[var(--border)] px-2 py-2 text-[11px] text-[var(--muted-foreground)]"
                  style={{ left: Math.max(offset, 0), width: DAY_WIDTH * 7 }}
                >
                  {format(week, "MMM d")}
                </div>
              );
            })}
          </div>

          {/* Today marker */}
          {todayOffset >= 0 && todayOffset <= totalWidth && (
            <div
              className="absolute bottom-0 top-0 z-[5] w-px bg-[var(--primary)]/60"
              style={{ left: todayOffset + DAY_WIDTH / 2 }}
            >
              <span className="absolute -left-5 top-1 rounded bg-[var(--primary)] px-1 py-0.5 text-[9px] font-semibold text-[var(--primary-foreground)]">
                Today
              </span>
            </div>
          )}

          {sections.map((section) => {
            const sectionTasks = scheduled.filter(
              (task) => task.sectionId === section.id,
            );
            if (sectionTasks.length === 0) return null;
            return (
              <div key={section.id}>
                <div className="h-8 bg-[var(--muted)]/45" />
                {sectionTasks.map((task) => {
                  const due = startOfDay(toDate(task.dueDate!));
                  const start = task.startDate
                    ? startOfDay(toDate(task.startDate))
                    : due;
                  const from = start > due ? due : start;
                  const left =
                    differenceInCalendarDays(from, range.start) * DAY_WIDTH;
                  const span = Math.max(
                    differenceInCalendarDays(due, from) + 1,
                    1,
                  );
                  return (
                    <div key={task.id} className="relative h-10">
                      <button
                        type="button"
                        onClick={() => openTask(task.id)}
                        className={cn(
                          "absolute top-2 flex h-6 items-center overflow-hidden rounded-full px-2.5 text-[11px] font-medium text-white shadow-sm transition-transform hover:scale-[1.015]",
                          task.completed && "opacity-55",
                        )}
                        style={{
                          left,
                          width: span * DAY_WIDTH - 4,
                          backgroundColor: task.completed
                            ? "#94a3b8"
                            : PRIORITY_HEX[task.priority],
                        }}
                        title={`${task.title} · due ${format(due, "MMM d")}`}
                      >
                        <span className="truncate">{task.title}</span>
                      </button>
                      {isSameDay(due, new Date()) && (
                        <span
                          className="absolute top-2 size-6 rounded-full ring-2 ring-[var(--primary)]"
                          style={{ left: left + (span - 1) * DAY_WIDTH }}
                          aria-hidden
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          <div className="h-6" style={{ backgroundColor: `${project.color}00` }} />
        </div>
      </div>
    </div>
  );
}
