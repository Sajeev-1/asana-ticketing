import { useMemo } from "react";
import { Link } from "react-router-dom";
import { MessageSquare, MoreHorizontal, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDataStore } from "@/store/data.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar } from "@/components/common/Avatar";
import {
  DueDateChip,
  PriorityBadge,
  ProjectDot,
  TagChip,
} from "@/components/common/Chips";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserPicker, DatePickerPopover } from "@/components/common/Pickers";
import type { Task } from "@/types";

interface TaskRowProps {
  task: Task;
  onOpen: (taskId: string) => void;
  /** Show which project the task belongs to — used outside a project context. */
  showProject?: boolean;
  className?: string;
}

export function TaskRow({ task, onOpen, showProject, className }: TaskRowProps) {
  const currentUserId = useCurrentUserId();
  const users = useDataStore((state) => state.users);
  const allTags = useDataStore((state) => state.tags);
  const tags = useMemo(
    () => allTags.filter((tag) => task.tagIds.includes(tag.id)),
    [allTags, task.tagIds],
  );
  const project = useDataStore((state) =>
    state.projects.find((p) => p.id === task.projectId),
  );
  const commentCount = useDataStore(
    (state) => state.comments.filter((c) => c.taskId === task.id).length,
  );
  const toggleTaskComplete = useDataStore((state) => state.toggleTaskComplete);
  const updateTask = useDataStore((state) => state.updateTask);
  const deleteTask = useDataStore((state) => state.deleteTask);
  const duplicateTask = useDataStore((state) => state.duplicateTask);

  const assignee = users.find((user) => user.id === task.assigneeId);

  return (
    <div
      className={cn(
        "@container group flex items-center gap-3 border-b border-[var(--border)] px-3 py-2 transition-colors last:border-b-0 hover:bg-[var(--accent)]/45",
        className,
      )}
    >
      <Checkbox
        checked={task.completed}
        onCheckedChange={() => toggleTaskComplete(task.id, currentUserId)}
        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
      />

      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span
          className={cn(
            "truncate text-[13px] font-medium",
            task.completed && "text-[var(--muted-foreground)] line-through",
          )}
        >
          {task.title}
        </span>
        {commentCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-[var(--muted-foreground)]">
            <MessageSquare className="size-3" />
            {commentCount}
          </span>
        )}
      </button>

      <div className="hidden shrink-0 items-center gap-1 @2xl:flex">
        {tags.slice(0, 2).map((tag) => (
          <TagChip key={tag.id} tag={tag} />
        ))}
      </div>

      {showProject && project && (
        <Link
          to={`/projects/${project.id}/list`}
          className="hidden w-[150px] shrink-0 items-center gap-1.5 text-[11px] text-[var(--muted-foreground)] hover:text-[var(--foreground)] @sm:flex"
        >
          <ProjectDot color={project.color} />
          <span className="truncate">{project.name}</span>
        </Link>
      )}

      <DatePickerPopover
        value={task.dueDate}
        onChange={(value) => updateTask(task.id, { dueDate: value }, currentUserId)}
        align="end"
      >
        <button
          type="button"
          className="hidden w-[92px] shrink-0 justify-end rounded px-1 py-0.5 text-right hover:bg-[var(--accent)] @sm:flex"
        >
          {task.dueDate ? (
            <DueDateChip
              dueDate={task.dueDate}
              completed={task.completed}
              showIcon={false}
            />
          ) : (
            <span className="text-[11px] text-[var(--muted-foreground)] opacity-0 transition-opacity group-hover:opacity-100">
              Set date
            </span>
          )}
        </button>
      </DatePickerPopover>

      <div className="hidden w-[58px] shrink-0 @xl:block">
        <PriorityBadge priority={task.priority} showIcon={false} />
      </div>

      <UserPicker
        users={users}
        value={task.assigneeId}
        onChange={(userId) =>
          updateTask(task.id, { assigneeId: userId }, currentUserId)
        }
        align="end"
      >
        <button type="button" className="shrink-0 rounded-full">
          <Avatar user={assignee} size="sm" />
        </button>
      </UserPicker>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
            aria-label="Task actions"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => onOpen(task.id)}>
            Open details
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              duplicateTask(task.id, currentUserId);
              toast.success("Task duplicated");
            }}
          >
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            destructive
            onSelect={() => {
              deleteTask(task.id);
              toast.success("Task deleted");
            }}
          >
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
