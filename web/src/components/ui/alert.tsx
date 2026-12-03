import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-xl border px-4 py-3 text-sm leading-relaxed flex items-start gap-3",
  {
    variants: {
      variant: {
        default: "bg-card text-foreground border-border",
        info: "bg-blue-500/10 border-blue-500/30 text-blue-900 dark:text-blue-200",
        success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200",
        destructive: "bg-red-500/10 border-red-500/30 text-red-900 dark:text-red-200",
        warning: "bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, ...props }, ref) => (
    <div ref={ref} role="status" className={cn(alertVariants({ variant }), className)} {...props} />
  ),
);
Alert.displayName = "Alert";

export { Alert };
