"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  className?: string;
}

/**
 * Compact system-panel header: uppercase 12-14px / 700 / 0.05em tracking.
 */
export function SectionHeader({ title, subtitle, badge, className }: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("mb-3 flex flex-wrap items-center gap-x-3 gap-y-1.5", className)}
    >
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="h-3 w-[3px] shrink-0 bg-brand" />
        <h1 className="section-title text-[14px] text-foreground">{title}</h1>
      </div>
      {badge && (
        <span className="rounded border border-brand/40 bg-brand/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em] text-brand">
          {badge}
        </span>
      )}
      {subtitle && (
        <p className="w-full text-xs leading-relaxed text-muted-foreground md:w-auto md:flex-1">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
