"use client";

import { useEffect, useRef } from "react";
import { motion, type Variants } from "framer-motion";
import { AlertTriangle, ExternalLink, MessageCircle, Radio, Send, User, Youtube } from "lucide-react";

import { useStreamers, useToastError } from "@/hooks/use-data";
import { streamerEffectByKey } from "@/lib/streamer-effects";
import type { StreamerCard } from "@/lib/types";
import { cn, streamerContactHref } from "@/lib/utils";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StatTile } from "@/components/shared/StatTile";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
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
      <span className="fx-live inline-flex items-center gap-2 rounded-md border border-loss/50 bg-loss/15 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-loss">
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
  const checkedTime = streamer.lastCheckedAt
    ? new Date(streamer.lastCheckedAt).toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  const effect = streamerEffectByKey(streamer.effect);
  const EffectIcon = effect?.icon;

  return (
    <motion.article
      variants={CARD_VARIANTS}
      whileHover={{ y: -2 }}
      className={cn(
        "flex flex-col rounded-md border bg-card p-4 transition-colors",
        streamer.isLive ? "border-loss/40" : "border-border hover:border-border-strong",
        effect && `fx-card fx-card--${effect.key}`,
        effect && streamer.isLive && "fx-on"
      )}
    >
      <div className="flex items-center gap-3">
        <StreamerAvatar
          nickname={streamer.displayName}
          avatarUrl={streamer.thumbnailUrl}
          size="md"
          isLive={streamer.isLive}
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-lg font-bold uppercase tracking-wide">
            {streamer.displayName}
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {streamer.channelTitle ?? "YouTube канал"}
          </p>
          {streamer.userNickname && (
            <span className="mt-1 inline-flex items-center gap-1 rounded border border-border bg-accent px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
              <User className="h-2.5 w-2.5" />
              Игрок: {streamer.userNickname}
            </span>
          )}
        </div>
      </div>

      <div className="mt-3">
        <StatusBadge status={streamer.status} />
      </div>

      {streamer.isLive && streamer.liveTitle && (
        <div className="mt-3 flex items-start gap-2 rounded border border-loss/30 bg-loss/10 px-3 py-2">
          <Radio className="mt-0.5 h-4 w-4 shrink-0 text-white" />
          <p className="line-clamp-2 text-xs text-foreground/85">{streamer.liveTitle}</p>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3">
        <StatTile
          label="Подписчики"
          value={
            streamer.subscriberCount === null
              ? "—"
              : formatSubscribers(streamer.subscriberCount)
          }
          accent="brand"
        />
        <StatTile label="Статус проверки" value={checkedTime} />
      </div>

      <div className="mt-auto flex flex-col gap-2 pt-4">
        {streamer.isLive ? (
          <Button
            asChild
            className="w-full bg-brand font-display uppercase tracking-wider text-black hover:bg-brand-strong"
          >
            <a
              href={`${streamer.youtubeUrl}/live`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink />
              Смотреть трансляцию
            </a>
          </Button>
        ) : (
          <Button
            variant="outline"
            asChild
            className="w-full border-border bg-transparent font-display uppercase tracking-wider hover:border-brand/40 hover:text-brand"
          >
            <a href={streamer.youtubeUrl} target="_blank" rel="noopener noreferrer">
              Открыть канал
            </a>
          </Button>
        )}

        {streamer.contactType && streamer.contactValue && (
          <Button
            variant="outline"
            asChild
            className="w-full border-border bg-transparent font-display uppercase tracking-wider hover:border-brand/40 hover:text-brand"
          >
            <a
              href={streamerContactHref(streamer.contactType, streamer.contactValue)}
              target="_blank"
              rel="noopener noreferrer"
              title={
                streamer.contactType === "whatsapp"
                  ? "Написать в WhatsApp"
                  : "Написать в Telegram"
              }
            >
              {streamer.contactType === "whatsapp" ? (
                <MessageCircle aria-hidden="true" />
              ) : (
                <Send aria-hidden="true" />
              )}
              Написать
            </a>
          </Button>
        )}
      </div>

      {effect && EffectIcon && (
        <span aria-hidden="true" className="fx-corner" style={{ color: effect.color }}>
          <EffectIcon />
        </span>
      )}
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
      className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-10"
    >
      <SectionHeader
        title="Стримеры"
        badge="YouTube"
        subtitle="Аватарка и статус канала тянутся с YouTube в реальном времени: аватарка — из шапки канала, оффлайн ⇄ онлайн переключается сам каждые ~30 секунд. Нажми «Смотреть», чтобы перейти на трансляцию."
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
