import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CircleCheckBig,
  FileBarChart,
  Home,
  Inbox,
  LayoutGrid,
  Plus,
  Star,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDataStore } from "@/store/data.store";
import { useUiStore } from "@/store/ui.store";
import { useUnreadCount } from "@/store/selectors";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { ProjectDot } from "@/components/common/Chips";
import { Button } from "@/components/ui/button";
import { NewProjectDialog } from "@/components/project/NewProjectDialog";

const NAV_ITEMS = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/my-tasks", label: "My tasks", icon: CircleCheckBig },
  { to: "/inbox", label: "Inbox", icon: Inbox },
  { to: "/projects", label: "Projects", icon: LayoutGrid },
  { to: "/reports", label: "Reports", icon: FileBarChart },
  { to: "/team", label: "Team", icon: Users },
] as const;

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const collapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const projects = useDataStore((state) => state.projects);
  const currentUserId = useCurrentUserId();
  const unread = useUnreadCount(currentUserId);
  const navigate = useNavigate();

  const [projectsOpen, setProjectsOpen] = useState(true);
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const favorites = projects.filter((project) => project.isFavorite);

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar)] text-[var(--sidebar-foreground)] transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-[248px]",
      )}
    >
      {/* Brand */}
      <div className="flex h-14 shrink-0 items-center gap-2.5 px-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
          <CircleCheckBig className="size-4" />
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-tight">TC Ticketing Tool</p>
            <p className="truncate text-[11px] text-[var(--muted-foreground)]">
              Acme Workspace
            </p>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="px-3 pb-2">
          <Button
            size="sm"
            className="w-full justify-start gap-1.5"
            onClick={() => setNewProjectOpen(true)}
          >
            <Plus /> Create project
          </Button>
        </div>
      )}

      {/* Primary nav */}
      <nav className="space-y-0.5 px-3">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                isActive
                  ? "bg-[var(--sidebar-accent)] text-[var(--primary)]"
                  : "text-[var(--sidebar-foreground)] hover:bg-[var(--sidebar-accent)]/60",
                collapsed && "justify-center px-0",
              )
            }
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="size-4 shrink-0" />
            {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
            {!collapsed && item.label === "Inbox" && unread > 0 && (
              <span className="rounded-full bg-[var(--primary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary-foreground)]">
                {unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Favorites + projects */}
      <div className="mt-4 flex-1 overflow-y-auto px-3 pb-4 scrollbar-thin">
        {!collapsed && favorites.length > 0 && (
          <section className="mb-4">
            <p className="mb-1 flex items-center gap-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              <Star className="size-3" /> Favorites
            </p>
            {favorites.map((project) => (
              <ProjectLink
                key={project.id}
                id={project.id}
                name={project.name}
                color={project.color}
                onNavigate={onNavigate}
              />
            ))}
          </section>
        )}

        {!collapsed ? (
          <section>
            <button
              type="button"
              onClick={() => setProjectsOpen((open) => !open)}
              className="mb-1 flex w-full items-center gap-1 px-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            >
              <ChevronDown
                className={cn(
                  "size-3 transition-transform",
                  !projectsOpen && "-rotate-90",
                )}
              />
              Projects
              <span className="ml-auto normal-case">{projects.length}</span>
            </button>
            {projectsOpen &&
              projects.map((project) => (
                <ProjectLink
                  key={project.id}
                  id={project.id}
                  name={project.name}
                  color={project.color}
                  onNavigate={onNavigate}
                />
              ))}
          </section>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {projects.slice(0, 6).map((project) => (
              <button
                key={project.id}
                type="button"
                title={project.name}
                onClick={() => {
                  navigate(`/projects/${project.id}/board`);
                  onNavigate?.();
                }}
                className="flex size-8 items-center justify-center rounded-lg hover:bg-[var(--sidebar-accent)]"
              >
                <ProjectDot color={project.color} className="size-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <div className="hidden shrink-0 border-t border-[var(--sidebar-border)] p-2 lg:block">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className={cn(
            "w-full gap-2 text-[var(--muted-foreground)]",
            collapsed && "justify-center px-0",
          )}
        >
          {collapsed ? <ChevronsRight /> : <ChevronsLeft />}
          {!collapsed && "Collapse"}
        </Button>
      </div>

      <NewProjectDialog open={newProjectOpen} onOpenChange={setNewProjectOpen} />
    </aside>
  );
}

function ProjectLink({
  id,
  name,
  color,
  onNavigate,
}: {
  id: string;
  name: string;
  color: string;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={`/projects/${id}/board`}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
          isActive
            ? "bg-[var(--sidebar-accent)] font-medium text-[var(--primary)]"
            : "hover:bg-[var(--sidebar-accent)]/60",
        )
      }
    >
      <ProjectDot color={color} />
      <span className="truncate">{name}</span>
    </NavLink>
  );
}
