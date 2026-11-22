import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth'
import { ensureStreamersFresh } from '@/lib/streamers'
import { serializeAllRef } from '@/lib/admin-streamers'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: { id?: string | null }
  try {
    body = await req.json()
  } catch {
    body = { id: null }
  }
  await ensureStreamersFresh({
    forceAll: true,
    streamerId: body.id ?? undefined,
  })
  return NextResponse.json({ streamers: await serializeAllRef() })
}
