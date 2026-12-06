import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ListChecks, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { cn, uid } from "@/lib/utils";
import { PROJECT_COLORS } from "@/lib/constants";
import { useDataStore } from "@/store/data.store";
import { useCurrentUserId } from "@/hooks/useCurrentUserId";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SubtaskTemplateItem } from "@/types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function NewProjectDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const teams = useDataStore((state) => state.teams);
  const addProject = useDataStore((state) => state.addProject);
  const currentUserId = useCurrentUserId();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(PROJECT_COLORS[0]);
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [template, setTemplate] = useState<SubtaskTemplateItem[]>([]);
  const [step, setStep] = useState("");

  const reset = () => {
    setName("");
    setDescription("");
    setColor(PROJECT_COLORS[0]);
    setTeamId(teams[0]?.id ?? "");
    setTemplate([]);
    setStep("");
  };

  const addStep = () => {
    const trimmed = step.trim();
    if (!trimmed) return;
    setTemplate((items) => [
      ...items,
      { id: uid("tmpl"), title: trimmed, assigneeId: null, priority: "medium" },
    ]);
    setStep("");
  };

  const submit = () => {
    if (!name.trim()) return;
    const project = addProject(
      {
        name,
        description,
        color,
        teamId,
        memberIds: [currentUserId],
        subtaskTemplate: template,
      },
      currentUserId,
    );
    onOpenChange(false);
    reset();
    toast.success(`Project “${project.name}” created`);
    navigate(`/projects/${project.id}/board`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>
            Projects start with four sections — To do, In progress, In review and
            Done. You can rename them later.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && submit()}
              placeholder="e.g. Website Relaunch"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this project for?"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Team</Label>
              <Select value={teamId} onValueChange={setTeamId}>
                <SelectTrigger className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Colour</Label>
              <div className="flex flex-wrap items-center gap-1.5">
                {PROJECT_COLORS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-label={`Colour ${option}`}
                    onClick={() => setColor(option)}
                    className={cn(
                      "size-6 rounded-md transition-transform",
                      color === option &&
                        "ring-2 ring-[var(--ring)] ring-offset-2 ring-offset-[var(--popover)]",
                    )}
                    style={{ backgroundColor: option }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <ListChecks className="size-3.5 text-[var(--muted-foreground)]" />
              Default subtask checklist
            </Label>
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Every ticket created in this project will start with these
              subtasks. You can change them later from the project header.
            </p>

            {template.length > 0 && (
              <ol className="space-y-1 pt-1">
                {template.map((item, index) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 rounded-md border border-[var(--border)] px-2 py-1"
                  >
                    <span className="w-4 text-center text-[11px] font-semibold text-[var(--muted-foreground)]">
                      {index + 1}
                    </span>
                    <span className="flex-1 truncate text-[13px]">
                      {item.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTemplate((items) =>
                          items.filter((entry) => entry.id !== item.id),
                        )
                      }
                      aria-label={`Remove ${item.title}`}
                    >
                      <X className="size-3.5 text-[var(--muted-foreground)]" />
                    </button>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex gap-2 pt-1">
              <Input
                value={step}
                onChange={(event) => setStep(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addStep();
                  }
                }}
                placeholder="e.g. Design review"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addStep}
                disabled={!step.trim()}
                className="gap-1.5"
              >
                <Plus /> Add
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!name.trim()}>
            Create project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
