"use client";

import { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Crown, User } from "lucide-react";

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  if (role === "ADMIN") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded border border-status-warn/40 bg-status-warn/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-status-warn",
          className
        )}
      >
        <Crown className="h-3 w-3" />
        Админ
      </span>
    );
  }
  if (role === "STREAMER") {
    return (
      <span
        className={cn(
          "role-badge-streamer inline-flex items-center gap-1 rounded border border-youtube/45 bg-surface-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white",
          className
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 18"
          className="h-3 w-4 shrink-0"
        >
          <rect x="1" y="1" width="22" height="16" rx="4" fill="var(--brand-youtube)" />
          <path d="M10 5.5v7l6-3.5-6-3.5Z" fill="white" />
        </svg>
        Стример
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground",
        className
      )}
    >
      <User className="h-3 w-3" />
      Игрок
    </span>
  );
}
