import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useUiStore } from "@/store/ui.store";
import { useTaskDrawer } from "@/hooks/useTaskDrawer";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { TaskDetailDrawer } from "@/components/task/TaskDetailDrawer";
import { NewTaskDialog } from "@/components/task/NewTaskDialog";
import { CommandSearch } from "./CommandSearch";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell() {
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const mobileNavOpen = useUiStore((state) => state.mobileNavOpen);
  const setMobileNavOpen = useUiStore((state) => state.setMobileNavOpen);
  const { openTaskId, closeTask } = useTaskDrawer();

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--background)]">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[264px] p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar onNavigate={() => setMobileNavOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenNewTask={() => setNewTaskOpen(true)} />
        <main className="min-h-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>

      <TaskDetailDrawer taskId={openTaskId} onClose={closeTask} />
      <NewTaskDialog open={newTaskOpen} onOpenChange={setNewTaskOpen} />
      <CommandSearch onCreateTask={() => setNewTaskOpen(true)} />
    </div>
  );
}
