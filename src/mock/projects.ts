import { daysFromNow } from "@/lib/date";
import type { Priority, Project, Section, SubtaskTemplateItem } from "@/types";

const BASE_PROJECTS: Omit<Project, "subtaskTemplate" | "businessId">[] = [
  {
    id: "p1",
    name: "Mobile App Revamp",
    description:
      "Rebuild the iOS and Android clients on the new design system, ship offline mode and cut cold-start time in half.",
    color: "#6366f1",
    icon: "Smartphone",
    teamId: "team_product",
    ownerId: "u1",
    memberIds: ["u1", "u2", "u3", "u4", "u6", "u7"],
    health: "on-track",
    startDate: daysFromNow(-42),
    dueDate: daysFromNow(26),
    isFavorite: true,
    createdAt: daysFromNow(-45),
  },
  {
    id: "p2",
    name: "Billing Platform v2",
    description:
      "Migrate invoicing, proration and dunning onto the new billing service with zero downtime.",
    color: "#10b981",
    icon: "CreditCard",
    teamId: "team_engineering",
    ownerId: "u8",
    memberIds: ["u8", "u2", "u5", "u7", "u1"],
    health: "at-risk",
    startDate: daysFromNow(-30),
    dueDate: daysFromNow(14),
    isFavorite: true,
    createdAt: daysFromNow(-33),
  },
  {
    id: "p3",
    name: "Design System 2.0",
    description:
      "One token pipeline, 60 accessible components and living documentation for every surface.",
    color: "#ec4899",
    icon: "Palette",
    teamId: "team_design",
    ownerId: "u3",
    memberIds: ["u3", "u6", "u4", "u9", "u1"],
    health: "on-track",
    startDate: daysFromNow(-60),
    dueDate: daysFromNow(40),
    isFavorite: true,
    createdAt: daysFromNow(-62),
  },
  {
    id: "p4",
    name: "Q3 Growth Experiments",
    description:
      "Run the activation and referral experiment backlog, then roll the winners into the core funnel.",
    color: "#f59e0b",
    icon: "TrendingUp",
    teamId: "team_product",
    ownerId: "u10",
    memberIds: ["u10", "u1", "u9", "u4"],
    health: "on-track",
    startDate: daysFromNow(-18),
    dueDate: daysFromNow(35),
    isFavorite: false,
    createdAt: daysFromNow(-20),
  },
  {
    id: "p5",
    name: "Customer Support Portal",
    description:
      "Self-serve help centre, ticket deflection and a live agent handoff for enterprise accounts.",
    color: "#0ea5e9",
    icon: "LifeBuoy",
    teamId: "team_engineering",
    ownerId: "u5",
    memberIds: ["u5", "u7", "u6", "u2"],
    health: "off-track",
    startDate: daysFromNow(-50),
    dueDate: daysFromNow(6),
    isFavorite: false,
    createdAt: daysFromNow(-52),
  },
  {
    id: "p6",
    name: "Security & Compliance",
    description:
      "SOC 2 Type II readiness, dependency hardening and quarterly penetration test remediation.",
    color: "#8b5cf6",
    icon: "ShieldCheck",
    teamId: "team_engineering",
    ownerId: "u2",
    memberIds: ["u2", "u5", "u8", "u7"],
    health: "at-risk",
    startDate: daysFromNow(-25),
    dueDate: daysFromNow(48),
    isFavorite: false,
    createdAt: daysFromNow(-27),
  },
];

/**
 * Default subtask checklists. Four of the six projects define one, so both the
 * "has a template" and "no template yet" states show up in the demo.
 */
function template(
  projectId: string,
  steps: [title: string, assigneeId: string | null, priority: Priority][],
): SubtaskTemplateItem[] {
  return steps.map(([title, assigneeId, priority], index) => ({
    id: `${projectId}-tmpl${index + 1}`,
    title,
    assigneeId,
    priority,
  }));
}

const SUBTASK_TEMPLATES: Record<string, SubtaskTemplateItem[]> = {
  p1: template("p1", [
    ["Design review", "u6", "medium"],
    ["Build", "u4", "high"],
    ["QA pass", "u7", "high"],
    ["Ship to beta channel", "u8", "medium"],
  ]),
  p2: template("p2", [
    ["Spec agreed with finance", "u8", "high"],
    ["Implementation", "u5", "high"],
    ["Reconciliation check", "u7", "urgent"],
    ["Runbook updated", null, "medium"],
  ]),
  p5: template("p5", [
    ["Reproduce the report", "u7", "high"],
    ["Fix", "u5", "high"],
    ["Verify with the customer", null, "medium"],
  ]),
  p6: template("p6", [
    ["Reproduce the finding", "u7", "high"],
    ["Remediate", "u5", "urgent"],
    ["Re-test", "u7", "high"],
    ["Collect evidence", "u8", "medium"],
  ]),
};

/** Which client each project is delivered for. */
export const PROJECT_BUSINESS: Record<string, string> = {
  p1: "biz_northwind",
  p2: "biz_vertex",
  p3: "biz_internal",
  p4: "biz_harbour",
  p5: "biz_lumen",
  p6: "biz_internal",
};

export const projects: Project[] = BASE_PROJECTS.map((project) => ({
  ...project,
  subtaskTemplate: SUBTASK_TEMPLATES[project.id] ?? [],
  businessId: PROJECT_BUSINESS[project.id] ?? null,
}));

const SECTION_TEMPLATES: Record<string, string[]> = {
  p1: ["Backlog", "In progress", "In review", "Done"],
  p2: ["Discovery", "Building", "QA", "Ready to ship", "Done"],
  p3: ["Ideas", "In design", "In build", "Published"],
  p4: ["Hypotheses", "Running", "Analysing", "Rolled out"],
  p5: ["Triage", "In progress", "Blocked", "Resolved"],
  p6: ["Findings", "Remediation", "Verification", "Closed"],
};

export const sections: Section[] = projects.flatMap((project) =>
  (SECTION_TEMPLATES[project.id] ?? ["To do", "In progress", "Done"]).map(
    (name, index) => ({
      id: `${project.id}-s${index + 1}`,
      projectId: project.id,
      name,
      order: index,
    }),
  ),
);
