import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { isProfileBanner } from '@/lib/profile-banners'

export const dynamic = 'force-dynamic'

// data:image/...;base64,....  (~3 MB cap: wide banner PNG/JPEG/WebP)
const MAX_LENGTH = 4_500_000

/** Role gate: banners are a streamer/admin perk for now. */
function canHaveBanner(role: string): boolean {
  return role === 'STREAMER' || role === 'ADMIN'
}

function validImage(image: unknown): image is string {
  return (
    isProfileBanner(image) ||
    (typeof image === 'string' && image.startsWith('data:image/') && image.length <= MAX_LENGTH)
  )
}

export async function GET() {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ bannerUrl: null })
  }
  const user = await db.user.findUnique({
    where: { id: sessionUser.id },
    select: { bannerUrl: true },
  })
  return NextResponse.json({ bannerUrl: user?.bannerUrl ?? null })
}

export async function POST(req: NextRequest) {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Войди в аккаунт' }, { status: 403 })
  }
  if (!canHaveBanner(sessionUser.role)) {
    return NextResponse.json(
      { error: 'Баннеры пока доступны стримерам и админам' },
      { status: 403 },
    )
  }

  let body: { image?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (!validImage(body.image)) {
    return NextResponse.json(
      { error: 'Файл слишком большой или не картинка (до ~3 МБ)' },
      { status: 400 },
    )
  }

  await db.user.update({
    where: { id: sessionUser.id },
    data: { bannerUrl: body.image, bannerUpdatedAt: new Date() },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Войди в аккаунт' }, { status: 403 })
  }
  if (!canHaveBanner(sessionUser.role)) {
    return NextResponse.json(
      { error: 'Баннеры пока доступны стримерам и админам' },
      { status: 403 },
    )
  }

  await db.user.update({
    where: { id: sessionUser.id },
    data: { bannerUrl: null, bannerUpdatedAt: new Date() },
  })

  return NextResponse.json({ ok: true })
}
