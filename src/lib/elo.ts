// ELO / level system. Shared client + server.

export const LEVEL_THRESHOLDS = [800, 950, 1100, 1250, 1400, 1550, 1700, 1850, 2000, 2100]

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
  '#FFDD00', '#FFDD00', '#FF7A00', '#FF7A00', '#FF2E3E',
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
 * Rank pill palette (place in top), minimalist: flat dark fill with a muted
 * medal tint on the digits — #1 gold, #2 silver, #3 bronze, #4–100 neutral.
 */
const RANK_GOLD = '#E9C25D'
const RANK_SILVER = '#C9CED6'
const RANK_BRONZE = '#DE8F55'
const RANK_RED = '#9E9EA6'

export function rankBadgeStyle(rank: number): LevelBadgeStyle {
  const r = Math.max(1, Math.round(rank))
  if (r > 100) return { bg: '#1E1E21', text: '#62626A' }
  if (r === 1) return { bg: '#1E1E21', text: RANK_GOLD }
  if (r === 2) return { bg: '#1E1E21', text: RANK_SILVER }
  if (r === 3) return { bg: '#1E1E21', text: RANK_BRONZE }
  return { bg: '#1E1E21', text: RANK_RED }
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
