// Server-only YouTube integration.
// Strategy:
//  1. If a YouTube Data API v3 key is configured (admin settings or env), use the official API
//     for channel info (subscribers, title, channelId) and live check (search endpoint).
//  2. Otherwise (or as a fallback), fetch the public channel page HTML (the "open API" that
//     YouTube embeds into every channel page) and parse subscriber count + live badge.
// All requests are timeout-guarded and never throw — unknown values are reported as null/false.

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'

export interface YtChannelInfo {
  channelId: string | null
  channelTitle: string | null
  subscriberCount: number | null
  isLive: boolean
  liveKnown: boolean // false => check failed, status UNKNOWN
  liveTitle: string | null
  thumbnailUrl: string | null
  liveVideoId: string | null
  latestStreamTitle: string | null
  latestStreamVideoId: string | null
}

export function extractChannelId(input: string): string | null {
  const m = input.match(/(UC[A-Za-z0-9_-]{22})/)
  return m ? m[1] : null
}

export function extractHandle(input: string): string | null {
  const m = input.match(/@([A-Za-z0-9._-]{2,})/)
  if (m) return m[1]
  const legacy = input.match(/youtube\.com\/(?:c|user)\/([A-Za-z0-9._-]+)/i)
  if (legacy) return legacy[1]
  const trimmed = input.trim()
  if (/^[A-Za-z0-9._-]{2,}$/.test(trimmed)) return trimmed
  return null
}

function parseNumberLike(numStr: string): number | null {
  const s = numStr.replace(/[\s\u00a0]/g, '')
  if (!s) return null
  if (/^\d+$/.test(s)) {
    const v = parseInt(s, 10)
    return Number.isFinite(v) ? v : null
  }
  if (/^[\d.,]+$/.test(s)) {
    const groups = s.split(/[.,]/)
    const allGroupsOf3 = groups.slice(1).every((g) => g.length === 3)
    if (groups.length > 1 && allGroupsOf3) {
      const v = parseInt(groups.join(''), 10)
      return Number.isFinite(v) ? v : null
    }
    const decimal = s.match(/^(\d+)[.,](\d+)$/)
    if (decimal) {
      const v = parseFloat(`${decimal[1]}.${decimal[2]}`)
      return Number.isFinite(v) ? v : null
    }
    const digits = parseInt(s.replace(/[^\d]/g, ''), 10)
    return Number.isFinite(digits) ? digits : null
  }
  return null
}

export function parseCountText(raw: string): number | null {
  if (!raw) return null
  const s = raw.trim().toLowerCase().replace(/\u00a0/g, ' ')
  let numPart = s
  let factor = 1
  const wordMatch = s.match(/^([\d.,\s]+)\s*(million|миллион\w*|млн)/)
  if (wordMatch) {
    numPart = wordMatch[1]
    factor = 1_000_000
  } else {
    const suffixMatch = s.match(/^([\d.,]+)\s*(k|тыс\.?|m|b|млрд)/)
    if (suffixMatch) {
      numPart = suffixMatch[1]
      const su = suffixMatch[2]
      if (su === 'k' || su.startsWith('тыс')) factor = 1_000
      else if (su === 'm') factor = 1_000_000
      else if (su === 'b' || su === 'млрд') factor = 1_000_000_000
    }
  }
  const n = parseNumberLike(numPart)
  if (n === null) return null
  return Math.round(n * factor)
}

async function fetchPage(url: string, timeoutMs = 8000): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9',
        Cookie: 'CONSENT=YES+; SOCS=CAI',
      },
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

