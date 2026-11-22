import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState, removeZarubaPlayer, renameZarubaPlayer, zarubaAccess } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * Roster editing (staff only): click a guild name in the manage panel to
 * fix the names of players who played, or drop someone who has not yet
 * played a single room.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const { id } = await params

  const access = await zarubaAccess(id, staff)
  if (!access.ok) {
    return NextResponse.json({ error: access.message }, { status: access.status })
  }

  let body: { playerId?: string; nickname?: string; remove?: boolean }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (!body.playerId) {
    return NextResponse.json({ error: 'Не указан игрок' }, { status: 400 })
  }

  try {
    if (body.remove) {
      await removeZarubaPlayer(id, body.playerId)
    } else {
      await renameZarubaPlayer(id, body.playerId, body.nickname ?? '')
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось изменить состав'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ zaruba: await getZarubaManageState(id) })
}
