import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { getZarubaManageState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/**
 * Latest zaruba with the full manage payload (staff only).
 * Админ видит свою последнюю зарубу первой, затем последнюю платформы;
 * стример — только свою
 * (созданную им или привязанную по ссылке на стрим), чужие зарубы
 * стримеру не открываются.
 */
export async function GET() {
  const staff = await requireStaff()
  if (!staff) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  const own = staff.role === 'ADMIN'
    ? await db.zaruba.findFirst({
        where: { OR: [{ createdById: staff.id }, { streamerId: staff.id }] },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      })
    : null

  const latest = own ?? await db.zaruba.findFirst({
    where:
      staff.role === 'ADMIN'
        ? {}
        : { OR: [{ createdById: staff.id }, { streamerId: staff.id }] },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

  return NextResponse.json({ zaruba: latest ? await getZarubaManageState(latest.id) : null })
}
