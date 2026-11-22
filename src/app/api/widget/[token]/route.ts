import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import {
  findActiveZarubaForUser,
  getZarubaState,
  parseUserWidgetCfg,
} from '@/lib/zaruba'
import { widgetHtml } from '@/lib/widget-html'

export const dynamic = 'force-dynamic'

function notFoundHtml(): string {
  return `<!DOCTYPE html>
<html lang="ru"><head><meta charset="UTF-8"><title>Виджет не найден</title></head>
<body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:transparent;font-family:sans-serif;color:#FF2735;font-weight:700;letter-spacing:.1em;">
<div>ВИДЖЕТ НЕ НАЙДЕН — ССЫЛКА НЕВЕРНА</div></body></html>`
}

/**
 * СТАБИЛЬНАЯ OBS-ссылка виджета: /api/widget/{token}.
 * Стример добавляет её в OBS один раз и больше не трогает:
 *  - есть его live-заруба -> показывается она (данные + его композиция);
 *  - зарубы нет -> висят idle-карточки «Имя гильдии / имя игрока»,
 *    и как только заруба открывается, оверлей оживает сам.
 * Ссылка одна и та же для всех заруб — менять её не нужно.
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
    return new NextResponse(notFoundHtml(), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }

  const cfg = parseUserWidgetCfg(user.widgetCfg)
  const active = await findActiveZarubaForUser(user.id)
  let state: unknown = null
  if (active) {
    try {
      state = await getZarubaState(active.id)
    } catch {
      state = null
    }
  }

  const boot = {
    mode: 'token',
    id: token,
    token,
    patchUrl: '/api/widget/config',
    state,
    idle: {
      names: cfg.idle,
      widget: {
        accent: cfg.accent,
        bg: cfg.bg,
        scale: cfg.scale,
        layout: {
          keys: cfg.keys,
          animGlobal: cfg.animGlobal,
          animPopScore: cfg.animPopScore,
        },
      },
    },
  }

  const bootJson = JSON.stringify(boot).replace(/</g, '\\u003c')
  return new NextResponse(widgetHtml(bootJson), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
