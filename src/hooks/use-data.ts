"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/api-client";
import type {
  AdminSettings,
  AdminStreamerRow,
  AdminUserRow,
  DeveloperContacts,
  GuildCard,
  LeaderboardPlayer,
  MatchCard,
  NewsCard,
  NewsTag,
  PlatformStats,
  PlayerProfile,
  PublicUser,
  StreamerCard,
  ZarubaHistoryEntry,
  WidgetConfigState,
  WidgetIdleData,
  WidgetLayoutConfig,
  WidgetLayoutItem,
  WidgetUserConfig,
  ZarubaManageState,
  ZarubaSide,
  ZarubaState,
} from "@/lib/types";

/* ---------- auth ---------- */

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => fetchJson<{ user: PublicUser | null }>("/api/auth/me"),
    select: (d) => d.user,
  });
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { nickname: string; password: string }) =>
      fetchJson<{ user: PublicUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
}

export function useRegister() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { nickname: string; password: string; country?: string | null }) =>
      fetchJson<{ user: PublicUser }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
  });
}

/** Игрок сам указывает свою страну. Верификацию выставляет только админ. */
export function useSetCountry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (country: string | null) =>
      fetchJson<{ user: PublicUser }>("/api/profile/country", {
        method: "PATCH",
        body: JSON.stringify({ country }),
      }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      fetchJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
    onSuccess: () => {
      qc.setQueryData(["me"], { user: null });
      qc.invalidateQueries();
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (vars: { current: string; next: string }) =>
      fetchJson<{ ok: boolean }>("/api/auth/password", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
  });
}

/* ---------- public data ---------- */

export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: () => fetchJson<PlatformStats>("/api/stats"),
    refetchInterval: 60_000,
  });
}

export function useLeaderboard() {
  return useQuery({
    queryKey: ["leaderboard"],
    queryFn: () => fetchJson<{ players: LeaderboardPlayer[] }>("/api/leaderboard"),
  });
}

export function useGuilds() {
  return useQuery({
    queryKey: ["guilds"],
    queryFn: () => fetchJson<{ guilds: GuildCard[] }>("/api/guilds"),
  });
}

export function useStreamers(enabled = true) {
  return useQuery({
    queryKey: ["streamers"],
    queryFn: () => fetchJson<{ streamers: StreamerCard[] }>("/api/streamers"),
    enabled,
    refetchInterval: 30_000,
    // Keep polling even when the tab is hidden, so LIVE flips on its own
    // (streamers watch the platform while streaming in another window).
    refetchIntervalInBackground: true,
  });
}

export function useContacts() {
  return useQuery({
    queryKey: ["contacts"],
    queryFn: () => fetchJson<{ contacts: DeveloperContacts }>("/api/contacts"),
  });
}

export function useNews(limit = 12) {
  return useQuery({
    queryKey: ["news", limit],
    queryFn: () => fetchJson<{ news: NewsCard[] }>(`/api/news?limit=${limit}`),
    refetchInterval: 60_000,
  });
}

export function useCreateNews() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { tag: NewsTag; title: string; body: string }) =>
      fetchJson<{ news: NewsCard[] }>("/api/news", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["news"] });
      qc.invalidateQueries({ queryKey: ["admin", "news"] });
    },
  });
}

export function useMatches() {
  return useQuery({
    queryKey: ["matches"],
    queryFn: () => fetchJson<{ matches: MatchCard[] }>("/api/matches"),
    refetchInterval: 45_000,
  });
}

/* ---------- zaruba ---------- */

export type ZarubaRoomAction =
  | { action: "open"; playerANickname: string; playerBNickname: string }
  /** hs=true — раунд выигран хэдшотом (+1 к живому счётчику HS стороны). */
  | { action: "round"; side: ZarubaSide; delta: 1 | -1; hs?: boolean }
  /** Ручная правка счётчика хэдшотов открытой комнаты. */
  | { action: "hs"; side: ZarubaSide; delta: 1 | -1 }
  | { action: "tp"; playerId: string; reason: string; points: 1 | 2 }
  | { action: "no-show"; side: ZarubaSide; presentNickname?: string }
  | { action: "revert" };

