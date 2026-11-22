import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * The personal manage panel never falls back to another staff user's zaruba.
 */
export async function GET() {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  const latest = await db.zaruba.findFirst({
    where: { OR: [{ createdById: staff.id }, { streamerId: staff.id }] },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

  return NextResponse.json({ zaruba: latest ? await getZarubaManageState(latest.id) : null })
}
