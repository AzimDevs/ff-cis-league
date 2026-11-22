"use client";

import { cn } from "@/lib/utils";

export interface WidgetProps {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Accessible label override (defaults to title) */
  ariaLabel?: string;
}

/**
 * Flat data widget: bordered card with a system-panel header.
 * Used across the dashboard bento grid.
 */
export function Widget({
  title,
  action,
  children,
  className,
  bodyClassName,
  ariaLabel,
}: WidgetProps) {
  return (
    <section
      aria-label={ariaLabel ?? title}
      className={cn("flex flex-col overflow-hidden rounded-md border border-border bg-card", className)}
    >
      <header className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-1.5">
        <h2 className="section-title">{title}</h2>
        {action}
      </header>
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}
