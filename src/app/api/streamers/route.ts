import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { ensureStreamersFresh } from '@/lib/streamers'
import type { StreamerCard, StreamerStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  // Schedule YouTube refreshes without delaying the public list response.
  await ensureStreamersFresh()

  const rows = await db.streamer.findMany({
    include: { user: { select: { nickname: true } } },
    orderBy: { createdAt: 'asc' },
  })

  const streamers: StreamerCard[] = rows
    .map((s): StreamerCard => {
      const hasChannelData = Boolean(
        s.channelTitle || s.thumbnailUrl || s.subscriberCount !== null,
      )
      const status: StreamerStatus = s.isLive
        ? 'LIVE'
        : s.lastCheckedAt && hasChannelData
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

  return NextResponse.json(
    { streamers },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=10, stale-while-revalidate=20',
      },
    },
  )
}
