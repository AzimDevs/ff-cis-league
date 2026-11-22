"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Radio, Swords, Video } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { TimeAgo } from "@/components/shared/NewsTagBadge";
import { useZarubaHistory } from "@/hooks/use-data";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { ROOM_WIN_SCORE } from "@/lib/zaruba-constants";
import type {
  ZarubaHistoryEntry,
  ZarubaRoomRow,
  ZarubaState,
  ZarubaStreamerChip,
} from "@/lib/types";

/**
 * Зарубы — гильдия против гильдии. Наверху живая заруба (если идёт),
 * ниже история: Имя гильдии 1 VS Имя гильдии 2 (победитель — зелёным,
 * проигравший — насыщенным красным). Клик раскрывает комнаты:
 * игроки, счёт (4 всегда у выигравшего) и ТП с причиной (жёлтым).
 */
export function MatchesSection() {
  const { data, isLoading } = useZarubaHistory();
  const zarubas = data?.zarubas ?? [];
  // Стримеров может быть несколько — показываем все живые зарубы (новые сверху).
  const lives = data?.lives ?? (data?.live ? [data.live] : []);

  return (
    <div className="space-y-3">
      <SectionHeader
        title="Зарубы"
        badge="История"
        subtitle="Гильдия против гильдии: цель 4, 6, 8, 10, 12 или 16 очков. В комнате двое играют до 4 побед раундов, победитель приносит гильдии очко. Кто первым наберёт цель — забирает зарубу."
      />

      {lives.map((z) => (
        <ZarubaLiveCard key={z.id} zaruba={z} />
      ))}

      {isLoading ? (
        <div
          className="overflow-hidden rounded-md border border-border bg-card"
          role="status"
          aria-live="polite"
        >
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : zarubas.length === 0 ? (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <EmptyState
            icon={Swords}
            title="Заруб пока не было"
            description="Стримеры и администраторы создают зарубы во вкладке «Управление зарубами»."
            className="border-0"
          />
        </div>
      ) : (
        <div className="space-y-2">
          {zarubas.map((z) => (
            <ZarubaCard key={z.id} zaruba={z} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- Стример и ссылка на трансляцию ---------------- */

function StreamerChip({
  url,
  streamer,
}: {
  url: string;
  streamer: ZarubaStreamerChip | null;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      aria-label={`Стрим зарубы — ${streamer?.nickname ?? "смотреть"}`}
      className="flex shrink-0 items-center gap-1.5 rounded border border-border bg-black/40 py-0.5 pl-1 pr-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:border-[#FFDD00]/50 hover:text-foreground"
    >
      {streamer && (
        <PlayerAvatar
          nickname={streamer.nickname}
          size="sm"
          className="h-5 w-5"
          playerId={streamer.id}
          hasAvatar={streamer.hasAvatar}
          version={streamer.avatarVersion}
        />
      )}
      <span className="max-w-[110px] truncate sm:max-w-[160px]">
        {streamer?.nickname ?? "Стрим"}
      </span>
      <Video aria-hidden="true" className="h-3 w-3 shrink-0 text-[#FFDD00]" />
    </a>
  );
}

/* ---------------- Живая заруба ---------------- */

function ZarubaLiveCard({ zaruba: z }: { zaruba: ZarubaState }) {
  return (
    <section
      aria-label="Заруба в эфире"
      className="relative overflow-hidden rounded-md border border-[#FFDD00]/40 bg-card"
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFDD00] opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FFDD00]" />
        </span>
        <h2 className="section-title flex items-center gap-1.5">
          <Radio aria-hidden="true" className="h-3.5 w-3.5 text-[#FFDD00]" />
          Заруба в эфире
        </h2>
        <span className="ml-auto flex items-center gap-2">
          {z.streamUrl && <StreamerChip url={z.streamUrl} streamer={z.streamer} />}
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            цель {z.format} · этап {z.stage}
          </span>
        </span>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-3">
        <div className="min-w-0 text-left">
          <div className="truncate font-display text-base font-bold uppercase tracking-wide sm:text-lg">
            {z.guildA.name}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            WR {z.guildA.winrate ?? "—"}% · ЭЛО {z.guildA.avgElo} · Серия {z.guildA.streak}
          </div>
        </div>
        <div className="flex items-center gap-2 font-display text-2xl font-bold tabular-nums sm:text-3xl">
          <span>{z.scoreA}</span>
          <span className="text-border-strong">:</span>
          <span>{z.scoreB}</span>
        </div>
        <div className="min-w-0 text-right">
          <div className="truncate font-display text-base font-bold uppercase tracking-wide sm:text-lg">
            {z.guildB.name}
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            WR {z.guildB.winrate ?? "—"}% · ЭЛО {z.guildB.avgElo} · Серия {z.guildB.streak}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-t border-border bg-black/40 px-4 py-2.5">
        {z.room.playerA ? (
          <div className="min-w-0 truncate text-[12.5px] font-semibold">
            {z.room.playerA.nickname}
          </div>
        ) : (
          <div className="min-w-0 truncate text-[11px] uppercase tracking-wider text-muted-foreground/60">
            Комната не открыта
          </div>
        )}
        <div className="shrink-0 rounded border border-[#FFDD00]/50 bg-[#FFDD00]/10 px-2 py-0.5 font-display text-[13px] font-bold tabular-nums text-[#FFDD00]">
          {z.room.scoreA} : {z.room.scoreB}
          <span className="ml-1.5 text-[9px] font-semibold uppercase tracking-wider opacity-70">
            до {ROOM_WIN_SCORE}
          </span>
        </div>
        {z.room.playerB ? (
          <div className="min-w-0 truncate text-right text-[12.5px] font-semibold">
            {z.room.playerB.nickname}
          </div>
        ) : (
          <div className="min-w-0 truncate text-right text-[11px] uppercase tracking-wider text-muted-foreground/60">
            Ожидаются игроки
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------------- История ---------------- */

function ZarubaCard({ zaruba: z }: { zaruba: ZarubaHistoryEntry }) {
  const [open, setOpen] = useState(false);

  const aCls = z.winnerGuildId
    ? z.winnerGuildId === z.guildAId
      ? "text-win"
      : "text-loss"
    : "text-foreground";
  const bCls = z.winnerGuildId
    ? z.winnerGuildId === z.guildBId
      ? "text-win"
      : "text-loss"
    : "text-foreground";

  return (
    <div className="overflow-hidden rounded-md border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="row-hover flex min-h-14 w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left"
      >
        <span
          className={cn(
            "min-w-0 flex-1 truncate font-display text-[15px] font-bold uppercase tracking-wide",
            aCls,
          )}
        >
          {z.guildAName}
        </span>

        <span className="flex shrink-0 items-center gap-1 font-display text-[13px] font-bold tabular-nums">
          <span className={cn("px-1.5 py-0.5", z.winnerGuildId === z.guildAId && "bg-win/10 text-win")}>
            {z.scoreA}
          </span>
          <span className="text-border-strong">VS</span>
          <span className={cn("px-1.5 py-0.5", z.winnerGuildId === z.guildBId && "bg-win/10 text-win")}>
            {z.scoreB}
          </span>
        </span>

        <span
          className={cn(
            "min-w-0 flex-1 truncate text-right font-display text-[15px] font-bold uppercase tracking-wide",
            bCls,
          )}
        >
          {z.guildBName}
        </span>

        <span className="flex shrink-0 items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
          {z.streamUrl && <StreamerChip url={z.streamUrl} streamer={z.streamer} />}
          <span className="border border-border px-1.5 py-0.5">{z.format}×{z.format}</span>
          <TimeAgo iso={z.finishedAt ?? z.createdAt} />
          <ChevronDown
            aria-hidden="true"
            className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")}
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="rooms"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border bg-black/40">
              {z.rooms.length === 0 ? (
                <p className="px-4 py-3 text-[12px] text-muted-foreground">
                  Комнат не было — заруба отменена.
                </p>
              ) : (
                z.rooms.map((r) => <RoomRow key={r.id} room={r} />)
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RoomRow({ room }: { room: ZarubaRoomRow }) {
  const openPlayer = useUiStore((s) => s.openPlayer);

  const aWin = room.winnerSide === "A";
  const aTp = room.tpPlayerId === room.playerAId;
  const bTp = room.tpPlayerId === room.playerBId;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border/60 px-4 py-2 text-[12.5px] last:border-b-0">
      <span className="hidden w-14 shrink-0 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/50 sm:block">
        {room.stage} этап
      </span>

      <button
        type="button"
        onClick={() => openPlayer(room.playerAId)}
        className="min-w-0 max-w-full truncate text-left transition-opacity hover:opacity-75"
        title={`Открыть профиль ${room.playerANickname}`}
      >
        <span
          className={cn(
            "font-display font-bold",
            aWin ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {room.playerANickname}
        </span>
        {aTp && <TpMark reason={room.tpReason} />}
      </button>

      <span className="shrink-0 font-display text-[12px] font-bold tabular-nums">
        <span className={cn("px-1", aWin ? "text-win" : "text-loss")}>{room.scoreA}</span>
        <span className="text-border-strong">:</span>
        <span className={cn("px-1", !aWin ? "text-win" : "text-loss")}>{room.scoreB}</span>
      </span>

      <button
        type="button"
        onClick={() => openPlayer(room.playerBId)}
        className="min-w-0 max-w-full truncate text-left transition-opacity hover:opacity-75"
        title={`Открыть профиль ${room.playerBNickname}`}
      >
        <span
          className={cn(
            "font-display font-bold",
            !aWin ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {room.playerBNickname}
        </span>
        {bTp && <TpMark reason={room.tpReason} />}
      </button>
    </div>
  );
}

/** Жёлтая пометка ТП с причиной в скобках рядом с именем. */
function TpMark({ reason }: { reason: string | null }) {
  return (
    <span className="ml-1.5 text-[11px] font-semibold text-[#FFDD00]">
      (ТП{reason ? `: ${reason}` : ""})
    </span>
  );
}
