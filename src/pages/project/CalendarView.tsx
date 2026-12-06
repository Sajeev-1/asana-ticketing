import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIORITY_HEX } from "@/lib/constants";
import { tasksOnDay } from "@/store/selectors";
import { Avatar } from "@/components/common/Avatar";
import { PriorityBadge } from "@/components/common/Chips";
import { Button } from "@/components/ui/button";
import { useDataStore } from "@/store/data.store";
import { useProjectView } from "./useProjectView";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEEKDAYS_SHORT = ["M", "T", "W", "T", "F", "S", "S"];

export function CalendarView() {
  const { tasks, openTask, project } = useProjectView();
  const users = useDataStore((state) => state.users);
  const [month, setMonth] = useState(new Date());
  // Phones can't show task titles inside a 50px cell, so the grid shows dots
  // and the selected day's tasks are listed underneath instead.
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });

  const scheduled = tasks.filter((task) => task.dueDate).length;
  const unscheduled = tasks.length - scheduled;
  const selectedTasks = tasksOnDay(tasks, selectedDay);

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--border)] px-3 py-2.5 sm:gap-3 sm:px-4">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setMonth(subMonths(month, 1))}
          aria-label="Previous month"
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => setMonth(addMonths(month, 1))}
          aria-label="Next month"
        >
          <ChevronRight />
        </Button>
        <h2 className="text-sm font-semibold">{format(month, "MMMM yyyy")}</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setMonth(new Date());
            setSelectedDay(new Date());
          }}
        >
          Today
        </Button>
        <p className="ml-auto hidden text-[11px] text-[var(--muted-foreground)] sm:block">
          {scheduled} scheduled · {unscheduled} without a due date
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-3 scrollbar-thin sm:p-4">
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)]">
          {WEEKDAYS.map((day, index) => (
            <div
              key={day}
              className="bg-[var(--muted)]/60 px-1 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] sm:px-2 sm:text-left sm:text-[11px]"
            >
              <span className="sm:hidden">{WEEKDAYS_SHORT[index]}</span>
              <span className="hidden sm:inline">{day}</span>
            </div>
          ))}

          {days.map((day) => {
            const dayTasks = tasksOnDay(tasks, day);
            const inMonth = isSameMonth(day, month);
            const isToday = isSameDay(day, new Date());
            const isSelected = isSameDay(day, selectedDay);
            return (
              <button
                type="button"
                key={day.toISOString()}
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "min-h-[58px] bg-[var(--card)] p-1 text-left align-top transition-colors sm:min-h-[112px] sm:cursor-default sm:p-1.5",
                  !inMonth && "bg-[var(--muted)]/30",
                  isSelected && "ring-2 ring-inset ring-[var(--primary)]/50 sm:ring-0",
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-[11px] sm:size-6 sm:text-[12px]",
                      !inMonth && "text-[var(--muted-foreground)]/60",
                      isToday &&
                        "bg-[var(--primary)] font-semibold text-[var(--primary-foreground)]",
                    )}
                  >
                    {format(day, "d")}
                  </span>
                  {dayTasks.length > 3 && (
                    <span className="hidden text-[10px] text-[var(--muted-foreground)] sm:inline">
                      +{dayTasks.length - 3}
                    </span>
                  )}
                </div>

                {/* Phones: coloured dots only. */}
                <div className="flex flex-wrap gap-0.5 sm:hidden">
                  {dayTasks.slice(0, 4).map((task) => (
                    <span
                      key={task.id}
                      className={cn(
                        "size-1.5 rounded-full",
                        task.completed && "opacity-40",
                      )}
                      style={{ backgroundColor: PRIORITY_HEX[task.priority] }}
                    />
                  ))}
                  {dayTasks.length > 4 && (
                    <span className="text-[9px] leading-none text-[var(--muted-foreground)]">
                      +{dayTasks.length - 4}
                    </span>
                  )}
                </div>

                {/* Tablet and up: the full chips. */}
                <ul className="hidden space-y-1 sm:block">
                  {dayTasks.slice(0, 3).map((task) => (
                    <li key={task.id}>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(event) => {
                          event.stopPropagation();
                          openTask(task.id);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") openTask(task.id);
                        }}
                        className={cn(
                          "block w-full cursor-pointer truncate rounded px-1.5 py-1 text-left text-[11px] font-medium transition-opacity hover:opacity-80",
                          task.completed && "line-through opacity-55",
                        )}
                        style={{
                          backgroundColor: `${project.color}1f`,
                          color: project.color,
                        }}
                        title={task.title}
                      >
                        {task.title}
                      </span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        {/* Selected-day agenda — phones only. */}
        <section className="mt-4 sm:hidden">
          <h3 className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold">
            <CalendarDays className="size-3.5 text-[var(--muted-foreground)]" />
            {format(selectedDay, "EEEE, d MMMM")}
            <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
              {selectedTasks.length}
            </span>
          </h3>

          {selectedTasks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-5 text-center text-[12px] text-[var(--muted-foreground)]">
              Nothing due on this day.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {selectedTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={() => openTask(task.id)}
                    className="flex w-full items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 py-2 text-left"
                  >
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: PRIORITY_HEX[task.priority] }}
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-[13px] font-medium",
                        task.completed &&
                          "text-[var(--muted-foreground)] line-through",
                      )}
                    >
                      {task.title}
                    </span>
                    <PriorityBadge priority={task.priority} showIcon={false} />
                    <Avatar
                      user={users.find((user) => user.id === task.assigneeId)}
                      size="xs"
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 text-center text-[11px] text-[var(--muted-foreground)]">
            {scheduled} scheduled · {unscheduled} without a due date
          </p>
        </section>
      </div>
    </div>
  );
}
