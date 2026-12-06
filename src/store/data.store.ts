import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createSeedData } from "@/mock/seed";
import { arrayMove, uid } from "@/lib/utils";
import { PROJECT_COLORS } from "@/lib/constants";
import type {
  Activity,
  ActivityType,
  Attachment,
  AppNotification,
  Comment,
  ID,
  NotificationType,
  Priority,
  Project,
  Section,
  SeedData,
  Subtask,
  SubtaskTemplateItem,
  Task,
  User,
} from "@/types";

const SCHEMA_VERSION = 4;

export type NewSubtaskInput = Pick<
  Subtask,
  "title" | "assigneeId" | "priority"
>;

export interface NewTaskInput {
  projectId: ID;
  businessId?: ID | null;
  sectionId?: ID;
  title: string;
  description?: string;
  assigneeId?: ID | null;
  priority?: Priority;
  dueDate?: string | null;
  tagIds?: ID[];
  /**
   * Explicit starting checklist. Supplied by the create-task dialog, where the
   * project's template is pre-loaded and then edited. When omitted the project
   * template is applied verbatim, which is what the inline quick-add does.
   */
  subtasks?: NewSubtaskInput[];
}

export interface NewProjectInput {
  name: string;
  businessId?: ID | null;
  description?: string;
  color?: string;
  teamId?: ID;
  memberIds?: ID[];
  dueDate?: string | null;
  subtaskTemplate?: SubtaskTemplateItem[];
}

interface DataActions {
  /**
   * Inserts or refreshes a user in the roster.
   *
   * Required by real login: useCurrentUserId() returns the authenticated id
   * and 15+ components resolve the full User from this store, so a signed-in
   * user who is absent here renders blank avatars and an empty My Tasks.
   */
  upsertUser: (user: User) => void;

  addTask: (input: NewTaskInput, actorId: ID) => Task;
  updateTask: (taskId: ID, patch: Partial<Task>, actorId: ID) => void;
  toggleTaskComplete: (taskId: ID, actorId: ID) => void;
  deleteTask: (taskId: ID) => void;
  moveTask: (taskId: ID, toSectionId: ID, toIndex: number) => void;
  duplicateTask: (taskId: ID, actorId: ID) => void;

  addSection: (projectId: ID, name: string) => void;
  renameSection: (sectionId: ID, name: string) => void;
  deleteSection: (sectionId: ID) => void;

  addComment: (
    taskId: ID,
    authorId: ID,
    body: string,
    mentionedIds?: ID[],
    attachments?: Attachment[],
  ) => void;
  deleteComment: (commentId: ID) => void;

  addTaskAttachments: (taskId: ID, attachments: Attachment[]) => void;
  removeTaskAttachment: (taskId: ID, attachmentId: ID) => void;

  addSubtask: (taskId: ID, title: string, actorId: ID) => void;
  updateSubtask: (taskId: ID, subtaskId: ID, patch: Partial<Subtask>) => void;
  toggleSubtask: (taskId: ID, subtaskId: ID) => void;
  deleteSubtask: (taskId: ID, subtaskId: ID) => void;
  /** Copies the project's checklist onto a task that doesn't have it yet. */
  applySubtaskTemplate: (taskId: ID, actorId: ID) => number;

  addTemplateSubtask: (projectId: ID, title: string) => void;
  updateTemplateSubtask: (
    projectId: ID,
    itemId: ID,
    patch: Partial<SubtaskTemplateItem>,
  ) => void;
  deleteTemplateSubtask: (projectId: ID, itemId: ID) => void;
  moveTemplateSubtask: (projectId: ID, itemId: ID, direction: -1 | 1) => void;

  addProject: (input: NewProjectInput, actorId: ID) => Project;
  updateProject: (projectId: ID, patch: Partial<Project>) => void;
  toggleFavorite: (projectId: ID) => void;
  deleteProject: (projectId: ID) => void;

  markNotificationRead: (notificationId: ID) => void;
  markAllNotificationsRead: (userId: ID) => void;
  clearNotification: (notificationId: ID) => void;

  resetDemoData: () => void;
}

