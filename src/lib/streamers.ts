// Server-only orchestration of streamer data refresh with caching + in-flight dedup.
import { db } from '@/lib/db'
import { fetchChannelInfo } from '@/lib/youtube'

export const STALE_MS = 60_000
const MAX_PARALLEL_REFRESHES = 4

export async function getSetting(key: string): Promise<string | null> {
  const row = await db.setting.findUnique({ where: { key } })
  return row?.value ?? null
}

export async function getApiKey(): Promise<string | null> {
  const fromDb = (await getSetting('youtube_api_key'))?.trim()
  if (fromDb) return fromDb
  return process.env.YOUTUBE_API_KEY?.trim() || null
}

const inFlight = new Map<string, Promise<void>>()

async function refreshOne(streamerId: string, apiKey: string | null): Promise<void> {
  const existing = inFlight.get(streamerId)
  if (existing) return existing
  const task = (async () => {
    try {
      const row = await db.streamer.findUnique({ where: { id: streamerId } })
      if (!row) return
      const info = await fetchChannelInfo(row.youtubeUrl, apiKey)
      await db.streamer.update({
        where: { id: row.id },
        data: {
          channelId: info.channelId ?? row.channelId,
          channelTitle: info.channelTitle ?? row.channelTitle,
          subscriberCount: info.subscriberCount ?? row.subscriberCount,
          isLive: info.liveKnown ? info.isLive : row.isLive,
          liveTitle: info.liveKnown
            ? info.liveTitle ?? (info.isLive ? row.liveTitle : null)
            : row.liveTitle,
          thumbnailUrl: info.thumbnailUrl ?? row.thumbnailUrl,
          liveVideoId: info.liveKnown
            ? info.liveVideoId ?? (info.isLive ? row.liveVideoId : null)
            : row.liveVideoId,
          latestStreamTitle: info.latestStreamTitle ?? row.latestStreamTitle,
          latestStreamVideoId: info.latestStreamVideoId ?? row.latestStreamVideoId,
          lastCheckedAt: new Date(),
        },
      })
    } catch (e) {
      console.error('[streamers] refresh failed', streamerId, e)
    } finally {
      inFlight.delete(streamerId)
    }
  })()
  inFlight.set(streamerId, task)
  return task
}

async function refreshMany(
  streamerIds: string[],
  apiKey: string | null,
): Promise<void> {
  let nextIndex = 0
  const workerCount = Math.min(MAX_PARALLEL_REFRESHES, streamerIds.length)
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (nextIndex < streamerIds.length) {
        const streamerId = streamerIds[nextIndex++]
        await refreshOne(streamerId, apiKey)
      }
    }),
  )
}

/**
 * Make sure streamer rows are fresh.
 * Unchecked and stale rows are refreshed; callers can use Next's `after`
 * to keep this work out of the response's critical path.
 */
export async function ensureStreamersFresh(
  opts: { forceAll?: boolean; streamerId?: string } = {},
): Promise<void> {
  const rows = await db.streamer.findMany({
    where: opts.streamerId ? { id: opts.streamerId } : undefined,
    select: { id: true, lastCheckedAt: true },
  })
  if (rows.length === 0) return

  const now = Date.now()
  const toRefresh = opts.forceAll
    ? rows
    : rows.filter(
        (r) => !r.lastCheckedAt || now - r.lastCheckedAt.getTime() > STALE_MS,
      )
  if (toRefresh.length === 0) return

  const apiKey = await getApiKey()
  await refreshMany(toRefresh.map((r) => r.id), apiKey)
}
