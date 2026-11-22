import { NextRequest, NextResponse } from 'next/server'
import { getSessionUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { STREAMER_EFFECT_KEYS } from '@/lib/streamer-effects'

export const dynamic = 'force-dynamic'

// Current effect of the logged-in streamer (null when none/no row).
export async function GET() {
  const session = await getSessionUser()
  if (!session) {
    return NextResponse.json({ effect: null, linked: false })
  }
  const row = await db.streamer.findUnique({
    where: { userId: session.id },
    select: { effect: true, id: true },
  })
  return NextResponse.json({ effect: row?.effect ?? null, linked: Boolean(row) })
}

// Set / clear the visual card effect of the logged-in streamer or admin.
// Body: { effect: "fire" | "gold" | "neon" | "ice" | "storm" | "skull" | "none" | null }
export async function PATCH(req: NextRequest) {
  const session = await getSessionUser()
  if (!session) {
    return NextResponse.json({ error: 'Войди в аккаунт' }, { status: 403 })
  }

  if (session.role !== 'STREAMER' && session.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Эффекты карточки доступны стримерам и администраторам' },
      { status: 403 },
    )
  }

  let body: { effect?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const raw = body.effect
  // "none" / "" / null / undefined -> null (эффект снят)
  const normalized =
    raw === null || raw === undefined || raw === '' || raw === 'none' ? null : raw

  if (
    normalized !== null &&
    (typeof normalized !== 'string' || !STREAMER_EFFECT_KEYS.includes(normalized))
  ) {
    return NextResponse.json({ error: 'Неизвестный эффект' }, { status: 400 })
  }

  const row = await db.streamer.findUnique({ where: { userId: session.id } })
  if (!row) {
    return NextResponse.json(
      { error: 'Сначала привяжи YouTube-канал — эффект некуда применить' },
      { status: 404 },
    )
  }

  await db.streamer.update({
    where: { id: row.id },
    data: { effect: normalized },
  })

  return NextResponse.json({ ok: true })
}
