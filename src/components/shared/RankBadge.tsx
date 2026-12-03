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
 * Place-in-top badge — minimalist flat pill with the FFCL brand mark:
 * #1 gold, #2 silver, #3 bronze, #4–100 neutral, tinted digits on a dark fill.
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

  const shadows = withGlow ? [`0 0 16px ${style.bg}44`] : [];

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
        border: "1px solid rgba(255,255,255,.1)",
        boxShadow: shadows.join(", ") || undefined,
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
