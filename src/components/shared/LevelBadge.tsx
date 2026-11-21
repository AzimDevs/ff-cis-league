"use client";

import { motion } from "framer-motion";
import { levelBadgeStyle, getLevelProgress } from "@/lib/elo";
import { LevelIcon } from "@/components/shared/LevelIcon";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { pill: "h-[22px] gap-1 pl-2 pr-1.5 text-[11px]", icon: "h-3.5 w-3.5" },
  md: { pill: "h-7 gap-1 pl-2.5 pr-2 text-[13px]", icon: "h-[18px] w-[18px]" },
  lg: { pill: "h-9 gap-1.5 pl-3 pr-2.5 text-base", icon: "h-6 w-6" },
  xl: { pill: "h-12 gap-2 pl-4 pr-3 text-2xl", icon: "h-8 w-8" },
} as const;

export interface LevelBadgeProps {
  level: number;
  size?: keyof typeof SIZES;
  withProgress?: boolean;
  elo?: number;
  className?: string;
}

/**
 * Pill-shaped skill-level badge (1-10): "#N" + gauge icon,
 * classic palette: gold / white / orange / red.
 */
export function LevelBadge({ level, size = "md", withProgress, elo, className }: LevelBadgeProps) {
  const style = levelBadgeStyle(level);
  const s = SIZES[size];
  const progress = elo !== undefined ? getLevelProgress(elo).progress : 0;

  return (
    <div className={cn("relative inline-flex shrink-0 flex-col items-center gap-1.5", className)}>
      <div
        aria-label={`Уровень ${level}`}
        className={cn(
          "inline-flex select-none items-center rounded-full",
          s.pill
        )}
        style={{ backgroundColor: style.bg }}
      >
        <span
          className="font-display font-bold leading-none tabular-nums"
          style={{ color: style.text }}
        >
          #{level}
        </span>
        <LevelIcon className={cn("shrink-0", s.icon)} />
      </div>
      {withProgress && (
        <div className="h-1 w-full overflow-hidden rounded-sm bg-border">
          <motion.div
            className="h-full"
            style={{ backgroundColor: style.bg }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(progress * 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      )}
    </div>
  );
}
