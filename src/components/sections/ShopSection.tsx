"use client";

import { Crown, Image as ImageIcon, Lock, Palette, ScanFace, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { cn } from "@/lib/utils";

/**
 * Profile shop — effects, banners and headers for the personal card.
 * Feature is previewed as "coming soon": nothing is buyable yet.
 */

type ShopItem = {
  icon: typeof Sparkles;
  title: string;
  description: string;
  tone: "brand" | "live" | "warn" | "danger";
};

const ITEMS: ShopItem[] = [
  {
    icon: Sparkles,
    title: "Эффекты карточки",
    description: "Свечение, пульсация и анимированные акценты на твоей карточке игрока.",
    tone: "brand",
  },
  {
    icon: ImageIcon,
    title: "Баннеры профиля",
    description: "Уникальные баннеры во всю ширину карточки — от строгих до эпичных.",
    tone: "live",
  },
  {
    icon: Crown,
    title: "Шапки профиля",
    description: "Фирменные шапки с эмблемой лиги и индивидуальным оформлением.",
    tone: "warn",
  },
  {
    icon: ScanFace,
    title: "Рамки аватара",
    description: "Рамки вокруг аватарки: металл, огонь, лёд и другие стили лиги.",
    tone: "danger",
  },
  {
    icon: Wand2,
    title: "Анимация ника",
    description: "Переливающийся и мерцающий ник — заметно в топе и в истории заруб.",
    tone: "brand",
  },
  {
    icon: Palette,
    title: "Цветовые темы",
    description: "Личная палитра карточки: акценты, цифры и графики ЭЛО в твоём стиле.",
    tone: "live",
  },
];

const ITEM_TONES: Record<ShopItem["tone"], string> = {
  brand: "bg-brand/10 text-brand",
  live: "bg-status-live/10 text-status-live",
  warn: "bg-status-warn/10 text-status-warn",
  danger: "bg-status-danger/10 text-status-danger",
};

export function ShopSection() {
  return (
    <div className="space-y-3">
      <SectionHeader
        title="Магазин профиля"
        badge="Скоро"
      />

      <div
        role="status"
        className="flex items-center gap-3 rounded-md border border-brand/40 bg-brand/5 px-4 py-3"
      >
        <Sparkles aria-hidden="true" className="h-5 w-5 shrink-0 text-brand" />
        <p className="text-sm font-semibold text-brand">
          Скоро будет доступно — магазин откроется вместе с сезонным обновлением лиги
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.title}
              className="relative overflow-hidden rounded-md border border-border bg-card"
            >
              <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded border border-status-warn/50 bg-surface-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-status-warn">
                <Lock aria-hidden="true" className="h-3 w-3" />
                Скоро
              </span>
              <div
                aria-hidden="true"
                className={cn(
                  "relative flex h-24 items-center justify-center bg-surface-1",
                  ITEM_TONES[item.tone],
                )}
              >
                <Icon className="h-8 w-8" />
              </div>
              <div className="p-4">
                <h3 className="font-display text-sm font-bold uppercase tracking-wide">
                  {item.title}
                </h3>
                <p className="mt-1.5 min-h-[40px] text-[12px] leading-snug text-muted-foreground">
                  {item.description}
                </p>
                <Button variant="outline" size="sm" disabled className="mt-3 h-8 w-full text-[11px] uppercase tracking-wider">
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  Выбрать
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
