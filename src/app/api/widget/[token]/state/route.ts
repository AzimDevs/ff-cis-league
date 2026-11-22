import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { findActiveZarubaForUser, getZarubaState, parseUserWidgetCfg } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * Состояние стабильной ссылки (поллит страница виджета каждую секунду):
 *  - { live: true,  state }  — идёт live-заруба пользователя;
 *  - { live: false, widget, idle } — зарубы нет, держим idle-карточки.
 * Страница сама переключается между режимами: поставил виджет в OBS
 * один раз — и он всегда показывает актуальную зарубу.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params
  const user = await db.user.findUnique({
    where: { widgetToken: token },
    select: { id: true, widgetCfg: true },
  })
  if (!user) {
    return NextResponse.json({ error: 'Виджет не найден' }, { status: 404 })
  }

  const cfg = parseUserWidgetCfg(user.widgetCfg)
  const widget = {
    accent: cfg.accent,
    bg: cfg.bg,
    scale: cfg.scale,
    layout: {
      keys: cfg.keys,
      animGlobal: cfg.animGlobal,
      animPopScore: cfg.animPopScore,
    },
  }

  const active = await findActiveZarubaForUser(user.id)
  if (active) {
    const state = await getZarubaState(active.id)
    if (state) {
      return NextResponse.json({ live: true, state })
    }
  }

  return NextResponse.json({ live: false, widget, idle: cfg.idle })
}
