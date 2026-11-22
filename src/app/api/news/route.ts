import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { NewsCard, NewsTag } from '@/lib/types'

export const dynamic = 'force-dynamic'

const TAGS: NewsTag[] = ['NEWS', 'STREAK', 'UPSET', 'TOURNAMENT']

export async function GET() {
  const rows = await db.news.findMany({
    orderBy: { createdAt: 'desc' },
    take: 12,
  })
  const news: NewsCard[] = rows.map((n) => ({
    id: n.id,
    tag: TAGS.includes(n.tag as NewsTag) ? (n.tag as NewsTag) : 'NEWS',
    title: n.title,
    body: n.body,
    createdAt: n.createdAt.toISOString(),
  }))
  return NextResponse.json({ news })
}
