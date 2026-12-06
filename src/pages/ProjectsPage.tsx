import { useMemo, useState } from "react";
import { LayoutGrid, Plus, Search } from "lucide-react";
import { useDataStore } from "@/store/data.store";
import { EmptyState } from "@/components/common/EmptyState";
import { NewProjectDialog } from "@/components/project/NewProjectDialog";
import { ProjectCard } from "@/components/project/ProjectCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ProjectsPage() {
  const projects = useDataStore((state) => state.projects);
  const teams = useDataStore((state) => state.teams);
  const [query, setQuery] = useState("");
  const [teamId, setTeamId] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (teamId !== "all" && project.teamId !== teamId) return false;
      if (!q) return true;
      return (
        project.name.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q)
      );
    });
  }, [projects, query, teamId]);

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <header className="flex flex-wrap items-center gap-3">
          <div className="flex-1">
            <h1 className="text-base font-semibold tracking-tight">Projects</h1>
            <p className="text-[12px] text-[var(--muted-foreground)]">
              {projects.length} projects across {teams.length} teams
            </p>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects…"
              className="h-9 w-[200px] pl-8"
            />
          </div>

          <Select value={teamId} onValueChange={setTeamId}>
            <SelectTrigger className="h-9 w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All teams</SelectItem>
              {teams.map((team) => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button className="gap-1.5" onClick={() => setDialogOpen(true)}>
            <Plus /> New project
          </Button>
        </header>

        <div className="mt-5">
          {visible.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={LayoutGrid}
              title="No projects match"
              description="Try a different search, or create a new project."
              action={
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <Plus /> New project
                </Button>
              }
            />
          )}
        </div>
      </div>

      <NewProjectDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}
