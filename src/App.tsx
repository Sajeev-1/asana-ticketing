import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { useThemeEffect } from "@/hooks/useTheme";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { HomePage } from "@/pages/HomePage";
import { InboxPage } from "@/pages/InboxPage";
import { LoginPage } from "@/pages/LoginPage";
import { MemberPage } from "@/pages/MemberPage";
import { MyTasksPage } from "@/pages/MyTasksPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SearchPage } from "@/pages/SearchPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { TeamPage } from "@/pages/TeamPage";
import { BoardPage } from "@/pages/project/BoardPage";
import { CalendarView } from "@/pages/project/CalendarView";
import { DashboardView } from "@/pages/project/DashboardView";
import { ListView } from "@/pages/project/ListView";
import { ProjectLayout } from "@/pages/project/ProjectLayout";
import { TimelineView } from "@/pages/project/TimelineView";

export default function App() {
  useThemeEffect();

  return (
    <TooltipProvider delayDuration={200}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<Navigate to="/home" replace />} />
              <Route path="home" element={<HomePage />} />
              <Route path="my-tasks" element={<MyTasksPage />} />
              <Route path="inbox" element={<InboxPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="team" element={<TeamPage />} />
              <Route path="team/:memberId" element={<MemberPage />} />
              <Route path="settings" element={<SettingsPage />} />

              <Route path="projects/:projectId" element={<ProjectLayout />}>
                <Route index element={<Navigate to="board" replace />} />
                <Route path="list" element={<ListView />} />
                <Route path="board" element={<BoardPage />} />
                <Route path="calendar" element={<CalendarView />} />
                <Route path="timeline" element={<TimelineView />} />
                <Route path="dashboard" element={<DashboardView />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster />
    </TooltipProvider>
  );
}
