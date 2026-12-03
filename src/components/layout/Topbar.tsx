"use client";

import { Menu, Swords, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/shared/Logo";
import { useMe, useStats } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import { MatchFindDialog } from "@/components/shared/MatchFindDialog";

function formatSubsRu(n: number): string {
  if (n >= 1_000_000) {
    const v = n / 1_000_000;
    return `${v >= 10 ? Math.round(v) : (Math.round(v * 10) / 10).toLocaleString("ru-RU")} млн`;
  }
  if (n >= 1_000) {
    const v = n / 1_000;
    return `${v >= 10 ? Math.round(v) : (Math.round(v * 10) / 10).toLocaleString("ru-RU")} тыс.`;
  }
  return n.toLocaleString("ru-RU");
}

function OnlineIndicator() {
  const { data: stats } = useStats();
  if (!stats) return null;
  return (
    <div className="hidden items-center gap-3 xl:flex" aria-label="Онлайн платформы">
      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
        <span aria-hidden="true" className="pulse-online h-1.5 w-1.5 rounded-full bg-win" />
        {stats.players} игроков
      </span>
      <span
        className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground"
        title="Стримеров в эфире"
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            stats.liveNow > 0 ? "pulse-live bg-status-live" : "bg-muted-foreground/50"
          )}
        />
        {stats.liveNow} LIVE
      </span>
    </div>
  );
}

export function Topbar() {
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  const openAuth = useUiStore((s) => s.openAuth);
  const openFindMatch = useUiStore((s) => s.openFindMatch);
  const { data: user } = useMe();

  return (
    <header className="site-topbar sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border px-4 md:px-7 lg:px-7 xl:px-8">
      <Button
        variant="outline"
        size="icon"
        className="site-topbar__menu h-11 w-11 shrink-0 border-border bg-card lg:hidden"
        onClick={() => setSidebarOpen(true)}
        aria-label="Открыть меню"
      >
        <Menu />
      </Button>

      <div className="site-topbar__mobile-brand lg:hidden">
        <LogoMark variant="header" className="h-8 w-8 rounded-sm p-1" />
      </div>

      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:font-bold focus:text-black">
        Перейти к содержимому
      </a>

      <OnlineIndicator />

      <div className="ml-auto flex items-center gap-2">
        {user ? (
          <Button
            onClick={openFindMatch}
            aria-label="Как попасть в зарубы"
            className="h-10 bg-brand px-3 text-[12px] font-bold uppercase tracking-wider text-text-on-accent hover:bg-brand-strong sm:px-4"
          >
            <Swords className="mr-0 h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Как играть</span>
          </Button>
        ) : (
          <Button
            onClick={() => openAuth("register")}
            aria-label="Создать карточку"
            className="h-10 bg-brand px-3 text-[12px] font-bold uppercase tracking-wider text-text-on-accent hover:bg-brand-strong sm:px-4"
          >
            <Trophy className="mr-0 h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Создать карточку</span>
          </Button>
        )}
      </div>

      <MatchFindDialog />
    </header>
  );
}

export { formatSubsRu };
