// Server-only orchestration of streamer data refresh with caching + in-flight dedup.
import { db } from '@/lib/db'
import { fetchChannelInfo } from '@/lib/youtube'

export const STALE_MS = 60_000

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
      const metadataAvailable = Boolean(
        info.channelTitle || info.thumbnailUrl || info.subscriberCount !== null,
      )
      await db.streamer.update({
        where: { id: row.id },
        data: {
          channelId: info.channelId ?? row.channelId,
          channelTitle: info.channelTitle ?? row.channelTitle,
          subscriberCount: metadataAvailable ? info.subscriberCount : row.subscriberCount,
          isLive: info.liveKnown ? info.isLive : row.isLive,
          liveTitle: info.liveKnown ? info.liveTitle : row.liveTitle,
          thumbnailUrl: info.thumbnailUrl ?? row.thumbnailUrl,
          liveVideoId: info.liveKnown ? info.liveVideoId : row.liveVideoId,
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

/**
 * Make sure streamer rows are fresh.
 *  - unchecked and stale rows are refreshed in the background for public requests
 *  - force=true awaits everything (used by admin refresh)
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

  if (opts.forceAll) {
    const apiKey = await getApiKey()
    await Promise.allSettled(toRefresh.map((r) => refreshOne(r.id, apiKey)))
    return
  }

  void getApiKey()
    .then((apiKey) => Promise.allSettled(toRefresh.map((r) => refreshOne(r.id, apiKey))))
    .catch((error: unknown) => {
      console.error('[streamers] refresh scheduling failed', error)
    })
}
