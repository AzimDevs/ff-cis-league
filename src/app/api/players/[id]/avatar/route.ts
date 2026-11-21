import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

const ALLOWED = /^data:image\/(png|jpe?g|webp);base64,/

// Serves the stored data-URL avatar as real image bytes so lists stay light
// and the browser can cache each player's picture.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params

  const user = await db.user.findUnique({
    where: { id },
    select: { avatarUrl: true },
  })

  const match = user?.avatarUrl ? user.avatarUrl.match(ALLOWED) : null
  if (!user?.avatarUrl || !match) {
    return new NextResponse('Not found', { status: 404 })
  }

  const kind = match[1] === 'jpg' ? 'jpeg' : match[1]
  const bytes = Buffer.from(user.avatarUrl.slice(match[0].length), 'base64')

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      'Content-Type': `image/${kind}`,
      'Cache-Control': 'private, max-age=300',
    },
  })
}
