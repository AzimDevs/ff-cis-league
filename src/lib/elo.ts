// ELO / level system. Shared client + server.

export const STARTING_ELO = 800
export const RANKING_MIN_ELO = 100

export function displayElo(elo: number): number {
  return Math.max(0, Math.round(elo - STARTING_ELO))
}

export function storedElo(elo: number): number {
  return Math.max(0, Math.round(elo)) + STARTING_ELO
}

export const LEVEL_THRESHOLDS = [0, 150, 300, 450, 600, 750, 900, 1050, 1200, 1300]

export function getLevel(elo: number): number {
  let level = 1
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (elo >= LEVEL_THRESHOLDS[i]) level = i + 1
  }
  return level
}

export interface LevelProgress {
  level: number
  floor: number
  next: number | null
  progress: number // 0..1
}

export function getLevelProgress(elo: number): LevelProgress {
  const level = getLevel(elo)
  const floor = LEVEL_THRESHOLDS[level - 1]
  const next = level < 10 ? LEVEL_THRESHOLDS[level] : null
  const progress = next === null ? 1 : Math.max(0, Math.min(1, (elo - floor) / (next - floor)))
  return { level, floor, next, progress }
}

export interface LevelBadgeStyle {
  bg: string
  text: string
}

/**
 * Accent color per level tier — max-saturated, matching the
 * level ring PNGs: gray / green / yellow / orange / bloody red.
 */
const LEVEL_ACCENT = [
  '#9CA3AF', '#22DD55', '#22DD55', '#FFDD00', '#FFDD00',
  '#FFDD00', '#FFDD00', '#FF7A00', '#FF7A00', '#FC3103',
]

export function levelAccent(level: number): string {
  const l = Math.max(1, Math.min(10, Math.round(level)))
  return LEVEL_ACCENT[l - 1]
}

/** Level pill palette: saturated tier accent + dark digits. */
export function levelBadgeStyle(level: number): LevelBadgeStyle {
  return { bg: levelAccent(level), text: '#101114' }
}

/**
 * Rank pill palette (place in top), FACEIT-style: flat saturated medals with
 * dark digits — #1 gold, #2 silver, #3 orange, #4–100 red.
 */
const RANK_GOLD = '#FFD400'
const RANK_SILVER = '#EAF5FF'
const RANK_BRONZE = '#FF5A1F'
const RANK_RED = '#FC3103'

export function rankBadgeStyle(rank: number): LevelBadgeStyle {
  const r = Math.max(1, Math.round(rank))
  if (r > 100) return { bg: '#262626', text: '#A8B0BB' }
  if (r === 1) return { bg: RANK_GOLD, text: '#231A00' }
  if (r === 2) return { bg: RANK_SILVER, text: '#1A1D22' }
  if (r === 3) return { bg: RANK_BRONZE, text: '#2B1000' }
  return { bg: RANK_RED, text: '#180006' }
}

/** Same palette as hex, for consumers that need raw color (glow, borders). */
export function rankAccent(rank: number): string {
  return rankBadgeStyle(rank).bg
}

export function winrate(wins: number, losses: number): number | null {
  const total = wins + losses
  if (total === 0) return null
  return Math.round((wins / total) * 1000) / 10
}

// ELO change for a single match result (winner vs loser):
// K-factor 24, underdog wins give more points, favourites give fewer.
// Clamped to [5, 40] so every match always moves the needle.
export function eloDeltaForMatch(winnerElo: number, loserElo: number): number {
  const expected = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400))
  const delta = Math.round(24 * (1 - expected))
  return Math.max(5, Math.min(40, delta))
}