export type DataState = SeedData & DataActions;

function activity(
  taskId: ID,
  actorId: ID,
  type: ActivityType,
  from?: string | null,
  to?: string | null,
): Activity {
  return {
    id: uid("act"),
    taskId,
    actorId,
    type,
    from: from ?? null,
    to: to ?? null,
    createdAt: new Date().toISOString(),
  };
}

function notify(
  userId: ID,
  actorId: ID,
  type: NotificationType,
  message: string,
  taskId: ID | null,
  projectId: ID | null,
): AppNotification {
  return {
    id: uid("ntf"),
    userId,
    actorId,
    type,
    message,
    taskId,
    projectId,
    read: false,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Turns a project's checklist template into real subtasks for one task. Each
 * call mints fresh ids so two tasks never share a subtask id.
 */
function materializeTemplate(template: SubtaskTemplateItem[]): Subtask[] {
  return template.map((item) => ({
    id: uid("sub"),
    title: item.title,
    completed: false,
    assigneeId: item.assigneeId,
    dueDate: null,
    priority: item.priority,
  }));
}

/** Re-numbers `order` on every task inside a section so it stays 0..n-1. */
function normalizeSectionOrder(tasks: Task[], sectionId: ID): Task[] {
  const inSection = tasks
    .filter((task) => task.sectionId === sectionId)
    .sort((a, b) => a.order - b.order);
  const orderById = new Map(inSection.map((task, index) => [task.id, index]));
  return tasks.map((task) =>
    orderById.has(task.id) ? { ...task, order: orderById.get(task.id)! } : task,
  );
}

export const useDataStore = create<DataState>()(
  persist(
    (set, get) => ({
      ...createSeedData(),

      upsertUser: (user) =>
        set((state) => {
          const index = state.users.findIndex((candidate) => candidate.id === user.id);
          if (index === -1) return { users: [...state.users, user] };

          const next = [...state.users];
          // Keep any locally-held fields the API does not own (e.g. teamIds
          // assigned inside the app) rather than blanking them on every /auth/me.
          next[index] = { ...next[index], ...user, teamIds: next[index].teamIds };
          return { users: next };
        }),

      addTask: (input, actorId) => {
        const state = get();
        const sectionId =
          input.sectionId ??
          state.sections
            .filter((section) => section.projectId === input.projectId)
            .sort((a, b) => a.order - b.order)[0]?.id;
        if (!sectionId) throw new Error("Project has no sections");

        const now = new Date().toISOString();
        const siblings = state.tasks.filter((t) => t.sectionId === sectionId);
        // Every new ticket in this project starts with the project's checklist,
        // unless the caller passed its own (already-edited) list.
        const project = state.projects.find((p) => p.id === input.projectId);
        const explicit = input.subtasks;
        const fromTemplate = explicit === undefined;
        const startingSubtasks: Subtask[] = explicit
          ? explicit.map((subtask) => ({
              id: uid("sub"),
              title: subtask.title.trim(),
              completed: false,
              assigneeId: subtask.assigneeId,
              dueDate: null,
              priority: subtask.priority,
            }))
          : materializeTemplate(project?.subtaskTemplate ?? []);
        const task: Task = {
          id: uid("task"),
          projectId: input.projectId,
          // Falls back to whichever client the project is delivered for.
          businessId:
            input.businessId !== undefined
              ? input.businessId
              : (project?.businessId ?? null),
          sectionId,
          title: input.title.trim(),
          description: input.description ?? "",
          assigneeId: input.assigneeId ?? null,
          collaboratorIds: [],
          priority: input.priority ?? "medium",
          dueDate: input.dueDate ?? null,
          startDate: null,
          tagIds: input.tagIds ?? [],
          completed: false,
          completedAt: null,
          order: siblings.length,
          subtasks: startingSubtasks,
          attachments: [],
          createdById: actorId,
          createdAt: now,
          updatedAt: now,
        };

        const notifications = [...state.notifications];
        if (task.assigneeId && task.assigneeId !== actorId) {
          notifications.unshift(
            notify(
              task.assigneeId,
              actorId,
              "assigned",
              `You were assigned to “${task.title}”`,
              task.id,
              task.projectId,
            ),
          );
        }

        set({
          tasks: [...state.tasks, task],
          activities: [
            ...state.activities,
            activity(task.id, actorId, "created"),
            // Only claim "from the project checklist" when it really was.
            ...(fromTemplate && startingSubtasks.length > 0
              ? [
                  activity(
                    task.id,
                    actorId,
                    "template-applied",
                    null,
                    String(startingSubtasks.length),
                  ),
                ]
              : []),
          ],
          notifications,
        });
        return task;
      },

      updateTask: (taskId, patch, actorId) => {
        const state = get();
        const previous = state.tasks.find((task) => task.id === taskId);
        if (!previous) return;

        const next: Task = {
          ...previous,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const newActivities: Activity[] = [];
        const newNotifications: AppNotification[] = [];

        if (patch.assigneeId !== undefined && patch.assigneeId !== previous.assigneeId) {
          newActivities.push(
            activity(
              taskId,
              actorId,
              patch.assigneeId ? "assigned" : "unassigned",
              previous.assigneeId,
              patch.assigneeId,
            ),
          );
          if (patch.assigneeId && patch.assigneeId !== actorId) {
            newNotifications.push(
              notify(
                patch.assigneeId,
                actorId,
                "assigned",
                `You were assigned to “${next.title}”`,
                taskId,
                next.projectId,
              ),
            );
          }
        }
        if (patch.dueDate !== undefined && patch.dueDate !== previous.dueDate) {
          newActivities.push(
            activity(taskId, actorId, "due-date", previous.dueDate, patch.dueDate),
          );
        }
        if (patch.priority !== undefined && patch.priority !== previous.priority) {
          newActivities.push(
            activity(taskId, actorId, "priority", previous.priority, patch.priority),
          );
        }
        if (patch.title !== undefined && patch.title !== previous.title) {
          newActivities.push(
            activity(taskId, actorId, "renamed", previous.title, patch.title),
          );
        }
        if (
          patch.description !== undefined &&
          patch.description !== previous.description
        ) {
          // The editor saves as you type, so only log the first edit of a
          // sitting rather than one entry per pause.
          const last = [...state.activities]
            .reverse()
            .find((item) => item.taskId === taskId);
          const stillEditing =
            last?.type === "description" &&
            last.actorId === actorId &&
            Date.now() - new Date(last.createdAt).getTime() < 5 * 60_000;
          if (!stillEditing) {
            newActivities.push(activity(taskId, actorId, "description"));
          }
        }

        set({
          tasks: state.tasks.map((task) => (task.id === taskId ? next : task)),
          activities: [...state.activities, ...newActivities],
          notifications: [...newNotifications, ...state.notifications],
        });
      },

      toggleTaskComplete: (taskId, actorId) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        if (!task) return;
        const completed = !task.completed;
        set({
          tasks: state.tasks.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  completed,
                  completedAt: completed ? new Date().toISOString() : null,
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
          activities: [
            ...state.activities,
            activity(taskId, actorId, completed ? "completed" : "reopened"),
          ],
        });
      },

      deleteTask: (taskId) => {
        const state = get();
        set({
          tasks: normalizeSectionOrder(
            state.tasks.filter((task) => task.id !== taskId),
            state.tasks.find((task) => task.id === taskId)?.sectionId ?? "",
          ),
          comments: state.comments.filter((comment) => comment.taskId !== taskId),
          activities: state.activities.filter((item) => item.taskId !== taskId),
          notifications: state.notifications.filter(
            (item) => item.taskId !== taskId,
          ),
        });
      },

      moveTask: (taskId, toSectionId, toIndex) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        if (!task) return;
        const fromSectionId = task.sectionId;

        const target = state.tasks
          .filter((item) => item.sectionId === toSectionId && item.id !== taskId)
          .sort((a, b) => a.order - b.order);
        const clamped = Math.max(0, Math.min(toIndex, target.length));
        target.splice(clamped, 0, { ...task, sectionId: toSectionId });

        const orderById = new Map(target.map((item, index) => [item.id, index]));
        let tasks = state.tasks.map((item) =>
          orderById.has(item.id)
            ? { ...item, sectionId: toSectionId, order: orderById.get(item.id)! }
            : item,
        );
        if (fromSectionId !== toSectionId) {
          tasks = normalizeSectionOrder(tasks, fromSectionId);
        }

        const activities =
          fromSectionId === toSectionId
            ? state.activities
            : [
                ...state.activities,
                activity(
                  taskId,
                  task.assigneeId ?? task.createdById,
                  "moved",
                  state.sections.find((s) => s.id === fromSectionId)?.name,
                  state.sections.find((s) => s.id === toSectionId)?.name,
                ),
              ];

        set({ tasks, activities });
      },

      duplicateTask: (taskId, actorId) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        if (!task) return;
        const copy: Task = {
          ...structuredClone(task),
          id: uid("task"),
          title: `${task.title} (copy)`,
          completed: false,
          completedAt: null,
          order: task.order + 1,
          createdById: actorId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set({
          tasks: normalizeSectionOrder([...state.tasks, copy], copy.sectionId),
          activities: [...state.activities, activity(copy.id, actorId, "created")],
        });
      },

      addSection: (projectId, name) => {
        const state = get();
        const existing = state.sections.filter((s) => s.projectId === projectId);
        const section: Section = {
          id: uid("sec"),
          projectId,
          name: name.trim() || "New section",
          order: existing.length,
        };
        set({ sections: [...state.sections, section] });
      },

      renameSection: (sectionId, name) =>
        set({
          sections: get().sections.map((section) =>
            section.id === sectionId ? { ...section, name } : section,
          ),
        }),

      deleteSection: (sectionId) => {
        const state = get();
        set({
          sections: state.sections.filter((section) => section.id !== sectionId),
          tasks: state.tasks.filter((task) => task.sectionId !== sectionId),
        });
      },

      addComment: (taskId, authorId, body, mentionedIds = [], attachments = []) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        const comment: Comment = {
          id: uid("cmt"),
          taskId,
          authorId,
          body: body.trim(),
          attachments,
          createdAt: new Date().toISOString(),
        };
        const mentioned = new Set<ID>(
          mentionedIds.filter((id) => id !== authorId),
        );
        // Someone tagged directly gets the mention, not a generic "new comment".
        const followers = new Set<ID>(
          [task?.assigneeId, ...(task?.collaboratorIds ?? [])].filter(
            (id): id is ID =>
              typeof id === "string" && id !== authorId && !mentioned.has(id),
          ),
        );
        const author = state.users.find((user) => user.id === authorId);

        set({
          comments: [...state.comments, comment],
          activities: [...state.activities, activity(taskId, authorId, "commented")],
          notifications: [
            ...[...mentioned].map((userId) =>
              notify(
                userId,
                authorId,
                "mentioned",
                `${author?.name ?? "Someone"} mentioned you on “${task?.title ?? "a task"}”`,
                taskId,
                task?.projectId ?? null,
              ),
            ),
            ...[...followers].map((userId) =>
              notify(
                userId,
                authorId,
                "commented",
                `New comment on “${task?.title ?? "a task"}”`,
                taskId,
                task?.projectId ?? null,
              ),
            ),
            ...state.notifications,
          ],
        });
      },

      deleteComment: (commentId) =>
        set({
          comments: get().comments.filter((comment) => comment.id !== commentId),
        }),

      addTaskAttachments: (taskId, attachments) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  attachments: [...task.attachments, ...attachments],
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        }),

      removeTaskAttachment: (taskId, attachmentId) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  attachments: task.attachments.filter(
                    (item) => item.id !== attachmentId,
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        }),

      addSubtask: (taskId, title, actorId) => {
        const state = get();
        set({
          tasks: state.tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: [
                    ...task.subtasks,
                    {
                      id: uid("sub"),
                      title: title.trim(),
                      completed: false,
                      assigneeId: null,
                      dueDate: null,
                      priority: "medium",
                    },
                  ],
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
          activities: [
            ...state.activities,
            activity(taskId, actorId, "subtask-added", null, title),
          ],
        });
      },

      updateSubtask: (taskId, subtaskId, patch) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: task.subtasks.map((subtask) =>
                    subtask.id === subtaskId ? { ...subtask, ...patch } : subtask,
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        }),

      applySubtaskTemplate: (taskId, actorId) => {
        const state = get();
        const task = state.tasks.find((item) => item.id === taskId);
        if (!task) return 0;
        const project = state.projects.find((p) => p.id === task.projectId);
        const template = project?.subtaskTemplate ?? [];
        // Skip steps already on the task so applying twice is harmless.
        const existing = new Set(
          task.subtasks.map((subtask) => subtask.title.toLowerCase()),
        );
        const missing = template.filter(
          (item) => !existing.has(item.title.toLowerCase()),
        );
        if (missing.length === 0) return 0;

        set({
          tasks: state.tasks.map((item) =>
            item.id === taskId
              ? {
                  ...item,
                  subtasks: [...item.subtasks, ...materializeTemplate(missing)],
                  updatedAt: new Date().toISOString(),
                }
              : item,
          ),
          activities: [
            ...state.activities,
            activity(
              taskId,
              actorId,
              "template-applied",
              null,
              String(missing.length),
            ),
          ],
        });
        return missing.length;
      },

      toggleSubtask: (taskId, subtaskId) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: task.subtasks.map((subtask) =>
                    subtask.id === subtaskId
                      ? { ...subtask, completed: !subtask.completed }
                      : subtask,
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
        }),

      deleteSubtask: (taskId, subtaskId) =>
        set({
          tasks: get().tasks.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  subtasks: task.subtasks.filter(
                    (subtask) => subtask.id !== subtaskId,
                  ),
                }
              : task,
          ),
        }),

      addTemplateSubtask: (projectId, title) => {
        const trimmed = title.trim();
        if (!trimmed) return;
        set({
          projects: get().projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  subtaskTemplate: [
                    ...project.subtaskTemplate,
                    {
                      id: uid("tmpl"),
                      title: trimmed,
                      assigneeId: null,
                      priority: "medium",
                    },
                  ],
                }
              : project,
          ),
        });
      },

      updateTemplateSubtask: (projectId, itemId, patch) =>
        set({
          projects: get().projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  subtaskTemplate: project.subtaskTemplate.map((item) =>
                    item.id === itemId ? { ...item, ...patch } : item,
                  ),
                }
              : project,
          ),
        }),

      deleteTemplateSubtask: (projectId, itemId) =>
        set({
          projects: get().projects.map((project) =>
            project.id === projectId
              ? {
                  ...project,
                  subtaskTemplate: project.subtaskTemplate.filter(
                    (item) => item.id !== itemId,
                  ),
                }
              : project,
          ),
        }),

      moveTemplateSubtask: (projectId, itemId, direction) =>
        set({
          projects: get().projects.map((project) => {
            if (project.id !== projectId) return project;
            const index = project.subtaskTemplate.findIndex(
              (item) => item.id === itemId,
            );
            const target = index + direction;
            if (index === -1 || target < 0 || target >= project.subtaskTemplate.length)
              return project;
            return {
              ...project,
              subtaskTemplate: arrayMove(project.subtaskTemplate, index, target),
            };
          }),
        }),

      addProject: (input, actorId) => {
        const state = get();
        const project: Project = {
          id: uid("proj"),
          name: input.name.trim(),
          description: input.description ?? "",
          color:
            input.color ??
            PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length]!,
          icon: "Folder",
          teamId: input.teamId ?? state.teams[0]!.id,
          ownerId: actorId,
          memberIds: Array.from(new Set([actorId, ...(input.memberIds ?? [])])),
          health: "on-track",
          startDate: new Date().toISOString(),
          dueDate: input.dueDate ?? new Date().toISOString(),
          isFavorite: false,
          createdAt: new Date().toISOString(),
          subtaskTemplate: input.subtaskTemplate ?? [],
          businessId: input.businessId ?? null,
        };
        const sections: Section[] = ["To do", "In progress", "In review", "Done"].map(
          (name, index) => ({
            id: uid("sec"),
            projectId: project.id,
            name,
            order: index,
          }),
        );
        set({
          projects: [...state.projects, project],
          sections: [...state.sections, ...sections],
        });
        return project;
      },

      updateProject: (projectId, patch) =>
        set({
          projects: get().projects.map((project) =>
            project.id === projectId ? { ...project, ...patch } : project,
          ),
        }),

      toggleFavorite: (projectId) =>
        set({
          projects: get().projects.map((project) =>
            project.id === projectId
              ? { ...project, isFavorite: !project.isFavorite }
              : project,
          ),
        }),

      deleteProject: (projectId) => {
        const state = get();
        const taskIds = new Set(
          state.tasks.filter((t) => t.projectId === projectId).map((t) => t.id),
        );
        set({
          projects: state.projects.filter((project) => project.id !== projectId),
          sections: state.sections.filter((s) => s.projectId !== projectId),
          tasks: state.tasks.filter((t) => t.projectId !== projectId),
          comments: state.comments.filter((c) => !taskIds.has(c.taskId)),
          activities: state.activities.filter((a) => !taskIds.has(a.taskId)),
          notifications: state.notifications.filter(
            (n) => n.projectId !== projectId,
          ),
        });
      },

      markNotificationRead: (notificationId) =>
        set({
          notifications: get().notifications.map((item) =>
            item.id === notificationId ? { ...item, read: true } : item,
          ),
        }),

      markAllNotificationsRead: (userId) =>
        set({
          notifications: get().notifications.map((item) =>
            item.userId === userId ? { ...item, read: true } : item,
          ),
        }),

      clearNotification: (notificationId) =>
        set({
          notifications: get().notifications.filter(
            (item) => item.id !== notificationId,
          ),
        }),

      resetDemoData: () => set({ ...createSeedData() }),
    }),
    {
      name: "tc-ticketing.data",
      version: SCHEMA_VERSION,
      partialize: (state) => ({
        users: state.users,
        businesses: state.businesses,
        teams: state.teams,
        tags: state.tags,
        projects: state.projects,
        sections: state.sections,
        tasks: state.tasks,
        comments: state.comments,
        activities: state.activities,
        notifications: state.notifications,
      }),
      // Backfill the fields added in v2 rather than discarding everything the
      // user has done in the demo.
      migrate: (persisted) => {
        if (!persisted || typeof persisted !== "object") {
          return createSeedData() as never;
        }
        const seed = createSeedData();
        const state = persisted as Partial<SeedData>;
        const migratedProjects = (state.projects ?? seed.projects).map(
          (project) => ({
            ...project,
            subtaskTemplate:
              project.subtaskTemplate ??
              seed.projects.find((item) => item.id === project.id)
                ?.subtaskTemplate ??
              [],
            businessId:
              project.businessId ??
              seed.projects.find((item) => item.id === project.id)?.businessId ??
              null,
          }),
        );
        return {
          ...state,
          projects: migratedProjects.map((project) => ({
            ...project,
            subtaskTemplate:
              project.subtaskTemplate ??
              seed.projects.find((item) => item.id === project.id)
                ?.subtaskTemplate ??
              [],
            businessId:
              project.businessId ??
              seed.projects.find((item) => item.id === project.id)?.businessId ??
              null,
          })),
          businesses: state.businesses ?? seed.businesses,
          comments: (state.comments ?? seed.comments).map((comment) => ({
            ...comment,
            attachments: comment.attachments ?? [],
          })),
          tasks: (state.tasks ?? seed.tasks).map((task) => {
            const project = migratedProjects.find(
              (item) => item.id === task.projectId,
            );
            return {
              ...task,
              businessId: task.businessId ?? project?.businessId ?? null,
              subtasks: (task.subtasks ?? []).map((subtask) => ({
                ...subtask,
                priority: subtask.priority ?? "medium",
              })),
            };
          }),
        } as never;
      },
    },
  ),
);
