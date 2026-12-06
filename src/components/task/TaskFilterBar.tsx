import { useMemo, useState } from "react";
import { Filter, ArrowUpDown, SlidersHorizontal, X, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRIORITY_LABEL } from "@/lib/constants";
import { useDataStore } from "@/store/data.store";
import { EMPTY_FILTERS, isFilterActive, useUiStore } from "@/store/ui.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Priority, TaskSort } from "@/types";

const SORT_LABEL: Record<TaskSort, string> = {
  manual: "Manual",
  "due-asc": "Due date ↑",
  "due-desc": "Due date ↓",
  priority: "Priority",
  "created-desc": "Newest",
  alpha: "A → Z",
};

export function TaskFilterBar({
  projectMemberIds,
  showSort = true,
}: {
  projectMemberIds?: string[];
  showSort?: boolean;
}) {
  const filters = useUiStore((state) => state.filters);
  const setFilter = useUiStore((state) => state.setFilter);
  const resetFilters = useUiStore((state) => state.resetFilters);
  const sort = useUiStore((state) => state.sort);
  const setSort = useUiStore((state) => state.setSort);
  const [expanded, setExpanded] = useState(false);

  const allUsers = useDataStore((state) => state.users);
  const users = useMemo(
    () =>
      projectMemberIds
        ? allUsers.filter((user) => projectMemberIds.includes(user.id))
        : allUsers,
    [allUsers, projectMemberIds],
  );
  const tags = useDataStore((state) => state.tags);
  const businesses = useDataStore((state) => state.businesses);
  const active = isFilterActive(filters);

  const activeCount = [
    filters.assigneeId !== "all",
    filters.businessId !== "all",
    filters.priority !== "all",
    filters.tagId !== "all",
    filters.due !== "all",
    filters.completion !== EMPTY_FILTERS.completion,
  ].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 sm:flex-none">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
        <Input
          value={filters.query}
          onChange={(event) => setFilter("query", event.target.value)}
          placeholder="Filter tasks…"
          className="h-8 w-full pl-8 text-[13px] sm:w-[190px]"
        />
      </div>

      {/* On phones the six dropdowns would eat the screen, so they collapse
          behind a toggle; from `sm` up they stay inline as before. */}
      <Button
        variant="outline"
        size="sm"
        className="gap-1.5 sm:hidden"
        onClick={() => setExpanded((open) => !open)}
        aria-expanded={expanded}
      >
        <SlidersHorizontal />
        Filters
        {activeCount > 0 && (
          <span className="rounded-full bg-[var(--primary)] px-1.5 text-[10px] font-semibold text-[var(--primary-foreground)]">
            {activeCount}
          </span>
        )}
      </Button>

      <div
        className={cn(
          "w-full grid-cols-2 gap-2 sm:contents",
          expanded ? "grid" : "hidden sm:contents",
        )}
      >
      <Select
        value={filters.assigneeId}
        onValueChange={(value) => setFilter("assigneeId", value)}
      >
        <SelectTrigger className="w-full sm:w-[150px]">
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <Filter className="size-3.5 shrink-0 opacity-60" />
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Anyone</SelectItem>
          <SelectItem value="me">Assigned to me</SelectItem>
          {users.map((user) => (
            <SelectItem key={user.id} value={user.id}>
              {user.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.priority}
        onValueChange={(value) => setFilter("priority", value as Priority | "all")}
      >
        <SelectTrigger className="w-full sm:w-[132px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any priority</SelectItem>
          {(["urgent", "high", "medium", "low"] as Priority[]).map((priority) => (
            <SelectItem key={priority} value={priority}>
              {PRIORITY_LABEL[priority]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.businessId}
        onValueChange={(value) => setFilter("businessId", value)}
      >
        <SelectTrigger className="w-full sm:w-[150px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any business</SelectItem>
          {businesses.map((business) => (
            <SelectItem key={business.id} value={business.id}>
              {business.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={filters.tagId} onValueChange={(value) => setFilter("tagId", value)}>
        <SelectTrigger className="w-full sm:w-[116px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any tag</SelectItem>
          {tags.map((tag) => (
            <SelectItem key={tag.id} value={tag.id}>
              {tag.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.due}
        onValueChange={(value) =>
          setFilter("due", value as typeof filters.due)
        }
      >
        <SelectTrigger className="w-full sm:w-[116px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Any date</SelectItem>
          <SelectItem value="overdue">Overdue</SelectItem>
          <SelectItem value="today">Due today</SelectItem>
          <SelectItem value="week">This week</SelectItem>
          <SelectItem value="none">No due date</SelectItem>
        </SelectContent>
      </Select>

      <Select
        value={filters.completion}
        onValueChange={(value) =>
          setFilter("completion", value as typeof filters.completion)
        }
      >
        <SelectTrigger className="w-full sm:w-[128px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="incomplete">Incomplete</SelectItem>
          <SelectItem value="complete">Completed</SelectItem>
          <SelectItem value="all">All tasks</SelectItem>
        </SelectContent>
      </Select>

      {showSort && (
        <Select value={sort} onValueChange={(value) => setSort(value as TaskSort)}>
          <SelectTrigger className="w-full sm:w-[128px]">
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <ArrowUpDown className="size-3.5 shrink-0 opacity-60" />
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABEL) as TaskSort[]).map((option) => (
              <SelectItem key={option} value={option}>
                {SORT_LABEL[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      </div>

      {active && (
        <Button
          variant="ghost"
          size="sm"
          onClick={resetFilters}
          className="gap-1 text-[var(--muted-foreground)]"
        >
          <X /> Clear
        </Button>
      )}
    </div>
  );
}
