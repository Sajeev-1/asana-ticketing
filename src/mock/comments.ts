import { daysFromNow } from "@/lib/date";
import type { Comment } from "@/types";
import { tasks } from "./tasks";

/** Written to read like real standup chatter rather than lorem ipsum. */
const BODIES: string[] = [
  "Picked this up this morning — should have something reviewable by end of day.",
  "Blocked on the API contract. @Devin Osei could you confirm the response shape?",
  "Nice work on this, the before/after is a big improvement.",
  "I pushed a branch with a first pass. Rough around the edges but the approach holds up.",
  "We should split this — the second half is really its own ticket.",
  "Reproduced on staging. Attaching the trace in a second.",
  "Moving the due date out a couple of days, the dependency landed late.",
  "Confirmed fixed in the latest build. Closing my end of it.",
  "Do we still need this now that the parent epic changed scope?",
  "Left a few comments on the PR — nothing blocking, mostly naming.",
  "Design is signed off. Ready for build whenever engineering has capacity.",
  "Heads up: this touches the billing path, so it needs a second reviewer.",
  "Ran the numbers again and the effect holds at 95% confidence.",
  "Can we get a QA pass on this before it goes into the release branch?",
  "Updated the description with the decision we reached in the sync.",
  "This is going to slip a day — the environment was down all morning.",
  "Great catch, that would have bitten us in production.",
  "I'd rather ship the simple version first and iterate.",
];

const AUTHORS = ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9", "u10"];

export const comments: Comment[] = tasks.flatMap((task, taskIndex) => {
  // Deterministic 0-3 comments per task so the seed is stable between reloads.
  const count = [0, 2, 1, 3, 0, 1, 2, 0][taskIndex % 8]!;
  return Array.from({ length: count }, (_, i) => {
    const bodyIndex = (taskIndex * 3 + i * 5) % BODIES.length;
    const authorPool = [
      task.assigneeId,
      ...task.collaboratorIds,
      AUTHORS[(taskIndex + i) % AUTHORS.length]!,
    ].filter(Boolean) as string[];
    return {
      id: `${task.id}-c${i + 1}`,
      taskId: task.id,
      authorId: authorPool[i % authorPool.length]!,
      body: BODIES[bodyIndex]!,
      attachments: [],
      createdAt: daysFromNow(-(count - i) * 2 - (taskIndex % 4)),
    };
  });
});