// oEmbed is bot-friendly and returns the authoritative stream title for a video.
async function fetchVideoTitle(videoId: string, timeoutMs = 6000): Promise<string | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D${videoId}&format=json`,
      { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' },
    )
    if (!res.ok) return null
    const data = (await res.json()) as { title?: string }
    return typeof data.title === 'string' && data.title ? data.title : null
  } catch {
    return null
  }
}

interface HtmlExtract {
  channelId: string | null
  channelTitle: string | null
  subscriberCount: number | null
  isLive: boolean
  thumbnailUrl: string | null
  liveTitle: string | null
  liveVideoId: string | null
}

function extractFromHtml(html: string, handleHint: string | null): HtmlExtract {
  const out: HtmlExtract = {
    channelId: null,
    channelTitle: null,
    subscriberCount: null,
    isLive: false,
    thumbnailUrl: null,
    liveTitle: null,
    liveVideoId: null,
  }

  // externalId is the page owner's channel id (canonical & reliable); a bare
  // "channelId" match can belong to any referenced entity, so it's a last resort.
  const extIdMatch = html.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/)
  if (extIdMatch) out.channelId = extIdMatch[1]
  if (!out.channelId) {
    const canonical = html.match(
      /<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})">/,
    )
    if (canonical) out.channelId = canonical[1]
  }
  if (!out.channelId) {
    const anyId = html.match(/"channelId":"(UC[A-Za-z0-9_-]{22})"/)
    if (anyId) out.channelId = anyId[1]
  }

  const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/)
  if (titleMatch) out.channelTitle = decodeHtmlEntities(titleMatch[1])

  // Channel avatar for stream mini-preview cards.
  const avatarMatch =
    html.match(/"avatar":\{"thumbnails":\[\{"url":"(https:[^"]+)"/) ??
    html.match(/<meta property="og:image" content="(https:[^"]+)"/)
  if (avatarMatch) out.thumbnailUrl = decodeHtmlEntities(avatarMatch[1])

  // --- Subscriber count, most reliable strategy first ---
  // Strategy 1: header/about metadata of the MAIN channel ("metadataParts" is
  // rendered only for the page owner; featured channels use subscriberCountText).
  // e.g. "metadataParts":[{"text":{"content":"20M subscribers"},...
  const metaMatch = html.match(
    /"metadataParts":\[\{"text":\{"content":"([^"]{1,40}?subscribers)"/,
  )
  if (metaMatch) {
    out.subscriberCount = parseCountText(metaMatch[1])
  }

  // Strategy 2: header subtitle that contains the @handle, e.g.
  // "subtitle":{"content":"@TheGrefg • 20M subscribers"}. Only used when we can
  // verify the handle matches the requested channel (featured channels share
  // the same markup, so without a hint this source is ambiguous).
  if (out.subscriberCount === null && handleHint) {
    const subtitleRe = /"subtitle":\{"content":"([^"]{1,120}?subscribers[^"]{0,10})"\}/g
    let sub: RegExpExecArray | null
    while ((sub = subtitleRe.exec(html)) !== null) {
      const clean = stripInvisible(sub[1])
      const handleInSub = clean.match(/@([A-Za-z0-9._-]{2,})/)
      if (handleInSub && handleInSub[1].toLowerCase() === handleHint.toLowerCase()) {
        const countPart = clean.replace(/@([A-Za-z0-9._-]{2,})/, '').replace(/[•|]/g, ' ')
        out.subscriberCount = parseCountText(countPart.trim())
        if (out.subscriberCount !== null) break
      }
    }
  }

  // Strategy 3 (legacy layouts): first subscriberCountText in the page — on old
  // channel layouts it belongs to the channel header itself.
  if (out.subscriberCount === null) {
    const idx = html.indexOf('subscriberCountText')
    const chunk = idx >= 0 ? html.slice(idx, idx + 2000) : html
    const subMatch =
      chunk.match(/"([^"]{1,40}?subscribers)"/) || chunk.match(/"([^"]{1,40}?подписчик\w*)"/)
    if (subMatch) {
      const value = subMatch[1].replace(/\s*(subscribers|подписчик\w*)/i, '')
      out.subscriberCount = parseCountText(value)
    }
  }
  if (out.subscriberCount === null) {
    const generic = html.match(/([\d][\d.,\s]*[KMBkmb]?)\s+subscribers/)
    if (generic) out.subscriberCount = parseCountText(generic[1])
  }
  if (out.subscriberCount === null) {
    const rus = html.match(/([\d][\d.,\s]*[KMBkmb]?)\s+подписчик\w*/)
    if (rus) out.subscriberCount = parseCountText(rus[1])
  }

  // Live detection.
  // New layout (2024+): the featured live lockup carries "liveData":{"liveBadgeText":"LIVE"
  // — present only while a stream is running (verified: absent on offline channels,
  // old BADGE_STYLE_TYPE_LIVE_NOW / isLiveNow markers are gone from current pages).
  const liveLockupIdx = html.indexOf('"liveData":{"liveBadgeText":"LIVE"')
  out.isLive =
    liveLockupIdx >= 0 ||
    /BADGE_STYLE_TYPE_LIVE_NOW/.test(html) ||
    /"isLiveNow":\s*true/.test(html) ||
    /"isLiveBroadcast":\s*true/.test(html)

  // From the live lockup chunk we can also pull the stream video id (no API key
  // needed). The exact stream title lives far away in the JSON payload, so it is
  // resolved separately via oEmbed in fetchChannelInfo.
  if (liveLockupIdx >= 0) {
    const chunk = html.slice(liveLockupIdx, liveLockupIdx + 8000)
    const videoId =
      chunk.match(/"url":"\/watch\?v=([A-Za-z0-9_-]{11})/)?.[1] ??
      chunk.match(/"watchEndpoint":\{"videoId":"([A-Za-z0-9_-]{11})"/)?.[1]
    if (videoId) out.liveVideoId = videoId
  }

  return out
}

// YouTube inserts invisible bidi/isolate marks (U+200E, U+2066-U+2069, ...) into
// localized strings — remove them before parsing numbers/handles.
function stripInvisible(input: string): string {
  return input.replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function findJsonObjectEnd(input: string, start: number): number | null {
  if (input[start] !== '{') return null
  let depth = 0
  let inString = false
  let escaped = false

  for (let i = start; i < input.length; i++) {
    const char = input[i]
    if (inString) {
      if (escaped) escaped = false
      else if (char === '\\') escaped = true
      else if (char === '"') inString = false
      continue
    }

    if (char === '"') inString = true
    else if (char === '{') depth++
    else if (char === '}' && --depth === 0) return i
  }
  return null
}

function decodeJsonString(value: string): string {
  try {
    return JSON.parse(`"${value}"`) as string
  } catch {
    return decodeHtmlEntities(value)
  }
}

/** Extract the newest entry from YouTube's public channel /streams page. */
export function extractLatestStreamFromHtml(
  html: string,
): { title: string | null; videoId: string } | null {
  const markers = ['"lockupViewModel":{', '"videoRenderer":{']
  let cursor = 0

  while (cursor < html.length) {
    let markerIndex = -1
    let marker = ""
    for (const candidate of markers) {
      const index = html.indexOf(candidate, cursor)
      if (index >= 0 && (markerIndex < 0 || index < markerIndex)) {
        markerIndex = index
        marker = candidate
      }
    }
    if (markerIndex < 0) return null

    const objectStart = markerIndex + marker.length - 1
    const objectEnd = findJsonObjectEnd(html, objectStart)
    if (objectEnd === null || objectEnd - objectStart > 100_000) {
      cursor = objectStart + 1
      continue
    }

    const renderer = html.slice(objectStart, objectEnd + 1)
    const videoId =
      renderer.match(/\/vi\/([A-Za-z0-9_-]{11})\//)?.[1] ??
      renderer.match(/"videoId"\s*:\s*"([A-Za-z0-9_-]{11})"/)?.[1]
    const titleMatch =
      renderer.match(
        /"lockupMetadataViewModel"\s*:\s*\{\s*"title"\s*:\s*\{\s*"content"\s*:\s*"((?:\\.|[^"\\])*)"/,
      ) ??
      renderer.match(
        /"title"\s*:\s*\{\s*"runs"\s*:\s*\[\s*\{\s*"text"\s*:\s*"((?:\\.|[^"\\])*)"/,
      ) ??
      renderer.match(
        /"title"\s*:\s*\{\s*"simpleText"\s*:\s*"((?:\\.|[^"\\])*)"/,
      )

    if (videoId) {
      return {
        videoId,
        title: titleMatch ? decodeJsonString(titleMatch[1]) : null,
      }
    }
    cursor = objectEnd + 1
  }
  return null
}

async function fetchViaApi(
  params: { channelId: string | null; handle: string | null },
  apiKey: string,
): Promise<{
  channelId: string | null
  channelTitle: string | null
  subscriberCount: number | null
  thumbnailUrl: string | null
} | null> {
  try {
    let endpoint: string
    if (params.channelId) {
      endpoint = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${params.channelId}&key=${apiKey}`
    } else if (params.handle) {
      endpoint = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(params.handle)}&key=${apiKey}`
    } else {
      return null
    }
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000), cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as {
      items?: Array<{
        id?: string
        snippet?: {
          title?: string
          thumbnails?: { medium?: { url?: string }; high?: { url?: string } }
        }
        statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }
      }>
    }
    const item = data.items?.[0]
    if (!item) return null
    const subsRaw = item.statistics?.subscriberCount
    const subs = subsRaw ? parseInt(subsRaw, 10) : NaN
    return {
      channelId: item.id ?? null,
      channelTitle: item.snippet?.title ?? null,
      subscriberCount:
        item.statistics?.hiddenSubscriberCount || !Number.isFinite(subs) ? null : subs,
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ?? item.snippet?.thumbnails?.high?.url ?? null,
    }
  } catch {
    return null
  }
}

async function fetchLiveViaApi(
  channelId: string,
  apiKey: string,
): Promise<{ isLive: boolean; liveTitle: string | null; liveVideoId: string | null } | null> {
  try {
    const endpoint = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&eventType=live&type=video&maxResults=1&key=${apiKey}`
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000), cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as {
      items?: Array<{ id?: { videoId?: string }; snippet?: { title?: string } }>
    }
    const item = data.items?.[0]
    return {
      isLive: Boolean(item),
      liveTitle: item?.snippet?.title ?? null,
      liveVideoId: item?.id?.videoId ?? null,
    }
  } catch {
    return null
  }
}

