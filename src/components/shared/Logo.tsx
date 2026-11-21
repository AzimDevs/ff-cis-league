"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <Image
      src="/ffcl-logo.png"
      alt="Логотип FF CIS LEAGUE"
      width={72}
      height={72}
      priority
      className={cn("h-9 w-9 shrink-0 rounded-[6px] object-cover", className)}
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
