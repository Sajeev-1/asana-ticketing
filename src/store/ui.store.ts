import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TaskFilters, TaskSort } from "@/types";

export const EMPTY_FILTERS: TaskFilters = {
  assigneeId: "all",
  businessId: "all",
  priority: "all",
  tagId: "all",
  due: "all",
  // "all" so a board's Done column and a list's completed rows stay visible,
  // the way Asana behaves. My Tasks buckets completed work separately.
  completion: "all",
  query: "",
};

type Theme = "light" | "dark";

interface UiState {
  theme: Theme;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandOpen: boolean;
  filters: TaskFilters;
  sort: TaskSort;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setCommandOpen: (open: boolean) => void;
  setFilter: <K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) => void;
  resetFilters: () => void;
  setSort: (sort: TaskSort) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      theme: "light",
      sidebarCollapsed: false,
      mobileNavOpen: false,
      commandOpen: false,
      filters: EMPTY_FILTERS,
      sort: "manual",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setFilter: (key, value) =>
        set({ filters: { ...get().filters, [key]: value } }),
      resetFilters: () => set({ filters: EMPTY_FILTERS }),
      setSort: (sort) => set({ sort }),
    }),
    {
      name: "tc-ticketing.ui",
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        sort: state.sort,
      }),
    },
  ),
);

export function isFilterActive(filters: TaskFilters) {
  return (
    filters.assigneeId !== "all" ||
    filters.businessId !== "all" ||
    filters.priority !== "all" ||
    filters.tagId !== "all" ||
    filters.due !== "all" ||
    filters.completion !== EMPTY_FILTERS.completion ||
    filters.query.trim() !== ""
  );
}
