import { useMemo } from "react";
import { eachDayOfInterval, format, isSameDay, subDays } from "date-fns";
import { PRIORITY_ORDER } from "@/lib/constants";
import { htmlToPlainText } from "@/lib/utils";
import {
  isDueThisWeek,
  isDueToday,
  isOverdue,
  toDate,
} from "@/lib/date";
import type {
  ID,
  Project,
  Section,
  Task,
  TaskFilters,
  TaskSort,
  User,
} from "@/types";
import { useDataStore } from "./data.store";

/* ------------------------------------------------------------------ *
 * Entity lookups
 * ------------------------------------------------------------------ */

export const useUsers = () => useDataStore((state) => state.users);
export const useTeams = () => useDataStore((state) => state.teams);
export const useTags = () => useDataStore((state) => state.tags);
export const useBusinesses = () => useDataStore((state) => state.businesses);
export const useProjects = () => useDataStore((state) => state.projects);
export const useAllTasks = () => useDataStore((state) => state.tasks);
export const useAllSections = () => useDataStore((state) => state.sections);

export function useUser(userId: ID | null | undefined): User | undefined {
  return useDataStore((state) =>
    userId ? state.users.find((user) => user.id === userId) : undefined,
  );
}

export function useProject(projectId: ID | undefined): Project | undefined {
  return useDataStore((state) =>
    projectId ? state.projects.find((project) => project.id === projectId) : undefined,
  );
}

export function useTask(taskId: ID | null | undefined): Task | undefined {
  return useDataStore((state) =>
    taskId ? state.tasks.find((task) => task.id === taskId) : undefined,
  );
}

export function useProjectSections(projectId: ID | undefined): Section[] {
  const sections = useAllSections();
  return useMemo(
    () =>
      sections
        .filter((section) => section.projectId === projectId)
        .sort((a, b) => a.order - b.order),
    [sections, projectId],
  );
}

export function useProjectTasks(projectId: ID | undefined): Task[] {
  const tasks = useAllTasks();
  return useMemo(
    () => tasks.filter((task) => task.projectId === projectId),
    [tasks, projectId],
  );
}

export function useTaskComments(taskId: ID | null | undefined) {
  const comments = useDataStore((state) => state.comments);
  return useMemo(
    () =>
      comments
        .filter((comment) => comment.taskId === taskId)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        ),
    [comments, taskId],
  );
}

export function useTaskActivity(taskId: ID | null | undefined) {
  const activities = useDataStore((state) => state.activities);
  return useMemo(
    () =>
      activities
        .filter((item) => item.taskId === taskId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [activities, taskId],
  );
}

export function useNotifications(userId: ID | null | undefined) {
  const notifications = useDataStore((state) => state.notifications);
  return useMemo(
    () =>
      notifications
        .filter((item) => item.userId === userId)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [notifications, userId],
  );
}

export function useUnreadCount(userId: ID | null | undefined) {
  return useDataStore(
    (state) =>
      state.notifications.filter((item) => item.userId === userId && !item.read)
        .length,
  );
}

/* ------------------------------------------------------------------ *
 * Filtering & sorting — shared by every task-listing view
 * ------------------------------------------------------------------ */

export function filterTasks(
  tasks: Task[],
  filters: TaskFilters,
  currentUserId: ID | null,
): Task[] {
  const query = filters.query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (filters.completion === "incomplete" && task.completed) return false;
    if (filters.completion === "complete" && !task.completed) return false;

    if (filters.assigneeId === "me" && task.assigneeId !== currentUserId)
      return false;
    if (
      filters.assigneeId !== "all" &&
      filters.assigneeId !== "me" &&
      task.assigneeId !== filters.assigneeId
    )
      return false;

    if (filters.businessId !== "all" && task.businessId !== filters.businessId)
      return false;

    if (filters.priority !== "all" && task.priority !== filters.priority)
      return false;
    if (filters.tagId !== "all" && !task.tagIds.includes(filters.tagId))
      return false;

    if (filters.due === "overdue" && !isOverdue(task.dueDate, task.completed))
      return false;
    if (filters.due === "today" && !isDueToday(task.dueDate)) return false;
    if (filters.due === "week" && !isDueThisWeek(task.dueDate)) return false;
    if (filters.due === "none" && task.dueDate) return false;

    if (query && !task.title.toLowerCase().includes(query)) {
      if (!htmlToPlainText(task.description).toLowerCase().includes(query))
        return false;
    }
    return true;
  });
}

