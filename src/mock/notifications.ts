import { daysFromNow } from "@/lib/date";
import type { AppNotification } from "@/types";
import { comments } from "./comments";
import { tasks } from "./tasks";
import { CURRENT_USER_ID, users } from "./users";

const nameOf = (id: string) =>
  users.find((user) => user.id === id)?.name ?? "Someone";

const mine = tasks.filter(
  (task) =>
    task.assigneeId === CURRENT_USER_ID ||
    task.collaboratorIds.includes(CURRENT_USER_ID),
);

const assignedNotifications: AppNotification[] = mine
  .slice(0, 6)
  .map((task, index) => ({
    id: `n_assigned_${index + 1}`,
    userId: CURRENT_USER_ID,
    type: "assigned",
    actorId: index % 2 === 0 ? "u8" : "u3",
    taskId: task.id,
    projectId: task.projectId,
    message: `${nameOf(index % 2 === 0 ? "u8" : "u3")} assigned you to “${task.title}”`,
    read: index > 3,
    createdAt: daysFromNow(-index - 1, 9),
  }));

const commentNotifications: AppNotification[] = comments
  .filter((comment) => {
    const task = tasks.find((t) => t.id === comment.taskId);
    return (
      task &&
      comment.authorId !== CURRENT_USER_ID &&
      (task.assigneeId === CURRENT_USER_ID ||
        task.collaboratorIds.includes(CURRENT_USER_ID))
    );
  })
  .slice(0, 5)
  .map((comment, index) => {
    const task = tasks.find((t) => t.id === comment.taskId)!;
    return {
      id: `n_comment_${index + 1}`,
      userId: CURRENT_USER_ID,
      type: "commented" as const,
      actorId: comment.authorId,
      taskId: task.id,
      projectId: task.projectId,
      message: `${nameOf(comment.authorId)} commented on “${task.title}”`,
      read: index > 2,
      createdAt: comment.createdAt,
    };
  });

const dueSoonNotifications: AppNotification[] = mine
  .filter((task) => !task.completed && task.dueDate)
  .slice(0, 3)
  .map((task, index) => ({
    id: `n_due_${index + 1}`,
    userId: CURRENT_USER_ID,
    type: "due-soon" as const,
    actorId: CURRENT_USER_ID,
    taskId: task.id,
    projectId: task.projectId,
    message: `“${task.title}” is due soon`,
    read: false,
    createdAt: daysFromNow(-index, 8),
  }));

const projectNotifications: AppNotification[] = [
  {
    id: "n_project_1",
    userId: CURRENT_USER_ID,
    type: "added-to-project",
    actorId: "u3",
    taskId: null,
    projectId: "p3",
    message: "Priya Raman added you to Design System 2.0",
    read: true,
    createdAt: daysFromNow(-7, 10),
  },
  {
    id: "n_project_2",
    userId: CURRENT_USER_ID,
    type: "mentioned",
    actorId: "u2",
    taskId: "p2-t5",
    projectId: "p2",
    message: "Devin Osei mentioned you on “Dual-write ledger entries during migration”",
    read: false,
    createdAt: daysFromNow(-1, 15),
  },
];

export const notifications: AppNotification[] = [
  ...assignedNotifications,
  ...commentNotifications,
  ...dueSoonNotifications,
  ...projectNotifications,
].sort(
  (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
);
