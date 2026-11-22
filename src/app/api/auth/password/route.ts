import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser, hashPassword, verifyPassword } from '@/lib/auth'
import { validatePassword } from '@/lib/validation'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Требуется вход' }, { status: 401 })
  }

  let body: { current?: string; next?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const current = body.current ?? ''
  const next = body.next ?? ''
  const passError = validatePassword(next)
  if (passError) return NextResponse.json({ error: passError }, { status: 400 })

  const user = await db.user.findUnique({ where: { id: sessionUser.id } })
  if (!user || !verifyPassword(current, user.password)) {
    return NextResponse.json({ error: 'Текущий пароль неверен' }, { status: 400 })
  }

  await db.user.update({
    where: { id: user.id },
    data: { password: hashPassword(next) },
  })
  return NextResponse.json({ ok: true })
}
