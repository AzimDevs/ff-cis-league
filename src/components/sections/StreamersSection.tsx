"use client";

import { useEffect, useRef, useState } from "react";
import { motion, type Variants } from "framer-motion";
import {
  AlertTriangle,
  ExternalLink,
  MessageCircle,
  Play,
  Send,
  Youtube,
} from "lucide-react";

import { useStreamers, useToastError } from "@/hooks/use-data";
import { streamerEffectByKey } from "@/lib/streamer-effects";
import type { StreamerCard } from "@/lib/types";
import { cn, streamerContactHref, youtubeLiveHref } from "@/lib/utils";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
import { YouTubeBrandMark } from "@/components/shared/YouTubeBrandMark";
import { CardSkeleton } from "@/components/shared/Skeletons";
import { formatSubscribers } from "@/components/shared/AnimatedNumber";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const GRID_VARIANTS: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const CARD_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

function StatusBadge({ status }: { status: StreamerCard["status"] }) {
  if (status === "LIVE") {
    return (
      <span className="fx-live inline-flex items-center gap-2 rounded-md border border-status-live/50 bg-status-live/10 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-status-live">
        <span aria-hidden="true" className="fx-live__dot" />
        В эфире
      </span>
    );
  }

  if (status === "OFFLINE") {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-border bg-accent px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Оффлайн
      </span>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex cursor-help items-center gap-2 rounded-md border border-dashed border-border bg-transparent px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-muted-foreground/70">
            Нет данных
          </span>
        </TooltipTrigger>
        <TooltipContent className="max-w-64">
          YouTube недоступен или ссылка на канал некорректна. Данные обновятся
          автоматически.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function StreamerItem({ streamer }: { streamer: StreamerCard }) {
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const effect = streamerEffectByKey(streamer.effect);
  const EffectIcon = effect?.icon;
  const streamVideoId = streamer.isLive
    ? streamer.liveVideoId ?? streamer.latestStreamVideoId
    : streamer.latestStreamVideoId;
  const streamTitle = streamer.isLive
    ? streamer.liveTitle ?? streamer.latestStreamTitle
    : streamer.latestStreamTitle;
  const videoThumbnailUrl = streamVideoId
    ? `https://i.ytimg.com/vi/${streamVideoId}/hqdefault.jpg`
    : null;
  const thumbnailUrl =
    videoThumbnailUrl && videoThumbnailUrl !== failedThumbnailUrl
      ? videoThumbnailUrl
      : streamer.thumbnailUrl && streamer.thumbnailUrl !== failedThumbnailUrl
        ? streamer.thumbnailUrl
        : null;
  const watchLabel = streamer.isLive
    ? "Смотреть эфир"
    : streamVideoId
    ? "Последний эфир"
    : "Открыть канал";
  const streamUrl = streamer.isLive
    ? youtubeLiveHref(streamer.youtubeUrl)
    : streamVideoId
      ? `https://www.youtube.com/watch?v=${streamVideoId}`
      : streamer.youtubeUrl;

  return (
    <motion.article
      variants={CARD_VARIANTS}
      whileHover={{ y: -3 }}
      className={cn(
        "streamer-card",
        `streamer-card--${effect?.key ?? "arena"}`,
        streamer.isLive && "streamer-card--live",
      )}
    >
      <div className="streamer-card__content">
        {streamVideoId || thumbnailUrl ? (
          <a
            href={streamUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${streamer.isLive ? "Смотреть эфир" : streamVideoId ? "Смотреть последнюю трансляцию" : "Открыть канал"} ${streamer.displayName}`}
            className={cn(
              "streamer-card__hero",
              !thumbnailUrl && "streamer-card__hero--empty",
            )}
          >
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setFailedThumbnailUrl(thumbnailUrl)}
                className="streamer-card__thumbnail"
              />
            )}
            <span className="streamer-card__hero-shade" />
            <span className="streamer-card__hero-top">
              <StatusBadge status={streamer.status} />
              <YouTubeBrandMark />
            </span>
            {streamVideoId && thumbnailUrl && (
              <span className="streamer-card__play" aria-hidden="true">
                <Play />
              </span>
            )}
            {!thumbnailUrl && (
              <span className="streamer-card__empty-mark">
                <Youtube aria-hidden="true" />
                <span>КАНАЛ СТРИМЕРА</span>
              </span>
            )}
            <span className="streamer-card__hero-caption">
              <span className="streamer-card__eyebrow">
                {streamer.isLive ? "СЕЙЧАС В ЭФИРЕ" : "ПОСЛЕДНИЙ ЭФИР"}
              </span>
              {streamTitle && (
                <span className="streamer-card__hero-title">{streamTitle}</span>
              )}
            </span>
          </a>
        ) : (
          <div className="streamer-card__hero streamer-card__hero--empty">
            <span className="streamer-card__hero-top">
              <StatusBadge status={streamer.status} />
              <YouTubeBrandMark />
            </span>
            <div className="streamer-card__empty-mark">
              <Youtube aria-hidden="true" />
              <span>КАНАЛ СТРИМЕРА</span>
            </div>
          </div>
        )}

        <div className="streamer-card__identity">
          <StreamerAvatar
            nickname={streamer.displayName}
            avatarUrl={streamer.thumbnailUrl}
            size="md"
            isLive={streamer.isLive}
            className="streamer-card__avatar"
          />
          <div className="streamer-card__name">
            <h3>{streamer.displayName}</h3>
            <p>{streamer.channelTitle ?? "YouTube канал"}</p>
          </div>

        </div>

        <div className="streamer-card__audience">
          <span className="streamer-card__audience-label">АУДИТОРИЯ КАНАЛА</span>
          <div>
            <strong>
              {streamer.subscriberCount === null
                ? "—"
                : formatSubscribers(streamer.subscriberCount)}
            </strong>
            <span>подписчиков</span>
          </div>
        </div>

        <div
          className={cn(
            "streamer-card__actions",
            streamer.contactType && streamer.contactValue && "streamer-card__actions--contact",
          )}
        >
          <Button asChild className="streamer-card__action-primary">
            <a href={streamUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink aria-hidden="true" />
              {watchLabel}
            </a>
          </Button>
          {streamer.contactType && streamer.contactValue && (
            <Button asChild variant="outline" className="streamer-card__action-contact">
              <a
                href={streamerContactHref(streamer.contactType, streamer.contactValue)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Написать стримеру ${streamer.displayName} в ${streamer.contactType === "whatsapp" ? "WhatsApp" : "Telegram"}`}
              >
                {streamer.contactType === "whatsapp" ? (
                  <MessageCircle aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                Связаться
              </a>
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function StreamersSection() {
  const { data, isLoading, isError, error } = useStreamers();
  const toastError = useToastError();
  const hasToastedError = useRef(false);

  useEffect(() => {
    if (!isError) {
      hasToastedError.current = false;
      return;
    }
    if (hasToastedError.current) return;
    hasToastedError.current = true;
    toastError(error, "Не удалось загрузить стримеров");
  }, [isError, error, toastError]);

  const streamers = data?.streamers ?? [];

  return (
    <section
      aria-label="Стримеры"
      className="space-y-5"
    >
      <SectionHeader
        title="Стримеры"
        badge="YouTube"
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Не удалось загрузить стримеров"
          description={
            error instanceof Error
              ? error.message
              : "Проверь соединение и попробуй обновить страницу позже."
          }
        />
      ) : streamers.length === 0 ? (
        <EmptyState
          icon={Youtube}
          title="Стримеров пока нет"
          description="Администратор добавляет стримеров в базу через панель управления. Подай заявку через раздел «Контакты»."
        />
      ) : (
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={GRID_VARIANTS}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {streamers.map((streamer) => (
            <StreamerItem key={streamer.id} streamer={streamer} />
          ))}
        </motion.div>
      )}
    </section>
  );
}
