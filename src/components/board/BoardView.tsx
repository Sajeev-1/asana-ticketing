import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Active,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useDataStore } from "@/store/data.store";
import { Button } from "@/components/ui/button";
import { TaskCard } from "@/components/task/TaskCard";
import { BoardColumn } from "./BoardColumn";
import type { Section, Task } from "@/types";

interface BoardViewProps {
  projectId: string;
  sections: Section[];
  tasks: Task[];
  onOpenTask: (taskId: string) => void;
}

/**
 * 1 when the pointer is past the midpoint of the hovered card, meaning the
 * dragged card should land *after* it rather than before.
 */
function belowMidpoint(active: Active, over: Over): 0 | 1 {
  const dragged = active.rect.current.translated;
  if (!dragged || !over.rect) return 0;
  const draggedCentre = dragged.top + dragged.height / 2;
  return draggedCentre > over.rect.top + over.rect.height / 2 ? 1 : 0;
}

/** Where the dragged card currently sits, held locally while the drag runs. */
interface DragPreview {
  taskId: string;
  sectionId: string;
  index: number;
}

export function BoardView({
  projectId,
  sections,
  tasks,
  onOpenTask,
}: BoardViewProps) {
  const moveTask = useDataStore((state) => state.moveTask);
  const addSection = useDataStore((state) => state.addSection);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [preview, setPreview] = useState<DragPreview | null>(null);
  const [addingSection, setAddingSection] = useState(false);
  const justChangedColumn = useRef(false);
  const lastOverId = useRef<string | null>(null);

  // Mouse + touch rather than the combined PointerSensor: pointer events are
  // not emitted by every automation/assistive layer, and the split sensors also
  // let touch use a long-press while the mouse uses a small distance threshold.
  // Both thresholds keep a plain click (which opens the task) from dragging.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** Committed state from the store, grouped into columns. */
  const baseBySection = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const section of sections) map.set(section.id, []);
    for (const task of tasks) map.get(task.sectionId)?.push(task);
    for (const bucket of map.values()) bucket.sort((a, b) => a.order - b.order);
    return map;
  }, [sections, tasks]);

  /**
   * Columns as they should look *right now*, with the in-flight drag applied.
   *
   * The preview deliberately lives in local state rather than the store: writing
   * to the store on every drag-over re-renders the board, which makes dnd-kit
   * re-measure, which fires another drag-over — an infinite update loop. The
   * store is written exactly once, on drop.
   */
  const tasksBySection = useMemo(() => {
    if (!preview) return baseBySection;
    const dragged = tasks.find((task) => task.id === preview.taskId);
    if (!dragged) return baseBySection;

    // If the preview still matches where the card already sits, hand back the
    // committed map untouched. Rebuilding identical arrays here is what made
    // the source column flicker the instant a drag began.
    const committed = baseBySection.get(dragged.sectionId) ?? [];
    if (
      preview.sectionId === dragged.sectionId &&
      committed[preview.index]?.id === dragged.id
    ) {
      return baseBySection;
    }

    const map = new Map<string, Task[]>();
    for (const [sectionId, bucket] of baseBySection) {
      // Only the two affected columns get new array identities.
      const touched =
        sectionId === preview.sectionId || sectionId === dragged.sectionId;
      map.set(
        sectionId,
        touched ? bucket.filter((task) => task.id !== preview.taskId) : bucket,
      );
    }
    const target = map.get(preview.sectionId);
    if (target) {
      const index = Math.max(0, Math.min(preview.index, target.length));
      // Insert the original object, not a copy — a fresh object every render
      // would change every child's props on every measurement pass.
      target.splice(index, 0, dragged);
    }
    return map;
  }, [baseBySection, preview, tasks]);

  useEffect(() => {
    // Clear the latch a frame after the card lands in a new column, once the
    // new layout has been measured.
    const id = requestAnimationFrame(() => {
      justChangedColumn.current = false;
    });
    return () => cancelAnimationFrame(id);
  }, [preview?.sectionId]);

  const tasksBySectionRef = useRef(tasksBySection);
  tasksBySectionRef.current = tasksBySection;

  /** Resolves a droppable id (a column, or a card inside one) to its column. */
  const findSectionId = useCallback(
    (id: string): string | undefined => {
      if (sections.some((section) => section.id === id)) return id;
      if (preview && id === preview.taskId) return preview.sectionId;
      return tasks.find((task) => task.id === id)?.sectionId;
    },
    [sections, tasks, preview],
  );

  /**
   * `closestCorners` happily returns droppables the pointer isn't inside, which
   * makes the insertion point jump around. Prefer what is genuinely under the
   * pointer, and when that is a whole column, narrow to the nearest card in it
   * so the drop indicator tracks the cursor.
   */
  const collisionDetection: CollisionDetection = useCallback(
    (args) => {
      const pointer = pointerWithin(args);
      const collisions = pointer.length > 0 ? pointer : rectIntersection(args);
      const overId = getFirstCollision(collisions, "id");

      if (overId == null) {
        // Keep pointing at the last valid target rather than dropping to null,
        // which would otherwise cancel the move.
        return lastOverId.current
          ? [{ id: lastOverId.current }]
          : collisions;
      }

      let resolved = String(overId);
      const columnCards = tasksBySectionRef.current.get(resolved);
      if (columnCards && columnCards.length > 0) {
        const ids = new Set(columnCards.map((task) => task.id));
        const closest = closestCenter({
          ...args,
          droppableContainers: args.droppableContainers.filter(
            (container) =>
              container.id !== overId && ids.has(String(container.id)),
          ),
        });
        const nearestCard = getFirstCollision(closest, "id");
        if (nearestCard != null) resolved = String(nearestCard);
      }

      // Right after a cross-column move the old layout is still measured; hold
      // the previous target for a frame instead of bouncing back.
      if (justChangedColumn.current && lastOverId.current) {
        return [{ id: lastOverId.current }];
      }

      lastOverId.current = resolved;
      return [{ id: resolved }];
    },
    [],
  );

  const onDragStart = (event: DragStartEvent) => {
    const task = tasks.find((item) => item.id === event.active.id);
    if (!task) return;
    const column = baseBySection.get(task.sectionId) ?? [];
    lastOverId.current = task.id;
    justChangedColumn.current = false;
    setActiveTask(task);
    setPreview({
      taskId: task.id,
      sectionId: task.sectionId,
      index: Math.max(
        0,
        column.findIndex((item) => item.id === task.id),
      ),
    });
  };

  /**
   * Only ever moves the card *between* columns.
   *
   * Re-ordering within a column is deliberately NOT done here. `SortableContext`
   * already slides the neighbouring cards aside with CSS transforms; splicing
   * the array as well makes those cards move twice, and the reflow changes which
   * card is under the pointer, which flips `over` back — so the index oscillates
   * between two values and the column's existing cards visibly judder. The final
   * position is resolved once, on drop.
   */
  const onDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const fromSection = findSectionId(activeId);
    const toSection = findSectionId(overId);
    if (!fromSection || !toSection || fromSection === toSection) return;

    const column = (tasksBySection.get(toSection) ?? []).filter(
      (task) => task.id !== activeId,
    );
    const overIndex = column.findIndex((task) => task.id === overId);
    const index =
      overIndex === -1 ? column.length : overIndex + belowMidpoint(active, over);

    justChangedColumn.current = true;
    setPreview({ taskId: activeId, sectionId: toSection, index });
  };

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const activeId = String(active.id);

    if (over && preview) {
      const overId = String(over.id);
      const toSection = findSectionId(overId) ?? preview.sectionId;
      const column = (tasksBySection.get(toSection) ?? []).filter(
        (task) => task.id !== activeId,
      );
      const overIndex = column.findIndex((task) => task.id === overId);
      const index =
        overIndex === -1
          ? column.length
          : overIndex + belowMidpoint(active, over);
      // One store write for the whole drag.
      moveTask(activeId, toSection, index);
    } else if (preview) {
      moveTask(preview.taskId, preview.sectionId, preview.index);
    }

    setActiveTask(null);
    setPreview(null);
  };

  const onDragCancel = () => {
    lastOverId.current = null;
    lastOverId.current = null;
    setActiveTask(null);
    setPreview(null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex h-full gap-3 overflow-x-auto px-4 pb-4 pt-1 scrollbar-thin">
        {sections.map((section) => (
          <BoardColumn
            key={section.id}
            section={section}
            tasks={tasksBySection.get(section.id) ?? []}
            onOpenTask={onOpenTask}
            isDropTarget={preview?.sectionId === section.id}
          />
        ))}

        <div className="w-[260px] shrink-0 pt-8">
          {addingSection ? (
            <input
              autoFocus
              placeholder="Section name"
              onBlur={(event) => {
                if (event.target.value.trim())
                  addSection(projectId, event.target.value.trim());
                setAddingSection(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") setAddingSection(false);
              }}
              className="w-full rounded-lg border border-[var(--primary)]/60 bg-[var(--background)] px-2.5 py-2 text-[13px] outline-none"
            />
          ) : (
            <Button
              variant="ghost"
              className="w-full justify-start gap-1.5 text-[var(--muted-foreground)]"
              onClick={() => setAddingSection(true)}
            >
              <Plus /> Add section
            </Button>
          )}
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2,0,0,1)" }}>
        {activeTask && (
          <div className="w-[284px] rotate-2 cursor-grabbing">
            <TaskCard task={activeTask} onOpen={() => {}} className="shadow-xl" />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