export function sortTasks(tasks: Task[], sort: TaskSort): Task[] {
  const next = tasks.slice();
  switch (sort) {
    case "due-asc":
      return next.sort(compareDue(1));
    case "due-desc":
      return next.sort(compareDue(-1));
    case "priority":
      return next.sort(
        (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
      );
    case "created-desc":
      return next.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    case "alpha":
      return next.sort((a, b) => a.title.localeCompare(b.title));
    case "manual":
    default:
      return next.sort((a, b) => a.order - b.order);
  }
}

function compareDue(direction: 1 | -1) {
  return (a: Task, b: Task) => {
    // Tasks with no due date always sink to the bottom, in both directions.
    if (!a.dueDate && !b.dueDate) return a.order - b.order;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return (
      direction *
      (new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    );
  };
}

/* ------------------------------------------------------------------ *
 * Derived views
 * ------------------------------------------------------------------ */

export function useMyTasks(userId: ID | null) {
  const tasks = useAllTasks();
  return useMemo(
    () => tasks.filter((task) => task.assigneeId === userId),
    [tasks, userId],
  );
}

export interface MyTaskBuckets {
  overdue: Task[];
  today: Task[];
  upcoming: Task[];
  later: Task[];
  completed: Task[];
}

export function bucketMyTasks(tasks: Task[]): MyTaskBuckets {
  const buckets: MyTaskBuckets = {
    overdue: [],
    today: [],
    upcoming: [],
    later: [],
    completed: [],
  };
  for (const task of tasks) {
    if (task.completed) buckets.completed.push(task);
    else if (isOverdue(task.dueDate)) buckets.overdue.push(task);
    else if (isDueToday(task.dueDate)) buckets.today.push(task);
    else if (isDueThisWeek(task.dueDate)) buckets.upcoming.push(task);
    else buckets.later.push(task);
  }
  const byDue = compareDue(1);
  buckets.overdue.sort(byDue);
  buckets.today.sort(byDue);
  buckets.upcoming.sort(byDue);
  buckets.later.sort(byDue);
  buckets.completed.sort(
    (a, b) =>
      new Date(b.completedAt ?? b.updatedAt).getTime() -
      new Date(a.completedAt ?? a.updatedAt).getTime(),
  );
  return buckets;
}

export interface ProjectProgress {
  total: number;
  completed: number;
  overdue: number;
  percent: number;
}

export function progressOf(tasks: Task[]): ProjectProgress {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const overdue = tasks.filter((task) =>
    isOverdue(task.dueDate, task.completed),
  ).length;
  return {
    total,
    completed,
    overdue,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function useProjectProgress(projectId: ID | undefined): ProjectProgress {
  const tasks = useProjectTasks(projectId);
  return useMemo(() => progressOf(tasks), [tasks]);
}

export function tasksByAssignee(tasks: Task[], users: User[]) {
  return users
    .map((user) => {
      const owned = tasks.filter((task) => task.assigneeId === user.id);
      return {
        id: user.id,
        name: user.name,
        short: user.name.split(" ")[0]!,
        color: user.color,
        completed: owned.filter((task) => task.completed).length,
        remaining: owned.filter((task) => !task.completed).length,
        total: owned.length,
      };
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function tasksByPriority(tasks: Task[]) {
  const order = ["urgent", "high", "medium", "low"] as const;
  return order.map((priority) => ({
    priority,
    name: priority[0]!.toUpperCase() + priority.slice(1),
    value: tasks.filter((task) => task.priority === priority).length,
  }));
}

export function tasksBySection(tasks: Task[], sections: Section[]) {
  return sections.map((section) => ({
    name: section.name,
    value: tasks.filter((task) => task.sectionId === section.id).length,
  }));
}

/** Cumulative completed-vs-created series for the last `days` days. */
export function completionSeries(tasks: Task[], days = 14) {
  const end = new Date();
  const start = subDays(end, days - 1);
  return eachDayOfInterval({ start, end }).map((day) => {
    const created = tasks.filter(
      (task) => toDate(task.createdAt) <= day,
    ).length;
    const completed = tasks.filter(
      (task) => task.completedAt && toDate(task.completedAt) <= day,
    ).length;
    return {
      date: format(day, "MMM d"),
      created,
      completed,
    };
  });
}

export function tasksOnDay(tasks: Task[], day: Date) {
  return tasks
    .filter((task) => task.dueDate && isSameDay(toDate(task.dueDate), day))
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
}

/* ------------------------------------------------------------------ *
 * Global search
 * ------------------------------------------------------------------ */

export interface SearchResults {
  tasks: Task[];
  projects: Project[];
  users: User[];
}

export function useSearch(query: string): SearchResults {
  const tasks = useAllTasks();
  const projects = useProjects();
  const users = useUsers();

  return useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { tasks: [], projects: [], users: [] };
    return {
      tasks: tasks
        .filter(
          (task) =>
            task.title.toLowerCase().includes(q) ||
            htmlToPlainText(task.description).toLowerCase().includes(q),
        )
        .slice(0, 40),
      projects: projects.filter(
        (project) =>
          project.name.toLowerCase().includes(q) ||
          project.description.toLowerCase().includes(q),
      ),
      users: users.filter(
        (user) =>
          user.name.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          user.title.toLowerCase().includes(q),
      ),
    };
  }, [query, tasks, projects, users]);
}
