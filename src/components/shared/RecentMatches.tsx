"use client";

import { motion } from "framer-motion";
import { Swords } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { TimeAgo } from "@/components/shared/NewsTagBadge";
import { useMatches } from "@/hooks/use-data";
import type { MatchCard } from "@/lib/types";

const VIEWPORT = { once: true, margin: "-60px" } as const;

function MatchRow({ match, index }: { match: MatchCard; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 0.3, delay: Math.min(index, 10) * 0.04, ease: "easeOut" }}
      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03] md:px-5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <PlayerAvatar nickname={match.winnerNickname} size="sm" />
        <span className="min-w-0 truncate font-display text-sm font-bold uppercase tracking-wide text-faceit">
          {match.winnerNickname}
        </span>
        <span className="shrink-0 rounded bg-faceit/15 px-2 py-0.5 font-display text-sm font-bold text-faceit">
          {match.winnerScore}
        </span>
      </div>

      <span className="shrink-0 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        vs
      </span>

      <div className="flex min-w-0 flex-1 items-center justify-end gap-2.5">
        <span className="shrink-0 rounded border border-white/10 bg-white/5 px-2 py-0.5 font-display text-sm font-bold text-muted-foreground">
          {match.loserScore}
        </span>
        <span className="min-w-0 truncate font-display text-sm font-bold uppercase tracking-wide text-muted-foreground">
          {match.loserNickname}
        </span>
        <PlayerAvatar nickname={match.loserNickname} size="sm" />
      </div>

      <div className="hidden shrink-0 flex-col items-end gap-0.5 sm:flex">
        <span className="font-display text-sm font-bold text-emerald-400">
          +{match.eloDelta} ЭЛО
        </span>
        <TimeAgo iso={match.createdAt} />
      </div>
    </motion.div>
  );
}

export function RecentMatches({ limit = 8 }: { limit?: number }) {
  const { data, isLoading } = useMatches();
  const matches = data?.matches.slice(0, limit) ?? [];

  return (
    <section
      aria-label="Последние матчи"
      className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10"
    >
      <div className="mb-6 flex items-center gap-3">
        <span aria-hidden="true" className="h-9 w-1.5 rounded-full bg-faceit" />
        <div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide md:text-3xl">
            Последние зарубы
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Результаты матчей: победитель забирает ЭЛО, у проигравшего серия обнуляется.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2" role="status" aria-live="polite">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Swords}
          title="Матчей пока не было"
          description="Администратор фиксирует результаты зарубов — счёт и ЭЛО обновятся автоматически."
        />
      ) : (
        <div className="divide-y divide-white/5 overflow-hidden rounded-xl border border-white/8 bg-card">
          {matches.map((m, i) => (
            <MatchRow key={m.id} match={m} index={i} />
          ))}
        </div>
      )}
    </section>
  );
}
