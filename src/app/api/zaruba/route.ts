import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { createZaruba, getZarubaHistory, getZarubaManageState, getZarubaState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/** History of finished zarubas + the live one (public, for the «Зарубы» tab). */
export async function GET() {
  const live = await db.zaruba.findFirst({
    where: { status: 'live' },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

  const [zarubas, liveState] = await Promise.all([
    getZarubaHistory(),
    live ? getZarubaState(live.id) : Promise.resolve(null),
  ])

  return NextResponse.json({ zarubas, live: liveState })
}

/** Create a zaruba: two typed guild names (auto-created) + the goal (staff only). */
export async function POST(req: NextRequest) {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  let body: { guildAName?: string; guildBName?: string; format?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (!body.guildAName?.trim() || !body.guildBName?.trim() || !body.format) {
    return NextResponse.json(
      { error: 'Введи названия обеих гильдий и выбери цель' },
      { status: 400 },
    )
  }

  try {
    const id = await createZaruba({
      guildAName: body.guildAName,
      guildBName: body.guildBName,
      format: Number(body.format),
      createdById: staff.id,
    })
    const state = await getZarubaManageState(id)
    return NextResponse.json({ zaruba: state })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось создать зарубу'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
