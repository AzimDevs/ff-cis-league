"use client";

import { motion } from "framer-motion";
import { Flame, Medal, Trophy } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { LevelBadge } from "@/components/shared/LevelBadge";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { useLeaderboard } from "@/hooks/use-data";
import type { LeaderboardPlayer } from "@/lib/types";

const VIEWPORT = { once: true, margin: "-60px" } as const;

interface RecordTile {
  icon: LucideIcon;
  label: string;
  player: LeaderboardPlayer | null;
  value: string;
}

export function RecordsStrip() {
  const { data, isLoading } = useLeaderboard();
  const players = data?.players ?? [];

  const byElo = [...players].sort((a, b) => b.elo - a.elo)[0] ?? null;
  const byStreak = [...players].sort((a, b) => b.winStreak - a.winStreak)[0] ?? null;
  const byWins = [...players].sort((a, b) => b.wins - a.wins)[0] ?? null;

  const tiles: RecordTile[] = [
    {
      icon: Medal,
      label: "MVP платформы",
      player: byElo,
      value: byElo ? `${byElo.elo} ЭЛО` : "—",
    },
    {
      icon: Flame,
      label: "Лучшая серия",
      player: byStreak && byStreak.winStreak > 0 ? byStreak : null,
      value: byStreak && byStreak.winStreak > 0 ? `${byStreak.winStreak} подряд` : "—",
    },
    {
      icon: Trophy,
      label: "Больше всех побед",
      player: byWins && byWins.wins > 0 ? byWins : null,
      value: byWins && byWins.wins > 0 ? `${byWins.wins} побед` : "—",
    },
  ];

  return (
    <section
      aria-label="Рекорды платформы"
      className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10"
    >
      <SectionHeader
        title="Рекорды платформы"
        subtitle="Тот, кто сейчас задаёт планку. Догоняй."
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {tiles.map((tile, i) => (
            <motion.div
              key={tile.label}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT}
              transition={{ duration: 0.4, delay: i * 0.08, ease: "easeOut" }}
              whileHover={{ y: -3 }}
              className="relative overflow-hidden rounded-xl border border-white/8 bg-card p-5 transition-colors hover:border-faceit/40"
            >
              <div
                aria-hidden="true"
                className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-faceit/10 blur-2xl"
              />
              <div className="relative flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-faceit/10 text-faceit">
                  <tile.icon className="h-4.5 w-4.5" />
                </div>
                <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  {tile.label}
                </span>
              </div>

              {tile.player ? (
                <div className="relative mt-4 flex items-center gap-3">
                  <PlayerAvatar nickname={tile.player.nickname} size="md" />
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="min-w-0 truncate font-display text-lg font-bold uppercase tracking-wide">
                        {tile.player.nickname}
                      </span>
                      <LevelBadge level={tile.player.level} size="sm" />
                    </div>
                    <span className="mt-0.5 block font-display text-sm font-semibold text-faceit">
                      {tile.value}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="relative mt-4 text-sm text-muted-foreground">
                  Пока никто не отличился — стань первым.
                </p>
              )}
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
