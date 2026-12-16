import * as React from "react";

import { cn } from "@/lib/utils";

/* Input do shadcn/ui com a cara atual dos campos do site: fundo escuro
   translúcido, borda lilás suave, raio de 14px e fonte de 16px, o text-base do shadcn, para
   não dar zoom ao focar no celular. */
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex min-h-[50px] w-full rounded-[14px] border border-input bg-[rgba(255,255,255,0.045)] px-[15px] py-3 font-sans text-base text-foreground outline-none transition-[border-color,box-shadow,background] duration-200 placeholder:text-white focus-visible:border-[rgba(167,139,250,0.65)] focus-visible:bg-[rgba(106,29,255,0.07)] focus-visible:shadow-[0_0_0_4px_rgba(106,29,255,0.18)] disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-[rgba(253,164,175,0.7)]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
