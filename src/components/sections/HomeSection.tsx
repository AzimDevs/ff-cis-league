"use client";

import { motion } from "framer-motion";
import { LayoutDashboard, MessageCircle, Radio, Send, UserPlus, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewsFeed } from "@/components/shared/NewsFeed";
import { PlayerCard } from "@/components/shared/PlayerCard";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { Widget } from "@/components/shared/Widget";
import { useStats, useStreamers, useMe } from "@/hooks/use-data";
import type { StreamerCard } from "@/lib/types";
import { cn, streamerContactHref } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import type { SectionId } from "@/lib/sections";

/* ---------------- Стримеры в эфире (мини-превью) ---------------- */

function formatSubs(n: number): string {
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

function StreamerPreview({ s }: { s: StreamerCard }) {
  const videoId = s.isLive
    ? s.liveVideoId ?? s.latestStreamVideoId
    : s.latestStreamVideoId;
  const thumb = videoId
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : s.thumbnailUrl ?? null;
  const streamTitle = s.isLive ? s.liveTitle ?? s.latestStreamTitle : s.latestStreamTitle;
  const streamUrl = s.isLive
    ? `${s.youtubeUrl}/live`
    : videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : s.youtubeUrl;

  return (
    <div className="row-hover block border-b border-border px-3 py-3 last:border-b-0">
      {/* Мини-превью стрима */}
      <a
        href={streamUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${s.isLive ? "Смотреть эфир" : videoId ? "Смотреть последнюю трансляцию" : "Открыть канал"} ${s.displayName}`}
        className="relative block aspect-video w-full overflow-hidden rounded-sm border border-border bg-black"
      >
        {thumb ? (
          <img
            src={thumb}
            alt={`Превью канала ${s.displayName}`}
            loading="lazy"
            className={cn(
              "h-full w-full object-cover",
              !videoId && "opacity-40 saturate-50"
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <StreamerAvatar nickname={s.displayName} size="lg" isLive={s.isLive} />
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25"
        />
        {s.isLive ? (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1.5 bg-loss px-1.5 py-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-white">
            <span aria-hidden="true" className="pulse-live h-1.5 w-1.5 rounded-full bg-white" />
            LIVE
          </span>
        ) : (
          <span className="absolute left-2 top-2 bg-black/70 px-1.5 py-0.5 font-display text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
            {videoId ? "Последняя трансляция" : "Оффлайн"}
          </span>
        )}
        {streamTitle && (
          <span className="absolute inset-x-2 bottom-1.5 line-clamp-1 text-[11px] font-medium text-white/90">
            {streamTitle}
          </span>
        )}
      </a>

      {/* Аватар канала (с YouTube) + имя + подписчики + связь */}
      <div className="mt-2 flex items-center gap-2.5 px-0.5">
        <StreamerAvatar
          nickname={s.displayName}
          avatarUrl={s.thumbnailUrl}
          size="sm"
          isLive={s.isLive}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[13px] font-bold uppercase tracking-wide">
            {s.displayName}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground/70">
            <Youtube className="h-3 w-3 shrink-0 text-white" aria-hidden="true" />
            <span className="tabular-nums">
              {s.subscriberCount === null ? "—" : formatSubs(s.subscriberCount)}
            </span>
            <span className="truncate">подписчиков</span>
          </span>
        </span>
        {s.contactType && s.contactValue && (
          <a
            href={streamerContactHref(s.contactType, s.contactValue)}
            target="_blank"
            rel="noopener noreferrer"
            title={s.contactType === "whatsapp" ? "Написать в WhatsApp" : "Написать в Telegram"}
            aria-label={`Написать стримеру ${s.displayName} в ${s.contactType === "whatsapp" ? "WhatsApp" : "Telegram"}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground"
          >
            {s.contactType === "whatsapp" ? (
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </a>
        )}
        <Radio
          className={cn("h-4 w-4 shrink-0", s.isLive ? "text-loss" : "text-muted-foreground/50")}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

function StreamersWidget({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const { data, isLoading } = useStreamers();
  const streamers = data?.streamers ?? [];
  const sorted = [...streamers]
    .sort((a, b) => Number(b.isLive) - Number(a.isLive))
    .slice(0, 4);

  return (
    <Widget
      title="Стримеры в эфире"
      ariaLabel="Стримеры в эфире"
      className="min-w-0"
      action={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate("streamers")}
          className="h-7 px-2 font-display text-[11px] font-bold uppercase tracking-wider text-brand hover:bg-brand/10 hover:text-brand"
        >
          Все
        </Button>
      }
    >
      {isLoading ? (
        <RowSkeleton />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={Youtube}
          title="Стримеров нет"
          description="Администратор добавляет стримеров через панель управления."
          className="border-0"
        />
      ) : (
        sorted.map((s) => <StreamerPreview key={s.id} s={s} />)
      )}
    </Widget>
  );
}

/* ---------------- Моя карточка / гостевой доступ ---------------- */

function AccessWidget() {
  const openAuth = useUiStore((s) => s.openAuth);

  return (
    <Widget title="Доступ" ariaLabel="Создание карточки игрока" className="min-w-0">
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <UserPlus aria-hidden="true" className="h-6 w-6 shrink-0 text-white" />
          <div>
            <div className="font-display text-sm font-bold uppercase tracking-wide">
              Карточка игрока
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Только ник и пароль — ЭЛО, уровень и место в топ-100 появятся сразу.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => openAuth("register")}
            className="h-9 bg-brand font-display text-[12px] font-bold uppercase tracking-wider text-black hover:bg-brand-strong"
          >
            Регистрация
          </Button>
          <Button
            variant="outline"
            onClick={() => openAuth("login")}
            className="h-9 border-border bg-transparent font-display text-[12px] font-bold uppercase tracking-wider"
          >
            Вход
          </Button>
        </div>
      </div>
    </Widget>
  );
}

/* ---------------- Главная: карточка игрока + новости со стримерами ---------------- */

export function HomeSection({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const { data: user, isLoading: meLoading } = useMe();
  const { data: stats } = useStats();

  return (
    <div className="space-y-3 lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      {/* Page title row */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1"
      >
        <h1 className="section-title text-[14px] text-foreground">Дашборд</h1>
        {stats && (
          <span className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1 tabular-nums">
              <LayoutDashboard className="h-3 w-3 text-white" />
              {stats.players} игроков · {stats.guilds} гильдий · {stats.matches} заруб
            </span>
            <span className="flex items-center gap-1 tabular-nums">
              <Radio className="h-3 w-3 text-white" />
              {stats.liveNow} в эфире
            </span>
          </span>
        )}
      </motion.div>

      {/* Карточка + новости со стримерами. Матчи, топ-100 и гильдии — в своих вкладках. */}
      <div className="grid grid-cols-1 gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:items-stretch lg:overflow-hidden">
        {/* Левая колонка — моя карточка + новости */}
        <div className="min-w-0 space-y-3 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          {meLoading ? (
            <div className="h-64 animate-pulse rounded-md border border-border bg-card" />
          ) : user ? (
            <PlayerCard user={user} editable />
          ) : (
            <AccessWidget />
          )}
          <NewsFeed limit={6} onViewAll={() => onNavigate("news")} />
        </div>

        {/* Правая колонка — стримеры */}
        <div className="min-w-0 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <StreamersWidget onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}
