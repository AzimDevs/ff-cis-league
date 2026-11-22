import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { ensureStreamersFresh } from '@/lib/streamers'
import type { StreamerCard, StreamerStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  // Fire refresh for fresh data (awaited for never-checked rows, background for stale ones)
  await ensureStreamersFresh()

  const rows = await db.streamer.findMany({
    include: { user: { select: { nickname: true } } },
    orderBy: { createdAt: 'asc' },
  })

  const streamers: StreamerCard[] = rows
    .map((s): StreamerCard => {
      const status: StreamerStatus = s.isLive
        ? 'LIVE'
        : s.lastCheckedAt
          ? 'OFFLINE'
          : 'UNKNOWN'
      return {
        id: s.id,
        displayName: s.displayName,
        channelTitle: s.channelTitle,
        youtubeUrl: s.youtubeUrl,
        subscriberCount: s.subscriberCount,
        isLive: s.isLive,
        liveTitle: s.liveTitle,
        latestStreamTitle: s.latestStreamTitle,
        latestStreamVideoId: s.latestStreamVideoId,
        lastCheckedAt: s.lastCheckedAt ? s.lastCheckedAt.toISOString() : null,
        status,
        userId: s.userId,
        userNickname: s.user?.nickname ?? null,
        thumbnailUrl: s.thumbnailUrl,
        liveVideoId: s.liveVideoId,
        contactType: (s.contactType as StreamerCard['contactType']) ?? null,
        contactValue: s.contactValue,
        effect: s.effect,
      }
    })
    .sort((a, b) => {
      if (a.isLive !== b.isLive) return a.isLive ? -1 : 1
      return (b.subscriberCount ?? 0) - (a.subscriberCount ?? 0)
    })

  return NextResponse.json({ streamers })
}
