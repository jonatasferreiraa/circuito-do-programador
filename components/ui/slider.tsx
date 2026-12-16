"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

/* Slider do shadcn/ui (Radix) com a cara atual da seção de ritmo:
   trilho escuro de 8px, preenchimento em gradiente roxo e botão
   circular branco com anel roxo. Área de toque de 34px de altura,
   igual ao controle anterior, no desktop e no celular. */
function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  thumbLabel,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & {
  thumbLabel?: string;
}) {
  const values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max],
  );

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        "relative flex h-[34px] w-full touch-none items-center select-none",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-2 w-full grow overflow-hidden rounded-full bg-[rgba(255,255,255,0.14)]"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute h-full bg-[linear-gradient(90deg,var(--primary-strong),var(--primary))]"
        />
      </SliderPrimitive.Track>
      {Array.from({ length: values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          key={index}
          aria-label={thumbLabel}
          className="block size-[26px] shrink-0 cursor-pointer rounded-full border-[3px] border-primary bg-white shadow-[0_4px_14px_rgba(0,0,0,0.45),0_0_0_5px_rgba(106,29,255,0.18)] transition-[box-shadow,transform] duration-200 outline-none hover:scale-110 hover:shadow-[0_4px_16px_rgba(0,0,0,0.5),0_0_0_8px_rgba(106,29,255,0.24)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#22d3ee] disabled:pointer-events-none disabled:opacity-50 motion-reduce:hover:scale-100"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
