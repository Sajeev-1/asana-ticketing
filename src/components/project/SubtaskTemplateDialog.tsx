import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ListChecks,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PRIORITY_LABEL } from "@/lib/constants";
import { useDataStore } from "@/store/data.store";
import { Avatar } from "@/components/common/Avatar";
import { PriorityBadge } from "@/components/common/Chips";
import { UserPicker } from "@/components/common/Pickers";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Priority, Project } from "@/types";

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];

/**
 * Edits the checklist that every NEW task in this project starts with.
 * Editing it never touches tasks that already exist.
 */
export function SubtaskTemplateDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const users = useDataStore((state) => state.users);
  const addTemplateSubtask = useDataStore((state) => state.addTemplateSubtask);
  const updateTemplateSubtask = useDataStore(
    (state) => state.updateTemplateSubtask,
  );
  const deleteTemplateSubtask = useDataStore(
    (state) => state.deleteTemplateSubtask,
  );
  const moveTemplateSubtask = useDataStore((state) => state.moveTemplateSubtask);

  const [draft, setDraft] = useState("");

  const add = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    addTemplateSubtask(project.id, trimmed);
    setDraft("");
  };

  const template = project.subtaskTemplate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ListChecks className="size-4 text-[var(--primary)]" />
            Subtask checklist — {project.name}
          </DialogTitle>
          <DialogDescription>
            Every new ticket created in this project automatically starts with
            these subtasks. Changing the checklist does not affect tickets that
            already exist.
          </DialogDescription>
        </DialogHeader>

        <ol className="min-w-0 space-y-1">
          {template.map((item, index) => {
            const assignee = users.find((user) => user.id === item.assigneeId);
            return (
              <li
                key={item.id}
                className="group flex min-w-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 sm:gap-2"
              >
                <span className="w-5 shrink-0 text-center text-[11px] font-semibold text-[var(--muted-foreground)]">
                  {index + 1}
                </span>

                <TemplateTitleInput
                  title={item.title}
                  onCommit={(title) =>
                    updateTemplateSubtask(project.id, item.id, { title })
                  }
                />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="shrink-0"
                      aria-label="Default priority"
                    >
                      <PriorityBadge priority={item.priority} showIcon={false} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {PRIORITIES.map((priority) => (
                      <DropdownMenuItem
                        key={priority}
                        onSelect={() =>
                          updateTemplateSubtask(project.id, item.id, { priority })
                        }
                      >
                        <PriorityBadge priority={priority} showIcon={false} />
                        <span className="flex-1">{PRIORITY_LABEL[priority]}</span>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>

                <UserPicker
                  users={users}
                  value={item.assigneeId}
                  onChange={(userId) =>
                    updateTemplateSubtask(project.id, item.id, {
                      assigneeId: userId,
                    })
                  }
                  align="end"
                >
                  <button
                    type="button"
                    className="shrink-0 rounded-full"
                    aria-label="Default assignee"
                    title={assignee ? `Defaults to ${assignee.name}` : "No default assignee"}
                  >
                    <Avatar user={assignee} size="sm" />
                  </button>
                </UserPicker>

                <div className="flex shrink-0 items-center">
                  {/* Reorder arrows need more room than a phone has; the list
                      is still fully editable there, just not re-orderable. */}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="hidden sm:inline-flex"
                    disabled={index === 0}
                    onClick={() => moveTemplateSubtask(project.id, item.id, -1)}
                    aria-label="Move up"
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="hidden sm:inline-flex"
                    disabled={index === template.length - 1}
                    onClick={() => moveTemplateSubtask(project.id, item.id, 1)}
                    aria-label="Move down"
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => deleteTemplateSubtask(project.id, item.id)}
                    aria-label={`Remove ${item.title}`}
                  >
                    <X />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>

        {template.length === 0 && (
          <p className="rounded-lg border border-dashed border-[var(--border)] px-3 py-6 text-center text-[13px] text-[var(--muted-foreground)]">
            No checklist yet. Add the steps every ticket in this project should
            start with.
          </p>
        )}

        <div className="flex min-w-0 gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            placeholder="Add a step, e.g. “QA pass”"
            className="h-9 min-w-0 flex-1 rounded-md border border-[var(--input)] bg-[var(--background)] px-3 text-sm outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
          <Button
            onClick={add}
            disabled={!draft.trim()}
            className="shrink-0 gap-1.5"
          >
            <Plus />
            <span className="hidden sm:inline">Add step</span>
            <span className="sm:hidden">Add</span>
          </Button>
        </div>

        <DialogFooter>
          <p className="mr-auto self-center text-[11px] text-[var(--muted-foreground)]">
            {template.length} step{template.length === 1 ? "" : "s"} · applied to
            every new ticket
          </p>
          <Button
            onClick={() => {
              onOpenChange(false);
              toast.success("Checklist saved");
            }}
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Controlled so the rendered value always tracks the store — an uncontrolled
 * `defaultValue` lets the DOM and the store drift apart after an edit.
 */
function TemplateTitleInput({
  title,
  onCommit,
}: {
  title: string;
  onCommit: (title: string) => void;
}) {
  const [draft, setDraft] = useState(title);
  useEffect(() => setDraft(title), [title]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== title) onCommit(trimmed);
    else if (!trimmed) setDraft(title);
  };

  return (
    <input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          setDraft(title);
          event.currentTarget.blur();
        }
      }}
      className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-[13px] outline-none focus:bg-[var(--background)] focus:ring-1 focus:ring-[var(--ring)]"
    />
  );
}
