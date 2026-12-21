import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#0b1220] text-white",
        secondary: "border-slate-200 bg-slate-100 text-slate-700",
        teal: "border-teal-200 bg-teal-50 text-teal-800",
        amber: "border-amber-200 bg-amber-50 text-amber-800",
        outline: "border-slate-200 bg-white text-slate-600",
        navy: "border-slate-700/80 bg-slate-800/80 text-teal-300",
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
