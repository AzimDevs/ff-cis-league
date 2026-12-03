"use client";

import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
  xl: "h-20 w-20",
} as const;

export interface PlayerAvatarProps {
  nickname: string;
  size?: keyof typeof SIZES;
  className?: string;
  /** When id + hasAvatar are given, the uploaded picture is loaded from the API. */
  playerId?: string;
  hasAvatar?: boolean;
  /** Cache-busting timestamp (user.avatarUpdatedAt). */
  version?: number | null;
}

/**
 * Player avatar, WhatsApp-style: a custom uploaded photo when the player
 * has one, otherwise the classic "no photo" silhouette placeholder.
 * Always rendered as a circle.
 */
export function PlayerAvatar({
  nickname,
  size = "md",
  className,
  playerId,
  hasAvatar = false,
  version = null,
}: PlayerAvatarProps) {
  const box = cn(
    "shrink-0 select-none overflow-hidden rounded-full",
    SIZES[size],
    className
  );

  if (playerId && hasAvatar) {
    const src = `/api/players/${playerId}/avatar${version ? `?v=${version}` : ""}`;
    return (
      <img
        src={src}
        alt={`Аватар игрока ${nickname}`}
        loading="lazy"
        className={cn(box, "border border-border bg-surface-3 object-cover")}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={`У игрока ${nickname} нет аватарки`}
      className={cn(box, "block border border-border bg-surface-3")}
    >
      <DefaultSilhouette />
    </span>
  );
}

/** Default "no photo" placeholder — the familiar bitten-donut silhouette. */
function DefaultSilhouette() {
  return (
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="50" cy="50" r="50" fill="var(--bg-surface-3)" />
      <circle cx="50" cy="37" r="16" fill="var(--text-muted)" />
      <path
        d="M23 100v-11c0-15 12.1-27 27-27s27 12 27 27v11H23z"
        fill="var(--text-muted)"
      />
    </svg>
  );
}
