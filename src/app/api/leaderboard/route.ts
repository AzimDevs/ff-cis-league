import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { displayElo, getLevel, RANKING_MIN_ELO, STARTING_ELO, winrate } from '@/lib/elo'
import type { LeaderboardPlayer, Role } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const top = await db.user.findMany({
    where: { role: { not: 'ADMIN' }, elo: { gte: STARTING_ELO + RANKING_MIN_ELO } },
    orderBy: [{ elo: 'desc' }, { wins: 'desc' }, { winStreak: 'desc' }, { nickname: 'asc' }],
    take: 100,
    select: {
      id: true,
      nickname: true,
      role: true,
      elo: true,
      wins: true,
      losses: true,
      winStreak: true,
      hasAvatar: true,
      country: true,
      verified: true,
    },
  })
  const players: LeaderboardPlayer[] = top.map((u, i) => {
    const elo = displayElo(u.elo)
    return {
      id: u.id,
      rank: i + 1,
      nickname: u.nickname,
      role: u.role as Role,
      elo,
      wins: u.wins,
      losses: u.losses,
      winStreak: u.winStreak,
      level: getLevel(elo),
      winrate: winrate(u.wins, u.losses),
      hasAvatar: u.hasAvatar,
      country: u.country,
      verified: u.verified,
    }
  })
  return NextResponse.json(
    { players },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20',
      },
    },
  )
}
