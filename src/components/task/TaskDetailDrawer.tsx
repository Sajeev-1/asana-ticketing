import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Building2,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Flag,
  Tag as TagIcon,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PRIORITY_LABEL } from "@/lib/constants";
import { formatDueLabel, formatRelative } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import { useProjectSections, useTask } from "@/store/selectors";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Avatar, AvatarGroup } from "@/components/common/Avatar";
import { PriorityBadge, ProjectDot, TagChip } from "@/components/common/Chips";
import {
  DatePickerPopover,
  TagPicker,
  UserPicker,
} from "@/components/common/Pickers";
import { Button } from "@/components/ui/button";
import {
  AttachButton,
  AttachmentList,
} from "@/components/common/AttachmentPicker";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { LazyRichTextEditor } from "@/components/editor/LazyRichTextEditor";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ActivityFeed } from "./ActivityFeed";
import { CommentThread } from "./CommentThread";
import { SubtaskList } from "./SubtaskList";
import type { Priority } from "@/types";

const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];

interface TaskDetailDrawerProps {
  taskId: string | null;
  onClose: () => void;
}

export function TaskDetailDrawer({ taskId, onClose }: TaskDetailDrawerProps) {
  const task = useTask(taskId);
  const currentUserId = useCurrentUserId();
  const users = useDataStore((state) => state.users);
  const tags = useDataStore((state) => state.tags);
  const businesses = useDataStore((state) => state.businesses);
  const project = useDataStore((state) =>
    state.projects.find((p) => p.id === task?.projectId),
  );
  const sections = useProjectSections(task?.projectId);
  const updateTask = useDataStore((state) => state.updateTask);
  const toggleTaskComplete = useDataStore((state) => state.toggleTaskComplete);
  const deleteTask = useDataStore((state) => state.deleteTask);
  const duplicateTask = useDataStore((state) => state.duplicateTask);
  const moveTask = useDataStore((state) => state.moveTask);
  const addTaskAttachments = useDataStore((state) => state.addTaskAttachments);
  const removeTaskAttachment = useDataStore((state) => state.removeTaskAttachment);

  const [titleDraft, setTitleDraft] = useState("");
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const [descriptionDraft, setDescriptionDraft] = useState("");

  useEffect(() => {
    if (task) {
      setTitleDraft(task.title);
      setDescriptionDraft(task.description);
    }
  }, [task?.id, task?.title, task?.description]);

  // Grow the title box to fit its content — a fixed single row clips long
  // titles, which is most obvious on narrow screens.
  useLayoutEffect(() => {
    const node = titleRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [titleDraft, taskId]);

  useEffect(() => {
    if (!taskId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [taskId, onClose]);

  if (!taskId) return null;

  if (!task) {
    return (
      <DrawerShell onClose={onClose}>
        <div className="p-6 text-sm text-[var(--muted-foreground)]">
          This task no longer exists.
        </div>
      </DrawerShell>
    );
  }

  const assignee = users.find((user) => user.id === task.assigneeId);
  const collaborators = users.filter((user) =>
    task.collaboratorIds.includes(user.id),
  );
  const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id));
  const business = businesses.find((item) => item.id === task.businessId);
  const currentSection = sections.find((section) => section.id === task.sectionId);
  const projectMembers = users.filter(
    (user) => project?.memberIds.includes(user.id) ?? true,
  );

  return (
    <DrawerShell onClose={onClose}>
      {/* Header */}
      <header className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3">
        <Button
          variant={task.completed ? "secondary" : "outline"}
          size="sm"
          className={cn(
            "gap-1.5",
            task.completed &&
              "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300",
          )}
          onClick={() => toggleTaskComplete(task.id, currentUserId)}
        >
          <Check className="size-3.5" />
          {task.completed ? "Completed" : "Mark complete"}
        </Button>

        <div className="ml-auto flex items-center gap-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="More actions">
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  duplicateTask(task.id, currentUserId);
                  toast.success("Task duplicated");
                }}
              >
                <Copy /> Duplicate task
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  void navigator.clipboard?.writeText(window.location.href);
                  toast.success("Link copied to clipboard");
                }}
              >
                <ExternalLink /> Copy task link
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                destructive
                onSelect={() => {
                  deleteTask(task.id);
                  toast.success("Task deleted");
                  onClose();
                }}
              >
                <Trash2 /> Delete task
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close task details"
          >
            <X />
          </Button>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <div className="space-y-5 px-5 py-4">
          <div className="flex items-start gap-3">
            <Checkbox
              checked={task.completed}
              onCheckedChange={() => toggleTaskComplete(task.id, currentUserId)}
              className="mt-1.5"
              aria-label="Toggle complete"
            />
            <textarea
              ref={titleRef}
              value={titleDraft}
              onChange={(event) => setTitleDraft(event.target.value)}
              onBlur={() => {
                const trimmed = titleDraft.trim();
                if (trimmed && trimmed !== task.title) {
                  updateTask(task.id, { title: trimmed }, currentUserId);
                } else if (!trimmed) {
                  setTitleDraft(task.title);
                }
              }}
              rows={1}
              className={cn(
                "flex-1 resize-none overflow-hidden bg-transparent text-lg font-semibold leading-snug outline-none focus:ring-0",
                task.completed && "text-[var(--muted-foreground)] line-through",
              )}
            />
          </div>

          {/* Field grid */}
          <dl className="grid grid-cols-[104px_1fr] items-center gap-x-3 gap-y-1 text-[13px]">
            <dt className="text-[var(--muted-foreground)]">Assignee</dt>
            <dd>
              <UserPicker
                users={projectMembers}
                value={task.assigneeId}
                onChange={(userId) =>
                  updateTask(task.id, { assigneeId: userId }, currentUserId)
                }
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                >
                  <Avatar user={assignee} size="sm" />
                  <span className={cn(!assignee && "text-[var(--muted-foreground)]")}>
                    {assignee?.name ?? "Unassigned"}
                  </span>
                </button>
              </UserPicker>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Due date</dt>
            <dd>
              <DatePickerPopover
                value={task.dueDate}
                onChange={(value) =>
                  updateTask(task.id, { dueDate: value }, currentUserId)
                }
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                >
                  <CalendarDays className="size-4 text-[var(--muted-foreground)]" />
                  <span
                    className={cn(!task.dueDate && "text-[var(--muted-foreground)]")}
                  >
                    {formatDueLabel(task.dueDate)}
                  </span>
                </button>
              </DatePickerPopover>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Priority</dt>
            <dd>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                  >
                    <Flag className="size-4 text-[var(--muted-foreground)]" />
                    <PriorityBadge priority={task.priority} showIcon={false} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {PRIORITIES.map((priority) => (
                    <DropdownMenuItem
                      key={priority}
                      onSelect={() =>
                        updateTask(task.id, { priority }, currentUserId)
                      }
                    >
                      <PriorityBadge priority={priority} showIcon={false} />
                      <span className="flex-1">{PRIORITY_LABEL[priority]}</span>
                      {task.priority === priority && <Check className="size-4" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Business</dt>
            <dd>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                  >
                    {business ? (
                      <>
                        <span
                          className="size-2.5 shrink-0 rounded-[3px]"
                          style={{ backgroundColor: business.color }}
                        />
                        <span className="truncate">{business.name}</span>
                      </>
                    ) : (
                      <span className="flex items-center gap-2 text-[var(--muted-foreground)]">
                        <Building2 className="size-4" /> No business
                      </span>
                    )}
                    <ChevronDown className="ml-auto size-3.5 text-[var(--muted-foreground)]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem
                    onSelect={() =>
                      updateTask(task.id, { businessId: null }, currentUserId)
                    }
                  >
                    <span className="flex-1 text-[var(--muted-foreground)]">
                      No business
                    </span>
                    {!task.businessId && <Check className="size-4" />}
                  </DropdownMenuItem>
                  {businesses.map((option) => (
                    <DropdownMenuItem
                      key={option.id}
                      onSelect={() =>
                        updateTask(
                          task.id,
                          { businessId: option.id },
                          currentUserId,
                        )
                      }
                    >
                      <span
                        className="size-2.5 rounded-[3px]"
                        style={{ backgroundColor: option.color }}
                      />
                      <span className="flex-1 truncate">{option.name}</span>
                      {task.businessId === option.id && (
                        <Check className="size-4" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Project</dt>
            <dd>
              {project && (
                <Link
                  to={`/projects/${project.id}/board`}
                  className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-[var(--accent)]"
                >
                  <ProjectDot color={project.color} />
                  <span className="truncate">{project.name}</span>
                </Link>
              )}
            </dd>

            <dt className="text-[var(--muted-foreground)]">Section</dt>
            <dd>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                  >
                    <span className="truncate">
                      {currentSection?.name ?? "—"}
                    </span>
                    <ChevronDown className="size-3.5 text-[var(--muted-foreground)]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {sections.map((section) => (
                    <DropdownMenuItem
                      key={section.id}
                      onSelect={() => moveTask(task.id, section.id, 0)}
                    >
                      <span className="flex-1">{section.name}</span>
                      {section.id === task.sectionId && (
                        <Check className="size-4" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Tags</dt>
            <dd>
              <TagPicker
                tags={tags}
                value={task.tagIds}
                onChange={(tagIds) =>
                  updateTask(task.id, { tagIds }, currentUserId)
                }
              >
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-1 rounded-md px-1.5 py-1 text-left hover:bg-[var(--accent)]"
                >
                  {taskTags.length > 0 ? (
                    taskTags.map((tag) => <TagChip key={tag.id} tag={tag} />)
                  ) : (
                    <span className="flex items-center gap-2 text-[var(--muted-foreground)]">
                      <TagIcon className="size-4" /> Add tags
                    </span>
                  )}
                </button>
              </TagPicker>
            </dd>

            <dt className="text-[var(--muted-foreground)]">Collaborators</dt>
            <dd>
              <div className="flex items-center gap-2 px-1.5 py-1">
                {collaborators.length > 0 ? (
                  <AvatarGroup users={collaborators} size="sm" />
                ) : (
                  <span className="flex items-center gap-2 text-[var(--muted-foreground)]">
                    <UserPlus className="size-4" /> None
                  </span>
                )}
              </div>
            </dd>
          </dl>

          <Separator />

          {/* Description */}
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Description
            </h3>
            <LazyRichTextEditor
              value={descriptionDraft}
              onChange={(html) => {
                setDescriptionDraft(html);
                if (html !== task.description) {
                  updateTask(task.id, { description: html }, currentUserId);
                }
              }}
              placeholder="Add headings, checklists, tables, code, images…"
              debounceMs={600}
              minHeight="96px"
            />
          </section>

          <SubtaskList task={task} />

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                Attachments
              </h3>
              <AttachButton
                size="xs"
                label="Add file"
                onAdd={(added) => {
                  addTaskAttachments(task.id, added);
                  toast.success(
                    `Attached ${added.length} file${added.length === 1 ? "" : "s"}`,
                  );
                }}
              />
            </div>
            {task.attachments.length > 0 ? (
              <AttachmentList
                attachments={task.attachments}
                onRemove={(id) => removeTaskAttachment(task.id, id)}
              />
            ) : (
              <p className="text-[12px] text-[var(--muted-foreground)]">
                No files yet.
              </p>
            )}
          </section>

          <Separator />

          <CommentThread taskId={task.id} />

          <Separator />

          <ActivityFeed taskId={task.id} />

          <p className="pb-4 text-[11px] text-[var(--muted-foreground)]">
            Created {formatRelative(task.createdAt)} · Last updated{" "}
            {formatRelative(task.updatedAt)}
          </p>
        </div>
      </div>
    </DrawerShell>
  );
}

function DrawerShell({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className="fixed inset-0 z-30 bg-black/25 animate-fade-in lg:hidden"
        onClick={onClose}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-label="Task details"
        className="fixed inset-y-0 right-0 z-40 flex w-full max-w-[520px] flex-col border-l border-[var(--border)] bg-[var(--background)] shadow-2xl animate-slide-in-right"
      >
        {children}
      </aside>
    </>
  );
}
