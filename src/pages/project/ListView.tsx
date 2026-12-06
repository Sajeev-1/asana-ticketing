import { ChevronDown, ClipboardList } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/common/EmptyState";
import { QuickAddTask } from "@/components/task/QuickAddTask";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { TaskRow } from "@/components/task/TaskRow";
import { useProjectView } from "./useProjectView";

export function ListView() {
  const { project, sections, tasks, openTask } = useProjectView();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggle = (sectionId: string) =>
    setCollapsed((state) => ({ ...state, [sectionId]: !state[sectionId] }));

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-[var(--border)] px-4 py-2.5">
        <TaskFilterBar projectMemberIds={project.memberIds} />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 scrollbar-thin">
        {tasks.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title="No tasks match these filters"
            description="Try clearing a filter, or add the first task to a section below."
            className="mb-4"
          />
        )}

        <div className="space-y-5">
          {sections.map((section) => {
            const sectionTasks = tasks.filter(
              (task) => task.sectionId === section.id,
            );
            const isCollapsed = collapsed[section.id] ?? false;
            return (
              <section key={section.id}>
                <header className="mb-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggle(section.id)}
                    className="flex items-center gap-1.5 rounded px-1 py-0.5 text-[13px] font-semibold hover:bg-[var(--accent)]"
                  >
                    <ChevronDown
                      className={cn(
                        "size-3.5 transition-transform",
                        isCollapsed && "-rotate-90",
                      )}
                    />
                    {section.name}
                  </button>
                  <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] text-[var(--muted-foreground)]">
                    {sectionTasks.length}
                  </span>
                </header>

                {!isCollapsed && (
                  <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--card)]">
                    {sectionTasks.map((task) => (
                      <TaskRow key={task.id} task={task} onOpen={openTask} />
                    ))}
                    <div className="border-t border-[var(--border)] p-1">
                      <QuickAddTask
                        projectId={project.id}
                        sectionId={section.id}
                        className="border-none"
                      />
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
