import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createSession, hashPassword } from '@/lib/auth'
import { getTopRankMap, toPublicUser } from '@/lib/serialize'
import { validateNickname, validatePassword } from '@/lib/validation'
import { isValidCountryCode } from '@/lib/countries'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  let body: { nickname?: string; password?: string; country?: string | null }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const nickname = (body.nickname ?? '').trim()
  const password = body.password ?? ''

  const nickError = validateNickname(nickname)
  if (nickError) return NextResponse.json({ error: nickError }, { status: 400 })
  const passError = validatePassword(password)
  if (passError) return NextResponse.json({ error: passError }, { status: 400 })

  if (body.country !== undefined && !isValidCountryCode(body.country)) {
    return NextResponse.json({ error: 'Некорректная страна' }, { status: 400 })
  }

  const existing = await db.user.findUnique({ where: { nickname } })
  if (existing) {
    return NextResponse.json({ error: 'Этот никнейм уже занят' }, { status: 409 })
  }

  const user = await db.user.create({
    data: {
      nickname,
      password: hashPassword(password),
      role: 'PLAYER',
      elo: 800,
      wins: 0,
      losses: 0,
      winStreak: 0,
      country: body.country ? String(body.country).toLowerCase() : null,
    },
  })

  await createSession(user.id)
  const rankMap = await getTopRankMap()
  return NextResponse.json({ user: toPublicUser(user, rankMap) })
}
