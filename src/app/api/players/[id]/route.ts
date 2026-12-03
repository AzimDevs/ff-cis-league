import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getTopRankMap, toPublicUser } from '@/lib/serialize'
import { displayElo } from '@/lib/elo'
import type { MatchCard, PlayerProfile } from '@/lib/types'

export const dynamic = 'force-dynamic'

// Window of matches used to reconstruct the ELO curve.
const ELO_WINDOW = 120
const RECENT_MATCHES = 15

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  const user = await db.user.findUnique({
    where: { id },
    include: { guild: { select: { id: true, name: true } } },
  })
  if (!user) {
    return NextResponse.json({ error: 'Игрок не найден' }, { status: 404 })
  }
  if (user.role === 'ADMIN') {
    return NextResponse.json({
      player: toPublicUser(user, new Map()),
      matches: [],
      eloHistory: [],
    })
  }

  const [rankMap, rawMatches] = await Promise.all([
    getTopRankMap(),
    db.match.findMany({
      where: { OR: [{ winnerId: id }, { loserId: id }] },
      orderBy: { createdAt: 'desc' },
      take: ELO_WINDOW,
      include: {
        winner: { select: { nickname: true } },
        loser: { select: { nickname: true } },
      },
    }),
  ])

  const player = toPublicUser(user, rankMap)

  const matches: MatchCard[] = rawMatches
    .slice(0, RECENT_MATCHES)
    .map((m) => ({
      id: m.id,
      winnerId: m.winnerId,
      winnerNickname: m.winner.nickname,
      loserId: m.loserId,
      loserNickname: m.loser.nickname,
      winnerScore: m.winnerScore,
      loserScore: m.loserScore,
      eloDelta: m.eloDelta,
      map: m.map,
      mode: m.mode,
      createdAt: m.createdAt.toISOString(),
    }))

  // Reconstruct the ELO curve: walk backwards from the current rating.
  const asc = [...rawMatches].reverse()
  const signed = asc.map((m) => (m.winnerId === id ? m.eloDelta : -m.eloDelta))
  let elo = user.elo - signed.reduce((acc, d) => acc + d, 0)
  const eloHistory: Array<{ date: string; elo: number }> = [
    {
      date: (asc[0]?.createdAt ?? user.createdAt).toISOString(),
      elo: displayElo(elo),
    },
  ]
  for (let i = 0; i < asc.length; i++) {
    elo += signed[i]
    eloHistory.push({ date: asc[i].createdAt.toISOString(), elo: displayElo(elo) })
  }

  const payload: PlayerProfile = { player, matches, eloHistory }
  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20',
    },
  })
}
