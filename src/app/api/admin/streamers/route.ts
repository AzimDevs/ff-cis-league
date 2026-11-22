import { after, NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { ensureStreamersFresh } from '@/lib/streamers'
import { serializeAllRef as serializeAll } from '@/lib/admin-streamers'
import { validateYoutubeUrl } from '@/lib/validation'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const CONTACT_TYPES = ['whatsapp', 'telegram'] as const

interface ParsedContact {
  contactType: string | null
  contactValue: string | null
}

function parseContact(type: unknown, value: unknown): ParsedContact | string {
  if (type === undefined && value === undefined) {
    return { contactType: undefined, contactValue: undefined } as unknown as ParsedContact
  }
  const t = typeof type === 'string' ? type.trim().toLowerCase() : ''
  const raw = typeof value === 'string' ? value.trim() : ''

  if (!t || t === 'none' || !raw) {
    if (raw && t && CONTACT_TYPES.includes(t as (typeof CONTACT_TYPES)[number])) {
      return 'Укажи значение контакта или выбери «Нет связи»'
    }
    return { contactType: null, contactValue: null }
  }

  if (!CONTACT_TYPES.includes(t as (typeof CONTACT_TYPES)[number])) {
    return 'Неверный тип связи (whatsapp или telegram)'
  }

  if (t === 'whatsapp') {
    const digits = raw.replace(/\D/g, '')
    if (digits.length < 7 || digits.length > 15) {
      return 'Номер WhatsApp: 7-15 цифр в международном формате, без плюсов и скобок'
    }
    return { contactType: 'whatsapp', contactValue: digits }
  }

  const username = raw.replace(/^@/, '')
  if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) {
    return 'Ник Telegram: 3-32 символа — латиница, цифры и подчёркивания'
  }
  return { contactType: 'telegram', contactValue: username }
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  after(() => ensureStreamersFresh())
  return NextResponse.json({ streamers: await serializeAll() })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    displayName?: string
    youtubeUrl?: string
    userId?: string | null
    contactType?: string
    contactValue?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const youtubeUrl = (body.youtubeUrl ?? '').trim()
  const urlError = validateYoutubeUrl(youtubeUrl)
  if (urlError) return NextResponse.json({ error: urlError }, { status: 400 })

  const contact = parseContact(body.contactType, body.contactValue)
  if (typeof contact === 'string') {
    return NextResponse.json({ error: contact }, { status: 400 })
  }

  const displayName = (body.displayName ?? '').trim() || youtubeUrl.replace(/^https?:\/\/(www\.)?youtube\.com\//, '')

  let userId: string | null = null
  if (body.userId) {
    const linked = await db.streamer.findUnique({ where: { userId: body.userId } })
    if (linked) {
      return NextResponse.json(
        { error: 'Этот пользователь уже привязан к другому стримеру' },
        { status: 409 },
      )
    }
    const user = await db.user.findUnique({ where: { id: body.userId } })
    if (!user) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 400 })
    userId = user.id
  }

  const created = await db.streamer.create({
    data: {
      displayName,
      youtubeUrl,
      userId,
      contactType: contact.contactType,
      contactValue: contact.contactValue,
    },
  })

  // Fetch initial data right away (best-effort, bounded)
  await ensureStreamersFresh({ forceAll: true, streamerId: created.id })

  return NextResponse.json({ streamers: await serializeAll() })
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    id?: string
    displayName?: string
    youtubeUrl?: string
    userId?: string | null
    contactType?: string
    contactValue?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  if (!body.id) return NextResponse.json({ error: 'Не указан стример' }, { status: 400 })
  const row = await db.streamer.findUnique({ where: { id: body.id } })
  if (!row) return NextResponse.json({ error: 'Стример не найден' }, { status: 404 })

  const data: Record<string, unknown> = {}

  if (body.displayName !== undefined) {
    const dn = body.displayName.trim()
    if (!dn) return NextResponse.json({ error: 'Имя не может быть пустым' }, { status: 400 })
    data.displayName = dn
  }
  let urlChanged = false
  if (body.youtubeUrl !== undefined && body.youtubeUrl.trim() !== row.youtubeUrl) {
    const urlError = validateYoutubeUrl(body.youtubeUrl)
    if (urlError) return NextResponse.json({ error: urlError }, { status: 400 })
    data.youtubeUrl = body.youtubeUrl.trim()
    urlChanged = true
    // reset cached channel data
    data.channelId = null
    data.channelTitle = null
    data.subscriberCount = null
    data.isLive = false
    data.liveTitle = null
    data.liveVideoId = null
    data.thumbnailUrl = null
    data.latestStreamTitle = null
    data.latestStreamVideoId = null
    data.lastCheckedAt = null
  }
  if (body.userId !== undefined) {
    if (body.userId === null) {
      data.userId = null
    } else {
      if (body.userId !== row.userId) {
        const linked = await db.streamer.findUnique({ where: { userId: body.userId } })
        if (linked) {
          return NextResponse.json(
            { error: 'Этот пользователь уже привязан к другому стримеру' },
            { status: 409 },
          )
        }
      }
      const user = await db.user.findUnique({ where: { id: body.userId } })
      if (!user) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 400 })
      data.userId = body.userId
    }
  }

  const contact = parseContact(body.contactType, body.contactValue)
  if (typeof contact === 'string') {
    return NextResponse.json({ error: contact }, { status: 400 })
  }
  if (contact.contactType !== undefined) {
    data.contactType = contact.contactType
    data.contactValue = contact.contactValue
  }

  await db.streamer.update({ where: { id: row.id }, data })
  if (urlChanged) {
    await ensureStreamersFresh({ forceAll: true, streamerId: row.id })
  }
  return NextResponse.json({ streamers: await serializeAll() })
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Не указан стример' }, { status: 400 })
  await db.streamer.delete({ where: { id } })
  return NextResponse.json({ streamers: await serializeAll() })
}
