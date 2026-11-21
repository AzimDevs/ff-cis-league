"use client";

import { rankBadgeStyle } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-[22px] min-w-[38px] px-2 text-[12px]",
  md: "h-7 min-w-[44px] px-2.5 text-[14px]",
} as const;

export interface RankBadgeProps {
  rank: number;
  size?: keyof typeof SIZES;
  className?: string;
}

/**
 * Place-in-top badge: circular saturated pill —
 * #1 gold-yellow, #2 white, #3 orange, #4+ bloody red,
 * neutral dark pill beyond the top-10.
 */
export function RankBadge({ rank, size = "sm", className }: RankBadgeProps) {
  const r = Math.max(1, Math.round(rank));
  const style = rankBadgeStyle(r);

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
      }}
    >
      #{r}
    </span>
  );
}
