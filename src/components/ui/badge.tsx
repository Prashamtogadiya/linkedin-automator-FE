import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors duration-200",
  {
    variants: {
      variant: {
        default:
          "bg-white/10 text-white/70 border border-white/10",
        PUBLISHED:
          "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20",
        DRAFT:
          "bg-amber-500/15 text-amber-400 border border-amber-500/20",
        FAILED:
          "bg-red-500/15 text-red-400 border border-red-500/20",
        SCHEDULED:
          "bg-blue-500/15 text-blue-400 border border-blue-500/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
