import { useEffect, useState } from "react";
import { CalendarDays, ListChecks, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PRIORITY_LABEL } from "@/lib/constants";
import { formatDueLabel } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar } from "@/components/common/Avatar";
import { DueDateChip, PriorityBadge } from "@/components/common/Chips";
import { DatePickerPopover, UserPicker } from "@/components/common/Pickers";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Priority, Subtask, Task } from "@/types";

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];

export function SubtaskList({ task }: { task: Task }) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const currentUserId = useCurrentUserId();
  const addSubtask = useDataStore((state) => state.addSubtask);
  const applySubtaskTemplate = useDataStore((state) => state.applySubtaskTemplate);
  const project = useDataStore((state) =>
    state.projects.find((item) => item.id === task.projectId),
  );

  const done = task.subtasks.filter((subtask) => subtask.completed).length;
  const percent =
    task.subtasks.length === 0
      ? 0
      : Math.round((done / task.subtasks.length) * 100);

  const templateSize = project?.subtaskTemplate.length ?? 0;
  const missingFromTemplate =
    project?.subtaskTemplate.filter(
      (item) =>
        !task.subtasks.some(
          (subtask) =>
            subtask.title.toLowerCase() === item.title.toLowerCase(),
        ),
    ).length ?? 0;

  const submit = () => {
    const trimmed = title.trim();
    if (trimmed) addSubtask(task.id, trimmed, currentUserId);
    setTitle("");
    setAdding(false);
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          Subtasks
        </h3>
        {task.subtasks.length > 0 && (
          <span className="text-[11px] text-[var(--muted-foreground)]">
            {done}/{task.subtasks.length}
          </span>
        )}
      </div>

      {task.subtasks.length > 0 && <Progress value={percent} />}

      <ul className="space-y-0.5">
        {task.subtasks.map((subtask) => (
          <SubtaskRow key={subtask.id} taskId={task.id} subtask={subtask} />
        ))}
      </ul>

      {adding ? (
        <input
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
            if (event.key === "Escape") {
              setTitle("");
              setAdding(false);
            }
          }}
          onBlur={submit}
          placeholder="Subtask name"
          className="w-full rounded-md border border-[var(--primary)]/50 bg-[var(--background)] px-2.5 py-1.5 text-[13px] outline-none"
        />
      ) : (
        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-[var(--muted-foreground)]"
            onClick={() => setAdding(true)}
          >
            <Plus /> Add subtask
          </Button>

          {missingFromTemplate > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-[var(--primary)]"
              onClick={() => {
                const added = applySubtaskTemplate(task.id, currentUserId);
                toast.success(
                  `Added ${added} subtask${added === 1 ? "" : "s"} from the ${project?.name} checklist`,
                );
              }}
            >
              <ListChecks /> Apply project checklist ({missingFromTemplate})
            </Button>
          )}
        </div>
      )}

      {templateSize > 0 && missingFromTemplate === 0 && task.subtasks.length > 0 && (
        <p className="flex items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
          <ListChecks className="size-3" />
          All {templateSize} steps from the {project?.name} checklist are here.
        </p>
      )}
    </section>
  );
}

function SubtaskRow({ taskId, subtask }: { taskId: string; subtask: Subtask }) {
  const users = useDataStore((state) => state.users);
  const toggleSubtask = useDataStore((state) => state.toggleSubtask);
  const updateSubtask = useDataStore((state) => state.updateSubtask);
  const deleteSubtask = useDataStore((state) => state.deleteSubtask);

  const [draft, setDraft] = useState(subtask.title);
  useEffect(() => setDraft(subtask.title), [subtask.title]);

  const assignee = users.find((user) => user.id === subtask.assigneeId);

  return (
    <li className="group flex items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-[var(--accent)]/50">
      <Checkbox
        checked={subtask.completed}
        onCheckedChange={() => toggleSubtask(taskId, subtask.id)}
        aria-label={subtask.title}
      />

      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          const trimmed = draft.trim();
          if (trimmed && trimmed !== subtask.title) {
            updateSubtask(taskId, subtask.id, { title: trimmed });
          } else if (!trimmed) {
            setDraft(subtask.title);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") {
            setDraft(subtask.title);
            event.currentTarget.blur();
          }
        }}
        className={cn(
          "min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-[13px] outline-none focus:bg-[var(--background)] focus:ring-1 focus:ring-[var(--ring)]",
          subtask.completed && "text-[var(--muted-foreground)] line-through",
        )}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {/* Fixed width so the badges form a column instead of drifting with
              the length of each priority label. */}
          <button
            type="button"
            className="flex w-[58px] shrink-0 justify-start"
            aria-label="Subtask priority"
          >
            <PriorityBadge priority={subtask.priority} showIcon={false} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {PRIORITIES.map((priority) => (
            <DropdownMenuItem
              key={priority}
              onSelect={() => updateSubtask(taskId, subtask.id, { priority })}
            >
              <PriorityBadge priority={priority} showIcon={false} />
              <span className="flex-1">{PRIORITY_LABEL[priority]}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <DatePickerPopover
        value={subtask.dueDate}
        onChange={(value) => updateSubtask(taskId, subtask.id, { dueDate: value })}
        align="end"
      >
        <button
          type="button"
          className="shrink-0 rounded px-1 py-0.5 hover:bg-[var(--accent)]"
          aria-label={`Due date: ${formatDueLabel(subtask.dueDate)}`}
        >
          {subtask.dueDate ? (
            <DueDateChip
              dueDate={subtask.dueDate}
              completed={subtask.completed}
              showIcon={false}
            />
          ) : (
            <CalendarDays className="size-3.5 text-[var(--muted-foreground)] opacity-0 transition-opacity group-hover:opacity-100" />
          )}
        </button>
      </DatePickerPopover>

      <UserPicker
        users={users}
        value={subtask.assigneeId}
        onChange={(userId) => updateSubtask(taskId, subtask.id, { assigneeId: userId })}
        align="end"
      >
        <button type="button" className="shrink-0 rounded-full" aria-label="Subtask assignee">
          <Avatar user={assignee} size="xs" />
        </button>
      </UserPicker>

      <button
        type="button"
        onClick={() => deleteSubtask(taskId, subtask.id)}
        className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
        aria-label={`Remove ${subtask.title}`}
      >
        <X className="size-3.5 text-[var(--muted-foreground)]" />
      </button>
    </li>
  );
}
