import { useEffect, useState } from "react";
import { CalendarDays, ListChecks, Plus, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { PRIORITY_LABEL } from "@/lib/constants";
import { formatDueLabel } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { cn, uid } from "@/lib/utils";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { PriorityBadge, ProjectDot } from "@/components/common/Chips";
import { DatePickerPopover, UserPicker } from "@/components/common/Pickers";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LazyRichTextEditor } from "@/components/editor/LazyRichTextEditor";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Priority, SubtaskTemplateItem } from "@/types";

interface DraftSubtask {
  id: string;
  title: string;
  assigneeId: string | null;
  priority: Priority;
}

/** Copies a project's checklist into editable drafts for the dialog. */
function draftsFromTemplate(
  template: SubtaskTemplateItem[] | undefined,
): DraftSubtask[] {
  return (template ?? []).map((item) => ({
    id: uid("draft"),
    title: item.title,
    assigneeId: item.assigneeId,
    priority: item.priority,
  }));
}

export function NewTaskDialog({
  open,
  onOpenChange,
  defaultProjectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultProjectId?: string;
}) {
  const projects = useDataStore((state) => state.projects);
  const businesses = useDataStore((state) => state.businesses);
  const sections = useDataStore((state) => state.sections);
  const users = useDataStore((state) => state.users);
  const addTask = useDataStore((state) => state.addTask);
  const currentUserId = useCurrentUserId();
  const { openTask } = useTaskDrawer();

  const [projectId, setProjectId] = useState(
    defaultProjectId ?? projects[0]?.id ?? "",
  );
  const [sectionId, setSectionId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assigneeId, setAssigneeId] = useState<string | null>(currentUserId);
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string>("");
  const [subtasks, setSubtasks] = useState<DraftSubtask[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState("");

  const projectSections = sections
    .filter((section) => section.projectId === projectId)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (open) {
      setProjectId(defaultProjectId ?? projects[0]?.id ?? "");
      setTitle("");
      setDescription("");
      setAssigneeId(currentUserId);
      setPriority("medium");
      setDueDate(null);
      setSubtaskDraft("");
      const initialProjectId = defaultProjectId ?? projects[0]?.id ?? "";
      setBusinessId(
        projects.find((p) => p.id === initialProjectId)?.businessId ?? "",
      );
      setSubtasks(
        draftsFromTemplate(
          projects.find((p) => p.id === initialProjectId)?.subtaskTemplate,
        ),
      );
    }
  }, [open, defaultProjectId, projects, currentUserId]);

  useEffect(() => {
    setSectionId(projectSections[0]?.id ?? "");
    // The checklist belongs to the project, so switching project reloads it.
    const picked = projects.find((p) => p.id === projectId);
    setSubtasks(draftsFromTemplate(picked?.subtaskTemplate));
    setSubtaskDraft("");
    // The client normally follows the project, but stays editable.
    setBusinessId(picked?.businessId ?? "");
    // Only re-pick the default section when the project itself changes.
  }, [projectId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = () => {
    if (!title.trim() || !projectId) return;
    const task = addTask(
      {
        projectId,
        businessId: businessId || null,
        sectionId: sectionId || undefined,
        title,
        description,
        assigneeId,
        priority,
        dueDate,
        subtasks: subtasks.map(({ title, assigneeId: sa, priority: sp }) => ({
          title,
          assigneeId: sa,
          priority: sp,
        })),
      },
      currentUserId,
    );
    onOpenChange(false);
    toast.success(
      subtasks.length > 0
        ? `Task created with ${subtasks.length} subtask${subtasks.length === 1 ? "" : "s"}`
        : "Task created",
      { action: { label: "Open", onClick: () => openTask(task.id) } },
    );
  };

  const addSubtaskDraft = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((items) => [
      ...items,
      { id: uid("draft"), title: trimmed, assigneeId: null, priority: "medium" },
    ]);
    setSubtaskDraft("");
  };

  const assignee = users.find((user) => user.id === assigneeId);
  const project = projects.find((p) => p.id === projectId);
  const template = project?.subtaskTemplate ?? [];
  const business = businesses.find((b) => b.id === businessId);
  const differsFromTemplate =
    subtasks.length !== template.length ||
    subtasks.some((item, index) => item.title !== template[index]?.title);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>Create task</DialogTitle>
          <DialogDescription>
            Add a ticket to any project you have access to.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Task name</Label>
            <Input
              id="task-title"
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit();
              }}
              placeholder="What needs to be done?"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Description</Label>
            <LazyRichTextEditor
              value={description}
              onChange={setDescription}
              placeholder="Add any context the assignee will need…"
              minHeight="110px"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select value={projectId} onValueChange={setProjectId}>
                <SelectTrigger className="h-9">
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {project && <ProjectDot color={project.color} />}
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {projects.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Section</Label>
              <Select value={sectionId} onValueChange={setSectionId}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Select a section" />
                </SelectTrigger>
                <SelectContent>
                  {projectSections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Business</Label>
              <Select
                value={businessId || "none"}
                onValueChange={(value) =>
                  setBusinessId(value === "none" ? "" : value)
                }
              >
                <SelectTrigger className="h-9">
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    {business && (
                      <span
                        className="size-2.5 shrink-0 rounded-[3px]"
                        style={{ backgroundColor: business.color }}
                      />
                    )}
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No business</SelectItem>
                  {businesses.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <UserPicker users={users} value={assigneeId} onChange={setAssigneeId}>
                <button
                  type="button"
                  className="flex h-9 w-full items-center gap-2 rounded-md border border-[var(--input)] bg-[var(--background)] px-2.5 text-[13px] shadow-sm hover:bg-[var(--accent)]"
                >
                  <Avatar user={assignee} size="sm" />
                  <span className="truncate">
                    {assignee?.name ?? "Unassigned"}
                  </span>
                </button>
              </UserPicker>
            </div>

            <div className="space-y-1.5">
              <Label>Due date</Label>
              <DatePickerPopover value={dueDate} onChange={setDueDate}>
                <button
                  type="button"
                  className="flex h-9 w-full items-center gap-2 rounded-md border border-[var(--input)] bg-[var(--background)] px-2.5 text-[13px] shadow-sm hover:bg-[var(--accent)]"
                >
                  <CalendarDays className="size-4 text-[var(--muted-foreground)]" />
                  <span className="truncate">{formatDueLabel(dueDate)}</span>
                </button>
              </DatePickerPopover>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label>Priority</Label>
              <Select
                value={priority}
                onValueChange={(value) => setPriority(value as Priority)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(["urgent", "high", "medium", "low"] as Priority[]).map(
                    (option) => (
                      <SelectItem key={option} value={option}>
                        {PRIORITY_LABEL[option]}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Label className="flex items-center gap-1.5">
              <ListChecks className="size-3.5 text-[var(--muted-foreground)]" />
              Subtasks
            </Label>
            {subtasks.length > 0 && (
              <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                {subtasks.length}
              </span>
            )}
            {differsFromTemplate && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="ml-auto gap-1 text-[var(--muted-foreground)]"
                onClick={() => setSubtasks(draftsFromTemplate(template))}
              >
                <RotateCcw /> Reset to checklist
              </Button>
            )}
          </div>

          {template.length > 0 && (
            <p className="text-[11px] text-[var(--primary)]">
              Pre-filled from the {project?.name} checklist — remove any you
              don&apos;t need, or add your own.
            </p>
          )}

          {subtasks.length > 0 && (
            <ol className="min-w-0 space-y-1 pt-0.5">
              {subtasks.map((subtask, index) => (
                <li
                  key={subtask.id}
                  className="group flex min-w-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--card)] px-2 py-1.5 sm:gap-2"
                >
                  <span className="w-4 shrink-0 text-center text-[11px] font-semibold text-[var(--muted-foreground)]">
                    {index + 1}
                  </span>

                  <input
                    value={subtask.title}
                    onChange={(event) =>
                      setSubtasks((items) =>
                        items.map((item) =>
                          item.id === subtask.id
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                    className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 text-[13px] outline-none focus:bg-[var(--background)] focus:ring-1 focus:ring-[var(--ring)]"
                  />

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="shrink-0"
                        aria-label={`Priority for ${subtask.title}`}
                      >
                        <PriorityBadge priority={subtask.priority} showIcon={false} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {(["urgent", "high", "medium", "low"] as Priority[]).map(
                        (option) => (
                          <DropdownMenuItem
                            key={option}
                            onSelect={() =>
                              setSubtasks((items) =>
                                items.map((item) =>
                                  item.id === subtask.id
                                    ? { ...item, priority: option }
                                    : item,
                                ),
                              )
                            }
                          >
                            <PriorityBadge priority={option} showIcon={false} />
                            <span className="flex-1">{PRIORITY_LABEL[option]}</span>
                          </DropdownMenuItem>
                        ),
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <UserPicker
                    users={users}
                    value={subtask.assigneeId}
                    onChange={(userId) =>
                      setSubtasks((items) =>
                        items.map((item) =>
                          item.id === subtask.id
                            ? { ...item, assigneeId: userId }
                            : item,
                        ),
                      )
                    }
                    align="end"
                  >
                    <button
                      type="button"
                      className="shrink-0 rounded-full"
                      aria-label={`Assignee for ${subtask.title}`}
                    >
                      <Avatar
                        user={users.find((user) => user.id === subtask.assigneeId)}
                        size="xs"
                      />
                    </button>
                  </UserPicker>

                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((items) =>
                        items.filter((item) => item.id !== subtask.id),
                      )
                    }
                    className="shrink-0 text-[var(--muted-foreground)] hover:text-[var(--destructive)]"
                    aria-label={`Remove ${subtask.title}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          )}

          <div className={cn("flex gap-2", subtasks.length > 0 && "pt-1")}>
            <Input
              value={subtaskDraft}
              onChange={(event) => setSubtaskDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSubtaskDraft();
                }
              }}
              placeholder="Add a subtask…"
              className="h-8 text-[13px]"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addSubtaskDraft}
              disabled={!subtaskDraft.trim()}
              className="gap-1.5"
            >
              <Plus /> Add
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!title.trim() || !projectId}>
            Create task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
