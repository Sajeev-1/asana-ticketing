import { useMemo, useState } from "react";
import { CheckCircle2, LayoutList, Trello } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  bucketMyTasks,
  filterTasks,
  sortTasks,
  useMyTasks,
} from "@/store/selectors";
import { useUiStore } from "@/store/ui.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskFilterBar } from "@/components/task/TaskFilterBar";
import { TaskRow } from "@/components/task/TaskRow";
import { TaskCard } from "@/components/task/TaskCard";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Task } from "@/types";

type Layout = "list" | "board";

const BUCKET_META = [
  { key: "overdue", label: "Overdue", tone: "text-rose-600 dark:text-rose-300" },
  { key: "today", label: "Due today", tone: "text-amber-600 dark:text-amber-300" },
  { key: "upcoming", label: "This week", tone: "" },
  { key: "later", label: "Later", tone: "" },
  { key: "completed", label: "Completed", tone: "" },
] as const;

export function MyTasksPage() {
  const currentUserId = useCurrentUserId();
  const myTasks = useMyTasks(currentUserId);
  const filters = useUiStore((state) => state.filters);
  const sort = useUiStore((state) => state.sort);
  const { openTask } = useTaskDrawer();
  const [layout, setLayout] = useState<Layout>("list");

  const visible = useMemo(
    () =>
      sortTasks(
        filterTasks(myTasks, { ...filters, assigneeId: "all" }, currentUserId),
        sort,
      ),
    [myTasks, filters, sort, currentUserId],
  );

  const buckets = useMemo(() => bucketMyTasks(visible), [visible]);

  return (
    <div className="flex h-full flex-col">
      <header className="shrink-0 border-b border-[var(--border)] px-4 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">My tasks</h1>
            <p className="text-[12px] text-[var(--muted-foreground)]">
              Everything assigned to you across every project
            </p>
          </div>
          <Tabs
            value={layout}
            onValueChange={(value) => setLayout(value as Layout)}
            className="ml-auto"
          >
            <TabsList>
              <TabsTrigger value="list">
                <LayoutList className="size-3.5" /> List
              </TabsTrigger>
              <TabsTrigger value="board">
                <Trello className="size-3.5" /> Board
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="py-3">
          <TaskFilterBar />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-auto p-4 scrollbar-thin">
        {visible.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Nothing here"
            description="No tasks match the current filters."
          />
        ) : layout === "list" ? (
          <div className="mx-auto max-w-5xl space-y-5">
            {BUCKET_META.map((meta) => {
              const items = buckets[meta.key] as Task[];
              if (items.length === 0) return null;
              return (
                <section key={meta.key}>
                  <h2
                    className={cn(
                      "mb-1.5 flex items-center gap-2 px-1 text-[13px] font-semibold",
                      meta.tone,
                    )}
                  >
                    {meta.label}
                    <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                      {items.length}
                    </span>
                  </h2>
                  <Card className="overflow-hidden">
                    {items.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onOpen={openTask}
                        showProject
                      />
                    ))}
                  </Card>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin">
            {BUCKET_META.map((meta) => {
              const items = buckets[meta.key] as Task[];
              return (
                <section key={meta.key} className="w-[292px] shrink-0">
                  <h2
                    className={cn(
                      "mb-2 flex items-center gap-2 px-1 text-[13px] font-semibold",
                      meta.tone,
                    )}
                  >
                    {meta.label}
                    <span className="rounded-full bg-[var(--muted)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted-foreground)]">
                      {items.length}
                    </span>
                  </h2>
                  <div className="space-y-2 rounded-xl bg-[var(--muted)]/45 p-2">
                    {items.map((task) => (
                      <TaskCard key={task.id} task={task} onOpen={openTask} />
                    ))}
                    {items.length === 0 && (
                      <p className="py-6 text-center text-[12px] text-[var(--muted-foreground)]">
                        Nothing here
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
