"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Flame, Search, Trophy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/EmptyState";
import { LevelChip } from "@/components/shared/LevelChip";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { useLeaderboard, useMe } from "@/hooks/use-data";
import type { LeaderboardPlayer } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

/**
 * Топ-100: строгая таблица рейтинга.
 * Строки 44px, табличные цифры, яркий бейдж места в колонке топа.
 */
export function LeaderboardSection() {
  const { data, isLoading, isError } = useLeaderboard();
  const { data: me } = useMe();
  const [query, setQuery] = useState("");
  const openPlayer = useUiStore((s) => s.openPlayer);

  const players = useMemo(() => {
    const all = data?.players ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((p) => p.nickname.toLowerCase().includes(q));
  }, [data, query]);

  return (
    <div className="space-y-3">
      <SectionHeader
        title="Топ-100 игроков"
        badge="Рейтинг ЭЛО"
        subtitle="Место в топе рассчитывается по ЭЛО: победы поднимают рейтинг, поражения снижают. Игроки вне топ-100 не отображаются — но всегда могут подняться."
      />

      <div className="relative max-w-md">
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
          className="h-9 border-border bg-card pl-9 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-md border border-border bg-card">
        {/* Column header */}
        <div className="grid h-9 grid-cols-[56px_32px_minmax(0,1fr)_56px] items-center gap-2 border-b border-border bg-accent px-4 sm:grid-cols-[56px_32px_minmax(0,1fr)_52px_52px_52px] lg:grid-cols-[56px_32px_minmax(0,1fr)_52px_52px_56px_56px_64px]">
          <span className="th-label text-center">#</span>
          <span className="th-label text-center">УР</span>
          <span className="th-label">Игрок</span>
          <span className="th-label hidden text-right sm:block">Победы</span>
          <span className="th-label hidden text-right sm:block">Пораж.</span>
          <span className="th-label hidden text-right lg:block">ВР%</span>
          <span className="th-label hidden text-right lg:block">Стрик</span>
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
            icon={query.trim() ? Search : Trophy}
            title={query.trim() ? "Никого не найдено" : "Рейтинг пуст"}
            description={
              query.trim()
                ? `Игрок «${query.trim()}» не найден в топ-100. Проверь ник или попробуй иначе.`
                : "Стань первым: зарегистрируйся и начни побеждать."
            }
            className="border-0"
          />
        ) : (
          <div>
            {players.map((p) => {
              const isMe = me?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => openPlayer(p.id)}
                  aria-label={`Открыть профиль игрока ${p.nickname}, ${p.elo} ЭЛО`}
                  title={`Открыть профиль ${p.nickname}`}
                  className={cn(
                    "row-hover grid h-11 w-full grid-cols-[56px_32px_minmax(0,1fr)_56px] items-center gap-2 border-b border-border px-4 text-left last:border-b-0 sm:grid-cols-[56px_32px_minmax(0,1fr)_52px_52px_52px] lg:grid-cols-[56px_32px_minmax(0,1fr)_52px_52px_56px_56px_64px]",
                    isMe && "bg-brand/[0.08]"
                  )}
                >
                  <RankBadge rank={p.rank} size="sm" />

                  <LevelChip level={p.level} size="sm" className="justify-self-center" />

                  <span className="flex min-w-0 items-center gap-2.5">
                    <PlayerAvatar
                      nickname={p.nickname}
                      size="sm"
                      playerId={p.id}
                      hasAvatar={p.hasAvatar}
                      className="h-7 w-7"
                    />
                    <span className="min-w-0 truncate font-display text-[13px] font-semibold">
                      {p.nickname}
                    </span>
                    {isMe && (
                      <span className="shrink-0 rounded bg-brand px-1.5 py-0.5 text-[9px] font-bold uppercase text-black">
                        Это ты
                      </span>
                    )}
                    {p.role !== "PLAYER" && (
                      <RoleBadge role={p.role} className="hidden shrink-0 md:inline-flex" />
                    )}
                  </span>

                  <span className="hidden text-right text-[13px] font-semibold text-win tabular-nums sm:block">
                    {p.wins}
                  </span>
                  <span className="hidden text-right text-[13px] font-semibold text-loss tabular-nums sm:block">
                    {p.losses}
                  </span>
                  <span className="hidden text-right text-[13px] font-semibold tabular-nums lg:block">
                    {p.winrate === null ? "—" : `${p.winrate}%`}
                  </span>
                  <span className="hidden items-center justify-end gap-1 text-[13px] font-semibold tabular-nums lg:flex">
                    {p.winStreak > 0 ? (
                      <>
                        <Flame className="h-3.5 w-3.5 text-white" />
                        {p.winStreak}
                      </>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </span>
                  <span className="text-right font-display text-sm font-bold text-brand tabular-nums">
                    {p.elo}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
