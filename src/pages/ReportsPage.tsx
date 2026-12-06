import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  ListTodo,
  Percent,
  Table2,
} from "lucide-react";
import { toast } from "sonner";
import { isOverdue } from "@/lib/date";
import { exportCsv, exportExcel, exportPdf } from "@/lib/export";
import {
  PERIOD_LABELS,
  buildGroupSummary,
  buildPersonSummary,
  buildRows,
  rangeLabel,
  reportFileName,
  reportTitle,
  selectReportTasks,
  type ReportFilters,
  type ReportPeriod,
} from "@/lib/report";
import { useDataStore } from "@/store/data.store";
import { StatTile } from "@/components/charts/ChartPrimitives";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ReportsPage() {
  const tasks = useDataStore((state) => state.tasks);
  const users = useDataStore((state) => state.users);
  const projects = useDataStore((state) => state.projects);
  const businesses = useDataStore((state) => state.businesses);
  const sections = useDataStore((state) => state.sections);
  const tags = useDataStore((state) => state.tags);

  const [filters, setFilters] = useState<ReportFilters>({
    period: "this-week",
    projectId: "all",
    businessId: "all",
    assigneeId: "all",
  });
  const [busy, setBusy] = useState<string | null>(null);

  const ctx = useMemo(
    () => ({ tasks, users, projects, businesses, sections, tags }),
    [tasks, users, projects, businesses, sections, tags],
  );

  const selected = useMemo(
    () => selectReportTasks(ctx, filters),
    [ctx, filters],
  );
  const rows = useMemo(() => buildRows(ctx, selected), [ctx, selected]);
  const byPerson = useMemo(
    () => buildPersonSummary(ctx, selected),
    [ctx, selected],
  );
  const byProject = useMemo(
    () =>
      buildGroupSummary(selected, projects, (task) => task.projectId, "Project"),
    [selected, projects],
  );
  const byBusiness = useMemo(
    () =>
      buildGroupSummary(
        selected,
        businesses,
        (task) => task.businessId,
        "Business",
      ),
    [selected, businesses],
  );

  const completed = selected.filter((task) => task.completed).length;
  const overdue = selected.filter((task) =>
    isOverdue(task.dueDate, task.completed),
  ).length;
  const percent = selected.length
    ? Math.round((completed / selected.length) * 100)
    : 0;

  const title = `TC Ticketing Tool ticket report`;
  const subtitle = `${reportTitle(ctx, filters)} · ${rangeLabel(filters.period)} · ${selected.length} tickets`;

  const set = <K extends keyof ReportFilters>(key: K, value: ReportFilters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const guard = async (label: string, run: () => void | Promise<void>) => {
    if (!selected.length) {
      toast.error("No tickets match this report");
      return;
    }
    try {
      setBusy(label);
      await run();
      toast.success(`${label} downloaded`);
    } catch (error) {
      toast.error(`Could not generate the ${label}`);
      console.error(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold tracking-tight">Reports</h1>
            <p className="text-[12px] text-[var(--muted-foreground)]">
              {rangeLabel(filters.period)} · {selected.length} ticket
              {selected.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={busy !== null}
              onClick={() =>
                guard("CSV", () =>
                  exportCsv(rows, reportFileName(filters, "csv")),
                )
              }
            >
              <Table2 /> CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={busy !== null}
              onClick={() =>
                guard("Excel workbook", () =>
                  exportExcel(
                    [
                      { name: "Tickets", rows },
                      { name: "By person", rows: byPerson },
                      { name: "By project", rows: byProject },
                      { name: "By business", rows: byBusiness },
                    ],
                    reportFileName(filters, "xlsx"),
                  ),
                )
              }
            >
              <FileSpreadsheet /> Excel
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              disabled={busy !== null}
              onClick={() =>
                guard("PDF", () =>
                  exportPdf(
                    title,
                    subtitle,
                    [
                      { heading: "Summary by person", rows: byPerson },
                      { heading: "Summary by project", rows: byProject },
                      {
                        heading: "Tickets",
                        rows: rows.map(({ Description, ...rest }) => {
                          void Description;
                          return rest;
                        }),
                      },
                    ],
                    reportFileName(filters, "pdf"),
                  ),
                )
              }
            >
              <FileText /> PDF
            </Button>
          </div>
        </header>

        {/* Filters */}
        <Card className="mt-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Period</Label>
              <Select
                value={filters.period}
                onValueChange={(value) => set("period", value as ReportPeriod)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PERIOD_LABELS) as ReportPeriod[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {PERIOD_LABELS[key]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Person</Label>
              <Select
                value={filters.assigneeId}
                onValueChange={(value) => set("assigneeId", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Everyone</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select
                value={filters.projectId}
                onValueChange={(value) => set("projectId", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All projects</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Business</Label>
              <Select
                value={filters.businessId}
                onValueChange={(value) => set("businessId", value)}
              >
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All businesses</SelectItem>
                  {businesses.map((business) => (
                    <SelectItem key={business.id} value={business.id}>
                      {business.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[var(--muted-foreground)]">
            A ticket is included when it was created, completed, or falls due
            inside the period — so work carried over from a previous week still
            shows up.
          </p>
        </Card>

        {/* Headline numbers */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
          <StatTile label="Tickets" value={selected.length} hint="In this report" icon={ListTodo} />
          <StatTile label="Completed" value={completed} hint="Marked complete" icon={CheckCircle2} tone="success" />
          <StatTile label="Overdue" value={overdue} hint="Past their due date" icon={AlertTriangle} tone={overdue ? "danger" : "default"} />
          <StatTile label="Completion" value={`${percent}%`} hint="Of tickets in range" icon={Percent} tone="warning" />
        </div>

        {selected.length === 0 ? (
          <EmptyState
            icon={Download}
            title="Nothing to report"
            description="No tickets match this period and filter combination."
            className="mt-6"
          />
        ) : (
          <div className="mt-4 space-y-4">
            <SummaryTable title="By person" rows={byPerson} />
            <SummaryTable title="By project" rows={byProject} />
            <SummaryTable title="By business" rows={byBusiness} />
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryTable({
  title,
  rows,
}: {
  title: string;
  rows: Record<string, string | number>[];
}) {
  if (!rows.length) return null;
  const headers = Object.keys(rows[0]!);
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-[13px] font-semibold">{title}</h2>
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[520px] text-[13px]">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">
              {headers.map((header) => (
                <th key={header} className="pb-2 pr-3 font-semibold">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={index}
                className="border-b border-[var(--border)] last:border-0"
              >
                {headers.map((header) => (
                  <td key={header} className="py-2 pr-3">
                    {row[header]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
