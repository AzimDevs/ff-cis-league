import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'
import { getSetting } from '@/lib/streamers'
import { DEFAULT_CONTACTS } from '@/lib/defaults'
import type { AdminSettings, DeveloperContacts } from '@/lib/types'

export const dynamic = 'force-dynamic'

function parseContacts(raw: string | null): DeveloperContacts {
  if (!raw) return DEFAULT_CONTACTS
  try {
    return { ...DEFAULT_CONTACTS, ...(JSON.parse(raw) as Partial<DeveloperContacts>) }
  } catch {
    return DEFAULT_CONTACTS
  }
}

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const [contactsRaw, apiKey] = await Promise.all([
    getSetting('contacts'),
    getSetting('youtube_api_key'),
  ])
  const settings: AdminSettings = {
    contacts: parseContacts(contactsRaw),
    youtubeApiKey: apiKey ?? '',
  }
  return NextResponse.json(settings)
}

export async function PUT(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: { contacts?: DeveloperContacts; youtubeApiKey?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  if (body.contacts) {
    const contacts: DeveloperContacts = {
      telegram: body.contacts.telegram?.trim() ?? '',
      discord: body.contacts.discord?.trim() ?? '',
      email: body.contacts.email?.trim() ?? '',
      vk: body.contacts.vk?.trim() ?? '',
      note: body.contacts.note?.trim() ?? '',
    }
    await db.setting.upsert({
      where: { key: 'contacts' },
      update: { value: JSON.stringify(contacts) },
      create: { key: 'contacts', value: JSON.stringify(contacts) },
    })
  }

  if (body.youtubeApiKey !== undefined) {
    const value = body.youtubeApiKey.trim()
    if (value) {
      await db.setting.upsert({
        where: { key: 'youtube_api_key' },
        update: { value },
        create: { key: 'youtube_api_key', value },
      })
    } else {
      await db.setting.deleteMany({ where: { key: 'youtube_api_key' } })
    }
  }

  return NextResponse.json({ ok: true })
}
