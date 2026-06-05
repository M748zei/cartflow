import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-white/10 bg-white/5 text-brand-pink",
        success: "border-emerald/30 bg-emerald/10 text-emerald",
        muted: "border-white/10 bg-white/[0.03] text-gray-400",
        gradient:
          "border-brand-purple/30 bg-brand-gradient/10 text-white",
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

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
