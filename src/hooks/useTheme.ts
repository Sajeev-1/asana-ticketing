import { useEffect } from "react";
import { useUiStore } from "@/store/ui.store";

/** Keeps the `dark` class on <html> in sync with the persisted theme. */
export function useThemeEffect() {
  const theme = useUiStore((state) => state.theme);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme !== "dark");
    root.style.colorScheme = theme;
  }, [theme]);
}
