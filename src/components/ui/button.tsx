import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] font-semibold transition-colors disabled:pointer-events-none disabled:bg-[#DDDDDD] disabled:text-[#555555] disabled:border-transparent cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-evergreen text-white hover:bg-[#244a06]",
        outline: "border-[1.5px] border-indigo bg-white text-indigo hover:bg-cornsilk",
        mint: "bg-mint text-evergreen hover:bg-[#93f56c]",
        icy: "bg-icy text-indigo hover:bg-[#8fd4f5]",
        ghost: "bg-transparent text-indigo underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-5 text-[15px]",
        lg: "min-h-13 px-6 text-base",
        sm: "min-h-11 px-3 text-sm",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
