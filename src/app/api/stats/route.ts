import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { PlatformStats } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [players, guilds, streamers, liveNow, matches] = await Promise.all([
    db.user.count(),
    db.guild.count(),
    db.streamer.count(),
    db.streamer.count({ where: { isLive: true } }),
    db.match.count(),
  ])
  const stats: PlatformStats = { players, guilds, streamers, liveNow, matches }
  return NextResponse.json(stats)
}
