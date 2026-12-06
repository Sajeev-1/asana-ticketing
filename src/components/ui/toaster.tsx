import { Toaster as SonnerToaster } from "sonner";
import { useUiStore } from "@/store/ui.store";

export function Toaster() {
  const theme = useUiStore((state) => state.theme);
  return (
    <SonnerToaster
      theme={theme}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "rounded-lg border border-[var(--border)] bg-[var(--popover)] text-[var(--popover-foreground)] shadow-lg",
        },
      }}
    />
  );
}
