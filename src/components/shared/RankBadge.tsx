"use client";

import type { ReactNode } from "react";
import { Crown } from "lucide-react";
import { BrandGlyph } from "@/components/shared/BrandGlyph";
import { rankBadgeStyle } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { pill: "h-[22px] min-w-[54px] gap-1 px-1.5 text-[12px]", icon: "h-[15px] w-[15px]" },
  md: { pill: "h-7 min-w-[66px] gap-1.5 px-2 text-[14px]", icon: "h-[19px] w-[19px]" },
  lg: { pill: "h-10 min-w-[96px] gap-2 px-2.5 text-[20px]", icon: "h-7 w-7" },
} as const;

export interface RankBadgeProps {
  rank: number;
  size?: keyof typeof SIZES;
  className?: string;
  /** Overrides the default "#N" content (e.g. animated number). */
  children?: ReactNode;
  /** Soft outer glow in the medal color; on by default for lg. */
  glow?: boolean;
}

/**
 * Place-in-top badge — saturated FF-style pill with the FFCL brand mark:
 * #1 gold, #2 silver, #3 bronze, #4–100 red, dark brand circle on the right.
 * Glossy top highlight + bottom shade give it the in-game badge depth.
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
  const withGlow = glow ?? size === "lg";

  const shadows = [
    "inset 0 1px 0 rgba(255,255,255,.5)",
    "inset 0 -2px 0 rgba(0,0,0,.3)",
    "0 1px 3px rgba(0,0,0,.6)",
  ];
  if (withGlow) shadows.push(`0 0 20px ${style.bg}66`);

  return (
    <span
      aria-label={`Место ${r}`}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center justify-self-center rounded-full",
        "font-display font-bold leading-none tabular-nums",
        s.pill,
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        boxShadow: shadows.join(", "),
      }}
    >
      {children ?? `#${r}`}
      {r === 1 ? (
        <Crown
          aria-hidden="true"
          className={cn("shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,.4)]", s.icon)}
        />
      ) : (
        <BrandGlyph className={cn("shrink-0 drop-shadow-[0_1px_1px_rgba(0,0,0,.4)]", s.icon)} />
      )}
    </span>
  );
}
