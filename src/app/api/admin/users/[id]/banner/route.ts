import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { isProfileBanner } from '@/lib/profile-banners'

export const dynamic = 'force-dynamic'

// data:image/...;base64,....  (~3 MB cap: wide banner PNG/JPEG/WebP)
const MAX_LENGTH = 4_500_000

function validImage(image: unknown): image is string {
  return (
    isProfileBanner(image) ||
    (typeof image === 'string' && image.startsWith('data:image/') && image.length <= MAX_LENGTH)
  )
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Только для админов' }, { status: 403 })
  }

  const { id } = await params

  let body: { image?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  // image: string — set the banner, image: null — clear it.
  if (body.image !== null && !validImage(body.image)) {
    return NextResponse.json(
      { error: 'Файл слишком большой или не картинка (до ~3 МБ)' },
      { status: 400 },
    )
  }

  const target = await db.user.findUnique({ where: { id }, select: { id: true } })
  if (!target) {
    return NextResponse.json({ error: 'Игрок не найден' }, { status: 404 })
  }

  await db.user.update({
    where: { id: target.id },
    data: { bannerUrl: body.image, bannerUpdatedAt: new Date() },
  })

  return NextResponse.json({ ok: true })
}
