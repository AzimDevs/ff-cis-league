import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { requireStaff } from '@/lib/auth'
import { NEWS_TAGS, type NewsCard, type NewsTag } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const rawLimit = req.nextUrl.searchParams.get('limit')
  const limit = rawLimit === null ? 12 : Number(rawLimit)
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return NextResponse.json({ error: 'Лимит должен быть от 1 до 100' }, { status: 400 })
  }
  return NextResponse.json({ news: await listNews(limit) })
}

export async function POST(req: Request) {
  const author = await requireStaff()
  if (!author) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }

  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  const input = payload as { tag?: unknown; title?: unknown; body?: unknown }
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (title.length < 3 || title.length > 80) {
    return NextResponse.json(
      { error: 'Заголовок должен быть от 3 до 80 символов' },
      { status: 400 },
    )
  }

  const text = typeof input.body === 'string' ? input.body.trim() : ''
  if (text.length < 3 || text.length > 300) {
    return NextResponse.json(
      { error: 'Текст новости должен быть от 3 до 300 символов' },
      { status: 400 },
    )
  }

  const tag = typeof input.tag === 'string' ? input.tag : 'NEWS'
  if (!NEWS_TAGS.some((value) => value === tag)) {
    return NextResponse.json({ error: 'Некорректная категория' }, { status: 400 })
  }

  await db.news.create({ data: { tag, title, body: text } })
  return NextResponse.json({ news: await listNews(100) }, { status: 201 })
}

async function listNews(limit: number): Promise<NewsCard[]> {
  const rows = await db.news.findMany({
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  return rows.map((item) => ({
    id: item.id,
    tag: NEWS_TAGS.includes(item.tag as NewsTag) ? (item.tag as NewsTag) : 'NEWS',
    title: item.title,
    body: item.body,
    createdAt: item.createdAt.toISOString(),
  }))
}
