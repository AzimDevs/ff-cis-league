// Server-only shared serializer for admin streamer rows.
import { db } from '@/lib/db'
import type { AdminStreamerRow } from '@/lib/types'

export async function serializeAllRef(): Promise<AdminStreamerRow[]> {
  const rows = await db.streamer.findMany({
    include: { user: { select: { nickname: true } } },
    orderBy: { createdAt: 'asc' },
  })
  return rows.map((s) => ({
    id: s.id,
    displayName: s.displayName,
    youtubeUrl: s.youtubeUrl,
    channelId: s.channelId,
    channelTitle: s.channelTitle,
    subscriberCount: s.subscriberCount,
    isLive: s.isLive,
    liveTitle: s.liveTitle,
    thumbnailUrl: s.thumbnailUrl,
    lastCheckedAt: s.lastCheckedAt ? s.lastCheckedAt.toISOString() : null,
    userId: s.userId,
    userNickname: s.user?.nickname ?? null,
    contactType: (s.contactType as AdminStreamerRow['contactType']) ?? null,
    contactValue: s.contactValue,
  }))
}
