"use client";

import { ExternalLink, Radio, Users, Youtube } from "lucide-react";
import { StreamerAvatar } from "@/components/shared/StreamerAvatar";
import { formatSubscribers } from "@/components/shared/AnimatedNumber";
import { useStreamers } from "@/hooks/use-data";

export function StreamerAccountPanel({ userId }: { userId: string }) {
  const { data } = useStreamers(true);
  const streamer = data?.streamers.find((item) => item.userId === userId);

  if (!streamer) return null;

  const videoId = streamer.isLive
    ? streamer.liveVideoId ?? streamer.latestStreamVideoId
    : streamer.latestStreamVideoId;
  const videoTitle = streamer.isLive
    ? streamer.liveTitle ?? streamer.latestStreamTitle
    : streamer.latestStreamTitle;
  const videoUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}`
    : streamer.youtubeUrl;

  return (
    <article className="mt-3 rounded-md border border-[#C988F5]/25 bg-[#C988F5]/[0.04] p-3">
      <div className="flex min-w-0 items-center gap-3">
        <StreamerAvatar
          nickname={streamer.displayName}
          avatarUrl={streamer.thumbnailUrl}
          size="sm"
          isLive={streamer.isLive}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Youtube className="h-3.5 w-3.5 shrink-0 text-[#D8A7FF]" aria-hidden="true" />
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#D8A7FF]">
              YouTube стримера
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
              <Users className="h-3 w-3" aria-hidden="true" />
              {streamer.subscriberCount === null
                ? "—"
                : formatSubscribers(streamer.subscriberCount)}
              <span>подписчиков</span>
            </span>
          </div>
          <p className="mt-1 truncate text-xs font-semibold">
            {streamer.channelTitle ?? streamer.displayName}
          </p>
        </div>
        <a
          href={streamer.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Открыть YouTube-канал ${streamer.displayName}`}
          title="Открыть YouTube-канал"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:border-[#D8A7FF]/50 hover:text-[#D8A7FF]"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {videoTitle && (
        <a
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-w-0 items-center gap-2 border-t border-border/70 pt-2.5 text-xs transition-colors hover:text-foreground"
        >
          <Radio
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 ${streamer.isLive ? "text-loss" : "text-muted-foreground"}`}
          />
          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {streamer.isLive ? "В эфире" : "Последний стрим"}
          </span>
          <span className="min-w-0 truncate">{videoTitle}</span>
          <ExternalLink className="ml-auto h-3 w-3 shrink-0 text-muted-foreground" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}
