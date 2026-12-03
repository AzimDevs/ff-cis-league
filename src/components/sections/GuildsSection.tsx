"use client";

import { motion, type Variants } from "framer-motion";
import { AlertTriangle, Swords } from "lucide-react";
import { useGuilds } from "@/hooks/use-data";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StatTile } from "@/components/shared/StatTile";
import { RankBadge } from "@/components/shared/RankBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { CardSkeleton } from "@/components/shared/Skeletons";
import type { GuildCard } from "@/lib/types";

const GRID_VARIANTS: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

function GuildCardItem({ guild }: { guild: GuildCard }) {
  return (
    <motion.article
      variants={CARD_VARIANTS}
      whileHover={{ y: -2 }}
      className="relative rounded-md border border-border bg-background p-4 transition-colors hover:border-border-strong hover:bg-accent"
    >
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-xl font-bold uppercase">{guild.name}</h3>
        </div>
        <RankBadge rank={guild.rank} size="md" />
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
