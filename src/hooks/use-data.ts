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
  PlatformStats,
  PlayerProfile,
  PublicUser,
  StreamerCard,
  ZarubaHistoryEntry,
  WidgetLayoutConfig,
  WidgetLayoutItem,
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
    mutationFn: (vars: { nickname: string; password: string }) =>
      fetchJson<{ user: PublicUser }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["me"] }),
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

export function useStreamers() {
  return useQuery({
    queryKey: ["streamers"],
    queryFn: () => fetchJson<{ streamers: StreamerCard[] }>("/api/streamers"),
    refetchInterval: 15_000,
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

export function useNews() {
  return useQuery({
    queryKey: ["news"],
    queryFn: () => fetchJson<{ news: NewsCard[] }>("/api/news"),
    refetchInterval: 60_000,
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
  | { action: "revert" };

/** Live zaruba with rosters/rooms — manage tab, staff only. */
export function useZarubaManage(enabled: boolean) {
  return useQuery({
    queryKey: ["zaruba", "manage"],
    queryFn: () => fetchJson<{ zaruba: ZarubaManageState | null }>("/api/zaruba/active"),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
    enabled,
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

export function useZarubaWidgetStyle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      zarubaId: string;
      accent?: string;
      bg?: string;
      scale?: number;
      layout?: {
        keys?: Record<string, Partial<WidgetLayoutItem>>;
        animGlobal?: boolean;
        animPopScore?: boolean;
      };
      layoutReset?: boolean;
    }) =>
      fetchJson<{ ok: boolean }>(`/api/zaruba/${vars.zarubaId}/widget`, {
        method: "PATCH",
        body: JSON.stringify({
          accent: vars.accent,
          bg: vars.bg,
          scale: vars.scale,
          layout: vars.layout,
          layoutReset: vars.layoutReset,
        }),
      }),
    onSuccess: (_d, vars) => {
      qc.setQueryData<{ zaruba: ZarubaManageState | null }>(
        ["zaruba", "manage"],
        (old) =>
          old?.zaruba
            ? {
                zaruba: {
                  ...old.zaruba,
                  widget: {
                    accent: vars.accent ?? old.zaruba.widget.accent,
                    bg: vars.bg ?? old.zaruba.widget.bg,
                    scale:
                      typeof vars.scale === "number"
                        ? vars.scale
                        : old.zaruba.widget.scale,
                    layout: vars.layoutReset
                      ? null
                      : (() => {
                          const prev =
                            old.zaruba.widget.layout ??
                            ({ keys: {}, animGlobal: true, animPopScore: true } as WidgetLayoutConfig);
                          const next: WidgetLayoutConfig = {
                            ...prev,
                            keys: { ...prev.keys },
                          };
                          if (vars.layout?.keys) {
                            for (const [k, item] of Object.entries(vars.layout.keys)) {
                              next.keys[k] = { ...next.keys[k], ...item } as WidgetLayoutItem;
                            }
                          }
                          if (typeof vars.layout?.animGlobal === "boolean") {
                            next.animGlobal = vars.layout.animGlobal;
                          }
                          if (typeof vars.layout?.animPopScore === "boolean") {
                            next.animPopScore = vars.layout.animPopScore;
                          }
                          return next;
                        })(),
                  },
                },
              }
            : old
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
    onSuccess: (data) => {
      qc.setQueryData(["zaruba", "manage"], { zaruba: data.zaruba });
    },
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
    onSuccess: (data) => {
      qc.setQueryData(["zaruba", "manage"], { zaruba: data.zaruba });
    },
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
