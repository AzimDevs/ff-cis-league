"use client";

import { BrandGlyph } from "@/components/shared/BrandGlyph";
import { cn } from "@/lib/utils";

export function LogoMark({
  className,
  variant = "brand",
}: {
  className?: string;
  variant?: "brand" | "header";
}) {
  if (variant === "header") {
    return (
      <span
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-brand p-1.5",
          className,
        )}
      >
        <BrandGlyph variant="monochrome" className="h-full w-full text-black" />
      </span>
    );
  }

  return (
    <BrandGlyph
      className={cn("h-9 w-9 shrink-0", className)}
    />
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <div className="leading-none">
        <div className="font-display text-lg font-bold uppercase tracking-wider">
          FF CIS <span className="text-brand">LEAGUE</span>
        </div>
        <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
          Free Fire · FFCL
        </div>
      </div>
    </div>
  );
}
