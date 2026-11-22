"use client";

import { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Shield, Crown, User } from "lucide-react";

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  if (role === "ADMIN") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded border border-[#FFDD00]/40 bg-[#FFDD00]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFDD00]",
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
          "role-badge-streamer inline-flex items-center gap-1 rounded border border-[#C988F5]/50 bg-[#C988F5]/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D8A7FF]",
          className
        )}
      >
        <Shield className="h-3 w-3" />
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
