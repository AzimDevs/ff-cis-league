"use client";

import { motion } from "framer-motion";
import { ArrowLeft, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EloChart } from "@/components/shared/EloChart";
import { EmptyState } from "@/components/shared/EmptyState";
import { LevelChip } from "@/components/shared/LevelChip";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { PlatformChip } from "@/components/shared/PlatformChip";
import { CountryFlag } from "@/components/shared/CountryFlag";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { ProfileBanner } from "@/components/shared/ProfileBanner";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { StatTile } from "@/components/shared/StatTile";
import { StreamerAccountPanel } from "@/components/shared/StreamerAccountPanel";
import { TimeAgo } from "@/components/shared/NewsTagBadge";
import { usePlayerProfile } from "@/hooks/use-data";
import { getLevelProgress } from "@/lib/elo";
import type { PublicAdminUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

/**
 * Public player card: anyone's profile with stats, ELO curve and
 * recent matches. Opened by clicking a player anywhere on the platform.
 */
export function PlayerProfileView({
  id,
  onBack,
}: {
  id: string;
  onBack: () => void;
}) {
  const { data, isLoading, isError, error } = usePlayerProfile(id);
  const openPlayer = useUiStore((s) => s.openPlayer);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          onClick={onBack}
          aria-label="Назад к моей карточке"
          className="h-8 w-8 shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="section-title text-[14px] text-foreground">
          Профиль игрока
        </h1>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="space-y-3">
            <div className="h-40 animate-pulse rounded-md border border-border bg-card" />
            <div className="h-56 animate-pulse rounded-md border border-border bg-card" />
          </div>
          <div className="h-72 animate-pulse self-start rounded-md border border-border bg-card" />
        </div>
      ) : isError || !data ? (
        <EmptyState
          icon={ArrowLeft}
          title="Игрок не найден"
          description={
            error instanceof Error ? error.message : "Возможно, карточка была удалена."
          }
          className="max-w-2xl"
          action={
            <Button variant="outline" onClick={onBack}>
              Вернуться
            </Button>
          }
        />
      ) : (
        data.player.role === "ADMIN" ? (
          <AdminProfileBody player={data.player} />
        ) : (
          <PlayerProfileBody playerId={id} onOpenPlayer={openPlayer} />
        )
      )}
    </div>
  );
}

