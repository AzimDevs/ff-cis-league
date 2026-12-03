"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  className?: string;
}

export function SectionHeader({ title, subtitle, badge, className }: SectionHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("section-header", className)}
    >
      <div className="section-header__topline">
        <span className="section-header__eyebrow">FF CIS LEAGUE <span> / </span> ARENA</span>
        {badge && <span className="section-header__badge">{badge}</span>}
      </div>
      <div className="section-header__title-row">
        <h1 className="section-header__title">{title}</h1>
      </div>
      {subtitle && (
        <p className="section-header__subtitle">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}
