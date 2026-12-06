import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDataStore } from "@/store/data.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Button } from "@/components/ui/button";

interface QuickAddTaskProps {
  projectId: string;
  sectionId: string;
  label?: string;
  className?: string;
  onCreated?: (taskId: string) => void;
}

export function QuickAddTask({
  projectId,
  sectionId,
  label = "Add task",
  className,
  onCreated,
}: QuickAddTaskProps) {
  const [active, setActive] = useState(false);
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const addTask = useDataStore((state) => state.addTask);
  const currentUserId = useCurrentUserId();
  const templateSize = useDataStore(
    (state) =>
      state.projects.find((project) => project.id === projectId)?.subtaskTemplate
        .length ?? 0,
  );

  const submit = () => {
    const trimmed = title.trim();
    if (!trimmed) {
      setActive(false);
      return;
    }
    const task = addTask({ projectId, sectionId, title: trimmed }, currentUserId);
    if (templateSize > 0) {
      toast.success(
        `Task created with ${templateSize} checklist subtask${templateSize === 1 ? "" : "s"}`,
      );
    }
    setTitle("");
    onCreated?.(task.id);
    // Stay in compose mode so several tasks can be added in a row.
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  if (!active) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "w-full justify-start gap-1.5 text-[var(--muted-foreground)]",
          className,
        )}
        onClick={() => {
          setActive(true);
          requestAnimationFrame(() => inputRef.current?.focus());
        }}
      >
        <Plus /> {label}
      </Button>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--primary)]/50 bg-[var(--card)] p-2 shadow-sm",
        className,
      )}
    >
      <input
        ref={inputRef}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submit();
          }
          if (event.key === "Escape") {
            setTitle("");
            setActive(false);
          }
        }}
        onBlur={submit}
        placeholder="Task name, then press Enter"
        className="w-full bg-transparent text-[13px] outline-none placeholder:text-[var(--muted-foreground)]"
      />
    </div>
  );
}
