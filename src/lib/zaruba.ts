// Server-side zaruba logic: rooms, stages, ТП and guild stats.
// ЗАРУБА — guild vs guild, goal 4/6/8/10/12/16. Guilds and players are
// auto-created from the names the streamer types — no pre-registration.
import crypto from "crypto";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { eloDeltaForMatch, winrate } from "@/lib/elo";
import {
  ROOM_WIN_SCORE,
  TP_REASONS as TP_PRESETS,
  ZARUBA_FORMATS as FORMATS,
} from "@/lib/zaruba-constants";
import type {
  WidgetGuildCard,
  WidgetPlayerCard,
  ZarubaHistoryEntry,
  ZarubaManageState,
  ZarubaManagePlayer,
  ZarubaRoomRow,
  ZarubaSide,
  ZarubaState,
} from "@/lib/types";

export { ROOM_WIN_SCORE };

export const ZARUBA_FORMATS = FORMATS;

/** Preset ТП reasons; the streamer may also type a custom one. */
export const TP_REASONS = TP_PRESETS;

const sideOf = (s: ZarubaSide) => (s === "A" ? "A" : "B");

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
  if (existing) return existing;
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

export async function guildWidgetCard(guildId: string): Promise<WidgetGuildCard> {
  const guild = await db.guild.findUnique({
    where: { id: guildId },
    select: {
      id: true,
      name: true,
      members: { select: { elo: true } },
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
  const avgElo =
    members.length > 0
      ? Math.round(members.reduce((s, m) => s + m.elo, 0) / members.length)
      : 0;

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

export async function playerWidgetCard(userId: string): Promise<WidgetPlayerCard | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      nickname: true,
      elo: true,
      wins: true,
      losses: true,
      winStreak: true,
      hasAvatar: true,
      avatarUpdatedAt: true,
      matchesWon: { select: { eloDelta: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 12 },
      matchesLost: { select: { eloDelta: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 12 },
    },
  });
  if (!user) return null;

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
  const eloHistory = series.slice(-11);

  const levelThresholds = [800, 950, 1100, 1250, 1400, 1550, 1700, 1850, 2000, 2100];
  let level = 1;
  for (let i = 0; i < levelThresholds.length; i++) {
    if (user.elo >= levelThresholds[i]) level = i + 1;
  }

  const better = await db.user.count({ where: { elo: { gt: user.elo } } });

  return {
    id: user.id,
    nickname: user.nickname,
    elo: user.elo,
    level,
    winrate: winrate(user.wins, user.losses),
    wins: user.wins,
    losses: user.losses,
    winStreak: user.winStreak,
    rank: better === 0 ? 1 : better + 1,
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
  playerAId: string;
  playerBId: string;
  scoreA: number;
  scoreB: number;
  winnerSide: string;
  tpPlayerId: string | null;
  tpReason: string | null;
  createdAt: Date;
  playerA: { nickname: string };
  playerB: { nickname: string };
}): ZarubaRoomRow {
  return {
    id: r.id,
    stage: r.stage,
    playerAId: r.playerAId,
    playerANickname: r.playerA.nickname,
    playerBId: r.playerBId,
    playerBNickname: r.playerB.nickname,
    scoreA: r.scoreA,
    scoreB: r.scoreB,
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
  updatedAt: Date;
}): Promise<ZarubaState> {
  const [guildA, guildB, lastRoom] = await Promise.all([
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
        playerA: { select: { nickname: true } },
        playerB: { select: { nickname: true } },
      },
    }),
  ]);

  const playerA = z.roomPlayerAId ? await playerWidgetCard(z.roomPlayerAId) : null;
  const playerB = z.roomPlayerBId ? await playerWidgetCard(z.roomPlayerBId) : null;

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
                ? lastRoom.playerA.nickname
                : lastRoom.playerB.nickname,
            tpPlayerId: lastRoom.tpPlayerId,
            tpReason: lastRoom.tpReason,
            endedAt: lastRoom.createdAt.toISOString(),
          }
        : null,
    widget: { accent: z.widgetAccent, bg: z.widgetBg },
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
      include: { user: { select: { id: true, nickname: true, elo: true } } },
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

  const players: ZarubaManagePlayer[] = roster.map((p) => ({
    id: p.id,
    userId: p.userId,
    nickname: p.user.nickname,
    elo: p.user.elo,
    side: (p.side === "B" ? "B" : "A") as ZarubaSide,
    playedStage: p.playedStage,
    roomsWon: p.roomsWon,
    roomsLost: p.roomsLost,
    tpCount: p.tpCount,
  }));

  return { ...state, players, rooms: rooms.map(roomRow) };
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

  const live = await db.zaruba.findFirst({
    where: { status: "live" },
    select: { id: true },
  });
  if (live) {
    throw new Error("Сначала заверши или отмени текущую зарубу");
  }

  const [guildA, guildB] = await Promise.all([
    findOrCreateGuild(nameA),
    findOrCreateGuild(nameB),
  ]);

  const zaruba = await db.zaruba.create({
    data: {
      guildAId: guildA.id,
      guildBId: guildB.id,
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
  const ensure = async (userId: string, side: ZarubaSide, guildId: string) => {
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
    // A freshly created card joins the guild it plays for (if it had none).
    await db.user.updateMany({ where: { id: userId, guildId: null }, data: { guildId } });
    return row;
  };

  const [rosterA, rosterB] = await Promise.all([
    ensure(userA.id, "A", z.guildAId),
    ensure(userB.id, "B", z.guildBId),
  ]);
  if (!rosterA || !rosterB) throw new Error("Не удалось записать игроков");

  // playedStage stores the number of the stage the player last played in:
  // a player is eligible for the current stage while playedStage < stage.
  if (rosterA.playedStage >= z.stage) {
    throw new Error(`${userA.nickname} уже сыграл в этом этапе — жди следующего`);
  }
  if (rosterB.playedStage >= z.stage) {
    throw new Error(`${userB.nickname} уже сыграл в этом этапе — жди следующего`);
  }
  // Этап 2 — ничейный тай-брейк: играют только победители первого этапа,
  // победители гильдий сходятся с победителями соперника (кросс-матчи).
  if (z.stage === 2) {
    if (rosterA.roomsWon === 0) {
      throw new Error(
        `${userA.nickname} не победил в первом этапе — на этапе 2 играют только победители`
      );
    }
    if (rosterB.roomsWon === 0) {
      throw new Error(
        `${userB.nickname} не победил в первом этапе — на этапе 2 играют только победители`
      );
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
  tpReason: string | null
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");

  const winnerId = winnerSide === "A" ? z.roomPlayerAId : z.roomPlayerBId;
  const loserId = winnerSide === "A" ? z.roomPlayerBId : z.roomPlayerAId;
  const scoreA = winnerSide === "A" ? winnerScore : loserScore;
  const scoreB = winnerSide === "B" ? winnerScore : loserScore;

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
        data: { wins: { increment: 1 }, elo: { increment: delta }, winStreak: { increment: 1 } },
      }),
      tx.user.update({
        where: { id: loserId },
        data: { losses: { increment: 1 }, elo: { decrement: delta }, winStreak: 0 },
      }),
      tx.zarubaRoom.create({
        data: {
          zarubaId,
          stage: z.roomStage,
          playerAId: z.roomPlayerAId!,
          playerBId: z.roomPlayerBId!,
          scoreA,
          scoreB,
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
      return;
    }

    // 3. Stage advance.
    //    Этап 1 -> 2: только при ничьей ровно по половине цели (3:3 при цели 6,
    //    2:2 при цели 4...) — начинается тай-брейк победителей (кросс-матчи).
    //    Этап 2 -> 3: тай-брейк сыгран — каждый победитель первого этапа провёл
    //    свой кросс-матч, но цель ещё не достигнута.
    //    Этап 3+: ротация — все записанные игроки сыграли в текущем этапе.
    let stageDone = false;
    if (z.stage === 1) {
      const half = z.format / 2;
      stageDone = newScoreA === half && newScoreB === half;
    } else if (z.stage === 2) {
      const pendingWinners = await tx.zarubaPlayer.count({
        where: { zarubaId, roomsWon: { gt: 0 }, playedStage: { lt: 2 } },
      });
      stageDone = pendingWinners === 0;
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

/** +1 rounds up the room at 4; -1 rolls the room score back (never below 0). */
export async function scoreRound(
  zarubaId: string,
  side: ZarubaSide,
  delta: 1 | -1
): Promise<void> {
  const z = await loadLive(zarubaId);
  if (!z.roomPlayerAId || !z.roomPlayerBId) throw new Error("Комната не открыта");

  if (delta === -1) {
    const cur = side === "A" ? z.roomScoreA : z.roomScoreB;
    if (cur <= 0) throw new Error("Счёт и так 0 — откатывать некуда");
    await db.zaruba.update({
      where: { id: zarubaId },
      data: side === "A" ? { roomScoreA: { decrement: 1 } } : { roomScoreB: { decrement: 1 } },
    });
    return;
  }

  if (side === "A") {
    const next = z.roomScoreA + 1;
    if (next < ROOM_WIN_SCORE) {
      await db.zaruba.update({ where: { id: zarubaId }, data: { roomScoreA: next } });
      return;
    }
    await completeRoom(zarubaId, "A", ROOM_WIN_SCORE, z.roomScoreB, null, null);
  } else {
    const next = z.roomScoreB + 1;
    if (next < ROOM_WIN_SCORE) {
      await db.zaruba.update({ where: { id: zarubaId }, data: { roomScoreB: next } });
      return;
    }
    await completeRoom(zarubaId, "B", z.roomScoreA, ROOM_WIN_SCORE, null, null);
  }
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

  await completeRoom(zarubaId, winnerSide, winnerScore, loserScore, playerId, text);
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
    if (room.matchId) {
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

    const [winnerRow, loserRow] = await Promise.all([
      tx.zarubaPlayer.findFirst({ where: { zarubaId, userId: winnerId } }),
      tx.zarubaPlayer.findFirst({ where: { zarubaId, userId: loserId } }),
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
      roomOpenedAt: null,
    },
  });
}

export async function updateWidgetStyle(
  zarubaId: string,
  style: { accent?: string; bg?: string }
): Promise<void> {
  const data: { widgetAccent?: string; widgetBg?: string } = {};
  if (style.accent && /^#[0-9A-Fa-f]{6}$/.test(style.accent)) {
    data.widgetAccent = style.accent.toUpperCase();
  }
  if (style.bg && (/^#[0-9A-Fa-f]{6}$/.test(style.bg) || style.bg === "transparent")) {
    data.widgetBg = style.bg;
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
    guildAName: z.guildA.name,
    guildBId: z.guildB.id,
    guildBName: z.guildB.name,
    scoreA: z.scoreA,
    scoreB: z.scoreB,
    winnerGuildId: z.winnerGuildId,
    stage: z.stage,
    createdAt: z.createdAt.toISOString(),
    finishedAt: z.updatedAt.toISOString(),
    rooms: z.rooms.map(roomRow),
  }));
}
