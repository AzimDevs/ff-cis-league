"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, motion } from "framer-motion";

export interface AnimatedNumberProps {
  value: number;
  className?: string;
  duration?: number;
  format?: (n: number) => string;
}

/**
 * Smooth count-up number (used for ELO and stats).
 */
export function AnimatedNumber({ value, className, duration = 0.8, format }: AnimatedNumberProps) {
  const mv = useMotionValue(value);
  const [display, setDisplay] = useState(value);
  const first = useRef(true);

  useEffect(() => {
    const unsub = mv.on("change", (v) => setDisplay(v));
    return unsub;
  }, [mv]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration, ease: "easeOut" });
    return () => controls.stop();
  }, [value, mv, duration]);

  const formatted = format ? format(display) : Math.round(display).toString();

  return <motion.span className={className}>{formatted}</motion.span>;
}

export function formatSubscribers(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10}M`;
  }
  if (n >= 1_000) {
    const v = n / 1_000;
    return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10}K`;
  }
  return n.toString();
}
