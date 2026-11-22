import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import type { AdminNewsRow, NewsTag } from '@/lib/types'

export const dynamic = 'force-dynamic'

const TAGS: NewsTag[] = ['NEWS', 'STREAK', 'UPSET', 'TOURNAMENT']

function serialize(n: {
  id: string
  tag: string
  title: string
  body: string
  createdAt: Date
}): AdminNewsRow {
  return {
    id: n.id,
    tag: TAGS.includes(n.tag as NewsTag) ? (n.tag as NewsTag) : 'NEWS',
    title: n.title,
    body: n.body,
    createdAt: n.createdAt.toISOString(),
  }
}

async function listAll(): Promise<AdminNewsRow[]> {
  const rows = await db.news.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })
  return rows.map(serialize)
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  return NextResponse.json({ news: await listAll() })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: { tag?: string; title?: string; body?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const title = (body.title ?? '').trim()
  if (title.length < 3 || title.length > 80) {
    return NextResponse.json(
      { error: 'Заголовок должен быть от 3 до 80 символов' },
      { status: 400 },
    )
  }
  const text = (body.body ?? '').trim()
  if (text.length < 3 || text.length > 300) {
    return NextResponse.json(
      { error: 'Текст новости должен быть от 3 до 300 символов' },
      { status: 400 },
    )
  }
  const tag = body.tag ?? 'NEWS'
  if (!TAGS.includes(tag as NewsTag)) {
    return NextResponse.json({ error: 'Некорректная категория' }, { status: 400 })
  }

  await db.news.create({ data: { tag, title, body: text } })
  return NextResponse.json({ news: await listAll() })
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: { id?: string; tag?: string; title?: string; body?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  if (!body.id) {
    return NextResponse.json({ error: 'Не указана новость' }, { status: 400 })
  }
  const existing = await db.news.findUnique({ where: { id: body.id } })
  if (!existing) {
    return NextResponse.json({ error: 'Новость не найдена' }, { status: 404 })
  }

  const data: Record<string, unknown> = {}
  if (body.title !== undefined) {
    const title = body.title.trim()
    if (title.length < 3 || title.length > 80) {
      return NextResponse.json(
        { error: 'Заголовок должен быть от 3 до 80 символов' },
        { status: 400 },
      )
    }
    data.title = title
  }
  if (body.body !== undefined) {
    const text = body.body.trim()
    if (text.length < 3 || text.length > 300) {
      return NextResponse.json(
        { error: 'Текст новости должен быть от 3 до 300 символов' },
        { status: 400 },
      )
    }
    data.body = text
  }
  if (body.tag !== undefined) {
    if (!TAGS.includes(body.tag as NewsTag)) {
      return NextResponse.json({ error: 'Некорректная категория' }, { status: 400 })
    }
    data.tag = body.tag
  }

  await db.news.update({ where: { id: existing.id }, data })
  return NextResponse.json({ news: await listAll() })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Не указана новость' }, { status: 400 })
  await db.news.delete({ where: { id } }).catch(() => null)
  return NextResponse.json({ news: await listAll() })
}
