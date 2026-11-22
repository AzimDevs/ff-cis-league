"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-12 w-12 text-sm",
  lg: "h-16 w-16 text-lg",
} as const;

export interface StreamerAvatarProps {
  nickname: string;
  /** Real YouTube channel avatar (from server scrape); initials fallback when null */
  avatarUrl?: string | null;
  size?: keyof typeof SIZES;
  /** Live: red pulsing ring + status dot */
  isLive?: boolean;
  className?: string;
}

/**
 * Streamer avatar: real YouTube channel picture pulled from the channel page
 * (refreshed server-side on every data cycle). Falls back to deterministic
 * initials when the avatar is missing or fails to load. LIVE adds a pulsing
 * red ring + status dot so the online/offline flip is visible at a glance.
 */
export function StreamerAvatar({
  nickname,
  avatarUrl,
  size = "md",
  isLive = false,
  className,
}: StreamerAvatarProps) {
  const [imageState, setImageState] = useState({ source: avatarUrl, failed: false });
  if (imageState.source !== avatarUrl) {
    setImageState({ source: avatarUrl, failed: false });
  }
  const showImage = Boolean(avatarUrl) && !imageState.failed;

  function hueOf(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
    return h;
  }

  const ring = isLive
    ? "border-2 border-loss shadow-[0_0_0_2px_rgba(239,68,68,0.25)]"
    : "border border-white/10";

  return (
    <span
      className={cn("relative inline-block shrink-0", SIZES[size], className)}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={avatarUrl as string}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setImageState({ source: avatarUrl, failed: true })}
          className={cn(
            "h-full w-full rounded-full bg-black object-cover",
            ring,
            !isLive && "grayscale-[35%]"
          )}
        />
      ) : (
        <span
          className={cn(
            "flex h-full w-full items-center justify-center rounded-full",
            "border border-white/10 font-display font-bold text-white/95",
            ring,
            !isLive && "grayscale-[35%]"
          )}
          style={{ backgroundColor: `hsl(${hueOf(nickname)} 38% 26%)` }}
        >
          {nickname.slice(0, 2).toUpperCase()}
        </span>
      )}

      {/* Status dot: red pulsing when live, neutral when checked-offline */}
      {isLive ? (
        <span
          className="pulse-live absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-loss"
          title="В эфире"
        />
      ) : (
        <span
          className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-zinc-600"
          title="Оффлайн"
        />
      )}
    </span>
  );
}
