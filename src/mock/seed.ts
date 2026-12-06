import type { SeedData } from "@/types";
import { activities } from "./activities";
import { businesses } from "./businesses";
import { comments } from "./comments";
import { projects, sections } from "./projects";
import { tags } from "./tags";
import { tasks } from "./tasks";
import { notifications } from "./notifications";
import { CURRENT_USER_ID, teams, users } from "./users";

/**
 * The single seed snapshot the app boots from. Everything is generated at
 * module load relative to `new Date()`, so "overdue" and "due today" are always
 * meaningful no matter when the demo is opened.
 */
export function createSeedData(): SeedData {
  return {
    users: structuredClone(users),
    businesses: structuredClone(businesses),
    teams: structuredClone(teams),
    tags: structuredClone(tags),
    projects: structuredClone(projects),
    sections: structuredClone(sections),
    tasks: structuredClone(tasks),
    comments: structuredClone(comments),
    activities: structuredClone(activities),
    notifications: structuredClone(notifications),
  };
}

export { CURRENT_USER_ID };
