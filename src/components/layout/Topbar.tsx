"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Flame, Menu, Search, Swords, Trophy, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LogoMark } from "@/components/shared/Logo";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { useGuilds, useLeaderboard, useMe, useStats } from "@/hooks/use-data";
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

function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setSection = useUiStore((s) => s.setSection);
  const openPlayer = useUiStore((s) => s.openPlayer);
  const { data: lb } = useLeaderboard();
  const { data: gd } = useGuilds();

  const q = query.trim().toLowerCase();

  const players = useMemo(() => {
    if (q.length < 2) return [];
    return (lb?.players ?? [])
      .filter((p) => p.nickname.toLowerCase().includes(q))
      .slice(0, 6);
  }, [lb, q]);

  const guilds = useMemo(() => {
    if (q.length < 2) return [];
    return (gd?.guilds ?? [])
      .filter((g) => g.name.toLowerCase().includes(q))
      .slice(0, 4);
  }, [gd, q]);

  const hasResults = players.length > 0 || guilds.length > 0;

  // Close on outside click + "/" shortcut
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const goto = (section: "leaderboard" | "guilds") => {
    setOpen(false);
    setQuery("");
    setSection(section);
  };

  return (
    <div ref={wrapRef} className="relative hidden w-full max-w-md sm:block">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Поиск игроков и гильдий..."
        aria-label="Глобальный поиск игроков и гильдий"
        className="h-9 border-border bg-card pl-9 text-sm"
      />
      <kbd
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-accent px-1.5 py-0.5 font-sans text-[10px] font-semibold text-muted-foreground md:block"
      >
        /
      </kbd>

      {open && q.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-md border border-border bg-popover">
          {!hasResults ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">
              Ничего не найдено по запросу «{query.trim()}»
            </p>
          ) : (
            <>
              {players.length > 0 && (
                <div className="p-1.5">
                  <div className="section-title px-2.5 py-1.5 text-[10px]">Игроки</div>
                  {players.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => openPlayer(p.id)}
                      className="flex h-10 w-full items-center gap-2.5 rounded px-2.5 text-left transition-colors hover:bg-accent"
                    >
                      <PlayerAvatar
                        nickname={p.nickname}
                        size="sm"
                        playerId={p.id}
                        hasAvatar={p.hasAvatar}
                        className="h-7 w-7"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {p.nickname}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {p.elo} ЭЛО
                      </span>
                      {p.rank != null && <RankBadge rank={p.rank} size="sm" />}
                    </button>
                  ))}
                </div>
              )}
              {guilds.length > 0 && (
                <div className="border-t border-border p-1.5">
                  <div className="section-title px-2.5 py-1.5 text-[10px]">Гильдии</div>
                  {guilds.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => goto("guilds")}
                      className="flex h-10 w-full items-center gap-2.5 rounded px-2.5 text-left transition-colors hover:bg-accent"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {g.name}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                        <Users className="h-3 w-3" />
                        {g.membersCount}
                      </span>
                      <RankBadge rank={g.rank} size="sm" />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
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
        <LogoMark className="h-8 w-8 rounded-lg" />
      </div>

      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-brand focus:px-3 focus:py-2 focus:font-bold focus:text-black">
        Перейти к содержимому
      </a>

      <GlobalSearch />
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