/** Live zaruba with rosters/rooms — manage tab, staff only. */
export function useZarubaManage(enabled: boolean, userId: string | null) {
  return useQuery({
    queryKey: ["zaruba", "manage", userId],
    queryFn: () => fetchJson<{ zaruba: ZarubaManageState | null }>("/api/zaruba/active"),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    enabled: enabled && Boolean(userId),
  });
}

export function useZarubaHistory() {
  return useQuery({
    queryKey: ["zaruba", "history"],
    queryFn: () =>
      fetchJson<{ zarubas: ZarubaHistoryEntry[]; lives: ZarubaState[]; live: ZarubaState | null }>(
        "/api/zaruba",
      ),
    refetchInterval: 10_000,
    refetchIntervalInBackground: false,
  });
}

export function useAdminZarubaHistory(enabled = true) {
  return useQuery({
    queryKey: ["admin", "zarubas"],
    queryFn: () =>
      fetchJson<{ zarubas: ZarubaHistoryEntry[] }>("/api/admin/zarubas"),
    enabled,
  });
}

export function useCreateZaruba() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { guildAName: string; guildBName: string; format: number }) =>
      fetchJson<{ zaruba: ZarubaManageState | null }>("/api/zaruba", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zaruba"] }),
  });
}

export function useZarubaRoomAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { zarubaId: string } & ZarubaRoomAction) =>
      fetchJson<{ zaruba: ZarubaManageState | null }>(`/api/zaruba/${vars.zarubaId}/room`, {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    // Room actions touch only zaruba caches — no need to refetch everything.
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zaruba"] }),
  });
}

export function useCancelZaruba() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (zarubaId: string) =>
      fetchJson<{ zaruba: ZarubaManageState | null }>(`/api/zaruba/${zarubaId}/cancel`, {
        method: "POST",
      }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/* ---------- личный виджет OBS (стабильная ссылка) ---------- */

/** Персональный виджет + токен стабильной OBS-ссылки + активная заруба. */
export function useWidgetConfig(enabled: boolean, userId: string | null) {
  return useQuery({
    queryKey: ["widget", "config", userId],
    queryFn: () => fetchJson<WidgetConfigState>("/api/widget/config"),
    refetchInterval: 5000,
    enabled: enabled && Boolean(userId),
  });
}

/**
 * Изменение персонального виджета: общий стиль (акцент/фон/масштаб),
 * раскладка карточек, idle-подписи. Всё живёт на пользователе —
 * настройки переживают зарубы, OBS подхватывает за секунду.
 */
export function useWidgetConfigPatch(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      accent?: string;
      bg?: string;
      scale?: number;
      keys?: Record<string, Partial<WidgetLayoutItem>>;
      animGlobal?: boolean;
      animPopScore?: boolean;
      idle?: Partial<WidgetIdleData>;
      reset?: boolean;
    }) =>
      fetchJson<{ ok: boolean; config: WidgetUserConfig }>("/api/widget/config", {
        method: "PATCH",
        body: JSON.stringify({
          accent: vars.accent,
          bg: vars.bg,
          scale: vars.scale,
          keys: vars.keys,
          animGlobal: vars.animGlobal,
          animPopScore: vars.animPopScore,
          idle: vars.idle,
          reset: vars.reset,
        }),
      }),
    onSuccess: (data) => {
        qc.setQueryData(["widget", "config", userId], (old: WidgetConfigState | undefined) =>
        old ? { ...old, config: data.config } : old
      );
    },
  });
}

/** Roster editing: fix a player's nickname or drop someone who has not played yet. */
export function useZarubaRosterEdit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { zarubaId: string; playerId: string; nickname?: string; remove?: boolean }) =>
      fetchJson<{ zaruba: ZarubaManageState | null }>(`/api/zaruba/${vars.zarubaId}/roster`, {
        method: "PATCH",
        body: JSON.stringify({
          playerId: vars.playerId,
          nickname: vars.nickname,
          remove: vars.remove,
        }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zaruba", "manage"] }),
  });
}

/** Attach/detach the stream link; the current staff account gets bound to the zaruba. */
export function useZarubaStream() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { zarubaId: string; url: string | null }) =>
      fetchJson<{ zaruba: ZarubaManageState | null }>(`/api/zaruba/${vars.zarubaId}/stream`, {
        method: "POST",
        body: JSON.stringify({ url: vars.url }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zaruba", "manage"] }),
  });
}

