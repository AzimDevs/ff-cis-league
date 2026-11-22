import { NextRequest, NextResponse } from 'next/server'
import { requireStaff } from '@/lib/auth'
import { cancelZaruba, getZarubaManageState, zarubaAccess } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/** Cancel a live zaruba without a winner (staff only). */
export async function POST(
  _req: NextRequest,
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

  try {
    await cancelZaruba(id)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось отменить зарубу'
    return NextResponse.json({ error: message }, { status: 400 })
  }

  return NextResponse.json({ zaruba: await getZarubaManageState(id) })
}
