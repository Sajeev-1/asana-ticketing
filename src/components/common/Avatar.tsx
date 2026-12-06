import { cn } from "@/lib/utils";
import type { User } from "@/types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const SIZES = {
  xs: "size-5 text-[9px]",
  sm: "size-6 text-[10px]",
  md: "size-8 text-[11px]",
  lg: "size-10 text-sm",
  xl: "size-16 text-lg",
} as const;

export type AvatarSize = keyof typeof SIZES;

interface AvatarProps {
  user?: Pick<User, "name" | "initials" | "color"> | null;
  size?: AvatarSize;
  className?: string;
  ring?: boolean;
}

export function Avatar({ user, size = "md", className, ring }: AvatarProps) {
  if (!user) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--border)] text-[var(--muted-foreground)]",
          SIZES[size],
          className,
        )}
        aria-label="Unassigned"
      >
        ?
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white",
        SIZES[size],
        ring && "ring-2 ring-[var(--background)]",
        className,
      )}
      style={{ backgroundColor: user.color }}
      title={user.name}
      aria-label={user.name}
    >
      {user.initials}
    </span>
  );
}

export function AvatarWithTooltip({
  user,
  size = "md",
  className,
  ring,
}: AvatarProps) {
  if (!user) return <Avatar size={size} className={className} />;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span>
          <Avatar user={user} size={size} className={className} ring={ring} />
        </span>
      </TooltipTrigger>
      <TooltipContent>{user.name}</TooltipContent>
    </Tooltip>
  );
}

interface AvatarGroupProps {
  users: User[];
  max?: number;
  size?: AvatarSize;
  className?: string;
}

export function AvatarGroup({
  users,
  max = 4,
  size = "sm",
  className,
}: AvatarGroupProps) {
  const shown = users.slice(0, max);
  const overflow = users.length - shown.length;
  return (
    <div className={cn("flex items-center -space-x-1.5", className)}>
      {shown.map((user) => (
        <AvatarWithTooltip key={user.id} user={user} size={size} ring />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-[var(--muted)] font-semibold text-[var(--muted-foreground)] ring-2 ring-[var(--background)]",
            SIZES[size],
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
