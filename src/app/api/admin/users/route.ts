import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, requireAdmin } from '@/lib/auth'
import { getTopRankMap, toPublicUser } from '@/lib/serialize'
import { storedElo } from '@/lib/elo'
import { isPlayerPlatform } from '@/lib/platform'
import { isValidCountryCode } from '@/lib/countries'
import { validateNickname, validatePassword } from '@/lib/validation'
import type { AdminUserRow } from '@/lib/types'

export const dynamic = 'force-dynamic'

const ROLES = ['ADMIN', 'PLAYER', 'STREAMER']

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const [users, rankMap] = await Promise.all([
    db.user.findMany({
      include: { guild: { select: { id: true, name: true } } },
      orderBy: [{ elo: 'desc' }, { nickname: 'asc' }],
    }),
    getTopRankMap(),
  ])
  const rows: AdminUserRow[] = users.map((u) => ({
    ...toPublicUser(u, rankMap),
    createdAt: u.createdAt.toISOString(),
    guildId: u.role === 'ADMIN' ? null : u.guildId,
  }))
  return NextResponse.json({ users: rows })
}

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    nickname?: string
    password?: string
    role?: string
    wins?: number
    losses?: number
    elo?: number
    winStreak?: number
    platform?: string | null
    guildId?: string | null
    country?: string | null
    verified?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }

  const nickname = (body.nickname ?? '').trim()
  const nickError = validateNickname(nickname)
  if (nickError) return NextResponse.json({ error: nickError }, { status: 400 })
  const clash = await db.user.findUnique({ where: { nickname } })
  if (clash) return NextResponse.json({ error: 'Никнейм уже занят' }, { status: 409 })

  const password = body.password ?? ''
  const passError = validatePassword(password)
  if (passError) return NextResponse.json({ error: passError }, { status: 400 })

  const role = body.role ?? 'PLAYER'
  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: 'Некорректная роль' }, { status: 400 })
  }

  const stats: Record<string, unknown> = {}
  if (role !== 'ADMIN' && body.wins !== undefined) {
    if (!Number.isInteger(body.wins) || body.wins < 0 || body.wins > 1_000_000) {
      return NextResponse.json({ error: 'Некорректное число побед' }, { status: 400 })
    }
    stats.wins = body.wins
  }
  if (role !== 'ADMIN' && body.losses !== undefined) {
    if (!Number.isInteger(body.losses) || body.losses < 0 || body.losses > 1_000_000) {
      return NextResponse.json({ error: 'Некорректное число поражений' }, { status: 400 })
    }
    stats.losses = body.losses
  }
  if (role !== 'ADMIN' && body.elo !== undefined) {
    if (!Number.isInteger(body.elo) || body.elo < 0 || body.elo > 10_000) {
      return NextResponse.json({ error: 'ЭЛО должно быть целым числом 0-10000' }, { status: 400 })
    }
    stats.elo = storedElo(body.elo)
  }
  if (role !== 'ADMIN' && body.winStreak !== undefined) {
    if (!Number.isInteger(body.winStreak) || body.winStreak < 0 || body.winStreak > 10_000) {
      return NextResponse.json({ error: 'Некорректный винстрик' }, { status: 400 })
    }
    stats.winStreak = body.winStreak
  }
  if (role !== 'ADMIN' && body.platform !== undefined) {
    if (body.platform !== null && !isPlayerPlatform(body.platform)) {
      return NextResponse.json({ error: 'Некорректная платформа' }, { status: 400 })
    }
    stats.platform = body.platform
  }
  if (role !== 'ADMIN' && body.guildId) {
    const guild = await db.guild.findUnique({ where: { id: body.guildId } })
    if (!guild) return NextResponse.json({ error: 'Гильдия не найдена' }, { status: 400 })
    stats.guildId = body.guildId
  }
  if (role !== 'ADMIN' && body.country !== undefined) {
    if (!isValidCountryCode(body.country)) {
      return NextResponse.json({ error: 'Некорректная страна' }, { status: 400 })
    }
    stats.country = body.country ? String(body.country).toLowerCase() : null
  }
  if (role !== 'ADMIN' && body.verified !== undefined) {
    if (typeof body.verified !== 'boolean') {
      return NextResponse.json({ error: 'Некорректное значение верификации' }, { status: 400 })
    }
    stats.verified = body.verified
  }

  await db.user.create({
    data: {
      nickname,
      password: hashPassword(password),
      role,
      ...stats,
    },
  })

  const [users, rankMap] = await Promise.all([
    db.user.findMany({
      include: { guild: { select: { id: true, name: true } } },
      orderBy: [{ elo: 'desc' }, { nickname: 'asc' }],
    }),
    getTopRankMap(),
  ])
  const rows: AdminUserRow[] = users.map((u) => ({
    ...toPublicUser(u, rankMap),
    createdAt: u.createdAt.toISOString(),
    guildId: u.role === 'ADMIN' ? null : u.guildId,
  }))
  return NextResponse.json({ users: rows })
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    id?: string
    nickname?: string
    password?: string
    role?: string
    wins?: number
    losses?: number
    elo?: number
    winStreak?: number
    platform?: string | null
    guildId?: string | null
    country?: string | null
    verified?: boolean
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  if (!body.id) return NextResponse.json({ error: 'Не указан пользователь' }, { status: 400 })

  const target = await db.user.findUnique({ where: { id: body.id } })
  if (!target) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 404 })

  const data: Record<string, unknown> = {}

  if (body.nickname !== undefined && body.nickname !== target.nickname) {
    const nickname = body.nickname.trim()
    const nickError = validateNickname(nickname)
    if (nickError) return NextResponse.json({ error: nickError }, { status: 400 })
    const clash = await db.user.findUnique({ where: { nickname } })
    if (clash) return NextResponse.json({ error: 'Никнейм уже занят' }, { status: 409 })
    data.nickname = nickname
  }
  if (body.password) {
    const passError = validatePassword(body.password)
    if (passError) return NextResponse.json({ error: passError }, { status: 400 })
    data.password = hashPassword(body.password)
  }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) {
      return NextResponse.json({ error: 'Некорректная роль' }, { status: 400 })
    }
    if (target.id === body.id && target.role === 'ADMIN' && body.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Нельзя снять роль администратора с себя' },
        { status: 400 },
      )
    }
    data.role = body.role
  }
  const nextRole = body.role ?? target.role
  if (nextRole === 'ADMIN') {
    data.platform = null
    data.guildId = null
    data.country = null
    data.verified = false
  }
  if (nextRole !== 'ADMIN' && body.wins !== undefined) {
    if (!Number.isInteger(body.wins) || body.wins < 0 || body.wins > 1_000_000) {
      return NextResponse.json({ error: 'Некорректное число побед' }, { status: 400 })
    }
    data.wins = body.wins
  }
  if (nextRole !== 'ADMIN' && body.losses !== undefined) {
    if (!Number.isInteger(body.losses) || body.losses < 0 || body.losses > 1_000_000) {
      return NextResponse.json({ error: 'Некорректное число поражений' }, { status: 400 })
    }
    data.losses = body.losses
  }
  if (nextRole !== 'ADMIN' && body.elo !== undefined) {
    if (!Number.isInteger(body.elo) || body.elo < 0 || body.elo > 10_000) {
      return NextResponse.json({ error: 'ЭЛО должно быть целым числом 0-10000' }, { status: 400 })
    }
    data.elo = storedElo(body.elo)
  }
  if (nextRole !== 'ADMIN' && body.winStreak !== undefined) {
    if (!Number.isInteger(body.winStreak) || body.winStreak < 0 || body.winStreak > 10_000) {
      return NextResponse.json({ error: 'Некорректный винстрик' }, { status: 400 })
    }
    data.winStreak = body.winStreak
  }
  if (nextRole !== 'ADMIN' && body.platform !== undefined) {
    if (body.platform !== null && !isPlayerPlatform(body.platform)) {
      return NextResponse.json({ error: 'Некорректная платформа' }, { status: 400 })
    }
    data.platform = body.platform
  }
  if (nextRole !== 'ADMIN' && body.guildId !== undefined) {
    if (body.guildId === null) {
      data.guildId = null
    } else {
      const guild = await db.guild.findUnique({ where: { id: body.guildId } })
      if (!guild) return NextResponse.json({ error: 'Гильдия не найдена' }, { status: 400 })
      data.guildId = body.guildId
    }
  }
  if (nextRole !== 'ADMIN' && body.country !== undefined) {
    if (!isValidCountryCode(body.country)) {
      return NextResponse.json({ error: 'Некорректная страна' }, { status: 400 })
    }
    data.country = body.country ? String(body.country).toLowerCase() : null
  }
  if (nextRole !== 'ADMIN' && body.verified !== undefined) {
    if (typeof body.verified !== 'boolean') {
      return NextResponse.json({ error: 'Некорректное значение верификации' }, { status: 400 })
    }
    data.verified = body.verified
  }

  await db.user.update({ where: { id: target.id }, data })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Не указан пользователь' }, { status: 400 })
  if (id === admin.id) {
    return NextResponse.json({ error: 'Нельзя удалить свой аккаунт' }, { status: 400 })
  }
  await db.user.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
