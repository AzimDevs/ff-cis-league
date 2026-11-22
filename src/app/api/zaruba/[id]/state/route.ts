import { NextResponse } from 'next/server'
import { getZarubaState } from '@/lib/zaruba'

export const dynamic = 'force-dynamic'

/** Public zaruba state — polled by the OBS widget. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const state = await getZarubaState(id)
  if (!state) {
    return NextResponse.json({ error: 'Заруба не найдена' }, { status: 404 })
  }
  return NextResponse.json(state, {
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  })
}
