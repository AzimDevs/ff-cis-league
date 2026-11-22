"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { getLevelProgress, levelAccent } from "@/lib/elo";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-[22px] w-[22px]",
  md: "h-7 w-7",
  lg: "h-11 w-11",
  xl: "h-14 w-14",
} as const;

export interface LevelBadgeImageProps {
  level: number;
  size?: keyof typeof SIZES;
  withProgress?: boolean;
  elo?: number;
  className?: string;
}

/**
 * Skill-level badge rendered from the authentic gauge artwork
 * (/levels/level-{1..10}.png). The number is part of the image itself.
 */
export function LevelBadgeImage({
  level,
  size = "sm",
  withProgress,
  elo,
  className,
}: LevelBadgeImageProps) {
  const lvl = Math.max(1, Math.min(10, Math.round(level)));
  const progress = elo !== undefined ? getLevelProgress(elo).progress : 0;

  return (
    <span
      className={cn("relative inline-flex shrink-0 flex-col items-center gap-1.5", className)}
      aria-label={`Уровень ${lvl}`}
    >
      <Image
        src={`/levels/level-${lvl}.png`}
        alt={`Уровень ${lvl}`}
        title={`Уровень ${lvl}`}
        width={114}
        height={114}
        unoptimized
        draggable={false}
        className={cn("select-none", SIZES[size])}
      />
      {withProgress && (
        <span className="h-1 w-full overflow-hidden rounded-sm bg-border">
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
