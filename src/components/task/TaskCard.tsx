import { useMemo } from "react";
import { MessageSquare, ListChecks, Paperclip, GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDataStore } from "@/store/data.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar } from "@/components/common/Avatar";
import { DueDateChip, PriorityBadge, TagChip } from "@/components/common/Chips";
import { Checkbox } from "@/components/ui/checkbox";
import type { Task } from "@/types";

interface TaskCardProps {
  task: Task;
  onOpen: (taskId: string) => void;
  dragHandleProps?: React.HTMLAttributes<HTMLElement>;
  isDragging?: boolean;
  className?: string;
}

export function TaskCard({
  task,
  onOpen,
  dragHandleProps,
  isDragging,
  className,
}: TaskCardProps) {
  const currentUserId = useCurrentUserId();
  const toggleTaskComplete = useDataStore((state) => state.toggleTaskComplete);
  const assignee = useDataStore((state) =>
    state.users.find((user) => user.id === task.assigneeId),
  );
  const allTags = useDataStore((state) => state.tags);
  const tags = useMemo(
    () => allTags.filter((tag) => task.tagIds.includes(tag.id)),
    [allTags, task.tagIds],
  );
  const commentCount = useDataStore(
    (state) => state.comments.filter((c) => c.taskId === task.id).length,
  );

  const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(task.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(task.id);
        }
      }}
      className={cn(
        "group select-none cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--card)] p-3 shadow-sm transition-all hover:border-[var(--primary)]/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]",
        isDragging && "opacity-50",
        task.completed && "opacity-65",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <span
          {...dragHandleProps}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            // Let dnd-kit's keyboard sensor own Space/Enter on the handle.
            dragHandleProps?.onKeyDown?.(event);
            event.stopPropagation();
          }}
          className={cn(
            "mt-0.5 -ml-1 cursor-grab text-[var(--muted-foreground)]/0 transition-colors active:cursor-grabbing",
            dragHandleProps && "group-hover:text-[var(--muted-foreground)]/60",
          )}
          aria-hidden={!dragHandleProps}
        >
          <GripVertical className="size-3.5" />
        </span>
        <Checkbox
          checked={task.completed}
          onClick={(event) => event.stopPropagation()}
          onCheckedChange={() => toggleTaskComplete(task.id, currentUserId)}
          className="mt-0.5"
          aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
        />
        <p
          className={cn(
            "flex-1 text-[13px] font-medium leading-snug",
            task.completed && "line-through text-[var(--muted-foreground)]",
          )}
        >
          {task.title}
        </p>
      </div>

      {tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 pl-[38px]">
          {tags.slice(0, 3).map((tag) => (
            <TagChip key={tag.id} tag={tag} />
          ))}
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2 pl-[38px]">
        <PriorityBadge priority={task.priority} showIcon={false} />
        <DueDateChip dueDate={task.dueDate} completed={task.completed} />
        <div className="ml-auto flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <ListChecks className="size-3" />
              {doneSubtasks}/{task.subtasks.length}
            </span>
          )}
          {task.attachments.length > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Paperclip className="size-3" />
              {task.attachments.length}
            </span>
          )}
          {commentCount > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <MessageSquare className="size-3" />
              {commentCount}
            </span>
          )}
          <Avatar user={assignee} size="sm" />
        </div>
      </div>
    </article>
  );
}
