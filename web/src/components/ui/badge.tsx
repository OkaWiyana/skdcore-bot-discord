import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-border bg-secondary text-secondary-foreground",
        outline: "border-border text-foreground bg-transparent",
        success:
          "border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200",
        warning:
          "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300",
        destructive:
          "border-red-500/35 bg-red-500/12 text-red-700 dark:text-red-300",
        info:
          "border-blue-500/35 bg-blue-500/12 text-blue-700 dark:text-blue-300",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
