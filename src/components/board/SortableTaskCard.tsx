import { memo, useMemo } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TaskCard } from "@/components/task/TaskCard";
import type { Task } from "@/types";

/**
 * Memoised: during a drag the board re-renders on every measurement pass, and
 * without this every card in every column re-renders with it.
 */
export const SortableTaskCard = memo(function SortableTaskCard({
  task,
  onOpen,
}: {
  task: Task;
  onOpen: (taskId: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id, data: { type: "task", task } });

  const dragHandleProps = useMemo(
    () => ({ ...attributes, ...listeners }),
    [attributes, listeners],
  );

  const style = useMemo(
    () => ({ transform: CSS.Translate.toString(transform), transition }),
    [transform, transition],
  );

  return (
    <div ref={setNodeRef} style={style} className="touch-none">
      <TaskCard
        task={task}
        onOpen={onOpen}
        isDragging={isDragging}
        dragHandleProps={dragHandleProps}
      />
    </div>
  );
});
