// Server-only orchestration of streamer data refresh with caching + in-flight dedup.
import { db } from '@/lib/db'
import { fetchChannelInfo } from '@/lib/youtube'

export const STALE_MS = 15_000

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
          channelId: info.channelId,
          channelTitle: info.channelTitle,
          subscriberCount: info.subscriberCount,
          isLive: info.isLive,
          liveTitle: info.liveTitle,
          thumbnailUrl: info.thumbnailUrl,
          liveVideoId: info.liveVideoId,
          latestStreamTitle: info.latestStreamTitle,
          latestStreamVideoId: info.latestStreamVideoId,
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

/**
 * Make sure streamer rows are fresh.
 *  - never-checked rows are awaited (so a newly added streamer shows data right away)
 *  - stale rows are refreshed in the background (the client polls and picks results up)
 *  - force=true awaits everything (used by admin refresh)
 */
export async function ensureStreamersFresh(
  opts: { forceAll?: boolean; streamerId?: string } = {},
): Promise<void> {
  const apiKey = await getApiKey()
  const rows = await db.streamer.findMany({
    where: opts.streamerId ? { id: opts.streamerId } : undefined,
    select: { id: true, lastCheckedAt: true },
  })
  const now = Date.now()
  const mustAwait = opts.forceAll
    ? rows
    : rows.filter((r) => !r.lastCheckedAt)
  const background = opts.forceAll
    ? []
    : rows.filter(
        (r) => r.lastCheckedAt && now - r.lastCheckedAt.getTime() > STALE_MS,
      )
  await Promise.allSettled(mustAwait.map((r) => refreshOne(r.id, apiKey)))
  background.forEach((r) => {
    void refreshOne(r.id, apiKey)
  })
}
