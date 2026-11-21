import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * Latest zaruba with the full manage payload (staff only).
 * Returns the newest zaruba whatever its status, so the console can show
 * the finished result (and the DOMINATING moment) until a new one starts.
 */
export async function GET() {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  const latest = await db.zaruba.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

  return NextResponse.json({ zaruba: latest ? await getZarubaManageState(latest.id) : null })
}
