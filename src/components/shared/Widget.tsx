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
  /** Accent colour key for the top-edge highlight */
  accent?: "default" | "live" | "gold" | "brand";
}

export function Widget({
  title,
  action,
  children,
  className,
  bodyClassName,
  ariaLabel,
  accent = "default",
}: WidgetProps) {
  const accentBar: Record<string, string> = {
    default: "bg-border-strong",
    live: "bg-status-live",
    gold: "bg-status-warn",
    brand: "bg-brand",
  };

  return (
    <section
      aria-label={ariaLabel ?? title}
      className={cn(
        "widget-panel flex flex-col overflow-hidden rounded-lg border border-border bg-card",
        className,
      )}
    >
      {/* top accent edge */}
      <span
        aria-hidden="true"
        className={cn("widget-panel__edge", accentBar[accent])}
      />
      <header className="widget-panel__header flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-2">
        <h2 className="section-title">{title}</h2>
        {action}
      </header>
      <div className={cn("flex-1", bodyClassName)}>{children}</div>
    </section>
  );
}
