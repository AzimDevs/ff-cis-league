import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { isValidCountryCode } from '@/lib/countries'
import { toPublicUser, getTopRankMap } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

/**
 * Игрок сам выбирает свою страну. Верификацию здесь выставить нельзя —
 * только админ (значит, аккаунт проверен как оригинальный игрок).
 */
export async function PATCH(req: NextRequest) {
  const session = await getSessionUser()
  if (!session) {
    return NextResponse.json({ error: 'Требуется вход' }, { status: 401 })
  }
  let body: { country?: string | null }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  if (body.country === undefined || !isValidCountryCode(body.country)) {
    return NextResponse.json({ error: 'Некорректная страна' }, { status: 400 })
  }

  const user = await db.user.update({
    where: { id: session.id },
    data: { country: body.country ? String(body.country).toLowerCase() : null },
  })

  const rankMap = await getTopRankMap()
  return NextResponse.json({ user: toPublicUser(user, rankMap) })
}
