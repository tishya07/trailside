import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center rounded-full px-3 py-1 text-[13px] font-semibold", {
  variants: {
    variant: {
      default: "bg-indigo text-white",
      icy: "bg-icy text-indigo",
      mint: "bg-mint text-evergreen",
      plain: "bg-white text-indigo",
      muted: "bg-[#EEEEEE] text-indigo",
      cornsilk: "bg-cornsilk text-indigo",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
