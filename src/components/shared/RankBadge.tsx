"use client";

import type { ReactNode } from "react";
import { BrandGlyph } from "@/components/shared/BrandGlyph";
import { rankBadgeStyle } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { pill: "h-[18px] min-w-[42px] gap-0.5 px-1 text-[10px]", icon: "h-3 w-3" },
  md: { pill: "h-6 min-w-[54px] gap-1 px-1.5 text-[12px]", icon: "h-4 w-4" },
  lg: { pill: "h-9 min-w-[76px] gap-1.5 px-2 text-[18px]", icon: "h-6 w-6" },
} as const;

export interface RankBadgeProps {
  rank: number;
  size?: keyof typeof SIZES;
  className?: string;
  /** Overrides the default "#N" content (e.g. animated number). */
  children?: ReactNode;
  /** Optional outer glow in the rank color. */
  glow?: boolean;
}

/**
 * Compact place-in-top pill with the FFCL brand mark and FACEIT-style rank colors.
 */
export function RankBadge({
  rank,
  size = "sm",
  className,
  children,
  glow,
}: RankBadgeProps) {
  if (!Number.isFinite(rank)) return null;

  const r = Math.max(1, Math.round(rank));
  const style = rankBadgeStyle(r);
  const s = SIZES[size];
  const withGlow = glow === true;

  const shadows = withGlow ? [`0 0 16px ${style.bg}44`] : [];

  return (
    <span
      aria-label={`Место ${r}`}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center justify-self-center rounded-full",
        "font-display font-bold leading-none tabular-nums",
        s.pill,
        className,
      )}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        boxShadow: shadows.join(", ") || undefined,
      }}
    >
      {children ?? `#${r}`}
      <BrandGlyph
        variant="monochrome"
        className={cn("shrink-0 text-black", s.icon)}
      />
    </span>
  );
}
