"use client";

import type { ReactNode } from "react";
import { rankBadgeStyle } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-[22px] min-w-[40px] px-2 text-[12px]",
  md: "h-7 min-w-[46px] px-2.5 text-[14px]",
  lg: "h-10 min-w-[64px] px-3.5 text-[20px]",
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
 * Place-in-top badge — saturated FF-style pill:
 * #1 gold, #2 silver, #3 bronze, #4–100 red.
 * Glossy top highlight + bottom shade give it the in-game badge depth.
 */
export function RankBadge({
  rank,
  size = "sm",
  className,
  children,
  glow,
}: RankBadgeProps) {
  const r = Math.max(1, Math.round(rank));
  const style = rankBadgeStyle(r);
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
        SIZES[size],
        className
      )}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        boxShadow: shadows.join(", "),
      }}
    >
      {children ?? `#${r}`}
    </span>
  );
}
