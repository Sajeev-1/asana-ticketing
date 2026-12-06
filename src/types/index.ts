export type ID = string;

export type Priority = "low" | "medium" | "high" | "urgent";
export type ProjectHealth = "on-track" | "at-risk" | "off-track";

export interface User {
  id: ID;
  name: string;
  email: string;
  initials: string;
  color: string;
  title: string;
  teamIds: ID[];
}

export interface Team {
  id: ID;
  name: string;
  description: string;
  memberIds: ID[];
}

/** The client / business a piece of work is being done for. */
export interface Business {
  id: ID;
  name: string;
  industry: string;
  color: string;
}

export interface Tag {
  id: ID;
  name: string;
  color: string;
}

export interface Project {
  id: ID;
  name: string;
  description: string;
  color: string;
  icon: string;
  teamId: ID;
  ownerId: ID;
  memberIds: ID[];
  health: ProjectHealth;
  startDate: string;
  dueDate: string;
  isFavorite: boolean;
  createdAt: string;
  /** Default subtask checklist copied onto every new task in this project. */
  subtaskTemplate: SubtaskTemplateItem[];
  /** Pre-selected for new tickets in this project; still changeable per task. */
  businessId: ID | null;
}

export interface Section {
  id: ID;
  projectId: ID;
  name: string;
  order: number;
}

export interface Subtask {
  id: ID;
  title: string;
  completed: boolean;
  assigneeId: ID | null;
  dueDate: string | null;
  priority: Priority;
}

/**
 * One step of a project's default subtask checklist. Every task created in the
 * project is seeded with a copy of these, so recurring process steps
 * (design → build → QA → ship) never have to be retyped.
 */
export interface SubtaskTemplateItem {
  id: ID;
  title: string;
  assigneeId: ID | null;
  priority: Priority;
}

export type AttachmentKind = "image" | "pdf" | "doc" | "sheet" | "link";

export interface Attachment {
  id: ID;
  name: string;
  sizeKb: number;
  kind: AttachmentKind;
  /**
   * Small files are inlined as a data URL so they can be previewed and
   * downloaded. Larger ones (and the seed data) store metadata only.
   */
  dataUrl?: string;
}

export interface Task {
  id: ID;
  projectId: ID;
  businessId: ID | null;
  sectionId: ID;
  title: string;
  description: string;
  assigneeId: ID | null;
  collaboratorIds: ID[];
  priority: Priority;
  dueDate: string | null;
  startDate: string | null;
  tagIds: ID[];
  completed: boolean;
  completedAt: string | null;
  order: number;
  subtasks: Subtask[];
  attachments: Attachment[];
  createdById: ID;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: ID;
  taskId: ID;
  authorId: ID;
  body: string;
  attachments: Attachment[];
  createdAt: string;
}

export type ActivityType =
  | "created"
  | "completed"
  | "reopened"
  | "assigned"
  | "unassigned"
  | "moved"
  | "due-date"
  | "priority"
  | "commented"
  | "subtask-added"
  | "description"
  | "renamed"
  | "template-applied";

export interface Activity {
  id: ID;
  taskId: ID;
  actorId: ID;
  type: ActivityType;
  from?: string | null;
  to?: string | null;
  createdAt: string;
}

export type NotificationType =
  | "assigned"
  | "mentioned"
  | "commented"
  | "due-soon"
  | "completed"
  | "added-to-project";

export interface AppNotification {
  id: ID;
  userId: ID;
  type: NotificationType;
  actorId: ID;
  taskId: ID | null;
  projectId: ID | null;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SeedData {
  users: User[];
  businesses: Business[];
  teams: Team[];
  tags: Tag[];
  projects: Project[];
  sections: Section[];
  tasks: Task[];
  comments: Comment[];
  activities: Activity[];
  notifications: AppNotification[];
}

export type ViewMode = "list" | "board" | "calendar" | "timeline" | "dashboard";

export interface TaskFilters {
  assigneeId: ID | "all" | "me";
  businessId: ID | "all";
  priority: Priority | "all";
  tagId: ID | "all";
  due: "all" | "overdue" | "today" | "week" | "none";
  completion: "all" | "incomplete" | "complete";
  query: string;
}

export type TaskSort =
  | "manual"
  | "due-asc"
  | "due-desc"
  | "priority"
  | "created-desc"
  | "alpha";
