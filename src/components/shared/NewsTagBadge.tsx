"use client";

import { CalendarClock, Eye, Flame, Newspaper, Skull, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { NEWS_TAGS, type NewsTag } from "@/lib/types";
import { cn } from "@/lib/utils";

export const NEWS_TAG_META: Record<
  NewsTag,
  { label: string; icon: LucideIcon; className: string }
> = {
  STREAK: {
    label: "Без поражений",
    icon: Flame,
    className: "border-[#FFDD00]/40 bg-[#FFDD00]/10 text-[#FFDD00]",
  },
  UPSET: {
    label: "Сенсация",
    icon: Skull,
    className: "border-loss/40 bg-loss/10 text-loss",
  },
  TOURNAMENT: {
    label: "Турнир",
    icon: Trophy,
    className: "border-win/40 bg-win/10 text-win",
  },
  NEWS: {
    label: "Новость",
    icon: Newspaper,
    className: "border-brand/40 bg-brand/10 text-brand",
  },
  LEAK: {
    label: "Сливы",
    icon: Eye,
    className: "border-[#FF8A3D]/40 bg-[#FF8A3D]/10 text-[#FF8A3D]",
  },
};

const NEWS_TAG_LABELS: Record<NewsTag, string> = {
  NEWS: "Новость",
  STREAK: "Без поражений (серия)",
  UPSET: "Сенсация / минус",
  TOURNAMENT: "Турнир",
  LEAK: "Сливы",
};

export const NEWS_TAG_OPTIONS: { value: NewsTag; label: string }[] =
  NEWS_TAGS.map((value) => ({ value, label: NEWS_TAG_LABELS[value] }));

export function NewsTagBadge({
  tag,
  className,
}: {
  tag: NewsTag;
  className?: string;
}) {
  const meta = NEWS_TAG_META[tag] ?? NEWS_TAG_META.NEWS;
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest",
        meta.className,
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} дн назад`;
  return new Date(iso).toLocaleDateString("ru-RU");
}

export function TimeAgo({ iso, className }: { iso: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] text-muted-foreground", className)}>
      <CalendarClock className="h-3 w-3" aria-hidden="true" />
      {formatRelativeTime(iso)}
    </span>
  );
}
