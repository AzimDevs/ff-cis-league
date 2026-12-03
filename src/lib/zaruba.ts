// Server-side zaruba logic: rooms, stages, ТП and guild stats.
// ЗАРУБА — guild vs guild, goal 4/6/8/10/12/16. Guilds and players are
// auto-created from the names the streamer types — no pre-registration.
import crypto from "crypto";
import { Prisma, type Zaruba as DbZaruba } from "@prisma/client";
import { db } from "@/lib/db";
import { hashPassword, type SessionUser } from "@/lib/auth";
import { displayElo, getLevel, eloDeltaForMatch, winrate } from "@/lib/elo";
import { getTopRankMap } from "@/lib/serialize";
import {
  BODY_TP_LIMIT,
  MIN_HS,
  ROOM_WIN_SCORE,
  TP_REASONS as TP_PRESETS,
  ZARUBA_FORMATS as FORMATS,
} from "@/lib/zaruba-constants";
import {
  isPreviousWidgetLayout,
  isPreviousWidgetLayoutJson,
  migrateWidgetLayoutItem,
  WIDGET_DEFAULT_ACCENT,
  WIDGET_DEFAULT_BG_OPACITY,
  WIDGET_DEFAULT_LAYOUT,
  WIDGET_LAYOUT_KEYS,
  type WidgetLayoutKey,
} from "@/lib/widget-layout";
import type {
  WidgetAnimStyle,
  WidgetCardSkin,
  WidgetGuildCard,
  WidgetIdleData,
  WidgetLayoutConfig,
  WidgetLayoutItem,
  WidgetLayoutMap,
  WidgetPlayerCard,
  WidgetPlayerFields,
  WidgetUserConfig,
  ZarubaHistoryEntry,
  ZarubaManageState,
  ZarubaManagePlayer,
  ZarubaRoomRow,
  ZarubaSide,
  ZarubaState,
} from "@/lib/types";
import { WIDGET_ANIM_STYLES, WIDGET_CARD_SKINS } from "@/lib/types";

export { ROOM_WIN_SCORE, MIN_HS };

export const ZARUBA_FORMATS = FORMATS;

/** Preset ТП reasons; the streamer may also type a custom one. */
export const TP_REASONS = TP_PRESETS;

const sideOf = (s: ZarubaSide) => (s === "A" ? "A" : "B");

/* ------------------------------------------------------------------ */
/* Widget layout: positions/sizes/scale/visibility live on the server   */
/* ------------------------------------------------------------------ */

export const WIDGET_KEYS = WIDGET_LAYOUT_KEYS;

export type WidgetKey = WidgetLayoutKey;

/** Player-card keys — the only widgets with per-field visibility. */
const PLAYER_KEYS: readonly string[] = ["playerA", "playerB"];

const PLAYER_FIELDS = [
  "wr",
  "wins",
  "losses",
  "matches",
  "hsPerMatch",
  "streak",
  "elo",
  "spark",
  "rank",
  "level",
  "hs",
] as const;

function defaultLayoutItem(key: WidgetKey): WidgetLayoutItem {
  return { ...WIDGET_DEFAULT_LAYOUT[key] };
}

function parseFields(v: unknown): WidgetPlayerFields | undefined {
  if (!v || typeof v !== "object") return undefined;
  const out: WidgetPlayerFields = {};
  let any = false;
  for (const f of PLAYER_FIELDS) {
    const val = (v as Record<string, unknown>)[f];
    if (typeof val === "boolean") {
      out[f] = val;
      any = true;
    }
  }
  return any ? out : undefined;
}

function parseWidgetSkin(value: unknown): WidgetCardSkin {
  return WIDGET_CARD_SKINS.find((skin) => skin === value) ?? "arena";
}

/** Parse and validate the stored layout JSON (null -> default positions). */
export function parseWidgetLayout(raw: string | null): WidgetLayoutConfig | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as {
      keys?: Record<string, unknown>;
      animGlobal?: unknown;
      animPopScore?: unknown;
    };
    if (!data || typeof data !== "object" || !data.keys) return null;
    const keys: WidgetLayoutMap = {};
    const migrateDefaults = isPreviousWidgetLayout(data.keys);
    for (const k of WIDGET_KEYS) {
      const rawItem = data.keys[k] as Partial<WidgetLayoutItem> | undefined;
      if (!rawItem || typeof rawItem !== "object") continue;
      const it = migrateDefaults ? migrateWidgetLayoutItem(k, rawItem) : rawItem;
      const def = defaultLayoutItem(k);
      const defW = def.w ?? 0;
      const defH = def.h ?? 0;
      const ws = clampNum(it.ws, 0.4, 3, 1);
      // Old items had no px box: derive width from the em composition (w = default * ws)
      // so legacy drag-resized cards keep their proportions.
      const w =
        it.w !== undefined ? clampNum(it.w, 0, 2000, defW) : Math.round(defW * ws);
      keys[k] = {
        x: clampNum(it.x, 0, 100, 0),
        y: clampNum(it.y, 0, 100, 0),
        ws,
        on: it.on !== false,
        w,
        h: it.h !== undefined ? clampNum(it.h, 0, 2000, defH) : defH,
        zoom: clampNum(it.zoom, 0.4, 3, 1),
        bgOpacity: clampNum(it.bgOpacity, 0, 1, def.bgOpacity ?? WIDGET_DEFAULT_BG_OPACITY),
        accent:
          typeof it.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(it.accent)
            ? it.accent
            : "",
        skin: parseWidgetSkin(it.skin),
        borderWidth: clampNum(it.borderWidth, 0, 8, def.borderWidth ?? 1),
        borderRadius: clampNum(it.borderRadius, 0, 32, def.borderRadius ?? 8),
        glowIntensity: clampNum(it.glowIntensity, 0, 2, def.glowIntensity ?? 0),
        glowSpeed: clampNum(it.glowSpeed, 0.5, 12, def.glowSpeed ?? 2.8),
        rgbSpeed: clampNum(it.rgbSpeed, 1, 20, def.rgbSpeed ?? 7),
        anim: (WIDGET_ANIM_STYLES as readonly string[]).includes(it.anim as string)
          ? (it.anim as WidgetAnimStyle)
          : def.anim ?? "none",
        animSpeed: clampNum(it.animSpeed, 150, 3000, def.animSpeed ?? 220),
        fields: PLAYER_KEYS.includes(k) ? parseFields(it.fields) : undefined,
      };
    }
    if (Object.keys(keys).length === 0) return null;
    return {
      keys,
      animGlobal: data.animGlobal !== false,
      animPopScore: data.animPopScore !== false,
    };
  } catch {
    return null;
  }
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
  return Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
}

/**
 * Merge a partial layout patch into the stored one (per-widget fields +
 * global animation switches). reset -> back to the built-in default
 * composition (widgetLayout = null).
 */
export async function updateWidgetLayout(
  zarubaId: string,
  patch: {
    keys?: Record<string, Partial<WidgetLayoutItem>>;
    animGlobal?: boolean;
    animPopScore?: boolean;
    reset?: boolean;
  },
): Promise<void> {
  if (patch.reset) {
    await db.zaruba.update({ where: { id: zarubaId }, data: { widgetLayout: null } });
    return;
  }
  if (
    (!patch.keys || typeof patch.keys !== "object") &&
    typeof patch.animGlobal !== "boolean" &&
    typeof patch.animPopScore !== "boolean"
  ) {
    return;
  }

  const current = parseWidgetLayout(
    (await db.zaruba.findUnique({ where: { id: zarubaId }, select: { widgetLayout: true } }))
      ?.widgetLayout ?? null,
  );
  const keys: WidgetLayoutMap = current ? { ...current.keys } : {};
  if (patch.keys && typeof patch.keys === "object") {
    for (const [k, item] of Object.entries(patch.keys)) {
      if (!(WIDGET_KEYS as readonly string[]).includes(k)) continue;
      const prev: WidgetLayoutItem = keys[k] ?? defaultLayoutItem(k as WidgetKey);
      keys[k] = {
        x: clampNum(item.x ?? prev.x, 0, 100, prev.x),
        y: clampNum(item.y ?? prev.y, 0, 100, prev.y),
        ws: clampNum(item.ws ?? prev.ws, 0.4, 3, prev.ws),
        on: item.on ?? prev.on,
        w: clampNum(item.w ?? prev.w ?? 0, 0, 2000, prev.w ?? 0),
        h: clampNum(item.h ?? prev.h ?? 0, 0, 2000, prev.h ?? 0),
        zoom: clampNum(item.zoom ?? prev.zoom ?? 1, 0.4, 3, prev.zoom ?? 1),
        bgOpacity: clampNum(
          item.bgOpacity ?? prev.bgOpacity ?? WIDGET_DEFAULT_BG_OPACITY,
          0,
          1,
          prev.bgOpacity ?? WIDGET_DEFAULT_BG_OPACITY,
        ),
        accent:
          item.accent !== undefined
            ? typeof item.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(item.accent)
              ? item.accent
              : ""
            : prev.accent ?? "",
        skin: parseWidgetSkin(item.skin ?? prev.skin),
        borderWidth: clampNum(item.borderWidth ?? prev.borderWidth, 0, 8, prev.borderWidth ?? 1),
        borderRadius: clampNum(item.borderRadius ?? prev.borderRadius, 0, 32, prev.borderRadius ?? 8),
        glowIntensity: clampNum(item.glowIntensity ?? prev.glowIntensity, 0, 2, prev.glowIntensity ?? 0),
        glowSpeed: clampNum(item.glowSpeed ?? prev.glowSpeed, 0.5, 12, prev.glowSpeed ?? 2.8),
        rgbSpeed: clampNum(item.rgbSpeed ?? prev.rgbSpeed, 1, 20, prev.rgbSpeed ?? 7),
        anim: (WIDGET_ANIM_STYLES as readonly string[]).includes(item.anim as string)
          ? (item.anim as WidgetAnimStyle)
          : prev.anim ?? "none",
        animSpeed: clampNum(item.animSpeed ?? prev.animSpeed, 150, 3000, prev.animSpeed ?? 220),
        fields:
          PLAYER_KEYS.includes(k) && item.fields !== undefined
            ? parseFields(item.fields)
            : prev.fields,
      };
    }
  }
  await db.zaruba.update({
    where: { id: zarubaId },
    data: {
      widgetLayout: JSON.stringify({
        keys,
        animGlobal:
          typeof patch.animGlobal === "boolean" ? patch.animGlobal : current?.animGlobal ?? true,
        animPopScore:
          typeof patch.animPopScore === "boolean"
            ? patch.animPopScore
            : current?.animPopScore ?? true,
      }),
    },
  });
}

