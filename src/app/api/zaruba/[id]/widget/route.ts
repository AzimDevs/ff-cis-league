import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { getZarubaState, updateWidgetLayout, updateWidgetStyle, zarubaAccess } from '@/lib/zaruba'
import type { WidgetLayoutItem } from '@/lib/types'
import { widgetHtml } from '@/lib/widget-html'

export const dynamic = 'force-dynamic'

/**
 * LEGACY PATCH: style/layout of a concrete zaruba.
 * Personal widget config now lives on the user (/api/widget/config) —
 * the site panel and the OBS editor both save there, so the composition
 * survives across zarubas. This endpoint is kept only for old cached pages.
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

  let body: {
    accent?: string
    bg?: string
    scale?: number
    layout?: {
      keys?: Record<string, Partial<WidgetLayoutItem>>
      animGlobal?: boolean
      animPopScore?: boolean
    }
    layoutReset?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  try {
    await updateWidgetStyle(id, {
      accent: body.accent,
      bg: body.bg,
      scale: typeof body.scale === 'number' ? body.scale : undefined,
    })
    if (body.layoutReset) {
      await updateWidgetLayout(id, { reset: true })
    } else if (body.layout) {
      await updateWidgetLayout(id, {
        keys: body.layout.keys,
        animGlobal: typeof body.layout.animGlobal === 'boolean' ? body.layout.animGlobal : undefined,
        animPopScore:
          typeof body.layout.animPopScore === 'boolean' ? body.layout.animPopScore : undefined,
      })
    }
  } catch (error) {
    console.error('[widget PATCH legacy]', error)
    return NextResponse.json({ error: 'Не удалось сохранить настройки виджета' }, { status: 400 })
  }
  return NextResponse.json({ ok: true })
}

/**
 * OBS widget page for a concrete zaruba (public).
 * The editor inside (?edit=1) saves to the VIEWER's personal config
 * (/api/widget/config), so the layout tuned here is reused on every zaruba.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  let state: unknown = null
  try {
    state = await getZarubaState(id)
  } catch {
    state = null
  }
  const boot = {
    mode: 'zaruba',
    id,
    token: null,
    patchUrl: '/api/widget/config',
    state,
    idle: null,
  }
  // Inline JSON must not break out of the <script> tag (nicknames may contain "<").
  const bootJson = JSON.stringify(boot).replace(/</g, '\\u003c')
  return new NextResponse(widgetHtml(bootJson), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
