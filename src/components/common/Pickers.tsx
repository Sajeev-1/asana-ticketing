import { useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toDate } from "@/lib/date";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Avatar } from "./Avatar";
import type { Tag, User } from "@/types";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

export function MiniCalendar({
  selected,
  onSelect,
  month: controlledMonth,
  onMonthChange,
}: {
  selected?: Date | null;
  onSelect: (date: Date) => void;
  month?: Date;
  onMonthChange?: (date: Date) => void;
}) {
  const [internalMonth, setInternalMonth] = useState(selected ?? new Date());
  const month = controlledMonth ?? internalMonth;
  const setMonth = onMonthChange ?? setInternalMonth;

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  });

  return (
    <div className="w-[248px] select-none p-1">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-sm font-semibold">{format(month, "MMMM yyyy")}</span>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMonth(subMonths(month, 1))}
            aria-label="Previous month"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setMonth(addMonths(month, 1))}
            aria-label="Next month"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center">
        {WEEKDAYS.map((day, i) => (
          <span
            key={`${day}-${i}`}
            className="py-1 text-[10px] font-semibold uppercase text-[var(--muted-foreground)]"
          >
            {day}
          </span>
        ))}
        {days.map((day) => {
          const isSelected = selected ? isSameDay(day, selected) : false;
          const isToday = isSameDay(day, new Date());
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelect(day)}
              className={cn(
                "flex size-8 items-center justify-center rounded-md text-[13px] transition-colors hover:bg-[var(--accent)]",
                !isSameMonth(day, month) && "text-[var(--muted-foreground)]/45",
                isToday && "font-semibold text-[var(--primary)]",
                isSelected &&
                  "bg-[var(--primary)] font-semibold text-[var(--primary-foreground)] hover:bg-[var(--primary)]",
              )}
            >
              {format(day, "d")}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DatePickerPopover({
  value,
  onChange,
  children,
  align = "start",
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  children: React.ReactNode;
  align?: "start" | "center" | "end";
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? toDate(value) : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align={align} className="w-auto p-1.5">
        <MiniCalendar
          selected={selected}
          onSelect={(date) => {
            const next = new Date(date);
            next.setHours(12, 0, 0, 0);
            onChange(next.toISOString());
            setOpen(false);
          }}
        />
        <div className="mt-1 flex items-center justify-between border-t border-[var(--border)] px-1 pt-1.5">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              const today = new Date();
              today.setHours(12, 0, 0, 0);
              onChange(today.toISOString());
              setOpen(false);
            }}
          >
            <CalendarDays /> Today
          </Button>
          {value && (
            <Button
              variant="ghost"
              size="xs"
              className="text-[var(--muted-foreground)]"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              <X /> Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function UserPicker({
  users,
  value,
  onChange,
  children,
  allowUnassign = true,
  align = "start",
}: {
  users: User[];
  value: string | null;
  onChange: (userId: string | null) => void;
  children: React.ReactNode;
  allowUnassign?: boolean;
  align?: "start" | "center" | "end";
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align={align} className="w-64 p-0">
        <Command>
          <CommandInput placeholder="Assign to…" />
          <CommandList>
            <CommandEmpty>No teammate found.</CommandEmpty>
            <CommandGroup>
              {allowUnassign && (
                <CommandItem
                  value="unassigned"
                  onSelect={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                >
                  <Avatar size="sm" />
                  <span className="text-[var(--muted-foreground)]">Unassigned</span>
                  {value === null && <Check className="ml-auto size-4" />}
                </CommandItem>
              )}
              {users.map((user) => (
                <CommandItem
                  key={user.id}
                  value={`${user.name} ${user.email}`}
                  onSelect={() => {
                    onChange(user.id);
                    setOpen(false);
                  }}
                >
                  <Avatar user={user} size="sm" />
                  <span className="flex-1 truncate">{user.name}</span>
                  {value === user.id && <Check className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

export function TagPicker({
  tags,
  value,
  onChange,
  children,
}: {
  tags: Tag[];
  value: string[];
  onChange: (tagIds: string[]) => void;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (tagId: string) =>
    onChange(
      value.includes(tagId)
        ? value.filter((id) => id !== tagId)
        : [...value, tagId],
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-56 p-0">
        <Command>
          <CommandInput placeholder="Filter tags…" />
          <CommandList>
            <CommandEmpty>No tags found.</CommandEmpty>
            <CommandGroup>
              {tags.map((tag) => (
                <CommandItem
                  key={tag.id}
                  value={tag.name}
                  onSelect={() => toggle(tag.id)}
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="flex-1">{tag.name}</span>
                  {value.includes(tag.id) && <Check className="size-4" />}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
