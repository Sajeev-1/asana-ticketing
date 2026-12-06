import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--primary)]/12 text-[var(--primary)] ring-[var(--primary)]/25",
        secondary:
          "bg-[var(--secondary)] text-[var(--secondary-foreground)] ring-[var(--border)]",
        outline: "text-[var(--muted-foreground)] ring-[var(--border)]",
        success:
          "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
        destructive:
          "bg-rose-500/12 text-rose-600 ring-rose-500/25 dark:text-rose-300",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
