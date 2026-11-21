import { NextResponse } from 'next/server'
import { getSetting } from '@/lib/streamers'
import { DEFAULT_CONTACTS } from '@/lib/defaults'
import type { DeveloperContacts } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const raw = await getSetting('contacts')
  if (!raw) return NextResponse.json({ contacts: DEFAULT_CONTACTS })
  try {
    const parsed = JSON.parse(raw) as Partial<DeveloperContacts>
    return NextResponse.json({
      contacts: { ...DEFAULT_CONTACTS, ...parsed },
    })
  } catch {
    return NextResponse.json({ contacts: DEFAULT_CONTACTS })
  }
}
