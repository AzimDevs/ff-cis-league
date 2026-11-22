import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { eloDeltaForMatch } from '@/lib/elo'
import type { AdminMatchRow } from '@/lib/types'

export const dynamic = 'force-dynamic'

function serialize(m: {
  id: string
  winnerId: string
  loserId: string
  winnerScore: number
  loserScore: number
  eloDelta: number
  map: string | null
  mode: string | null
  createdAt: Date
  winner: { nickname: string }
  loser: { nickname: string }
}): AdminMatchRow {
  return {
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
  }
}

async function listAll(): Promise<AdminMatchRow[]> {
  const rows = await db.match.findMany({
    where: {
      winner: { role: { not: 'ADMIN' } },
      loser: { role: { not: 'ADMIN' } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      winner: { select: { nickname: true } },
      loser: { select: { nickname: true } },
    },
  })
  return rows.map(serialize)
}

// Exact streak handling: the Match row stores pre-match streaks
// (winnerStreakBefore / loserStreakBefore), so DELETE restores them precisely
// even if the streak was set manually by the admin.

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  return NextResponse.json({ matches: await listAll() })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    winnerId?: string
    loserId?: string
    winnerScore?: number
    loserScore?: number
    map?: string
    mode?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (!body.winnerId || !body.loserId) {
    return NextResponse.json({ error: 'Укажите победителя и проигравшего' }, { status: 400 })
  }
  if (body.winnerId === body.loserId) {
    return NextResponse.json({ error: 'Игрок не может играть сам с собой' }, { status: 400 })
  }

  const winnerScore = body.winnerScore ?? 0
  const loserScore = body.loserScore ?? 0
  if (
    !Number.isInteger(winnerScore) ||
    !Number.isInteger(loserScore) ||
    winnerScore < 0 ||
    loserScore < 0 ||
    winnerScore > 100 ||
    loserScore > 100
  ) {
    return NextResponse.json({ error: 'Счёт должен быть от 0 до 100' }, { status: 400 })
  }
  if (winnerScore <= loserScore) {
    return NextResponse.json(
      { error: 'Счёт победителя должен быть больше счёта проигравшего' },
      { status: 400 },
    )
  }

  const map = body.map?.trim().slice(0, 40) || null
  const mode = body.mode?.trim().slice(0, 40) || null

  const [winner, loser] = await Promise.all([
    db.user.findUnique({ where: { id: body.winnerId } }),
    db.user.findUnique({ where: { id: body.loserId } }),
  ])
  if (!winner || !loser) {
    return NextResponse.json({ error: 'Игрок не найден' }, { status: 404 })
  }
  if (winner.role === 'ADMIN' || loser.role === 'ADMIN') {
    return NextResponse.json(
      { error: 'Аккаунты администраторов не участвуют в матчах игроков' },
      { status: 400 },
    )
  }

  const delta = eloDeltaForMatch(winner.elo, loser.elo)

  await db.$transaction([
    db.match.create({
      data: {
        winnerId: winner.id,
        loserId: loser.id,
        winnerScore,
        loserScore,
        eloDelta: delta,
        map,
        mode,
        winnerStreakBefore: winner.winStreak,
        loserStreakBefore: loser.winStreak,
      },
    }),
    db.user.update({
      where: { id: winner.id },
      data: { wins: { increment: 1 }, elo: { increment: delta }, winStreak: { increment: 1 } },
    }),
    db.user.update({
      where: { id: loser.id },
      data: { losses: { increment: 1 }, elo: { decrement: delta }, winStreak: 0 },
    }),
  ])

  return NextResponse.json({ matches: await listAll() })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Не указан матч' }, { status: 400 })

  const match = await db.match.findUnique({ where: { id } })
  if (!match) return NextResponse.json({ error: 'Матч не найден' }, { status: 404 })

  // Exact revert: wins/losses/elo rollback + streaks restored to pre-match values.
  await db.$transaction([
    db.match.delete({ where: { id: match.id } }),
    db.user.update({
      where: { id: match.winnerId },
      data: {
        wins: { decrement: 1 },
        elo: { decrement: match.eloDelta },
        winStreak: match.winnerStreakBefore,
      },
    }),
    db.user.update({
      where: { id: match.loserId },
      data: {
        losses: { decrement: 1 },
        elo: { increment: match.eloDelta },
        winStreak: match.loserStreakBefore,
      },
    }),
  ])

  return NextResponse.json({ matches: await listAll() })
}
