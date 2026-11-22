import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { isPlayerPlatform } from '@/lib/platform'

export const dynamic = 'force-dynamic'

// Set / clear the device platform of the logged-in player.
// Body: { platform: "android" | "ios" | "emulator" | null }
export async function POST(req: NextRequest) {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Нужно войти в аккаунт' }, { status: 401 })
  }
  const account = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { role: true },
  })
  if (!account) {
    return NextResponse.json({ error: 'Аккаунт не найден' }, { status: 404 })
  }
  if (account.role === 'ADMIN') {
    return NextResponse.json(
      { error: 'У администратора нет игровой платформы' },
      { status: 403 },
    )
  }

  let body: { platform?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const raw = body.platform
  const platform = raw === null || raw === undefined || raw === '' ? null : raw
  if (platform !== null && !isPlayerPlatform(platform)) {
    return NextResponse.json(
      { error: 'Неверная платформа' },
      { status: 400 },
    )
  }

  await db.user.update({
    where: { id: sessionUser.id },
    data: { platform },
  })

  return NextResponse.json({ ok: true, platform })
}
