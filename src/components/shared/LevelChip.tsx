"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { getLevelProgress, levelAccent } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: 24,
  md: 32,
  lg: 56,
  xl: 72,
} as const;

const PROGRESS_H = {
  sm: "h-1 w-6",
  md: "h-1 w-8",
  lg: "h-1.5 w-11",
  xl: "h-2 w-14",
} as const;

export interface LevelChipProps {
  level: number;
  size?: keyof typeof SIZES;
  withProgress?: boolean;
  elo?: number;
  className?: string;
}

/**
 * Graphic skill-level badge (1-10): circular ring PNG from the
 * Free Fire level set — ring arc and number are colored by tier
 * (gray / green / yellow / orange / red). Restored original badge.
 */
export function LevelChip({
  level,
  size = "sm",
  withProgress,
  elo,
  className,
}: LevelChipProps) {
  const lvl = Math.max(1, Math.min(10, Math.round(level)));
  const px = SIZES[size];
  const progress = elo !== undefined ? getLevelProgress(elo).progress : 0;

  return (
    <span
      aria-label={`Уровень ${lvl}`}
      title={`Уровень ${lvl}`}
      className={cn(
        "relative inline-flex shrink-0 select-none flex-col items-center gap-1",
        className
      )}
    >
      <Image
        src={`/levels/level-${lvl}.png`}
        alt={`Уровень ${lvl}`}
        width={px}
        height={px}
        unoptimized
        priority={false}
        className="object-contain"
        style={{ width: px, height: px }}
        draggable={false}
      />
      {withProgress && (
        <span
          className={cn("overflow-hidden rounded-sm bg-border", PROGRESS_H[size])}
        >
          <motion.span
            className="block h-full"
            style={{ backgroundColor: levelAccent(lvl) }}
            initial={{ width: 0 }}
            animate={{ width: `${Math.round(progress * 100)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </span>
      )}
    </span>
  );
}
