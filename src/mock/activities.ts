import { daysFromNow } from "@/lib/date";
import type { Activity } from "@/types";
import { comments } from "./comments";
import { tasks } from "./tasks";

export const activities: Activity[] = [
  ...tasks.flatMap((task, index) => {
    const rows: Activity[] = [
      {
        id: `${task.id}-a1`,
        taskId: task.id,
        actorId: task.createdById,
        type: "created",
        createdAt: task.createdAt,
      },
    ];

    if (task.assigneeId) {
      rows.push({
        id: `${task.id}-a2`,
        taskId: task.id,
        actorId: index % 3 === 0 ? "u1" : "u8",
        type: "assigned",
        to: task.assigneeId,
        createdAt: daysFromNow(-Math.max(2, (index % 9) + 2)),
      });
    }

    if (task.priority === "urgent") {
      rows.push({
        id: `${task.id}-a3`,
        taskId: task.id,
        actorId: "u8",
        type: "priority",
        from: "high",
        to: "urgent",
        createdAt: daysFromNow(-((index % 5) + 1)),
      });
    }

    if (task.completed && task.completedAt) {
      rows.push({
        id: `${task.id}-a4`,
        taskId: task.id,
        actorId: task.assigneeId ?? task.createdById,
        type: "completed",
        createdAt: task.completedAt,
      });
    }

    return rows;
  }),
  ...comments.map((comment) => ({
    id: `${comment.id}-act`,
    taskId: comment.taskId,
    actorId: comment.authorId,
    type: "commented" as const,
    createdAt: comment.createdAt,
  })),
];
