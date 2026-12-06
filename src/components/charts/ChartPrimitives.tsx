import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHART_COLORS, PRIORITY_HEX } from "@/lib/constants";
import { Card } from "@/components/ui/card";

const AXIS_PROPS = {
  stroke: "var(--muted-foreground)",
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

const TOOLTIP_STYLE = {
  backgroundColor: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 12,
  color: "var(--popover-foreground)",
  boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)",
} as const;

export function ChartCard({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="mb-3">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {subtitle && (
          <p className="text-[11px] text-[var(--muted-foreground)]">{subtitle}</p>
        )}
      </div>
      <div className="h-[220px] w-full">{children}</div>
    </Card>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "default" | "warning" | "danger" | "success";
}) {
  const toneClass = {
    default: "bg-[var(--primary)]/10 text-[var(--primary)]",
    warning: "bg-amber-500/12 text-amber-600 dark:text-amber-300",
    danger: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
    success: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
  }[tone];

  return (
    <Card className="flex items-center gap-2.5 p-3 sm:gap-3 sm:p-4">
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          toneClass,
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xl font-semibold leading-none tracking-tight">{value}</p>
        <p className="mt-1 truncate text-[11px] text-[var(--muted-foreground)]">
          {hint ?? label}
        </p>
      </div>
    </Card>
  );
}

export function StatusDonut({
  data,
}: {
  data: { name: string; value: number }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={52}
          outerRadius={78}
          paddingAngle={2}
          stroke="var(--card)"
          strokeWidth={2}
          isAnimationActive={false}
        >
          {data.map((entry, index) => (
            <Cell
              key={entry.name}
              fill={CHART_COLORS[index % CHART_COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend
          verticalAlign="bottom"
          height={28}
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
              {value}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function PriorityDonut({
  data,
}: {
  data: { priority: keyof typeof PRIORITY_HEX; name: string; value: number }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (total === 0) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={52}
          outerRadius={78}
          paddingAngle={2}
          stroke="var(--card)"
          strokeWidth={2}
          isAnimationActive={false}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={PRIORITY_HEX[entry.priority]} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend
          verticalAlign="bottom"
          height={28}
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
              {value}
            </span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function AssigneeBar({
  data,
}: {
  data: { short: string; completed: number; remaining: number }[];
}) {
  if (data.length === 0) return <EmptyChart />;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="short" {...AXIS_PROPS} />
        <YAxis allowDecimals={false} {...AXIS_PROPS} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "var(--muted)" }} />
        <Legend
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
              {value}
            </span>
          )}
        />
        <Bar
          dataKey="completed"
          name="Completed"
          stackId="a"
          fill="#10b981"
          radius={[0, 0, 4, 4]}
          isAnimationActive={false}
        />
        <Bar
          dataKey="remaining"
          name="Remaining"
          stackId="a"
          fill="#6366f1"
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CompletionLine({
  data,
}: {
  data: { date: string; created: number; completed: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -22 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis dataKey="date" interval="preserveStartEnd" {...AXIS_PROPS} />
        <YAxis allowDecimals={false} {...AXIS_PROPS} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend
          iconType="circle"
          iconSize={7}
          formatter={(value) => (
            <span style={{ color: "var(--muted-foreground)", fontSize: 11 }}>
              {value}
            </span>
          )}
        />
        <Line
          type="monotone"
          dataKey="created"
          name="Total scope"
          stroke="#6366f1"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="completed"
          name="Completed"
          stroke="#10b981"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-full items-center justify-center text-[12px] text-[var(--muted-foreground)]">
      Not enough data yet
    </div>
  );
}
