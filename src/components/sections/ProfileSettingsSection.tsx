"use client";

import { Check, Image as ImageIcon, LayoutPanelTop, Lock, ScanFace, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { cn } from "@/lib/utils";

/**
 * Profile customization — pick effects / banner / header for your card.
 * Preview state only: options are shown, selection is locked ("coming soon").
 */

type CustomizeItem = {
  icon: typeof Sparkles;
  title: string;
  description: string;
  swatches: string[];
};

const GROUPS: CustomizeItem[] = [
  {
    icon: Sparkles,
    title: "Эффекты",
    description: "Анимированные акценты и свечение элементов твоей карточки.",
    swatches: ["#FFDD00", "#00E5CF", "#FF2E3E", "#22DD55", "#FFFFFF"],
  },
  {
    icon: ImageIcon,
    title: "Баннеры",
    description: "Фоновая лента сверху карточки — выбери арт под свой стиль.",
    swatches: ["#1F2937", "#3B0D0D", "#0D2B2B", "#2B1F0D", "#111114"],
  },
  {
    icon: LayoutPanelTop,
    title: "Шапки",
    description: "Оформление шапки профиля: эмблема FFCL, узоры и градиенты.",
    swatches: ["#0A0A0A", "#14181D", "#1C1206", "#0F1C12", "#1A0F14"],
  },
  {
    icon: ScanFace,
    title: "Рамка аватара",
    description: "Обводка вокруг аватарки: бронза, серебро, золото, огонь.",
    swatches: ["#FF8A1E", "#F4F6F9", "#FFD400", "#FF2735", "#00E5CF"],
  },
];

export function ProfileSettingsSection() {
  return (
    <div className="space-y-3">
      <SectionHeader
        title="Настройка профиля"
        badge="Скоро"
        subtitle="Выбирай эффекты, баннеры и шапки для своей карточки игрока. Выбор появится после запуска магазина профиля."
      />

      <div
        role="status"
        className="flex items-center gap-3 rounded-md border border-[#FFDD00]/40 bg-[#FFDD00]/5 px-4 py-3"
      >
        <Lock aria-hidden="true" className="h-5 w-5 shrink-0 text-[#FFDD00]" />
        <p className="text-sm font-semibold text-[#FFDD00]">
          Скоро будет доступно — настройка внешнего вида уже в разработке
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {GROUPS.map((group) => {
          const Icon = group.icon;
          return (
            <article
              key={group.title}
              className="relative rounded-md border border-border bg-card p-4"
            >
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded border border-[#FFDD00]/50 bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFDD00]">
                <Lock aria-hidden="true" className="h-3 w-3" />
                Скоро
              </span>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-accent">
                  <Icon aria-hidden="true" className="h-4.5 w-4.5 text-white" />
                </span>
                <h3 className="font-display text-sm font-bold uppercase tracking-wide">
                  {group.title}
                </h3>
              </div>
              <p className="mt-2 text-[12px] leading-snug text-muted-foreground">
                {group.description}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2" aria-hidden="true">
                {group.swatches.map((c) => (
                  <span
                    key={c}
                    className={cn(
                      "relative h-9 w-9 rounded-md border-2 border-transparent",
                      "opacity-60"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <div className="mt-3 flex items-center gap-2">
                <Button variant="outline" size="sm" disabled className="h-8 text-[11px] uppercase tracking-wider">
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  Выбрать
                </Button>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  Все варианты будут бесплатны для топ-100
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