/** Trim, collapse spaces, clamp length — common normalization for typed names. */
function cleanName(raw: string, label: string, min = 2, max = 32): string {
  const clean = raw.trim().replace(/\s+/g, " ").slice(0, max);
  if (clean.length < min) {
    throw new Error(`${label}: минимум ${min} символа`);
  }
  return clean;
}

/* ------------------------------------------------------------------ */
/* Find-or-create: guilds and players are created once from a name     */
/* ------------------------------------------------------------------ */

async function findGuildByName(name: string) {
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Guild" WHERE lower(name) = lower(${name}) LIMIT 1`;
  if (rows.length === 0) return null;
  return db.guild.findUnique({ where: { id: rows[0].id } });
}

/** Guilds are created once: the streamer just types a name. */
export async function findOrCreateGuild(rawName: string) {
  const name = cleanName(rawName, "Название гильдии");
  const existing = await findGuildByName(name);
  if (existing) return existing;
  try {
    return await db.guild.create({ data: { name } });
  } catch {
    // Lost a create race — the guild already exists.
    const again = await findGuildByName(name);
    if (again) return again;
    throw new Error("Не удалось создать гильдию");
  }
}

async function findUserByName(name: string) {
  const exact = await db.user.findUnique({ where: { nickname: name } });
  if (exact) return exact;
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "User" WHERE lower(nickname) = lower(${name}) LIMIT 1`;
  if (rows.length === 0) return null;
  return db.user.findUnique({ where: { id: rows[0].id } });
}

/**
 * Players are created once too: if there is no card for the typed name,
 * a fresh one appears with zero stats (no password — it is a stat card).
 */
async function findOrCreatePlayer(rawNickname: string) {
  const nickname = cleanName(rawNickname, "Имя игрока", 2, 24);
  const existing = await findUserByName(nickname);
  if (existing) {
    if (existing.role === "ADMIN") {
      throw new Error("Администраторы не могут участвовать в игровых матчах");
    }
    return existing;
  }
  try {
    return await db.user.create({
      data: {
        nickname,
        password: hashPassword(crypto.randomBytes(24).toString("hex")),
        role: "PLAYER",
      },
    });
  } catch {
    const again = await findUserByName(nickname);
    if (again) return again;
    throw new Error("Не удалось создать карточку игрока");
  }
}

/* ------------------------------------------------------------------ */
/* Guild stats for widgets                                             */
/* ------------------------------------------------------------------ */

/**
 * Победы гильдии — это зарубы, выигранные у ДРУГИХ гильдий,
 * а не сумма личных побед игроков. Одна выборка — карта для всех гильдий.
 */
export async function guildZarubaStats(): Promise<
  Map<string, { wins: number; total: number; streak: number }>
> {
  const rows = await db.zaruba.findMany({
    where: { status: "finished", winnerGuildId: { not: null } },
    orderBy: { updatedAt: "desc" },
    select: { guildAId: true, guildBId: true, winnerGuildId: true },
    take: 1000,
  });
  const map = new Map<string, { wins: number; total: number; streak: number }>();
  const touch = (id: string) => {
    let e = map.get(id);
    if (!e) {
      e = { wins: 0, total: 0, streak: 0 };
      map.set(id, e);
    }
    return e;
  };
  for (const r of rows) {
    // rows ordered newest-first; streak counts consecutive wins from the top.
    const a = touch(r.guildAId);
    const b = touch(r.guildBId);
    a.total += 1;
    b.total += 1;
    if (r.winnerGuildId === r.guildAId) {
      a.wins += 1;
      a.streak += 1;
    } else if (r.winnerGuildId === r.guildBId) {
      b.wins += 1;
      b.streak += 1;
    }
  }
  return map;
}

export async function guildWidgetCard(guildId: string): Promise<WidgetGuildCard> {
  const guild = await db.guild.findUnique({
    where: { id: guildId },
    select: {
      id: true,
      name: true,
      members: { where: { role: { not: "ADMIN" } }, select: { elo: true } },
    },
  });

  const finished = await db.zaruba.findMany({
    where: {
      status: "finished",
      OR: [{ guildAId: guildId }, { guildBId: guildId }],
    },
    orderBy: { updatedAt: "desc" },
    select: { winnerGuildId: true },
    take: 100,
  });

  const total = finished.length;
  const wins = finished.filter((z) => z.winnerGuildId === guildId).length;

  // Streak: consecutive wins from the most recent zaruba.
  let streak = 0;
  for (const z of finished) {
    if (z.winnerGuildId === guildId) streak += 1;
    else break;
  }

  const members = guild?.members ?? [];
  const storedAvgElo =
    members.length > 0
      ? Math.round(members.reduce((s, m) => s + m.elo, 0) / members.length)
      : 0;
  const avgElo = displayElo(storedAvgElo);

  return {
    id: guildId,
    name: guild?.name ?? "—",
    membersCount: members.length,
    zarubaWins: wins,
    zarubaTotal: total,
    winrate: winrate(wins, total - wins),
    streak,
    avgElo,
  };
}

/* ------------------------------------------------------------------ */
/* Player widget card (stats + reconstructed ELO curve)                */
/* ------------------------------------------------------------------ */

async function playerWidgetCard(
  userId: string,
  rankMap: Map<string, number>,
): Promise<WidgetPlayerCard | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      nickname: true,
      role: true,
      elo: true,
      wins: true,
      losses: true,
      winStreak: true,
      headshots: true,
      hasAvatar: true,
      avatarUpdatedAt: true,
      matchesWon: { select: { eloDelta: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 12 },
      matchesLost: { select: { eloDelta: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 12 },
    },
  });
  if (!user || user.role === "ADMIN") return null;

  // Reconstruct the ELO curve backwards from the current value.
  const events = [
    ...user.matchesWon.map((m) => ({ at: m.createdAt, delta: m.eloDelta, won: true })),
    ...user.matchesLost.map((m) => ({ at: m.createdAt, delta: m.eloDelta, won: false })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  let elo = user.elo;
  const series: number[] = [elo];
  for (const e of events) {
    elo += e.won ? -e.delta : e.delta;
    series.unshift(elo);
  }
  const eloHistory = series.slice(-11).map(displayElo);

  return {
    id: user.id,
    nickname: user.nickname,
    elo: displayElo(user.elo),
    level: getLevel(displayElo(user.elo)),
    winrate: winrate(user.wins, user.losses),
    wins: user.wins,
    losses: user.losses,
    winStreak: user.winStreak,
    headshots: user.headshots,
    rank: rankMap.get(user.id) ?? null,
    hasAvatar: user.hasAvatar,
    avatarVersion: user.avatarUpdatedAt ? user.avatarUpdatedAt.getTime() : null,
    eloHistory,
  };
}

/* ------------------------------------------------------------------ */
/* State builders                                                      */
/* ------------------------------------------------------------------ */

function roomRow(r: {
  id: string;
  stage: number;
  playerAId: string | null;
  playerASnapshot: string | null;
  playerBId: string | null;
  playerBSnapshot: string | null;
  scoreA: number;
  scoreB: number;
  hsA: number;
  hsB: number;
  winnerSide: string;
  tpPlayerId: string | null;
  tpReason: string | null;
  createdAt: Date;
  playerA: { nickname: string } | null;
  playerB: { nickname: string } | null;
}): ZarubaRoomRow {
  const noShow = r.tpReason === "ТП за неявку";
  const nickname = (snapshot: string | null, player: { nickname: string } | null) => {
    const name = (snapshot?.trim() ? snapshot : player?.nickname ?? "").trim();
    if (!noShow) return name;
    return name.replace(/^ТП(?:\s*[·!]\s*)?/i, "").trim() || player?.nickname?.trim() || "?";
  };
  return {
    id: r.id,
    stage: r.stage,
    playerAId: r.playerAId,
    playerANickname: nickname(r.playerASnapshot, r.playerA),
    playerBId: r.playerBId,
    playerBNickname: nickname(r.playerBSnapshot, r.playerB),
    scoreA: r.scoreA,
    scoreB: r.scoreB,
    hsA: r.hsA,
    hsB: r.hsB,
    winnerSide: (r.winnerSide === "B" ? "B" : "A") as ZarubaSide,
    tpPlayerId: r.tpPlayerId,
    tpReason: r.tpReason,
    createdAt: r.createdAt.toISOString(),
  };
}

async function widgetState(z: {
  id: string;
  status: string;
  format: number;
  stage: number;
  scoreA: number;
  scoreB: number;
  guildAId: string;
  guildBId: string;
  winnerGuildId: string | null;
  roomStage: number;
  roomPlayerAId: string | null;
  roomPlayerBId: string | null;
  roomScoreA: number;
  roomScoreB: number;
  roomOpenedAt: Date | null;
  widgetAccent: string;
  widgetBg: string;
  widgetScale: number;
  widgetLayout: string | null;
  streamUrl: string | null;
  streamerId: string | null;
  createdById: string | null;
  updatedAt: Date;
}): Promise<ZarubaState> {
  const [guildA, guildB, lastRoom, streamer] = await Promise.all([
    guildWidgetCard(z.guildAId),
    guildWidgetCard(z.guildBId),
    db.zarubaRoom.findFirst({
      where: { zarubaId: z.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        winnerSide: true,
        tpPlayerId: true,
        tpReason: true,
        createdAt: true,
        playerAId: true,
        playerBId: true,
        playerASnapshot: true,
        playerBSnapshot: true,
        playerA: { select: { nickname: true } },
        playerB: { select: { nickname: true } },
      },
    }),
    z.streamerId
      ? db.user.findUnique({
          where: { id: z.streamerId },
          select: { id: true, nickname: true, hasAvatar: true, avatarUpdatedAt: true },
        })
      : Promise.resolve(null),
  ]);

  const rankMap = await getTopRankMap();
  const [playerA, playerB] = await Promise.all([
    z.roomPlayerAId ? playerWidgetCard(z.roomPlayerAId, rankMap) : null,
    z.roomPlayerBId ? playerWidgetCard(z.roomPlayerBId, rankMap) : null,
  ]);

  // Личная композиция владельца зарубы сильнее столбцов конкретной зарубы:
  // стример настраивает виджет один раз, и все его зарубы выглядят одинаково.
  const ownerId = z.streamerId ?? z.createdById;
  const owner = ownerId
    ? await db.user.findUnique({ where: { id: ownerId }, select: { widgetCfg: true } })
    : null;
  const ownerCfg = owner?.widgetCfg ? parseUserWidgetCfg(owner.widgetCfg) : null;
  const layout = ownerCfg
    ? { keys: ownerCfg.keys, animGlobal: ownerCfg.animGlobal, animPopScore: ownerCfg.animPopScore }
    : parseWidgetLayout(z.widgetLayout);
  const previousDefaults = !ownerCfg && isPreviousWidgetLayoutJson(z.widgetLayout);

  return {
    id: z.id,
    status: z.status === "finished" ? "finished" : "live",
    format: z.format,
    stage: z.stage,
    scoreA: z.scoreA,
    scoreB: z.scoreB,
    guildA,
    guildB,
    winnerGuildId: z.winnerGuildId,
    room: {
      open: Boolean(z.roomPlayerAId && z.roomPlayerBId),
      stage: z.roomStage,
      scoreA: z.roomScoreA,
      scoreB: z.roomScoreB,
      playerA,
      playerB,
    },
    lastRoom:
      lastRoom && z.status === "live"
        ? {
            id: lastRoom.id,
            winnerId:
              lastRoom.winnerSide === "A" ? lastRoom.playerAId : lastRoom.playerBId,
            winnerNickname:
              lastRoom.winnerSide === "A"
                ? (lastRoom.playerA?.nickname ?? lastRoom.playerASnapshot ?? "ТП").replace(/^ТП(?:\s*[·!]\s*)?/i, "") || "?"
                : (lastRoom.playerB?.nickname ?? lastRoom.playerBSnapshot ?? "ТП").replace(/^ТП(?:\s*[·!]\s*)?/i, "") || "?",
            tpPlayerId: lastRoom.tpPlayerId,
            tpReason: lastRoom.tpReason,
            endedAt: lastRoom.createdAt.toISOString(),
          }
        : null,
    streamUrl: z.streamUrl,
    streamer: streamer
      ? {
          id: streamer.id,
          nickname: streamer.nickname,
          hasAvatar: streamer.hasAvatar,
          avatarVersion: streamer.avatarUpdatedAt ? streamer.avatarUpdatedAt.getTime() : null,
        }
      : null,
    widget: {
      accent:
        ownerCfg
          ? ownerCfg.accent
          : previousDefaults && z.widgetAccent.toUpperCase() === "#FFDD00"
            ? WIDGET_DEFAULT_ACCENT
            : z.widgetAccent,
      bg: ownerCfg ? ownerCfg.bg : z.widgetBg,
      scale:
        ownerCfg
          ? ownerCfg.scale
          : previousDefaults && z.widgetScale === 1.25
            ? 1
            : z.widgetScale,
      layout,
    },
    updatedAt: z.updatedAt.toISOString(),
  };
}

/** Public state polled by the OBS widget. */
export async function getZarubaState(zarubaId: string): Promise<ZarubaState | null> {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!z) return null;
  return widgetState(z);
}

/** Full state for the manage tab (state + rosters + room history). */
export async function getZarubaManageState(zarubaId: string): Promise<ZarubaManageState | null> {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!z) return null;

  const state = await widgetState(z);

  const [roster, rooms] = await Promise.all([
    db.zarubaPlayer.findMany({
      where: { zarubaId: z.id },
      orderBy: { id: "asc" },
      include: { user: { select: { id: true, nickname: true, elo: true, role: true } } },
    }),
    db.zarubaRoom.findMany({
      where: { zarubaId: z.id },
      orderBy: { createdAt: "asc" },
      include: {
        playerA: { select: { nickname: true } },
        playerB: { select: { nickname: true } },
      },
    }),
  ]);

  const players: ZarubaManagePlayer[] = roster.filter((p) => p.user.role !== "ADMIN").map((p) => ({
    id: p.id,
    userId: p.userId,
    nickname: p.user.nickname,
    elo: displayElo(p.user.elo),
    side: (p.side === "B" ? "B" : "A") as ZarubaSide,
    playedStage: p.playedStage,
    roomsWon: p.roomsWon,
    roomsLost: p.roomsLost,
    tpCount: p.tpCount,
  }));

  return { ...state, roomHsA: z.roomHsA, roomHsB: z.roomHsB, players, rooms: rooms.map(roomRow) };
}

/* ------------------------------------------------------------------ */
/* Mutations                                                           */
/* ------------------------------------------------------------------ */

/** Create a zaruba: two typed guild names (auto-created) + the goal. */
export async function createZaruba(input: {
  guildAName: string;
  guildBName: string;
  format: number;
  createdById: string;
}): Promise<string> {
  const nameA = cleanName(input.guildAName, "Название гильдии 1");
  const nameB = cleanName(input.guildBName, "Название гильдии 2");
  if (nameA.toLowerCase() === nameB.toLowerCase()) {
    throw new Error("Гильдии должны быть разными");
  }
  if (!ZARUBA_FORMATS.includes(input.format as (typeof ZARUBA_FORMATS)[number])) {
    throw new Error("Цель зарубы: 4, 6, 8, 10, 12 или 16 очков");
  }

  // У каждого стримера/админа — своя заруба: чужие активные зарубы не мешают
  // открыть свою (у одного владельца активна только одна).
  const ownLive = await db.zaruba.findFirst({
    where: { status: "live", createdById: input.createdById },
    select: { id: true },
  });
  if (ownLive) {
    throw new Error("У тебя уже есть активная заруба — заверши или отмени её");
  }

  const [guildA, guildB] = await Promise.all([
    findOrCreateGuild(nameA),
    findOrCreateGuild(nameB),
  ]);

  const zaruba = await db.zaruba.create({
    data: {
      guildAId: guildA.id,
      guildANameSnapshot: nameA,
      guildBId: guildB.id,
      guildBNameSnapshot: nameB,
      format: input.format,
      createdById: input.createdById,
    },
  });

  return zaruba.id;
}

async function loadLive(zarubaId: string) {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!z) throw new Error("Заруба не найдена");
  if (z.status !== "live") throw new Error("Заруба уже завершена");
  return z;
}

export type ZarubaAccess =
  | { ok: true; zaruba: DbZaruba }
  | { ok: false; status: 403 | 404; message: string };

/**
 * Права на конкретную зарубу: админ — ко всем, стример — только к своим
 * (созданным им или привязанным по ссылке на стрим).
 */
export async function zarubaAccess(
  zarubaId: string,
  user: SessionUser,
): Promise<ZarubaAccess> {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!z) return { ok: false, status: 404, message: "Заруба не найдена" };
  if (user.role !== "ADMIN" && z.createdById !== user.id && z.streamerId !== user.id) {
    return {
      ok: false,
      status: 403,
      message: "Это заруба другого стримера — доступ есть у её владельца и админа",
    };
  }
  return { ok: true, zaruba: z };
}

/**
 * Open a room by two typed player names. Missing players get fresh cards
 * (0 wins, 0 streak) and join the zaruba roster on the typed side.
 */
export async function openRoom(
  zarubaId: string,
  playerANickname: string,
  playerBNickname: string
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (z.roomPlayerAId && z.roomPlayerBId) {
    throw new Error("Комната уже открыта — завершите её сначала");
  }

  const userA = await findOrCreatePlayer(playerANickname);
  const userB = await findOrCreatePlayer(playerBNickname);
  if (userA.id === userB.id) {
    throw new Error("Нужны два разных игрока — по одному от каждой гильдии");
  }

  // Roster entries are created on first entry; a player always keeps his side.
  const ensure = async (userId: string, side: ZarubaSide) => {
    let row = await db.zarubaPlayer.findUnique({
      where: { zarubaId_userId: { zarubaId, userId } },
    });
    if (!row) {
      row = await db.zarubaPlayer.create({
        data: { zarubaId, userId, side: sideOf(side) },
      });
    } else if ((row.side === "B" ? "B" : "A") !== side) {
      throw new Error("Этот игрок уже выступает за другую гильдию в этой зарубе");
    }
    // Игрок, выступающий за гильдию в зарубе, НЕ привязывается к ней:
    // гильдия на карточке игрока меняется только явно, самим игроком.
    return row;
  };

  const [rosterA, rosterB] = await Promise.all([
    ensure(userA.id, "A"),
    ensure(userB.id, "B"),
  ]);
  if (!rosterA || !rosterB) throw new Error("Не удалось записать игроков");

  // Stage 2 is a no-limits knockout stage: players may play repeatedly
  // until they lose. A player with a loss in stage 2 is eliminated.
  if (z.stage === 2) {
    const stageTwoRooms = await db.zarubaRoom.findMany({
      where: { zarubaId, stage: 2 },
      select: {
        playerAId: true,
        playerBId: true,
        winnerSide: true,
      },
    });
    const hasLost = (playerId: string) =>
      stageTwoRooms.some((room) =>
        room.winnerSide === "A"
          ? room.playerBId === playerId
          : room.playerAId === playerId
      );
    if (hasLost(userA.id)) {
      throw new Error(`${userA.nickname} уже проиграл во втором этапе`);
    }
    if (hasLost(userB.id)) {
      throw new Error(`${userB.nickname} уже проиграл во втором этапе`);
    }
  } else {
    // playedStage stores the number of the stage the player last played in:
    // a player is eligible for all stages except stage 2 while playedStage < stage.
    if (rosterA.playedStage >= z.stage) {
      throw new Error(`${userA.nickname} уже сыграл в этом этапе — жди следующего`);
    }
    if (rosterB.playedStage >= z.stage) {
      throw new Error(`${userB.nickname} уже сыграл в этом этапе — жди следующего`);
    }
  }

  await db.$transaction([
    db.zaruba.update({
      where: { id: zarubaId },
      data: {
        roomPlayerAId: userA.id,
        roomPlayerBId: userB.id,
        roomScoreA: 0,
        roomScoreB: 0,
        roomHsA: 0,
        roomHsB: 0,
        roomStage: z.stage,
        roomOpenedAt: new Date(),
      },
    }),
    db.zarubaPlayer.update({ where: { id: rosterA.id }, data: { playedStage: z.stage } }),
    db.zarubaPlayer.update({ where: { id: rosterB.id }, data: { playedStage: z.stage } }),
  ]);
}

async function completeRoom(
  zarubaId: string,
  winnerSide: ZarubaSide,
  winnerScore: number,
  loserScore: number,
  tpPlayerId: string | null,
  tpReason: string | null,
  hsA: number,
  hsB: number
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");

  const winnerId = winnerSide === "A" ? z.roomPlayerAId : z.roomPlayerBId;
  const loserId = winnerSide === "A" ? z.roomPlayerBId : z.roomPlayerAId;
  const scoreA = winnerSide === "A" ? winnerScore : loserScore;
  const scoreB = winnerSide === "B" ? winnerScore : loserScore;
  // Хэдшоты каждой стороны уходят в историю комнаты и в карточки игроков.
  const winnerHs = winnerSide === "A" ? hsA : hsB;
  const loserHs = winnerSide === "A" ? hsB : hsA;

  await db.$transaction(async (tx) => {
    // 1. Room -> history + ELO (same accounting as admin-recorded matches).
    const [winner, loser] = await Promise.all([
      tx.user.findUnique({ where: { id: winnerId } }),
      tx.user.findUnique({ where: { id: loserId } }),
    ]);
    if (!winner || !loser) throw new Error("Игрок не найден");

    const delta = eloDeltaForMatch(winner.elo, loser.elo);
    const match = await tx.match.create({
      data: {
        winnerId,
        loserId,
        winnerScore,
        loserScore,
        eloDelta: delta,
        winnerStreakBefore: winner.winStreak,
        loserStreakBefore: loser.winStreak,
      },
    });

    await Promise.all([
      tx.user.update({
        where: { id: winnerId },
        data: {
          wins: { increment: 1 },
          elo: { increment: delta },
          winStreak: { increment: 1 },
          ...(winnerHs > 0 ? { headshots: { increment: winnerHs } } : {}),
        },
      }),
      tx.user.update({
        where: { id: loserId },
        data: {
          losses: { increment: 1 },
          elo: { decrement: delta },
          winStreak: 0,
          ...(loserHs > 0 ? { headshots: { increment: loserHs } } : {}),
        },
      }),
      tx.zarubaRoom.create({
        data: {
          zarubaId,
          stage: z.roomStage,
          playerAId: z.roomPlayerAId!,
          playerASnapshot:
            z.roomPlayerAId === winner.id ? winner.nickname : loser.nickname,
          playerBId: z.roomPlayerBId!,
          playerBSnapshot:
            z.roomPlayerBId === winner.id ? winner.nickname : loser.nickname,
          scoreA,
          scoreB,
          hsA,
          hsB,
          winnerSide: sideOf(winnerSide),
          tpPlayerId,
          tpReason,
          matchId: match.id,
        },
      }),
      tx.zarubaPlayer.updateMany({
        where: { zarubaId, userId: winnerId },
        data: { roomsWon: { increment: 1 } },
      }),
      tx.zarubaPlayer.updateMany({
        where: { zarubaId, userId: loserId },
        data: {
          roomsLost: { increment: 1 },
          ...(tpPlayerId ? { tpCount: { increment: 1 } } : {}),
        },
      }),
    ]);

    // 2. Guild score; close the room. Goal reached -> zaruba finished.
    const newScoreA = z.scoreA + (winnerSide === "A" ? 1 : 0);
    const newScoreB = z.scoreB + (winnerSide === "B" ? 1 : 0);
    const roomReset = {
      roomPlayerAId: null,
      roomPlayerBId: null,
      roomScoreA: 0,
      roomScoreB: 0,
      roomHsA: 0,
      roomHsB: 0,
      roomOpenedAt: null,
    };

    if (newScoreA >= z.format || newScoreB >= z.format) {
      await tx.zaruba.update({
        where: { id: zarubaId },
        data: {
          ...roomReset,
          scoreA: newScoreA,
          scoreB: newScoreB,
          status: "finished",
          winnerGuildId: winnerSide === "A" ? z.guildAId : z.guildBId,
        },
      });
      // Авоновость: победа/серия/сенсация пишутся в ленту сами.
      await createZarubaFinishNews(tx, {
        winnerGuildId: winnerSide === "A" ? z.guildAId : z.guildBId,
        loserGuildId: winnerSide === "A" ? z.guildBId : z.guildAId,
        wScore: winnerSide === "A" ? newScoreA : newScoreB,
        lScore: winnerSide === "A" ? newScoreB : newScoreA,
        format: z.format,
        streamUrl: z.streamUrl,
      });
      return;
    }

    // 3. Stage advance.
    // Этап 1 -> 2: только при ничьей ровно по половине цели (3:3 при цели 6,
    // 2:2 при цели 4...) — начинается этап 2 без ограничений на повторные игры.
    // Во втором этапе каждый игрок играет до своего первого поражения.
    //    Этап 3+: ротация — все записанные игроки сыграли в текущем этапе.
    let stageDone = false;
    if (z.stage === 1) {
      const half = z.format / 2;
      stageDone = newScoreA === half && newScoreB === half;
    } else if (z.stage === 2) {
      // Stage 2 does not advance automatically: it continues until a
      // normal guild score reaches the zaruba format.
      stageDone = false;
    } else {
      const pending = await tx.zarubaPlayer.count({
        where: { zarubaId, playedStage: { lt: z.stage } },
      });
      stageDone = pending === 0;
    }

    await tx.zaruba.update({
      where: { id: zarubaId },
      data: {
        ...roomReset,
        scoreA: newScoreA,
        scoreB: newScoreB,
        ...(stageDone ? { stage: { increment: 1 } } : {}),
      },
    });
  });
}

/**
 * Правило хэдшотов: минимум MIN_HS побед раунда должны быть в голову.
 * Отклонённый победный +1 не пишет ничего в БД — комната остаётся открытой,
 * стример правит счётчик хэдшотов или даёт ТП.
 */
const MIN_HS_MESSAGE =
  `Минимум ${MIN_HS} хэдшота из ${ROOM_WIN_SCORE} — победа не засчитана. Отметь хэдшоты или дай ТП.`;

const BODY_TP_MESSAGE = "3 тела";

/**
 * +1 rounds up the room at 4 (winning +1 requires MIN_HS headshots);
 * -1 rolls the room score back (never below 0). hs=true marks the round
 * win as a headshot kill and bumps the live HS counter of that side.
 *
 * Правило «3 тела»: как только у стороны набирается BODY_TP_LIMIT убийств
 * в тело (раунды без хэдшотов), комната автоматически закрывается ТП —
 * виновник теряет комнату, противнику +1 раунд, причина «3 тела».
 */
export async function scoreRound(
  zarubaId: string,
  side: ZarubaSide,
  delta: 1 | -1,
  hs?: boolean
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");

  if (delta === -1) {
    const cur = side === "A" ? z.roomScoreA : z.roomScoreB;
    if (cur <= 0) throw new Error("Счёт и так 0 — откатывать некуда");
    // Инвариант 0 <= hs <= score: если хэдшотов было по максимуму — откатываем и хэдшот.
    const curHs = side === "A" ? z.roomHsA : z.roomHsB;
    const data =
      side === "A"
        ? { roomScoreA: { decrement: 1 }, ...(curHs >= cur ? { roomHsA: { decrement: 1 } } : {}) }
        : { roomScoreB: { decrement: 1 }, ...(curHs >= cur ? { roomHsB: { decrement: 1 } } : {}) };
    await db.zaruba.update({ where: { id: zarubaId }, data });
    return;
  }

  const cur = side === "A" ? z.roomScoreA : z.roomScoreB;
  const curHs = side === "A" ? z.roomHsA : z.roomHsB;
  const next = cur + 1;
  // Хэдшот никогда не превышает счёт: +1 очко + максимум +1 хэдшот.
  const nextHs = hs ? curHs + 1 : curHs;
  const otherSide: ZarubaSide = side === "A" ? "B" : "A";

  // АВТО-ТП «3 тела»: счётчик тел = счёт раундов - хэдшоты. Третий труп —
  // комната закрывается сама, стримеру ничего нажимать не нужно.
  if (!hs && next - nextHs >= BODY_TP_LIMIT) {
    const violatorId = side === "A" ? z.roomPlayerAId : z.roomPlayerBId;
    const otherScore = otherSide === "A" ? z.roomScoreA : z.roomScoreB;
    const winnerScore = Math.min(ROOM_WIN_SCORE, otherScore + 1);
    await completeRoom(
      zarubaId,
      otherSide,
      winnerScore,
      next,
      violatorId,
      BODY_TP_MESSAGE,
      side === "A" ? nextHs : z.roomHsA,
      side === "B" ? nextHs : z.roomHsB
    );
    return;
  }

  if (side === "A") {
    if (next < ROOM_WIN_SCORE) {
      await db.zaruba.update({ where: { id: zarubaId }, data: { roomScoreA: next, roomHsA: nextHs } });
      return;
    }
    if (nextHs < MIN_HS) throw new Error(MIN_HS_MESSAGE);
    await completeRoom(zarubaId, "A", ROOM_WIN_SCORE, z.roomScoreB, null, null, nextHs, z.roomHsB);
  } else {
    if (next < ROOM_WIN_SCORE) {
      await db.zaruba.update({ where: { id: zarubaId }, data: { roomScoreB: next, roomHsB: nextHs } });
      return;
    }
    if (nextHs < MIN_HS) throw new Error(MIN_HS_MESSAGE);
    await completeRoom(zarubaId, "B", z.roomScoreA, ROOM_WIN_SCORE, null, null, z.roomHsA, nextHs);
  }
}

/**
 * Ручная правка живого счётчика хэдшотов открытой комнаты (кнопки ±HS):
 * значение клампится в [0, текущий счёт стороны], инвариант не ломается.
 */
export async function adjustRoomHs(
  zarubaId: string,
  side: ZarubaSide,
  delta: 1 | -1
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");

  const score = side === "A" ? z.roomScoreA : z.roomScoreB;
  const cur = side === "A" ? z.roomHsA : z.roomHsB;
  const next = Math.min(score, Math.max(0, cur + delta));
  if (next === cur) return;
  await db.zaruba.update({
    where: { id: zarubaId },
    data: side === "A" ? { roomHsA: next } : { roomHsB: next },
  });
}

/**
 * ТП (technical defeat): the guilty player loses the room, the opponent
 * gets 1 or 2 penalty rounds (typical 0:1 / 0:2). The reason is stored
 * and shown in yellow in history.
 */
export async function giveTp(
  zarubaId: string,
  playerId: string,
  reason: string,
  points: 1 | 2
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");
  if (playerId !== z.roomPlayerAId && playerId !== z.roomPlayerBId) {
    throw new Error("Игрок не в текущей комнате");
  }
  if (points !== 1 && points !== 2) throw new Error("Штраф ТП: 1 или 2 раунда");
  const text = reason.trim().slice(0, 120);
  if (!text) throw new Error("Укажи причину ТП");

  const winnerSide: ZarubaSide = playerId === z.roomPlayerAId ? "B" : "A";
  const winnerScore = Math.min(
    ROOM_WIN_SCORE,
    (winnerSide === "A" ? z.roomScoreA : z.roomScoreB) + points
  );
  const loserScore = winnerSide === "A" ? z.roomScoreB : z.roomScoreA;

  // ТП — уже наказание: правило MIN_HS не проверяем, живые счётчики
  // хэдшотов проходят в историю как есть.
  await completeRoom(
    zarubaId,
    winnerSide,
    winnerScore,
    loserScore,
    playerId,
    text,
    z.roomHsA,
    z.roomHsB
  );
}

/** Record a stage-one 4:0 team forfeit without changing personal ELO or match totals. */
export async function giveNoShowTp(
  zarubaId: string,
  missingSide: ZarubaSide,
  presentNickname?: string,
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (z.stage !== 1) {
    throw new Error("ТП за неявку доступно только в первом этапе");
  }
  if (z.roomOpenedAt || z.roomPlayerAId || z.roomPlayerBId) {
    throw new Error("Сначала заверши открытую комнату");
  }

  const winnerSide: ZarubaSide = missingSide === "A" ? "B" : "A";
  const cleanedPresentName = presentNickname?.trim()
    ? cleanName(presentNickname, "Имя игрока", 2, 24)
    : null;
  const presentPlayer = cleanedPresentName
    ? await findOrCreatePlayer(cleanedPresentName)
    : null;

  if (presentPlayer) {
    const roster = await db.zarubaPlayer.findUnique({
      where: { zarubaId_userId: { zarubaId, userId: presentPlayer.id } },
    });
    const rosterSide: ZarubaSide = roster?.side === "B" ? "B" : "A";
    if (roster && rosterSide !== winnerSide) {
      throw new Error("Этот игрок уже выступает за другую гильдию в этой зарубе");
    }
    if (roster && roster.playedStage >= z.stage) {
      throw new Error(`${presentPlayer.nickname} уже сыграл в этом этапе — жди следующего`);
    }
  }

  const newScoreA = z.scoreA + Number(winnerSide === "A");
  const newScoreB = z.scoreB + Number(winnerSide === "B");

  await db.$transaction(async (tx) => {
    await tx.zarubaRoom.create({
      data: {
        zarubaId,
        stage: z.stage,
        playerAId: winnerSide === "A" ? presentPlayer?.id ?? null : null,
        playerASnapshot:
          winnerSide === "A"
            ? presentPlayer
              ? `ТП · ${presentPlayer.nickname}`
              : "ТП"
            : "",
        playerBId: winnerSide === "B" ? presentPlayer?.id ?? null : null,
        playerBSnapshot:
          winnerSide === "B"
            ? presentPlayer
              ? `ТП · ${presentPlayer.nickname}`
              : "ТП"
            : "",
        scoreA: winnerSide === "A" ? ROOM_WIN_SCORE : 0,
        scoreB: winnerSide === "B" ? ROOM_WIN_SCORE : 0,
        hsA: 0,
        hsB: 0,
        winnerSide,
        tpReason: "ТП за неявку",
      },
    });

    if (presentPlayer) {
      await tx.zarubaPlayer.upsert({
        where: { zarubaId_userId: { zarubaId, userId: presentPlayer.id } },
        create: {
          zarubaId,
          userId: presentPlayer.id,
          side: winnerSide,
          playedStage: z.stage,
          roomsWon: 1,
        },
        update: {
          playedStage: z.stage,
          roomsWon: { increment: 1 },
        },
      });
    }

    if (newScoreA >= z.format || newScoreB >= z.format) {
      await tx.zaruba.update({
        where: { id: zarubaId },
        data: {
          scoreA: newScoreA,
          scoreB: newScoreB,
          status: "finished",
          winnerGuildId: winnerSide === "A" ? z.guildAId : z.guildBId,
        },
      });
      await createZarubaFinishNews(tx, {
        winnerGuildId: winnerSide === "A" ? z.guildAId : z.guildBId,
        loserGuildId: winnerSide === "A" ? z.guildBId : z.guildAId,
        wScore: winnerSide === "A" ? newScoreA : newScoreB,
        lScore: winnerSide === "A" ? newScoreB : newScoreA,
        format: z.format,
        streamUrl: z.streamUrl,
      });
      return;
    }

    const half = z.format / 2;
    const stageDone = newScoreA === half && newScoreB === half;
    await tx.zaruba.update({
      where: { id: zarubaId },
      data: {
        scoreA: newScoreA,
        scoreB: newScoreB,
        ...(stageDone ? { stage: { increment: 1 } } : {}),
      },
    });
  });
}

/**
 * Undo the last completed room: guild score, room row, ELO, streaks and
 * win/loss counters all roll back. A zaruba finished by this room reopens.
 */
export async function revertLastRoom(zarubaId: string): Promise<void> {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!z) throw new Error("Заруба не найдена");

  const room = await db.zarubaRoom.findFirst({
    where: { zarubaId },
    orderBy: { createdAt: "desc" },
  });
  if (!room) throw new Error("Откатывать нечего — завершённых комнат ещё нет");

  const winnerId = room.winnerSide === "A" ? room.playerAId : room.playerBId;
  const loserId = room.winnerSide === "A" ? room.playerBId : room.playerAId;

  await db.$transaction(async (tx) => {
    // Restore the players' ELO / streaks / counters from the linked match.
    if (room.matchId && winnerId && loserId) {
      const match = await tx.match.findUnique({ where: { id: room.matchId } });
      if (match) {
        const [w, l] = await Promise.all([
          tx.user.findUnique({ where: { id: winnerId } }),
          tx.user.findUnique({ where: { id: loserId } }),
        ]);
        if (w && l) {
          await tx.user.update({
            where: { id: w.id },
            data: {
              wins: Math.max(0, w.wins - 1),
              elo: Math.max(100, w.elo - match.eloDelta),
              winStreak: match.winnerStreakBefore,
            },
          });
          await tx.user.update({
            where: { id: l.id },
            data: {
              losses: Math.max(0, l.losses - 1),
              elo: Math.max(100, l.elo + match.eloDelta),
              winStreak: match.loserStreakBefore,
            },
          });
        }
        await tx.match.delete({ where: { id: match.id } });
      }
    }

    // Хэдшоты комнаты тоже откатываются из карточек игроков (не ниже нуля).
    if (room.hsA > 0 || room.hsB > 0) {
      const [playerA, playerB] = await Promise.all([
        room.playerAId
          ? tx.user.findUnique({ where: { id: room.playerAId }, select: { id: true, headshots: true } })
          : null,
        room.playerBId
          ? tx.user.findUnique({ where: { id: room.playerBId }, select: { id: true, headshots: true } })
          : null,
      ]);
      if (playerA) {
        await tx.user.update({
          where: { id: playerA.id },
          data: { headshots: Math.max(0, playerA.headshots - room.hsA) },
        });
      }
      if (playerB) {
        await tx.user.update({
          where: { id: playerB.id },
          data: { headshots: Math.max(0, playerB.headshots - room.hsB) },
        });
      }
    }

    const [winnerRow, loserRow] = await Promise.all([
      winnerId ? tx.zarubaPlayer.findFirst({ where: { zarubaId, userId: winnerId } }) : null,
      loserId ? tx.zarubaPlayer.findFirst({ where: { zarubaId, userId: loserId } }) : null,
    ]);
    // The room was the latest play of both participants: rolling it back makes
    // them eligible for its stage again (playedStage < room.stage).
    if (winnerRow) {
      await tx.zarubaPlayer.update({
        where: { id: winnerRow.id },
        data: {
          roomsWon: Math.max(0, winnerRow.roomsWon - 1),
          playedStage: Math.max(0, room.stage - 1),
        },
      });
    }
    if (loserRow) {
      await tx.zarubaPlayer.update({
        where: { id: loserRow.id },
        data: {
          roomsLost: Math.max(0, loserRow.roomsLost - 1),
          playedStage: Math.max(0, room.stage - 1),
          tpCount:
            room.tpPlayerId === loserId
              ? Math.max(0, loserRow.tpCount - 1)
              : loserRow.tpCount,
        },
      });
    }

    const data: {
      scoreA?: number;
      scoreB?: number;
      status?: string;
      winnerGuildId?: null;
      stage?: number;
    } = {};
    if (room.winnerSide === "A") data.scoreA = Math.max(0, z.scoreA - 1);
    else data.scoreB = Math.max(0, z.scoreB - 1);
    // If this room's completion advanced the stage — roll the stage back too.
    if (z.stage > room.stage) data.stage = room.stage;
    // If this very room finished the zaruba — reopen it.
    if (z.status === "finished" && z.winnerGuildId) {
      data.status = "live";
      data.winnerGuildId = null;
    }

    await tx.zaruba.update({ where: { id: zarubaId }, data });
    await tx.zarubaRoom.delete({ where: { id: room.id } });
  });
}

export async function cancelZaruba(zarubaId: string): Promise<void> {
  const z = await loadLive(zarubaId);
  await db.zaruba.update({
    where: { id: zarubaId },
    data: {
      status: "finished",
      winnerGuildId: null,
      roomPlayerAId: null,
      roomPlayerBId: null,
      roomScoreA: 0,
      roomScoreB: 0,
      roomHsA: 0,
      roomHsB: 0,
      roomOpenedAt: null,
    },
  });
}

/* ---------------- Авоновости + стрим + состав ---------------- */

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

/** Авоновость по итогам зарубы: победа, серия побед или сенсация по ЭЛО. */
async function createZarubaFinishNews(
  tx: Prisma.TransactionClient,
  input: {
    winnerGuildId: string;
    loserGuildId: string;
    wScore: number;
    lScore: number;
    format: number;
    streamUrl: string | null;
  },
): Promise<void> {
  const [wG, lG] = await Promise.all([
    tx.guild.findUnique({
      where: { id: input.winnerGuildId },
      select: { name: true, members: { where: { role: { not: "ADMIN" } }, select: { elo: true } } },
    }),
    tx.guild.findUnique({
      where: { id: input.loserGuildId },
      select: { name: true, members: { where: { role: { not: "ADMIN" } }, select: { elo: true } } },
    }),
  ]);
  const wName = wG?.name ?? "Гильдия";
  const lName = lG?.name ?? "Гильдия";
  const avg = (arr: Array<{ elo: number }>) =>
    arr.length ? displayElo(Math.round(arr.reduce((s, m) => s + m.elo, 0) / arr.length)) : 0;
  const wElo = avg(wG?.members ?? []);
  const lElo = avg(lG?.members ?? []);

  // Серия побед с учётом только что выигранной зарубы.
  const recent = await tx.zaruba.findMany({
    where: {
      status: "finished",
      OR: [{ guildAId: input.winnerGuildId }, { guildBId: input.winnerGuildId }],
    },
    orderBy: { updatedAt: "desc" },
    select: { winnerGuildId: true },
    take: 100,
  });
  let streak = 0;
  for (const r of recent) {
    if (r.winnerGuildId === input.winnerGuildId) streak += 1;
    else break;
  }

  const upset = wElo > 0 && lElo > 0 && wElo + 50 < lElo;
  const score = `${input.wScore}:${input.lScore}`;
  const streamPart = input.streamUrl ? ` Стрим: ${input.streamUrl}` : "";

  let tag = "NEWS";
  let title = `${wName} побеждает ${lName} — ${score}`;
  if (upset) {
    tag = "UPSET";
    title = `Сенсация: ${wName} обыгрывает ${lName} — ${score}`;
  } else if (streak >= 2) {
    tag = "STREAK";
    title = `${wName} берёт ${streak} ${plural(streak, "победу", "победы", "побед")} подряд`;
  }

  const body =
    `Заруба ${input.format}v${input.format} завершена: ${wName} ${score} ${lName}.` +
    `${streamPart} Полная история — во вкладке «Зарубы».`;

  await tx.news.create({ data: { tag, title, body } });
}

/** Привязать/убрать ссылку на стрим. Аккаунт того, кто сохранил, пишется в историю. */
export async function setZarubaStream(
  zarubaId: string,
  userId: string,
  url: string | null,
): Promise<void> {
  const z = await db.zaruba.findUnique({ where: { id: zarubaId }, select: { id: true } });
  if (!z) throw new Error("Заруба не найдена");

  if (url === null || url.trim() === "") {
    await db.zaruba.update({
      where: { id: zarubaId },
      data: { streamUrl: null, streamerId: null },
    });
    return;
  }

  const clean = url.trim();
  if (!/^https?:\/\/\S{3,200}$/i.test(clean)) {
    throw new Error("Ссылка должна начинаться с http:// или https://");
  }
  await db.zaruba.update({
    where: { id: zarubaId },
    data: { streamUrl: clean, streamerId: userId },
  });
}

/** Переименовать карточку игрока (ник меняется по всей платформе). */
export async function renameZarubaPlayer(
  zarubaId: string,
  playerId: string,
  nickname: string,
): Promise<void> {
  const name = nickname.trim();
  if (name.length < 2 || name.length > 16) {
    throw new Error("Ник: от 2 до 16 символов");
  }
  const player = await db.zarubaPlayer.findFirst({
    where: { id: playerId, zarubaId },
    select: { userId: true },
  });
  if (!player) throw new Error("Игрок не найден в составе");
  try {
    await db.user.update({ where: { id: player.userId }, data: { nickname: name } });
  } catch {
    throw new Error("Такой ник уже занят");
  }
}

/** Убрать игрока из состава. Тех, кто уже сыграл комнаты, удалить нельзя. */
export async function removeZarubaPlayer(
  zarubaId: string,
  playerId: string,
): Promise<void> {
  const player = await db.zarubaPlayer.findFirst({
    where: { id: playerId, zarubaId },
    select: { id: true, userId: true },
  });
  if (!player) throw new Error("Игрок не найден в составе");

  const played = await db.zarubaRoom.count({
    where: { zarubaId, OR: [{ playerAId: player.userId }, { playerBId: player.userId }] },
  });
  if (played > 0) {
    throw new Error("Игрок уже сыграл комнаты — удалить его нельзя");
  }

  // Если игрок прямо сейчас сидит в открытой комнате — выкидываем его из неё.
  const z = await db.zaruba.findUnique({
    where: { id: zarubaId },
    select: { roomPlayerAId: true, roomPlayerBId: true },
  });
  if (z && (z.roomPlayerAId === player.userId || z.roomPlayerBId === player.userId)) {
    await db.zaruba.update({
      where: { id: zarubaId },
      data:
        z.roomPlayerAId === player.userId
          ? { roomPlayerAId: null, roomScoreA: 0, roomHsA: 0, roomOpenedAt: null }
          : { roomPlayerBId: null, roomScoreB: 0, roomHsB: 0, roomOpenedAt: null },
    });
  }

  await db.zarubaPlayer.delete({ where: { id: player.id } });
}

export async function updateWidgetStyle(
  zarubaId: string,
  style: { accent?: string; bg?: string; scale?: number }
): Promise<void> {
  const data: { widgetAccent?: string; widgetBg?: string; widgetScale?: number } = {};
  if (style.accent && /^#[0-9A-Fa-f]{6}$/.test(style.accent)) {
    data.widgetAccent = style.accent.toUpperCase();
  }
  if (style.bg && (/^#[0-9A-Fa-f]{6}$/.test(style.bg) || style.bg === "transparent")) {
    data.widgetBg = style.bg;
  }
  if (typeof style.scale === "number" && Number.isFinite(style.scale)) {
    data.widgetScale = Math.min(2.5, Math.max(0.5, Math.round(style.scale * 20) / 20));
  }
  await db.zaruba.update({ where: { id: zarubaId }, data });
}

/* ------------------------------------------------------------------ */
/* History                                                             */
/* ------------------------------------------------------------------ */

export async function getZarubaHistory(limit = 30): Promise<ZarubaHistoryEntry[]> {
  const rows = await db.zaruba.findMany({
    where: { status: "finished" },
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: {
      guildA: { select: { id: true, name: true } },
      guildB: { select: { id: true, name: true } },
      streamer: {
        select: { id: true, nickname: true, hasAvatar: true, avatarUpdatedAt: true },
      },
      rooms: {
        orderBy: { createdAt: "asc" },
        include: {
          playerA: { select: { nickname: true } },
          playerB: { select: { nickname: true } },
        },
      },
    },
  });

  return rows.map((z) => ({
    id: z.id,
    format: z.format,
    guildAId: z.guildA.id,
    guildAName: z.guildANameSnapshot ?? z.guildA.name,
    guildBId: z.guildB.id,
    guildBName: z.guildBNameSnapshot ?? z.guildB.name,
    scoreA: z.scoreA,
    scoreB: z.scoreB,
    winnerGuildId: z.winnerGuildId,
    stage: z.stage,
    createdAt: z.createdAt.toISOString(),
    finishedAt: z.updatedAt.toISOString(),
    streamUrl: z.streamUrl,
    streamer: z.streamer
      ? {
          id: z.streamer.id,
          nickname: z.streamer.nickname,
          hasAvatar: z.streamer.hasAvatar,
          avatarVersion: z.streamer.avatarUpdatedAt
            ? z.streamer.avatarUpdatedAt.getTime()
            : null,
        }
      : null,
    rooms: z.rooms.map(roomRow),
  }));
}

type HistoricalRoomForRollback = {
  id: string;
  playerAId: string | null;
  playerBId: string | null;
  hsA: number;
  hsB: number;
  matchId: string | null;
};

async function rollbackHistoricalRooms(
  tx: Prisma.TransactionClient,
  rooms: HistoricalRoomForRollback[],
) {
  const matchIds = rooms.flatMap((room) => (room.matchId ? [room.matchId] : []));
  const matches = matchIds.length
    ? await tx.match.findMany({ where: { id: { in: matchIds } } })
    : [];
  const changes = new Map<
    string,
    { wins: number; losses: number; elo: number; headshots: number; baseline?: number }
  >();
  const getChange = (id: string) => {
    let value = changes.get(id);
    if (!value) {
      value = { wins: 0, losses: 0, elo: 0, headshots: 0 };
      changes.set(id, value);
    }
    return value;
  };

  for (const match of matches) {
    const winner = getChange(match.winnerId);
    winner.wins += 1;
    winner.elo -= match.eloDelta;
    const loser = getChange(match.loserId);
    loser.losses += 1;
    loser.elo += match.eloDelta;
  }
  for (const room of rooms) {
    if (room.playerAId) getChange(room.playerAId).headshots += room.hsA;
    if (room.playerBId) getChange(room.playerBId).headshots += room.hsB;
  }

  const userIds = [...changes.keys()];
  const fullHistory = userIds.length
    ? await tx.match.findMany({
        where: {
          OR: userIds.flatMap((id) => [{ winnerId: id }, { loserId: id }]),
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
    : [];
  const removedMatchIds = new Set(matchIds);
  const recalculatedStreaks = new Map<string, number>();
  for (const userId of userIds) {
    const userMatches = fullHistory.filter(
      (match) => match.winnerId === userId || match.loserId === userId,
    );
    if (userMatches.length === 0) continue;

    const first = userMatches[0];
    let streak =
      first.winnerId === userId ? first.winnerStreakBefore : first.loserStreakBefore;
    getChange(userId).baseline = streak;
    for (const match of userMatches) {
      if (removedMatchIds.has(match.id)) continue;
      streak = match.winnerId === userId ? streak + 1 : 0;
    }
    recalculatedStreaks.set(userId, streak);
  }

  if (matchIds.length) {
    await tx.match.deleteMany({ where: { id: { in: matchIds } } });
  }
  for (const [userId, delta] of changes) {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { wins: true, losses: true, elo: true, headshots: true },
    });
    if (!user) continue;

    const winStreak = recalculatedStreaks.get(userId) ?? delta.baseline;

    await tx.user.update({
      where: { id: userId },
      data: {
        wins: Math.max(0, user.wins - delta.wins),
        losses: Math.max(0, user.losses - delta.losses),
        elo: Math.max(100, user.elo + delta.elo),
        headshots: Math.max(0, user.headshots - delta.headshots),
        ...(winStreak !== undefined ? { winStreak } : {}),
      },
    });
  }
}

function historyName(value: string, label: string) {
  const name = cleanName(value, label, 2, 32);
  return name;
}

/** Edit only historical snapshots; never renames current guilds or player accounts. */
export async function updateZarubaHistory(input: {
  id: string;
  guildAName: string;
  guildBName: string;
  scoreA: number;
  scoreB: number;
  rooms: Array<{
    id: string;
    playerANickname: string;
    playerBNickname: string;
    scoreA: number;
    scoreB: number;
  }>;
}) {
  const zaruba = await db.zaruba.findUnique({
    where: { id: input.id },
    include: { rooms: true },
  });
  if (!zaruba || zaruba.status !== "finished") throw new Error("Заруба не найдена в истории");
  if (
    !Number.isInteger(input.scoreA) ||
    !Number.isInteger(input.scoreB) ||
    input.scoreA < 0 ||
    input.scoreB < 0 ||
    input.scoreA > 16 ||
    input.scoreB > 16
  ) {
    throw new Error("Счёт зарубы должен быть целым числом от 0 до 16");
  }

  const roomsById = new Map(zaruba.rooms.map((room) => [room.id, room]));
  const edits = input.rooms.map((edit) => {
    const room = roomsById.get(edit.id);
    if (!room) throw new Error("Комната не принадлежит этой зарубе");
    const playerANickname = historyName(edit.playerANickname, "Ник игрока");
    const playerBNickname = historyName(edit.playerBNickname, "Ник игрока");
    if (
      !Number.isInteger(edit.scoreA) ||
      !Number.isInteger(edit.scoreB) ||
      edit.scoreA < 0 ||
      edit.scoreB < 0 ||
      edit.scoreA > ROOM_WIN_SCORE ||
      edit.scoreB > ROOM_WIN_SCORE ||
      edit.scoreA === edit.scoreB ||
      (edit.scoreA > edit.scoreB ? "A" : "B") !== room.winnerSide
    ) {
      throw new Error("Счёт раундов должен сохранять победившего игрока и быть от 0 до 4");
    }
    return { room, edit, playerANickname, playerBNickname };
  });
  if (
    edits.length !== zaruba.rooms.length ||
    new Set(edits.map(({ room }) => room.id)).size !== zaruba.rooms.length
  ) {
    throw new Error("Список матчей изменился — обнови историю и попробуй снова");
  }

  const guildAName = historyName(input.guildAName, "Название гильдии");
  const guildBName = historyName(input.guildBName, "Название гильдии");
  if (guildAName.toLowerCase() === guildBName.toLowerCase()) {
    throw new Error("Названия гильдий должны отличаться");
  }

  const winnerGuildId =
    input.scoreA >= zaruba.format && input.scoreA > input.scoreB
      ? zaruba.guildAId
      : input.scoreB >= zaruba.format && input.scoreB > input.scoreA
        ? zaruba.guildBId
        : null;

  await db.$transaction(async (tx) => {
    await tx.zaruba.update({
      where: { id: input.id },
      data: {
        guildANameSnapshot: guildAName,
        guildBNameSnapshot: guildBName,
        scoreA: input.scoreA,
        scoreB: input.scoreB,
        winnerGuildId,
        updatedAt: zaruba.updatedAt,
      },
    });
    for (const { room, edit, playerANickname, playerBNickname } of edits) {
      await tx.zarubaRoom.update({
        where: { id: room.id },
        data: {
          playerASnapshot: playerANickname,
          playerBSnapshot: playerBNickname,
          scoreA: edit.scoreA,
          scoreB: edit.scoreB,
        },
      });
      if (room.matchId) {
        await tx.match.updateMany({
          where: { id: room.matchId },
          data: {
            winnerScore: room.winnerSide === "A" ? edit.scoreA : edit.scoreB,
            loserScore: room.winnerSide === "A" ? edit.scoreB : edit.scoreA,
          },
        });
      }
    }
  });
}

/** Remove one archived room and roll back its linked player statistics. */
export async function deleteZarubaHistoryRoom(zarubaId: string, roomId: string) {
  const zaruba = await db.zaruba.findUnique({ where: { id: zarubaId } });
  if (!zaruba || zaruba.status !== "finished") throw new Error("Заруба не найдена в истории");
  const room = await db.zarubaRoom.findFirst({ where: { id: roomId, zarubaId } });
  if (!room) throw new Error("Комната не найдена");

  await db.$transaction(async (tx) => {
    await rollbackHistoricalRooms(tx, [room]);
    await tx.zarubaRoom.delete({ where: { id: room.id } });

    for (const userId of [room.playerAId, room.playerBId].filter(
      (id): id is string => id !== null,
    )) {
      const remaining = await tx.zarubaRoom.findMany({
        where: {
          zarubaId,
          OR: [{ playerAId: userId }, { playerBId: userId }],
        },
        select: { stage: true, playerAId: true, playerBId: true, winnerSide: true, tpPlayerId: true },
      });
      const stats = remaining.reduce(
        (sum, item) => {
          const won =
            item.winnerSide === "A" ? item.playerAId === userId : item.playerBId === userId;
          return {
            wins: sum.wins + Number(won),
            losses: sum.losses + Number(!won),
            tpCount: sum.tpCount + Number(item.tpPlayerId === userId),
            playedStage: Math.max(sum.playedStage, item.stage),
          };
        },
        { wins: 0, losses: 0, tpCount: 0, playedStage: 0 },
      );
      await tx.zarubaPlayer.updateMany({
        where: { zarubaId, userId },
        data: {
          roomsWon: stats.wins,
          roomsLost: stats.losses,
          tpCount: stats.tpCount,
          playedStage: stats.playedStage,
        },
      });
    }

    const scoreA = Math.max(0, zaruba.scoreA - Number(room.winnerSide === "A"));
    const scoreB = Math.max(0, zaruba.scoreB - Number(room.winnerSide === "B"));
    const winnerGuildId =
      scoreA >= zaruba.format && scoreA > scoreB
        ? zaruba.guildAId
        : scoreB >= zaruba.format && scoreB > scoreA
          ? zaruba.guildBId
          : null;
    await tx.zaruba.update({
      where: { id: zarubaId },
      data: {
        scoreA,
        scoreB,
        winnerGuildId,
        updatedAt: zaruba.updatedAt,
      },
    });
  });
}

/** Delete an archived zaruba and roll back every room's linked statistics. */
export async function deleteZarubaHistory(zarubaId: string) {
  const zaruba = await db.zaruba.findUnique({
    where: { id: zarubaId },
    include: { rooms: true },
  });
  if (!zaruba || zaruba.status !== "finished") throw new Error("Заруба не найдена в истории");

  await db.$transaction(async (tx) => {
    await rollbackHistoricalRooms(tx, zaruba.rooms);
    await tx.zaruba.delete({ where: { id: zarubaId } });
  });
}

/* ------------------------------------------------------------------ */
/* Личный виджет стримера: стабильная OBS-ссылка + конфиг на юзере.     */
/* Настройка делается ОДИН раз: ссылка /api/widget/{token} не меняется  */
/* от зарубы к зарубе, а состав карточек подхватывается сам.            */
/* ------------------------------------------------------------------ */

const WIDGET_IDLE_DEFAULT: WidgetIdleData = {
  guildA: "ИМЯ ГИЛЬДИИ 1",
  guildB: "ИМЯ ГИЛЬДИИ 2",
  playerA: "ИГРОК 1",
  playerB: "ИГРОК 2",
};

export { WIDGET_IDLE_DEFAULT };

function cleanIdleName(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const clean = raw.trim().replace(/\s+/g, " ").slice(0, 32);
  return clean || fallback;
}

/** Парсинг личного конфига виджета (JSON на юзере) с дефолтами. */
export function parseUserWidgetCfg(raw: string | null): WidgetUserConfig {
  const def = defaultWidgetUserCfg();
  if (!raw) return def;
  try {
    const data = JSON.parse(raw) as Partial<WidgetUserConfig>;
    const previousLayout = data.keys ? isPreviousWidgetLayout(data.keys) : false;
    const layout = data.keys
      ? parseWidgetLayout(
          JSON.stringify({
            keys: data.keys,
            animGlobal: data.animGlobal,
            animPopScore: data.animPopScore,
          }),
        )
      : null;
    const idleRaw = (data.idle ?? {}) as Partial<WidgetIdleData>;
    const storedAccent =
      typeof data.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(data.accent)
        ? data.accent
        : def.accent;
    return {
      accent:
        previousLayout && storedAccent === "#FFDD00" ? WIDGET_DEFAULT_ACCENT : storedAccent,
      bg:
        data.bg === "transparent" ||
        (typeof data.bg === "string" && /^#[0-9A-Fa-f]{6}$/.test(data.bg))
          ? data.bg
          : def.bg,
      scale: clampNum(
        previousLayout && data.scale === 1.25 ? def.scale : data.scale,
        0.5,
        2.5,
        def.scale,
      ),
      keys: layout ? layout.keys : def.keys,
      animGlobal: layout ? layout.animGlobal : def.animGlobal,
      animPopScore: layout ? layout.animPopScore : def.animPopScore,
      idle: {
        guildA: cleanIdleName(idleRaw.guildA, def.idle.guildA),
        guildB: cleanIdleName(idleRaw.guildB, def.idle.guildB),
        playerA: cleanIdleName(idleRaw.playerA, def.idle.playerA),
        playerB: cleanIdleName(idleRaw.playerB, def.idle.playerB),
      },
    };
  } catch {
    return def;
  }
}

export function defaultWidgetUserCfg(): WidgetUserConfig {
  const keys: WidgetLayoutMap = {};
  for (const k of WIDGET_KEYS) {
    keys[k] = defaultLayoutItem(k);
  }
  return {
    accent: WIDGET_DEFAULT_ACCENT,
    bg: "#000000",
    scale: 1,
    keys,
    animGlobal: true,
    animPopScore: true,
    idle: { ...WIDGET_IDLE_DEFAULT },
  };
}

/** Слить патч (стиль/раскладка/idle) в сохранённый конфиг пользователя. */
export async function updateUserWidgetCfg(
  userId: string,
  patch: {
    accent?: string;
    bg?: string;
    scale?: number;
    keys?: Record<string, Partial<WidgetLayoutItem>>;
    animGlobal?: boolean;
    animPopScore?: boolean;
    idle?: Partial<WidgetIdleData>;
    reset?: boolean;
  },
): Promise<WidgetUserConfig> {
  if (patch.reset) {
    const cfg = defaultWidgetUserCfg();
    await db.user.update({
      where: { id: userId },
      data: { widgetCfg: JSON.stringify(cfg) },
    });
    return cfg;
  }

  const current = parseUserWidgetCfg(
    (await db.user.findUnique({ where: { id: userId }, select: { widgetCfg: true } }))
      ?.widgetCfg ?? null,
  );
  const next: WidgetUserConfig = {
    accent:
      typeof patch.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(patch.accent)
        ? patch.accent
        : current.accent,
    bg:
      patch.bg === "transparent" ||
      (typeof patch.bg === "string" && /^#[0-9A-Fa-f]{6}$/.test(patch.bg))
        ? patch.bg
        : current.bg,
    scale: typeof patch.scale === "number" ? clampNum(patch.scale, 0.5, 2.5, current.scale) : current.scale,
    keys: current.keys,
    animGlobal: typeof patch.animGlobal === "boolean" ? patch.animGlobal : current.animGlobal,
    animPopScore:
      typeof patch.animPopScore === "boolean" ? patch.animPopScore : current.animPopScore,
    idle: patch.idle
      ? {
          guildA: cleanIdleName(patch.idle.guildA ?? current.idle.guildA, WIDGET_IDLE_DEFAULT.guildA),
          guildB: cleanIdleName(patch.idle.guildB ?? current.idle.guildB, WIDGET_IDLE_DEFAULT.guildB),
          playerA: cleanIdleName(patch.idle.playerA ?? current.idle.playerA, WIDGET_IDLE_DEFAULT.playerA),
          playerB: cleanIdleName(patch.idle.playerB ?? current.idle.playerB, WIDGET_IDLE_DEFAULT.playerB),
        }
      : current.idle,
  };

  if (patch.keys && typeof patch.keys === "object") {
    for (const [k, item] of Object.entries(patch.keys)) {
      if (!(WIDGET_KEYS as readonly string[]).includes(k)) continue;
      const prev: WidgetLayoutItem = next.keys[k] ?? defaultLayoutItem(k as WidgetKey);
      next.keys[k] = {
        x: clampNum(item.x ?? prev.x, 0, 100, prev.x),
        y: clampNum(item.y ?? prev.y, 0, 100, prev.y),
        ws: clampNum(item.ws ?? prev.ws, 0.4, 3, prev.ws),
        on: item.on ?? prev.on,
        w: clampNum(item.w ?? prev.w ?? 0, 0, 2000, prev.w ?? 0),
        h: clampNum(item.h ?? prev.h ?? 0, 0, 2000, prev.h ?? 0),
        zoom: clampNum(item.zoom ?? prev.zoom ?? 1, 0.4, 3, prev.zoom ?? 1),
        bgOpacity: clampNum(
          item.bgOpacity ?? prev.bgOpacity ?? WIDGET_DEFAULT_BG_OPACITY,
          0,
          1,
          prev.bgOpacity ?? WIDGET_DEFAULT_BG_OPACITY,
        ),
        accent:
          item.accent !== undefined
            ? typeof item.accent === "string" && /^#[0-9A-Fa-f]{6}$/.test(item.accent)
              ? item.accent
              : ""
            : prev.accent ?? "",
        borderWidth: clampNum(item.borderWidth ?? prev.borderWidth, 0, 8, prev.borderWidth ?? 1),
        borderRadius: clampNum(item.borderRadius ?? prev.borderRadius, 0, 32, prev.borderRadius ?? 8),
        glowIntensity: clampNum(item.glowIntensity ?? prev.glowIntensity, 0, 2, prev.glowIntensity ?? 0),
        glowSpeed: clampNum(item.glowSpeed ?? prev.glowSpeed, 0.5, 12, prev.glowSpeed ?? 2.8),
        rgbSpeed: clampNum(item.rgbSpeed ?? prev.rgbSpeed, 1, 20, prev.rgbSpeed ?? 7),
        anim: (WIDGET_ANIM_STYLES as readonly string[]).includes(item.anim as string)
          ? (item.anim as WidgetAnimStyle)
          : prev.anim ?? "none",
        animSpeed: clampNum(item.animSpeed ?? prev.animSpeed, 150, 3000, prev.animSpeed ?? 220),
        fields:
          PLAYER_KEYS.includes(k) && item.fields !== undefined
            ? parseFields(item.fields)
            : prev.fields,
      };
    }
  }

  await db.user.update({
    where: { id: userId },
    data: { widgetCfg: JSON.stringify(next) },
  });
  return next;
}

/** Токен стабильной OBS-ссылки: создаётся один раз и живёт вечно. */
export async function getOrCreateWidgetToken(userId: string): Promise<string> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { widgetToken: true },
  });
  if (user?.widgetToken) return user.widgetToken;
  const token = crypto.randomBytes(18).toString("base64url");
  try {
    await db.user.update({ where: { id: userId }, data: { widgetToken: token } });
    return token;
  } catch {
    // Race on unique token — another request already wrote one.
    const again = await db.user.findUnique({
      where: { id: userId },
      select: { widgetToken: true },
    });
    if (again?.widgetToken) return again.widgetToken;
    throw new Error("Не удалось создать ссылку виджета");
  }
}

/** Активная (live) заруба пользователя: созданная им или привязанная стримом. */
export async function findActiveZarubaForUser(userId: string) {
  return db.zaruba.findFirst({
    where: { status: "live", OR: [{ createdById: userId }, { streamerId: userId }] },
    orderBy: { updatedAt: "desc" },
    select: { id: true, status: true },
  });
}

/** Конфиг + токен + активная заруба для панели «Виджет для OBS». */
export async function getWidgetConfigState(user: SessionUser): Promise<{
  config: WidgetUserConfig;
  token: string;
  zarubaId: string | null;
  zarubaStatus: "live" | "finished" | null;
}> {
  const token = await getOrCreateWidgetToken(user.id);
  const active = await findActiveZarubaForUser(user.id);
  const cfg = parseUserWidgetCfg(
    (await db.user.findUnique({ where: { id: user.id }, select: { widgetCfg: true } }))
      ?.widgetCfg ?? null,
  );
  return {
    config: cfg,
    token,
    zarubaId: active?.id ?? null,
    zarubaStatus: active ? "live" : null,
  };
}
