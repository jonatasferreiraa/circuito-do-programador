import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/* Botão do shadcn/ui no padrão do botão Entrar, o mesmo em todo o
   site: roxo sólido #6a1dff sem gradiente, cantos de 8px, texto branco
   forte, 48px de altura e hover um tom mais claro, sem sombra nem
   deslocamento. As classes antigas (.btn) seguem exatamente o mesmo
   padrão nas telas ainda não migradas. */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-[9px] whitespace-nowrap rounded-[8px] border border-transparent font-sans text-base font-semibold leading-[1.25] no-underline transition-[filter,transform,border-color,background] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-55 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-[#7a33ff] hover:text-white active:translate-y-px",
        ghost:
          "border-border bg-[rgba(106,29,255,0.08)] text-foreground hover:border-[rgba(167,139,250,0.45)] hover:bg-[rgba(106,29,255,0.16)] hover:text-white active:translate-y-px",
        outline:
          "border-input bg-transparent text-foreground hover:bg-accent hover:text-white",
        destructive:
          "bg-[#e11d48] text-white hover:bg-[#f43f5e] hover:text-white active:translate-y-px",
      },
      size: {
        default: "min-h-12 px-6 py-3",
        sm: "min-h-11 px-5 py-2.5 text-sm",
        lg: "min-h-[52px] px-8 py-3.5",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant ?? "default"}
      data-size={size ?? "default"}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
