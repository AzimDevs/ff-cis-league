"use client";

import { LogoMark } from "@/components/shared/Logo";

export function PageLoading({
  fullScreen = true,
  label = "Загружаем платформу",
}: {
  fullScreen?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      aria-busy="true"
      className={
        fullScreen
          ? "page-loading-screen fixed inset-0 z-[100] flex items-center justify-center px-6"
          : "flex min-h-64 w-full items-center justify-center py-8"
      }
    >
      <div className="page-loading-panel">
        <LogoMark className="h-12 w-12 rounded-md" />
        <span aria-hidden="true" className="page-loading-divider" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-bold uppercase tracking-[0.14em]">
            FF CIS <span className="text-brand">LEAGUE</span>
          </p>
          <p className="mt-1.5 truncate text-xs text-muted-foreground">{label}</p>
        </div>
        <div className="page-loading-indicator" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}
