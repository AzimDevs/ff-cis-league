// Server-only serializers for API responses.
import { db } from '@/lib/db'
import { displayElo, getLevel, RANKING_MIN_ELO, STARTING_ELO, winrate } from '@/lib/elo'
import type { GuildBrief, PublicUser, Role } from '@/lib/types'

export async function getTopRankMap(): Promise<Map<string, number>> {
  const top = await db.user.findMany({
    where: { role: { not: 'ADMIN' }, elo: { gte: STARTING_ELO + RANKING_MIN_ELO } },
    orderBy: [{ elo: 'desc' }, { wins: 'desc' }, { winStreak: 'desc' }, { nickname: 'asc' }],
    take: 100,
    select: { id: true },
  })
  const map = new Map<string, number>()
  top.forEach((u, i) => map.set(u.id, i + 1))
  return map
}

export interface UserLike {
  id: string
  nickname: string
  role: string
  wins: number
  losses: number
  elo: number
  winStreak: number
  headshots?: number
  platform?: string | null
  country?: string | null
  verified?: boolean
  hasAvatar?: boolean
  avatarUpdatedAt?: Date | null
  bannerUrl?: string | null
  guild?: { id: string; name: string } | null
}

export function toPublicUser(user: UserLike, rankMap: Map<string, number>): PublicUser {
  const profile = {
    id: user.id,
    nickname: user.nickname,
    hasAvatar: user.hasAvatar ?? false,
    avatarVersion: user.avatarUpdatedAt ? user.avatarUpdatedAt.getTime() : null,
    bannerUrl: user.bannerUrl ?? null,
  }
  if (user.role === 'ADMIN') {
    return { ...profile, role: 'ADMIN' }
  }

  const guild: GuildBrief | null = user.guild
    ? { id: user.guild.id, name: user.guild.name }
    : null
  const elo = displayElo(user.elo)
  return {
    ...profile,
    role: user.role as Exclude<Role, 'ADMIN'>,
    wins: user.wins,
    losses: user.losses,
    elo,
    winStreak: user.winStreak,
    headshots: user.headshots ?? 0,
    level: getLevel(elo),
    winrate: winrate(user.wins, user.losses),
    rank: rankMap.get(user.id) ?? null,
    guild,
    country: user.country ?? null,
    verified: user.verified ?? false,
    platform: user.platform ?? null,
  }
}
