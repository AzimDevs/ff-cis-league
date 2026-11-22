import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState, setZarubaStream, zarubaAccess } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * Attach or detach the stream link on a zaruba (staff only).
 * The account of whoever saved the link is bound to the zaruba history
 * automatically (avatar + nickname appear in the «Зарубы» feed).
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

  const access = await zarubaAccess(id, staff)
  if (!access.ok) {
    return NextResponse.json({ error: access.message }, { status: access.status })
  }

  let body: { url?: string | null }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const url = typeof body.url === 'string' && body.url.trim() !== '' ? body.url : null

  try {
    await setZarubaStream(id, staff.id, url)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось сохранить ссылку'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ zaruba: await getZarubaManageState(id) })
}
