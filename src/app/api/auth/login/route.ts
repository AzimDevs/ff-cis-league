import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { createSession, verifyPassword } from '@/lib/auth'
import { getTopRankMap, toPublicUser } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  let body: { nickname?: string; password?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const nickname = (body.nickname ?? '').trim()
  const password = body.password ?? ''
  if (!nickname || !password) {
    return NextResponse.json({ error: 'Введите никнейм и пароль' }, { status: 400 })
  }

  const user = await db.user.findUnique({
    where: { nickname },
    include: { guild: { select: { id: true, name: true } } },
  })
  if (!user || !verifyPassword(password, user.password)) {
    return NextResponse.json(
      { error: 'Неверный никнейм или пароль. Проверьте регистр символов.' },
      { status: 401 },
    )
  }

  await createSession(user.id)
  const rankMap = await getTopRankMap()
  return NextResponse.json({ user: toPublicUser(user, rankMap) })
}