function AdminProfileBody({ player }: { player: PublicAdminUser }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="max-w-2xl overflow-hidden rounded-md border-x border-b border-border bg-card"
    >
      <div className={cn("relative", !player.bannerUrl && "flex items-center p-4 md:p-5")}>
        {player.bannerUrl && <ProfileBanner src={player.bannerUrl} asBackground />}
        <div
          className={cn(
            "z-30 flex min-w-0 items-center gap-4",
            player.bannerUrl
              ? "absolute inset-x-4 bottom-9 items-end md:inset-x-5 md:bottom-10"
              : "relative w-full",
          )}
        >
          <div className={cn("relative shrink-0", player.bannerUrl && "rounded-full border-4 border-card bg-card")}>
            <PlayerAvatar
              nickname={player.nickname}
              size="xl"
              playerId={player.id}
              hasAvatar={player.hasAvatar}
              version={player.avatarVersion}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-1.5 truncate font-display text-xl font-bold uppercase leading-tight md:text-2xl">
              {player.nickname}
              {player.verified && <VerifiedBadge size="md" />}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <RoleBadge role={player.role} />
              <CountryFlag code={player.country} withName />
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function PlayerProfileBody({
  playerId,
  onOpenPlayer,
}: {
  playerId: string;
  onOpenPlayer: (id: string) => void;
}) {
  // usePlayerProfile was already fetched above; reuse the cache.
  const { data } = usePlayerProfile(playerId);
  if (!data || data.player.role === "ADMIN") return null;

  const { player, matches, eloHistory } = data;
  const lp = getLevelProgress(player.elo);
  const totalMatches = player.wins + player.losses;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
    >
      {/* Левая колонка: карточка игрока */}
      <div className="space-y-3">
        <article className="overflow-hidden rounded-md border-x border-b border-border bg-background">
          <div className={cn("relative", !player.bannerUrl && "flex items-center p-4 md:p-5")}>
            {player.bannerUrl && (
              <ProfileBanner src={player.bannerUrl} asBackground />
            )}
            {/* Header */}
            <div
              className={cn(
                "z-30 flex min-w-0 items-center gap-4",
                player.bannerUrl
                  ? "absolute inset-x-4 bottom-9 items-end md:inset-x-5 md:bottom-10"
                  : "relative w-full",
              )}
            >
              <div
                className={cn(
                  "relative shrink-0",
                  player.bannerUrl && "rounded-full border-4 border-card bg-card",
                )}
              >
                <PlayerAvatar
                  nickname={player.nickname}
                  size="xl"
                  playerId={player.id}
                  hasAvatar={player.hasAvatar}
                  version={player.avatarVersion}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="flex items-center gap-1.5 truncate font-display text-xl font-bold uppercase leading-tight md:text-2xl">
                  {player.nickname}
                  {player.verified && <VerifiedBadge size="md" />}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <RoleBadge role={player.role} />
                  <PlatformChip platform={player.platform} />
                  <CountryFlag code={player.country} withName />
                  {player.guild ? (
                    <span className="inline-flex items-center gap-1 rounded border border-border bg-accent px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <Swords className="h-3 w-3" />
                      {player.guild.name}
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded border border-border bg-accent px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      Без гильдии
                    </span>
                  )}
                </div>
              </div>
              <LevelChip
                size="xl"
                withProgress
                elo={player.elo}
                level={player.level}
              />
            </div>
          </div>

          <div className="px-4 pb-4 md:px-5 md:pb-5">
            {/* ELO + rank */}
            <div className="mt-4 flex items-center justify-between gap-4 rounded-md border border-border bg-background px-4 py-3">
              <div>
                <div className="section-title text-[10px]">
                  Уровень {player.level}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold leading-none text-brand tabular-nums">
                    {player.elo}
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    ЭЛО
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {lp.next !== null
                    ? `До уровня ${lp.level + 1}: ${lp.next - player.elo} ЭЛО`
                    : "Максимальный уровень достигнут"}
                </p>
              </div>
              {player.rank !== null ? (
                <div className="flex items-center gap-3">
                  <RankBadge rank={player.rank} size="lg" />
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.05em] text-muted-foreground">
                      Место в топе
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Рейтинг ЭЛО · топ-100 платформы
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-border px-3.5 py-2.5 text-sm font-semibold text-muted-foreground">
                  "Вне топ-100"
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              <StatTile label="Победы" value={player.wins} accent="green" />
              <StatTile label="Поражения" value={player.losses} accent="red" />
              <StatTile
                label="Винрейт"
                value={player.winrate === null ? "—" : `${player.winrate}%`}
              />
              <StatTile label="Заруб" value={totalMatches} />
              <StatTile label="Хэдшоты" value={player.headshots} accent="gold" />
            </div>
            {player.role === "STREAMER" && (
              <StreamerAccountPanel userId={player.id} />
            )}
          </div>
        </article>

        {/* Recent matches */}
        <article className="overflow-hidden rounded-md border border-border bg-background">
          <div className="flex h-9 items-center border-b border-border bg-background px-4">
            <span className="section-title text-[10px]">Последние зарубы</span>
          </div>
          {matches.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground">
              Этот игрок ещё не участвовал в зарубах
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto">
              {matches.map((m) => {
                const won = m.winnerId === playerId;
                return (
                  <div
                    key={m.id}
                    className="row-hover flex h-10 items-center gap-2.5 border-b border-border px-4 last:border-b-0"
                  >
                    <span
                      className={cn(
                        "inline-flex h-5 w-9 shrink-0 items-center justify-center rounded-sm font-display text-[10px] font-bold uppercase",
                        won ? "bg-win/15 text-win" : "bg-loss/15 text-loss"
                      )}
                    >
                      {won ? "Win" : "Loss"}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenPlayer(won ? m.winnerId : m.loserId)}
                      className={cn(
                        "min-w-0 flex-1 truncate text-left text-[13px] font-semibold",
                        won
                          ? "text-win transition-opacity hover:opacity-80"
                          : "text-muted-foreground transition-colors hover:text-foreground"
                      )}
                      title={won ? m.loserNickname : m.winnerNickname}
                    >
                      {won ? `против ${m.loserNickname}` : `от ${m.winnerNickname}`}
                    </button>
                    <span className="shrink-0 font-display text-xs font-bold tabular-nums">
                      <span className="text-win">{m.winnerScore}</span>
                      <span className="mx-0.5 text-muted-foreground/50">:</span>
                      <span className="text-loss">{m.loserScore}</span>
                    </span>
                    <span
                      className={cn(
                        "w-10 shrink-0 text-right font-display text-[13px] font-bold tabular-nums",
                        won ? "text-win" : "text-loss"
                      )}
                    >
                      {won ? `+${m.eloDelta}` : `-${m.eloDelta}`}
                    </span>
                    <TimeAgo iso={m.createdAt} className="hidden w-24 shrink-0 justify-end md:inline-flex" />
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>

      {/* Правая колонка: кривая ЭЛО */}
      <article className="self-start overflow-hidden rounded-md border border-border bg-background">
        <div className="flex h-9 items-center justify-between border-b border-border bg-background px-4">
          <span className="section-title text-[10px]">Динамика ЭЛО</span>
          <span className="font-display text-[11px] font-bold text-muted-foreground tabular-nums">
            {player.elo} ЭЛО · {totalMatches} заруб
          </span>
        </div>
        <div className="p-4">
          <EloChart data={eloHistory} height={230} />
        </div>
      </article>
    </motion.div>
  );
}
