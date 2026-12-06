import { Navigate, Outlet, useParams } from "react-router-dom";
import { FolderX } from "lucide-react";
import { useProject } from "@/store/selectors";
import { EmptyState } from "@/components/common/EmptyState";
import { ProjectHeader } from "@/components/project/ProjectHeader";

export function ProjectLayout() {
  const { projectId } = useParams();
  const project = useProject(projectId);

  if (!projectId) return <Navigate to="/projects" replace />;

  if (!project) {
    return (
      <div className="p-8">
        <EmptyState
          icon={FolderX}
          title="Project not found"
          description="It may have been deleted, or the link is out of date."
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <ProjectHeader project={project} />
      <div className="min-h-0 flex-1 overflow-hidden">
        <Outlet context={{ project }} />
      </div>
    </div>
  );
}