/** Public profile of another player (stats, matches, ELO history). */
export function usePlayerProfile(id: string | null) {
  return useQuery({
    queryKey: ["player", id],
    queryFn: () => fetchJson<PlayerProfile>(`/api/players/${id}`),
    enabled: Boolean(id),
  });
}

/** Upload (data URL) or remove the current user's avatar. */
export function useSetAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { image?: string; remove?: boolean }) =>
      vars.remove
        ? fetchJson<{ ok: boolean }>("/api/auth/avatar", { method: "DELETE" })
        : fetchJson<{ ok: boolean }>("/api/auth/avatar", {
            method: "POST",
            body: JSON.stringify({ image: vars.image }),
          }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Set (or clear) the device platform of the logged-in player. */
export function useSetPlatform() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { platform: string | null }) =>
      fetchJson<{ ok: boolean }>("/api/auth/platform", {
        method: "POST",
        body: JSON.stringify({ platform: vars.platform }),
      }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Upload (data URL) or remove the profile banner. Streamer/admin only. */
export function useSetBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { image?: string; remove?: boolean }) =>
      vars.remove
        ? fetchJson<{ ok: boolean }>("/api/profile/banner", { method: "DELETE" })
        : fetchJson<{ ok: boolean }>("/api/profile/banner", {
            method: "POST",
            body: JSON.stringify({ image: vars.image }),
          }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Choose a card effect for the linked streamer channel. */
export function useSetStreamerEffect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { effect: string | null }) =>
      fetchJson<{ ok: boolean }>("/api/streamers/effect", {
        method: "PATCH",
        body: JSON.stringify({ effect: vars.effect }),
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["streamers"] }),
        qc.invalidateQueries({ queryKey: ["streamers", "effect"] }),
      ]);
    },
  });
}

/** Current card effect of the logged-in streamer (null when none). */
export function useStreamerEffect(enabled: boolean, userId: string | null) {
  return useQuery({
    queryKey: ["streamers", "effect", userId],
    queryFn: () =>
      fetchJson<{ effect: string | null; linked: boolean }>("/api/streamers/effect"),
    enabled: enabled && Boolean(userId),
  });
}

export function useStreamerProfile(enabled: boolean, userId: string | null) {
  return useQuery({
    queryKey: ["streamers", "profile", userId],
    queryFn: () =>
      fetchJson<{
        profile: Pick<StreamerCard, "youtubeUrl" | "contactType" | "contactValue"> | null;
      }>("/api/streamers/profile"),
    enabled: enabled && Boolean(userId),
  });
}

export function useUpdateStreamerProfile(userId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      youtubeUrl: string;
      contactType: "none" | "telegram" | "whatsapp";
      contactValue: string;
    }) =>
      fetchJson<{ ok: boolean }>("/api/streamers/profile", {
        method: "PATCH",
        body: JSON.stringify(vars),
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["streamers"] }),
        qc.invalidateQueries({ queryKey: ["streamers", "profile", userId] }),
      ]);
    },
  });
}

/* ---------- admin ---------- */

export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "users"],
    queryFn: () => fetchJson<{ users: AdminUserRow[] }>("/api/admin/users"),
    enabled,
  });
}

export function useAdminStreamers(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "streamers"],
    queryFn: () =>
      fetchJson<{ streamers: AdminStreamerRow[] }>("/api/admin/streamers"),
    enabled,
  });
}

export function useAdminSettings(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => fetchJson<AdminSettings>("/api/admin/settings"),
    enabled,
  });
}

export function useAdminNews(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "news"],
    queryFn: () => fetchJson<{ news: NewsCard[] }>("/api/admin/news"),
    enabled,
  });
}

export function useAdminMatches(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "matches"],
    queryFn: () => fetchJson<{ matches: MatchCard[] }>("/api/admin/matches"),
    enabled,
  });
}

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function useToastError() {
  return (error: unknown, fallback = "Что-то пошло не так") => {
    const message = error instanceof Error ? error.message : fallback;
    toast.error(message);
  };
}
