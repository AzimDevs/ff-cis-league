"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { useGuilds, useLeaderboard } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

export function GlobalSearch() {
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

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      const input = inputRef.current;
      if (
        e.key === "/" &&
        input?.getClientRects().length &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        input.focus();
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

  const goto = () => {
    setOpen(false);
    setQuery("");
    setSection("guilds");
  };

  return (
    <div ref={wrapRef} className="relative w-full">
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
        placeholder="Поиск"
        aria-label="Глобальный поиск игроков и гильдий"
        className="h-9 border-border bg-background pl-9 text-sm"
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
                      type="button"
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
                      type="button"
                      onClick={goto}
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
