import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState, adjustRoomHs, giveNoShowTp, giveTp, openRoom, revertLastRoom, scoreRound, zarubaAccess } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

type Body = {
  action?: 'open' | 'round' | 'hs' | 'tp' | 'no-show' | 'revert'
  playerANickname?: string
  playerBNickname?: string
  side?: 'A' | 'B'
  delta?: number
  /** round: раунд был выигран хэдшотом (увеличивает живой счётчик HS). */
  hs?: boolean
  playerId?: string
  reason?: string
  points?: number
  presentNickname?: string
}

/**
 * Room actions on a zaruba (staff only):
 *  - open: type two player names -> room opens (cards auto-created)
 *  - round: +1 / -1 on a side's room score (room closes at 4; hs=true = headshot kill,
 *    winning +1 requires MIN_HS headshots or it is rejected)
 *  - hs: manual correction of the live headshot counter of the open room
 *  - tp: technical defeat with a preset or custom reason, +1/+2 rounds
 *  - no-show: team forfeit in stage 1; attach the known present player if provided
 *  - revert: undo the last completed room completely
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const { id } = await params

  // Чужие зарубы стримеру не открываются — только владелец и админ.
  const access = await zarubaAccess(id, staff)
  if (!access.ok) {
    return NextResponse.json({ error: access.message }, { status: access.status })
  }

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  try {
    if (body.action === 'open') {
      if (!body.playerANickname?.trim() || !body.playerBNickname?.trim()) {
        return NextResponse.json({ error: 'Введи имена обоих игроков' }, { status: 400 })
      }
      await openRoom(id, body.playerANickname, body.playerBNickname)
    } else if (body.action === 'round') {
      if (body.side !== 'A' && body.side !== 'B') {
        return NextResponse.json({ error: 'Укажи сторону' }, { status: 400 })
      }
      await scoreRound(id, body.side, body.delta === -1 ? -1 : 1, body.hs === true)
    } else if (body.action === 'hs') {
      if (body.side !== 'A' && body.side !== 'B') {
        return NextResponse.json({ error: 'Укажи сторону' }, { status: 400 })
      }
      await adjustRoomHs(id, body.side, body.delta === -1 ? -1 : 1)
    } else if (body.action === 'tp') {
      if (!body.playerId) {
        return NextResponse.json({ error: 'Выбери игрока' }, { status: 400 })
      }
      await giveTp(id, body.playerId, body.reason ?? '', body.points === 2 ? 2 : 1)
    } else if (body.action === 'no-show') {
      if (body.side !== 'A' && body.side !== 'B') {
        return NextResponse.json({ error: 'Укажи сторону' }, { status: 400 })
      }
      await giveNoShowTp(id, body.side, body.presentNickname)
    } else if (body.action === 'revert') {
      await revertLastRoom(id)
    } else {
      return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось выполнить действие'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ zaruba: await getZarubaManageState(id) })
}
