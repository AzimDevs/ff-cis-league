"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Search, Trophy } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/EmptyState";
import { CountryFlag } from "@/components/shared/CountryFlag";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { LevelChip } from "@/components/shared/LevelChip";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { COUNTRIES } from "@/lib/countries";
import { useLeaderboard, useMe } from "@/hooks/use-data";
import type { LeaderboardPlayer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

/**
 * Топ-100 в стиле рейтингов FACEIT:
 * Ранг | Игрок (аватар + ник + верификация) | Страна | Уровень навыка | ЭЛО.
 * Сверху — поиск и фильтр «Все страны». Строки 56px, hairline-разделители.
 */
export function LeaderboardSection() {
  const { data, isLoading, isError } = useLeaderboard();
  const { data: me } = useMe();
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const openPlayer = useUiStore((s) => s.openPlayer);

  const players = useMemo(() => {
    const all = data?.players ?? [];
    const q = query.trim().toLowerCase();
    return all.filter((p) => {
      if (country !== "all" && (p.country ?? "none") !== country) return false;
      if (!q) return true;
      return p.nickname.toLowerCase().includes(q);
    });
  }, [data, query, country]);

  const hasCountryFilter = country !== "all";

  return (
    <div className="leaderboard-section space-y-3">
      <SectionHeader title="Топ-100 игроков" badge="Рейтинг ЭЛО" />

      {/* Панель фильтров: поиск + страны, как на странице рейтингов FACEIT */}
      <div className="flex flex-wrap items-center justify-end gap-2 sm:justify-between">
        <div className="relative order-2 w-full sm:order-1 sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти игрока по нику..."
            aria-label="Поиск игрока по нику"
            className="h-9 border-border bg-background pl-9 text-sm"
          />
        </div>
        <div className="order-1 w-44 sm:order-2">
          <Select value={country} onValueChange={setCountry}>
            <SelectTrigger aria-label="Фильтр по странам" className="h-9 w-full bg-background text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все страны</SelectItem>
              {COUNTRIES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  <span className="flex items-center gap-2">
                    <CountryFlag code={c.code} />
                    <span>{c.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-background">
        {/* Column header — FACEIT: Ранг | Игрок | Страна | Уровень навыка | ЭЛО */}
        <div className="grid h-9 grid-cols-[40px_minmax(0,1fr)_48px] items-center gap-2 border-b border-border bg-background px-4 sm:grid-cols-[48px_minmax(0,1fr)_80px_110px_56px]">
          <span className="th-label">Ранг</span>
          <span className="th-label">Игрок</span>
          <span className="th-label hidden text-center sm:block">Страна</span>
          <span className="th-label hidden sm:block">Уровень</span>
          <span className="th-label text-right">ЭЛО</span>
        </div>

        {isLoading ? (
          <div role="status" aria-live="polite">
            {Array.from({ length: 8 }).map((_, i) => (
              <RowSkeleton key={i} />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon={AlertTriangle} title="Не удалось загрузить рейтинг" className="border-0" />
        ) : players.length === 0 ? (
          <EmptyState
            icon={query.trim() || hasCountryFilter ? Search : Trophy}
            title={query.trim() ? "Никого не найдено" : hasCountryFilter ? "В этой стране пока никого" : "Рейтинг пуст"}
            description={
              query.trim()
                ? `Игрок «${query.trim()}» не найден в топ-100. Проверь ник или попробуй иначе.`
                : hasCountryFilter
                  ? "Смени фильтр страны или сбрось его, чтобы увидеть весь топ."
                  : "В рейтинг попадают игроки с 100 ЭЛО и выше. Начни играть и поднимайся в топ."
            }
            className="border-0"
          />
        ) : (
          <div>
            {players.map((p) => (
              <LeaderboardRow
                key={p.id}
                player={p}
                isMe={me?.id === p.id}
                onOpen={() => openPlayer(p.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LeaderboardRow({
  player: p,
  isMe,
  onOpen,
}: {
  player: LeaderboardPlayer;
  isMe: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Открыть профиль игрока ${p.nickname}, ${p.elo} ЭЛО`}
      title={`Открыть профиль ${p.nickname}`}
      className={cn(
        "row-hover grid h-14 w-full grid-cols-[40px_minmax(0,1fr)_48px] items-center gap-2 border-b border-border px-4 text-left last:border-b-0 sm:grid-cols-[48px_minmax(0,1fr)_80px_110px_56px]",
        isMe && "bg-brand/[0.08]"
      )}
    >
      <RankBadge rank={p.rank} size="sm" />

      {/* Игрок: аватар + ник + значок верификации (оригинал, не фейк) */}
      <span className="flex min-w-0 items-center gap-3">
        <PlayerAvatar
          nickname={p.nickname}
          size="sm"
          playerId={p.id}
          hasAvatar={p.hasAvatar}
          className="h-9 w-9"
        />
        <span className="min-w-0 truncate font-display text-[13px] font-semibold">
          {p.nickname}
        </span>
        {p.verified && <VerifiedBadge />}
        {p.role !== "PLAYER" && <RoleBadge role={p.role} className="shrink-0" />}
        {isMe && (
          <span className="shrink-0 rounded bg-brand px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
            Это ты
          </span>
        )}
      </span>

      <span className="hidden justify-center sm:flex">
        <CountryFlag code={p.country} />
      </span>

      <span className="hidden sm:block">
        <LevelChip level={p.level} size="sm" />
      </span>

      <span className="text-right font-display text-sm font-bold text-brand tabular-nums">
        {p.elo}
      </span>
    </button>
  );
}
