import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSessionUser } from '@/lib/auth'
import { getTopRankMap, toPublicUser } from '@/lib/serialize'

export const dynamic = 'force-dynamic'

export async function GET() {
  const sessionUser = await getSessionUser()
  if (!sessionUser) {
    return NextResponse.json({ user: null })
  }
  const user = await db.user.findUnique({
    where: { id: sessionUser.id },
    include: { guild: { select: { id: true, name: true } } },
  })
  if (!user) return NextResponse.json({ user: null })
  const rankMap = await getTopRankMap()
  return NextResponse.json({ user: toPublicUser(user, rankMap) })
}
