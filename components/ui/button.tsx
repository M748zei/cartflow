import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple/50 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-brand-gradient bg-[length:200%_200%] text-white shadow-glow hover:-translate-y-0.5 hover:animate-gradient-shift hover:shadow-[0_0_28px_rgba(236,72,153,0.45)]",
        ghost:
          "border border-white/10 bg-white/5 text-gray-200 backdrop-blur hover:-translate-y-0.5 hover:border-white/20 hover:text-white",
        glass:
          "border border-white/15 bg-white/[0.06] text-white backdrop-blur-md hover:border-white/25 hover:bg-white/[0.1]",
        outline:
          "border border-white/20 bg-transparent text-gray-200 hover:border-brand-pink/40 hover:text-white",
      },
      size: {
        default: "h-10 px-5 py-2.5",
        sm: "h-9 px-4 text-xs",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
