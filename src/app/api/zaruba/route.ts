import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { createZaruba, getZarubaHistory, getZarubaManageState, getZarubaState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * History of finished zarubas + every live one (public, for the «Зарубы» tab).
 * Стримеров может быть несколько — каждая ведёт свою зарубу, поэтому live
 * приходит массивом (новые сверху), а не одной записью.
 */
export async function GET() {
  const liveRows = await db.zaruba.findMany({
    where: { status: 'live' },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
    take: 5,
  })

  const [zarubas, lives] = await Promise.all([
    getZarubaHistory(),
    Promise.all(liveRows.map((z) => getZarubaState(z.id))),
  ])

  const liveStates = lives.filter((s): s is NonNullable<typeof s> => s !== null)

  return NextResponse.json({ zarubas, lives: liveStates, live: liveStates[0] ?? null })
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
