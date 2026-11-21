import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// data:image/png|jpeg|webp;base64,....  (~500 KB cap after client-side resize)
const ALLOWED = /^data:image\/(png|jpe?g|webp);base64,/
const MAX_LENGTH = 700_000

export async function POST(req: NextRequest) {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Нужно войти в аккаунт' }, { status: 401 })
  }

  let body: { image?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const image = typeof body.image === 'string' ? body.image : ''
  if (!ALLOWED.test(image)) {
    return NextResponse.json(
      { error: 'Неверный формат изображения (нужен PNG, JPEG или WebP)' },
      { status: 400 },
    )
  }
  if (image.length > MAX_LENGTH) {
    return NextResponse.json(
      { error: 'Изображение слишком большое (до ~500 КБ)' },
      { status: 413 },
    )
  }

  await db.user.update({
    where: { id: sessionUser.id },
    data: { avatarUrl: image, hasAvatar: true, avatarUpdatedAt: new Date() },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ error: 'Нужно войти в аккаунт' }, { status: 401 })
  }

  await db.user.update({
    where: { id: sessionUser.id },
    data: { avatarUrl: null, hasAvatar: false, avatarUpdatedAt: null },
  })

  return NextResponse.json({ ok: true })
}
