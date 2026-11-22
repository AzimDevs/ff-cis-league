import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { MatchCard } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const rows = await db.match.findMany({
    where: {
      winner: { role: { not: "ADMIN" } },
      loser: { role: { not: "ADMIN" } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      winner: { select: { nickname: true } },
      loser: { select: { nickname: true } },
    },
  })
  const matches: MatchCard[] = rows.map((m) => ({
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
  return NextResponse.json({ matches })
}
