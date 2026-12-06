import { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ListTodo,
  TrendingUp,
} from "lucide-react";
import { formatShortDate } from "@/lib/date";
import { useDataStore } from "@/store/data.store";
import {
  completionSeries,
  progressOf,
  tasksByAssignee,
  tasksByPriority,
  tasksBySection,
} from "@/store/selectors";
import { AvatarGroup } from "@/components/common/Avatar";
import { HealthPill } from "@/components/common/Chips";
import {
  AssigneeBar,
  ChartCard,
  CompletionLine,
  PriorityDonut,
  StatTile,
  StatusDonut,
} from "@/components/charts/ChartPrimitives";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useProjectView } from "./useProjectView";

export function DashboardView() {
  const { project, sections, allTasks } = useProjectView();
  const users = useDataStore((state) => state.users);

  const progress = useMemo(() => progressOf(allTasks), [allTasks]);
  const bySection = useMemo(
    () => tasksBySection(allTasks, sections),
    [allTasks, sections],
  );
  const byAssignee = useMemo(
    () => tasksByAssignee(allTasks, users),
    [allTasks, users],
  );
  const byPriority = useMemo(() => tasksByPriority(allTasks), [allTasks]);
  const series = useMemo(() => completionSeries(allTasks, 21), [allTasks]);

  const members = users.filter((user) => project.memberIds.includes(user.id));
  const dueSoon = allTasks.filter(
    (task) => !task.completed && task.dueDate,
  ).length;

  return (
    <div className="h-full overflow-y-auto p-4 scrollbar-thin">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <StatTile
            label="Total tasks"
            value={progress.total}
            hint={`${progress.total} tasks in this project`}
            icon={ListTodo}
          />
          <StatTile
            label="Completed"
            value={`${progress.percent}%`}
            hint={`${progress.completed} of ${progress.total} completed`}
            icon={CheckCircle2}
            tone="success"
          />
          <StatTile
            label="Overdue"
            value={progress.overdue}
            hint={`${progress.overdue} tasks past their due date`}
            icon={AlertTriangle}
            tone={progress.overdue > 0 ? "danger" : "default"}
          />
          <StatTile
            label="Scheduled"
            value={dueSoon}
            hint={`${dueSoon} open tasks have a due date`}
            icon={Clock}
            tone="warning"
          />
        </div>

        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center gap-2">
                <h2 className="text-[13px] font-semibold">Project progress</h2>
                <HealthPill health={project.health} />
              </div>
              <Progress
                value={progress.percent}
                indicatorColor={project.color}
                className="h-2"
              />
              <p className="mt-1.5 text-[11px] text-[var(--muted-foreground)]">
                {formatShortDate(project.startDate)} →{" "}
                {formatShortDate(project.dueDate)} · owner{" "}
                {users.find((user) => user.id === project.ownerId)?.name}
              </p>
            </div>
            <AvatarGroup users={members} max={6} size="md" />
          </div>
        </Card>

        <div className="grid gap-3 lg:grid-cols-2">
          <ChartCard
            title="Burn-up"
            subtitle="Total scope vs completed over the last three weeks"
          >
            <CompletionLine data={series} />
          </ChartCard>
          <ChartCard title="Workload" subtitle="Tasks per assignee">
            <AssigneeBar data={byAssignee} />
          </ChartCard>
          <ChartCard title="Tasks by section" subtitle="Where work is sitting">
            <StatusDonut data={bySection} />
          </ChartCard>
          <ChartCard title="Tasks by priority" subtitle="Urgency mix">
            <PriorityDonut data={byPriority} />
          </ChartCard>
        </div>

        <Card className="p-4">
          <h2 className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold">
            <TrendingUp className="size-4 text-[var(--muted-foreground)]" />
            Team breakdown
          </h2>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[420px] text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
                  <th className="pb-2 font-semibold">Member</th>
                  <th className="pb-2 font-semibold">Assigned</th>
                  <th className="pb-2 font-semibold">Completed</th>
                  <th className="pb-2 font-semibold">Remaining</th>
                  <th className="w-1/3 pb-2 font-semibold">Progress</th>
                </tr>
              </thead>
              <tbody>
                {byAssignee.map((row) => {
                  const percent =
                    row.total === 0
                      ? 0
                      : Math.round((row.completed / row.total) * 100);
                  return (
                    <tr key={row.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="py-2">
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2.5 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.name}
                        </span>
                      </td>
                      <td className="py-2">{row.total}</td>
                      <td className="py-2">{row.completed}</td>
                      <td className="py-2">{row.remaining}</td>
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-2">
                          <Progress value={percent} className="flex-1" />
                          <span className="w-9 text-right text-[11px] text-[var(--muted-foreground)]">
                            {percent}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
