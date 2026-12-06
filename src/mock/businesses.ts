import type { Business } from "@/types";

/** Dummy client list so tickets can be attributed to who they're for. */
export const businesses: Business[] = [
  { id: "biz_northwind", name: "Northwind Retail", industry: "Retail", color: "#6366f1" },
  { id: "biz_vertex", name: "Vertex Financial", industry: "Financial services", color: "#10b981" },
  { id: "biz_lumen", name: "Lumen Health", industry: "Healthcare", color: "#0ea5e9" },
  { id: "biz_orbit", name: "Orbit Logistics", industry: "Logistics", color: "#f59e0b" },
  { id: "biz_harbour", name: "Harbour Media", industry: "Media", color: "#ec4899" },
  { id: "biz_internal", name: "TC Ticketing Tool (internal)", industry: "Internal", color: "#64748b" },
];
