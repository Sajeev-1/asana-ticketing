import { BoardView } from "@/components/board/BoardView";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { useProjectView } from "./useProjectView";

export function BoardPage() {
  const { project, sections, tasks, openTask } = useProjectView();

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-[var(--border)] px-4 py-2.5">
        <TaskFilterBar projectMemberIds={project.memberIds} showSort={false} />
      </div>
      <div className="min-h-0 flex-1">
        <BoardView
          projectId={project.id}
          sections={sections}
          tasks={tasks}
          onOpenTask={openTask}
        />
      </div>
    </div>
  );
}