export async function fetchChannelInfo(
  rawInput: string,
  apiKey: string | null,
): Promise<YtChannelInfo> {
  const channelId = extractChannelId(rawInput)
  const handle = channelId ? null : extractHandle(rawInput)
  const result: YtChannelInfo = {
    channelId,
    channelTitle: null,
    subscriberCount: null,
    isLive: false,
    liveKnown: false,
    liveTitle: null,
    thumbnailUrl: null,
    liveVideoId: null,
    latestStreamTitle: null,
    latestStreamVideoId: null,
  }

  const pageUrl = result.channelId
    ? `https://www.youtube.com/channel/${result.channelId}`
    : handle
      ? `https://www.youtube.com/@${handle}`
      : rawInput.startsWith('http')
        ? rawInput
        : null
  const streamsPageUrl = result.channelId
    ? `https://www.youtube.com/channel/${result.channelId}/streams`
    : handle
      ? `https://www.youtube.com/@${handle}/streams`
      : null

  const [api, channelHtml, streamsHtml] = await Promise.all([
    apiKey ? fetchViaApi({ channelId, handle }, apiKey) : Promise.resolve(null),
    pageUrl ? fetchPage(pageUrl) : Promise.resolve(null),
    streamsPageUrl ? fetchPage(streamsPageUrl) : Promise.resolve(null),
  ])

  if (api) {
    result.channelId = api.channelId ?? result.channelId
    result.channelTitle = api.channelTitle
    result.subscriberCount = api.subscriberCount
    result.thumbnailUrl = api.thumbnailUrl
  }

  const parsed = channelHtml ? extractFromHtml(channelHtml, handle) : null
  const pageKnown = Boolean(
    parsed &&
      (parsed.channelId ||
        parsed.channelTitle ||
        parsed.thumbnailUrl ||
        parsed.subscriberCount !== null ||
        parsed.isLive),
  )

  if (parsed) {
    if (!result.channelId) result.channelId = parsed.channelId
    if (!result.channelTitle) result.channelTitle = parsed.channelTitle
    if (!result.thumbnailUrl) result.thumbnailUrl = parsed.thumbnailUrl
    if (result.subscriberCount === null) {
      result.subscriberCount = parsed.subscriberCount
    }

    if (pageKnown) {
      result.isLive = parsed.isLive
      result.liveKnown = true
      if (parsed.isLive) {
        result.liveVideoId = parsed.liveVideoId
        if (parsed.liveVideoId) {
          result.liveTitle = await fetchVideoTitle(parsed.liveVideoId)
        }
      } else {
        result.liveVideoId = null
        result.liveTitle = null
      }
    }
  }

  // Avoid the quota-heavy search endpoint unless the channel page could not
  // reliably identify the channel or its live state.
  const effectiveId = result.channelId
  if (
    apiKey &&
    effectiveId &&
    (!pageKnown || (parsed?.isLive && !parsed.liveVideoId))
  ) {
    const live = await fetchLiveViaApi(effectiveId, apiKey)
    if (live) {
      if (!pageKnown) {
        result.isLive = live.isLive
        result.liveKnown = true
        result.liveTitle = live.liveTitle
        result.liveVideoId = live.liveVideoId
      } else if (parsed?.isLive && live.isLive) {
        result.liveTitle = live.liveTitle
        result.liveVideoId = live.liveVideoId
      }
    }
  }

  let latestHtml = streamsHtml
  if (!latestHtml && result.channelId && !streamsPageUrl) {
    latestHtml = await fetchPage(
      `https://www.youtube.com/channel/${result.channelId}/streams`,
    )
  }
  const latest = latestHtml ? extractLatestStreamFromHtml(latestHtml) : null
  if (latest) {
    result.latestStreamTitle = latest.title
    result.latestStreamVideoId = latest.videoId
  }

  return result
}
