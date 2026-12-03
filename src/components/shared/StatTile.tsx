"use client";

import { cn } from "@/lib/utils";

export interface StatTileProps {
  label: string;
  value: React.ReactNode;
  accent?: "brand" | "green" | "red" | "gold" | null;
  className?: string;
  valueClassName?: string;
}

const ACCENTS: Record<string, string> = {
  brand: "text-brand",
  green: "text-win",
  red: "text-loss",
  gold: "text-status-warn",
};

/**
 * Compact stat tile used across player and guild cards.
 */
export function StatTile({ label, value, accent, className, valueClassName }: StatTileProps) {
  return (
    <div
      className={cn(
        "stat-tile rounded-lg border border-border bg-accent/50 px-3 py-2 transition-colors hover:border-border-strong hover:bg-accent",
        className
      )}
    >
      <div className="text-[10px] font-bold uppercase tracking-[0.05em] text-muted-foreground">
        {label}
      </div>
      <div
        className={cn(
          "mt-1 font-display text-lg font-semibold leading-none tabular-nums",
          accent ? ACCENTS[accent] : "text-foreground",
          valueClassName
        )}
      >
        {value}
      </div>
    </div>
  );
}
