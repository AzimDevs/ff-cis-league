import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { getWidgetConfigState, updateUserWidgetCfg } from '@/lib/zaruba'
import type { WidgetLayoutItem } from '@/lib/types'

export const dynamic = 'force-dynamic'

/**
 * Персональный виджет стримера/админа: стиль, раскладка, idle-подписи.
 * Конфиг живёт на пользователе, а не на зарубе — настройка делается один
 * раз, а стабильная OBS-ссылка /api/widget/{token} подхватывает её для
 * любой зарубы (и в idle, когда заруба ещё не идёт).
 */
export async function GET() {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const state = await getWidgetConfigState(staff)
  return NextResponse.json(state)
}

export async function PATCH(req: NextRequest) {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  let body: {
    accent?: string
    bg?: string
    scale?: number
    keys?: Record<string, Partial<WidgetLayoutItem>>
    animGlobal?: boolean
    animPopScore?: boolean
    idle?: Record<string, string>
    reset?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  try {
    const config = await updateUserWidgetCfg(staff.id, {
      accent: body.accent,
      bg: body.bg,
      scale: typeof body.scale === 'number' ? body.scale : undefined,
      keys: body.keys,
      animGlobal: typeof body.animGlobal === 'boolean' ? body.animGlobal : undefined,
      animPopScore: typeof body.animPopScore === 'boolean' ? body.animPopScore : undefined,
      idle: body.idle,
      reset: body.reset === true,
    })
    return NextResponse.json({ ok: true, config })
  } catch (error) {
    console.error('[widget config PATCH]', error)
    return NextResponse.json({ error: 'Не удалось сохранить настройки виджета' }, { status: 400 })
  }
}
