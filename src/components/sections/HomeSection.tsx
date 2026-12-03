"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { LayoutDashboard, MessageCircle, Play, Radio, Send, Swords, UserPlus, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { NewsFeed } from "@/components/shared/NewsFeed";
import { PlayerCard } from "@/components/shared/PlayerCard";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { Widget } from "@/components/shared/Widget";
import { useStats, useStreamers, useMe } from "@/hooks/use-data";
import { streamerEffectByKey } from "@/lib/streamer-effects";
import type { StreamerCard } from "@/lib/types";
import { cn, streamerContactHref, youtubeLiveHref } from "@/lib/utils";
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
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const effect = streamerEffectByKey(s.effect);
  const videoId = s.isLive
    ? s.liveVideoId ?? s.latestStreamVideoId
    : s.latestStreamVideoId;
  const videoThumbnailUrl = videoId
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : null;
  const thumb =
    videoThumbnailUrl && videoThumbnailUrl !== failedThumbnailUrl
      ? videoThumbnailUrl
      : s.thumbnailUrl && s.thumbnailUrl !== failedThumbnailUrl
        ? s.thumbnailUrl
        : null;
  const streamTitle = s.isLive ? s.liveTitle ?? s.latestStreamTitle : s.latestStreamTitle;
  const streamUrl = s.isLive
    ? youtubeLiveHref(s.youtubeUrl)
    : videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : s.youtubeUrl;

  return (
    <article
      className={cn(
        "streamer-card streamer-dashboard-card",
        `streamer-card--${effect?.key ?? "arena"}`,
        s.isLive && "streamer-card--live",
      )}
    >
      <div className="streamer-dashboard-card__content">
        <a
          href={streamUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${s.isLive ? "Смотреть эфир" : videoId ? "Смотреть последнюю трансляцию" : "Открыть канал"} ${s.displayName}`}
          className={cn(
            "streamer-card__hero streamer-dashboard-card__hero",
            !thumb && "streamer-card__hero--empty",
          )}
        >
          {thumb && (
            <img
              src={thumb}
              alt={`Превью канала ${s.displayName}`}
              loading="lazy"
              decoding="async"
              onError={() => setFailedThumbnailUrl(thumb)}
              className="streamer-card__thumbnail"
            />
          )}
          <span className="streamer-card__hero-top">
            <span
              className={cn(
                "streamer-dashboard-card__status",
                s.isLive && "streamer-dashboard-card__status--live",
              )}
            >
              {s.isLive && (
                <span aria-hidden="true" className="pulse-live h-1.5 w-1.5 rounded-full bg-status-live" />
              )}
              {s.isLive ? "В эфире" : videoId ? "Последний эфир" : "Оффлайн"}
            </span>
          </span>
          {videoId && (
            <span className="streamer-card__play" aria-hidden="true">
              <Play />
            </span>
          )}
          {!thumb && (
            <span className="streamer-card__empty-mark">
              <Youtube aria-hidden="true" />
              <span>КАНАЛ СТРИМЕРА</span>
            </span>
          )}
        </a>

        <div className="streamer-dashboard-card__identity">
          <div className="streamer-dashboard-card__summary">
            <StreamerAvatar
              nickname={s.displayName}
              avatarUrl={s.thumbnailUrl}
              size="sm"
              isLive={s.isLive}
            />
            <span className="streamer-dashboard-card__name">
              <span className="streamer-dashboard-card__display-name">{s.displayName}</span>
              <span className="streamer-dashboard-card__subs">
                <Youtube className="h-3 w-3 shrink-0 text-white" aria-hidden="true" />
                {s.subscriberCount === null ? "—" : formatSubs(s.subscriberCount)} подписчиков
              </span>
            </span>
            <Radio
              className={cn(
                "h-4 w-4 shrink-0",
                s.isLive ? "text-status-live" : "text-muted-foreground/50",
              )}
              aria-hidden="true"
            />
          </div>
          {streamTitle && (
            <a
              href={streamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="streamer-dashboard-card__stream-title"
            >
              {streamTitle}
            </a>
          )}
          {s.contactType && s.contactValue && (
            <div className="streamer-dashboard-card__actions">
              <a
                href={streamerContactHref(s.contactType, s.contactValue)}
                target="_blank"
                rel="noopener noreferrer"
                title={s.contactType === "whatsapp" ? "Написать в WhatsApp" : "Написать в Telegram"}
                aria-label={`Написать стримеру ${s.displayName} в ${s.contactType === "whatsapp" ? "WhatsApp" : "Telegram"}`}
                className="streamer-dashboard-card__contact"
              >
                {s.contactType === "whatsapp" ? (
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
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
      accent="live"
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
    <section className="welcome-card" aria-label="Создание карточки игрока">
      <div className="welcome-card__copy">
        <span className="welcome-card__icon">
          <UserPlus aria-hidden="true" className="h-6 w-6 shrink-0" />
        </span>
        <div>
          <span className="welcome-card__eyebrow">ТВОЙ ПУТЬ В ЛИГУ</span>
          <h2 className="welcome-card__title">Карточка игрока</h2>
          <p className="welcome-card__description">
            Только ник и пароль — ЭЛО, уровень и место в топ-100 появятся сразу.
          </p>
        </div>
      </div>
      <div className="welcome-card__actions">
        <Button
          onClick={() => openAuth("register")}
          className="welcome-card__primary"
        >
          Создать карточку
        </Button>
        <Button
          variant="outline"
          onClick={() => openAuth("login")}
          className="welcome-card__secondary"
        >
          Уже есть аккаунт
        </Button>
      </div>
    </section>
  );
}

/* ---------------- Главная: карточка игрока + новости со стримерами ---------------- */

export function HomeSection({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const { data: user, isLoading: meLoading } = useMe();
  const { data: stats } = useStats();

  return (
    <div className="dashboard-layout">
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="dashboard-hero"
      >
        <div className="dashboard-hero__copy">
          <span className="dashboard-hero__eyebrow">
            <span aria-hidden="true" />
            FREE FIRE · CIS LEAGUE
          </span>
          <h1 className="dashboard-hero__title">Арена начинается <span>здесь.</span></h1>
          <p className="dashboard-hero__description">
            Игроки, гильдии и турнирная жизнь сообщества — в одном месте.
          </p>
        </div>
        <div className="dashboard-metrics" aria-label="Статистика сообщества">
          <div className="dashboard-metric">
            <span><LayoutDashboard aria-hidden="true" /> Игроки</span>
            <strong>{stats?.players ?? "—"}</strong>
          </div>
          <div className="dashboard-metric">
            <span><UserPlus aria-hidden="true" /> Гильдии</span>
            <strong>{stats?.guilds ?? "—"}</strong>
          </div>
          <div className="dashboard-metric">
            <span><Swords aria-hidden="true" /> Зарубы</span>
            <strong>{stats?.matches ?? "—"}</strong>
          </div>
          <div className="dashboard-metric dashboard-metric--live">
            <span><Radio aria-hidden="true" /> В эфире</span>
            <strong>{stats?.liveNow ?? "—"}</strong>
          </div>
        </div>
      </motion.div>

      <div className="dashboard-main-grid">
        <div className="dashboard-main-column">
          {meLoading ? (
            <div className="h-64 animate-pulse rounded-lg border border-border bg-card" />
          ) : user ? (
            <PlayerCard user={user} editable />
          ) : (
            <AccessWidget />
          )}
          <NewsFeed limit={6} onViewAll={() => onNavigate("news")} />
        </div>
        <div className="dashboard-side-column">
          <StreamersWidget onNavigate={onNavigate} />
        </div>
      </div>
    </div>
  );
}
