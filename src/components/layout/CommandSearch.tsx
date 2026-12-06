import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CircleCheckBig,
  FileBarChart,
  Home,
  Inbox,
  LayoutGrid,
  Moon,
  Plus,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import { useUiStore } from "@/store/ui.store";
import { useSearch } from "@/store/selectors";
import { useDataStore } from "@/store/data.store";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Avatar } from "@/components/common/Avatar";
import { ProjectDot } from "@/components/common/Chips";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export function CommandSearch({ onCreateTask }: { onCreateTask: () => void }) {
  const open = useUiStore((state) => state.commandOpen);
  const setOpen = useUiStore((state) => state.setCommandOpen);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const theme = useUiStore((state) => state.theme);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { openTask } = useTaskDrawer();
  const results = useSearch(query);
  const projects = useDataStore((state) => state.projects);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const run = (action: () => void) => {
    setOpen(false);
    action();
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search tasks, projects and people…"
      />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        {results.tasks.length > 0 && (
          <CommandGroup heading="Tasks">
            {results.tasks.slice(0, 6).map((task) => {
              const project = projects.find((p) => p.id === task.projectId);
              return (
                <CommandItem
                  key={task.id}
                  value={`task-${task.id}-${task.title}`}
                  onSelect={() =>
                    run(() => {
                      navigate(`/projects/${task.projectId}/board`);
                      openTask(task.id);
                    })
                  }
                >
                  <CircleCheckBig className="size-4 text-[var(--muted-foreground)]" />
                  <span className="flex-1 truncate">{task.title}</span>
                  {project && (
                    <span className="flex shrink-0 items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
                      <ProjectDot color={project.color} />
                      {project.name}
                    </span>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {results.projects.length > 0 && (
          <CommandGroup heading="Projects">
            {results.projects.map((project) => (
              <CommandItem
                key={project.id}
                value={`project-${project.id}-${project.name}`}
                onSelect={() =>
                  run(() => navigate(`/projects/${project.id}/board`))
                }
              >
                <ProjectDot color={project.color} />
                <span className="flex-1 truncate">{project.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.users.length > 0 && (
          <CommandGroup heading="People">
            {results.users.map((user) => (
              <CommandItem
                key={user.id}
                value={`user-${user.id}-${user.name}`}
                onSelect={() => run(() => navigate(`/team/${user.id}`))}
              >
                <Avatar user={user} size="sm" />
                <span className="flex-1 truncate">{user.name}</span>
                <span className="text-[11px] text-[var(--muted-foreground)]">
                  {user.title}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Actions">
          <CommandItem value="create task" onSelect={() => run(onCreateTask)}>
            <Plus className="size-4" /> Create a task
          </CommandItem>
          <CommandItem value="toggle theme" onSelect={() => run(toggleTheme)}>
            {theme === "dark" ? (
              <Sun className="size-4" />
            ) : (
              <Moon className="size-4" />
            )}
            Switch to {theme === "dark" ? "light" : "dark"} mode
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Go to">
          <CommandItem value="go home" onSelect={() => run(() => navigate("/home"))}>
            <Home className="size-4" /> Home
          </CommandItem>
          <CommandItem
            value="go my tasks"
            onSelect={() => run(() => navigate("/my-tasks"))}
          >
            <CircleCheckBig className="size-4" /> My tasks
          </CommandItem>
          <CommandItem value="go inbox" onSelect={() => run(() => navigate("/inbox"))}>
            <Inbox className="size-4" /> Inbox
          </CommandItem>
          <CommandItem
            value="go projects"
            onSelect={() => run(() => navigate("/projects"))}
          >
            <LayoutGrid className="size-4" /> Projects
          </CommandItem>
          <CommandItem
            value="go reports"
            onSelect={() => run(() => navigate("/reports"))}
          >
            <FileBarChart className="size-4" /> Reports
          </CommandItem>
          <CommandItem value="go team" onSelect={() => run(() => navigate("/team"))}>
            <Users className="size-4" /> Team
          </CommandItem>
          <CommandItem
            value="go settings"
            onSelect={() => run(() => navigate("/settings"))}
          >
            <Settings className="size-4" /> Settings
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
