"use client";

import { useState } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { AlertTriangle, ChevronDown, Swords, Users } from "lucide-react";
import { useGuilds } from "@/hooks/use-data";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StatTile } from "@/components/shared/StatTile";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { LevelChip } from "@/components/shared/LevelChip";
import { EmptyState } from "@/components/shared/EmptyState";
import { CardSkeleton } from "@/components/shared/Skeletons";
import type { GuildCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

const GRID_VARIANTS: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

const RANK_CHIP_CLASSES: Record<number, string> = {
  1: "border-[#FFDD00]/50 bg-[#FFDD00]/10 text-[#FFDD00]",
  2: "border-[#E8EAEE]/50 bg-[#E8EAEE]/10 text-[#E8EAEE]",
  3: "border-[#FF8A3D]/50 bg-[#FF8A3D]/10 text-[#FF8A3D]",
};

const RANK_CHIP_FALLBACK = "border-border bg-accent text-muted-foreground";

function pluralPlayers(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} игрок`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} игрока`;
  return `${count} игроков`;
}

function GuildCardItem({ guild }: { guild: GuildCard }) {
  const [open, setOpen] = useState(false);
  const openPlayer = useUiStore((s) => s.openPlayer);
  const panelId = `guild-members-${guild.id}`;

  return (
    <motion.article
      variants={CARD_VARIANTS}
      whileHover={{ y: -2 }}
      className="relative rounded-md border border-border bg-card p-4 transition-colors hover:border-border-strong hover:bg-accent"
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-xl font-bold uppercase">{guild.name}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Users aria-hidden="true" className="h-3 w-3 text-white" />
            <span className="tabular-nums">{pluralPlayers(guild.membersCount)}</span>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded border px-2 py-1 font-display text-sm font-bold tabular-nums",
            RANK_CHIP_CLASSES[guild.rank] ?? RANK_CHIP_FALLBACK
          )}
        >
          #{guild.rank}
        </span>
      </div>

      {guild.description && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{guild.description}</p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Победы в зарубах" value={guild.zarubaWins} accent="green" />
        <StatTile label="Всего заруб" value={guild.zarubaTotal} accent="brand" />
        <StatTile label="Сумма ЭЛО" value={guild.totalElo} />
        <StatTile label="Серия побед" value={guild.zarubaStreak} accent="gold" />
      </div>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        className="mt-4 flex w-full items-center justify-between rounded-md border border-border bg-accent/50 px-3 py-2.5 font-display text-sm uppercase tracking-wider transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-2">
          <Users aria-hidden="true" className="h-4 w-4 text-white" />
          Состав · {guild.membersCount}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25 }}
          className="flex items-center"
        >
          <ChevronDown aria-hidden="true" className="h-4 w-4 text-white" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            key="guild-members-panel"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <ul className="mt-2 max-h-72 overflow-y-auto pr-1">
              {guild.members.map((member) => (
                <li key={member.id} className="last:border-b-0">
                  <button
                    type="button"
                    onClick={() => openPlayer(member.id)}
                    aria-label={`Открыть профиль игрока ${member.nickname}`}
                    title={`Открыть профиль ${member.nickname}`}
                    className="row-hover flex w-full items-center gap-3 border-b border-border px-3 py-2 text-left"
                  >
                    <PlayerAvatar
                      nickname={member.nickname}
                      size="sm"
                      playerId={member.id}
                      hasAvatar={member.hasAvatar}
                    />
                    <span className="min-w-0 flex-1 truncate font-display text-sm font-semibold">
                      {member.nickname}
                    </span>
                    <LevelChip level={member.level} size="sm" />
                    <span className="font-display text-sm font-semibold text-brand tabular-nums">
                      {member.elo}
                    </span>
                    <span className="hidden text-xs text-muted-foreground tabular-nums sm:inline">
                      W: {member.wins}
                    </span>
                    {member.rank !== null && (
                      <span className="shrink-0 rounded bg-[#FFDD00]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#FFDD00] tabular-nums">
                        #{member.rank}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  );
}

export function GuildsSection() {
  const { data, isLoading, isError, error } = useGuilds();
  const guilds = data?.guilds ?? [];
  const errorMessage = error instanceof Error ? error.message : "Что-то пошло не так";

  return (
    <section aria-label="Гильдии" className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10">
      <SectionHeader
        title="Гильдии"
        badge="Сообщество"
        subtitle="Братства игроков Free Fire. Победы гильдии — это выигранные зарубы (сколько других гильдий побеждено), а не сумма личных побед игроков. Рейтинг строится по победам в зарубах, затем по суммарному ЭЛО."
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Не удалось загрузить гильдии"
          description={errorMessage}
        />
      ) : guilds.length === 0 ? (
        <EmptyState
          icon={Swords}
          title="Гильдий пока нет"
          description="Гильдии создаёт администратор платформы. Самое время собрать состав и заявиться!"
        />
      ) : (
        <motion.div
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
          variants={GRID_VARIANTS}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
        >
          {guilds.map((guild) => (
            <GuildCardItem key={guild.id} guild={guild} />
          ))}
        </motion.div>
      )}
    </section>
  );
}
