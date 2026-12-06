import { useMemo, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDataStore } from "@/store/data.store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { QuickAddTask } from "@/components/task/QuickAddTask";
import { SortableTaskCard } from "./SortableTaskCard";
import type { Section, Task } from "@/types";

export function BoardColumn({
  section,
  tasks,
  onOpenTask,
  isDropTarget = false,
}: {
  section: Section;
  tasks: Task[];
  onOpenTask: (taskId: string) => void;
  /**
   * Whether the dragged card will land here. Driven by BoardView's drag
   * preview rather than `useDroppable`'s `isOver`, which flips between the
   * column and the cards inside it many times a second and makes the
   * highlight flicker.
   */
  isDropTarget?: boolean;
}) {
  // Still a droppable so empty columns can accept a drop; the `isOver` flag it
  // returns is deliberately not used for styling.
  const { setNodeRef } = useDroppable({
    id: section.id,
    data: { type: "section", section },
  });
  const renameSection = useDataStore((state) => state.renameSection);
  const deleteSection = useDataStore((state) => state.deleteSection);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(section.name);

  // Stable identity so SortableContext doesn't re-init on every render.
  const itemIds = useMemo(() => tasks.map((task) => task.id), [tasks]);

  return (
    <section className="flex h-full w-[300px] shrink-0 select-none flex-col">
      <header className="mb-2 flex items-center gap-2 px-1">
        {renaming ? (
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              if (draft.trim()) renameSection(section.id, draft.trim());
              else setDraft(section.name);
              setRenaming(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
              if (event.key === "Escape") {
                setDraft(section.name);
                setRenaming(false);
              }
            }}
            className="flex-1 rounded border border-[var(--primary)]/60 bg-[var(--background)] px-1.5 py-0.5 text-[13px] font-semibold outline-none"
          />
        ) : (
          <button
            type="button"
            onDoubleClick={() => setRenaming(true)}
            className="truncate text-[13px] font-semibold"
            title="Double-click to rename"
          >
            {section.name}
          </button>
        )}
        <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
          {tasks.length}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-auto text-[var(--muted-foreground)]"
              aria-label={`${section.name} options`}
            >
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setRenaming(true)}>
              <Pencil /> Rename section
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              destructive
              onSelect={() => {
                deleteSection(section.id);
                toast.success(`Section “${section.name}” deleted`);
              }}
            >
              <Trash2 /> Delete section
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-xl bg-[var(--muted)]/45 p-2 transition-colors scrollbar-thin",
          isDropTarget &&
            "bg-[var(--primary)]/8 ring-2 ring-inset ring-[var(--primary)]/30",
        )}
      >
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <p className="px-1 py-6 text-center text-[12px] text-[var(--muted-foreground)]">
            Drop tasks here
          </p>
        )}

        <QuickAddTask
          projectId={section.projectId}
          sectionId={section.id}
          className="mt-auto"
        />
      </div>
    </section>
  );
}
