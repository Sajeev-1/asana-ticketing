import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import {
  filterTasks,
  sortTasks,
  useProjectSections,
  useProjectTasks,
} from "@/store/selectors";
import { useUiStore } from "@/store/ui.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import type { Project } from "@/types";

/**
 * Shared plumbing for every project view: the project from the layout's outlet
 * context, its sections, and its tasks already run through the active filter
 * and sort from the UI store.
 */
export function useProjectView() {
  const { project } = useOutletContext<{ project: Project }>();
  const sections = useProjectSections(project.id);
  const allTasks = useProjectTasks(project.id);
  const filters = useUiStore((state) => state.filters);
  const sort = useUiStore((state) => state.sort);
  const currentUserId = useCurrentUserId();
  const { openTask } = useTaskDrawer();

  const tasks = useMemo(
    () => sortTasks(filterTasks(allTasks, filters, currentUserId), sort),
    [allTasks, filters, sort, currentUserId],
  );

  return { project, sections, tasks, allTasks, openTask };
}
