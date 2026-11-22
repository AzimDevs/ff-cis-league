import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: { name?: string; description?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  const name = (body.name ?? '').trim()
  if (!name || name.length < 2 || name.length > 32) {
    return NextResponse.json({ error: 'Название гильдии: 2-32 символа' }, { status: 400 })
  }
  const clash = await db.guild.findUnique({ where: { name } })
  if (clash) return NextResponse.json({ error: 'Гильдия с таким названием уже есть' }, { status: 409 })
  const guild = await db.guild.create({
    data: { name, description: body.description?.trim() || null },
  })
  return NextResponse.json({ guild })
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  let body: {
    id?: string
    name?: string
    description?: string | null
    addUserId?: string
    removeUserId?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Неверный формат запроса' }, { status: 400 })
  }
  if (!body.id) return NextResponse.json({ error: 'Не указана гильдия' }, { status: 400 })
  const guild = await db.guild.findUnique({ where: { id: body.id } })
  if (!guild) return NextResponse.json({ error: 'Гильдия не найдена' }, { status: 404 })

  if (body.name !== undefined && body.name.trim() !== guild.name) {
    const name = body.name.trim()
    if (name.length < 2 || name.length > 32) {
      return NextResponse.json({ error: 'Название гильдии: 2-32 символа' }, { status: 400 })
    }
    const clash = await db.guild.findUnique({ where: { name } })
    if (clash) return NextResponse.json({ error: 'Гильдия с таким названием уже есть' }, { status: 409 })
    await db.guild.update({ where: { id: guild.id }, data: { name } })
  }
  if (body.description !== undefined) {
    await db.guild.update({
      where: { id: guild.id },
      data: { description: body.description?.trim() || null },
    })
  }
  if (body.addUserId) {
    const user = await db.user.findUnique({ where: { id: body.addUserId } })
    if (!user) return NextResponse.json({ error: 'Пользователь не найден' }, { status: 400 })
    if (user.role === 'ADMIN') {
      return NextResponse.json({ error: 'Администраторов нельзя добавлять в гильдии игроков' }, { status: 400 })
    }
    await db.user.update({ where: { id: user.id }, data: { guildId: guild.id } })
  }
  if (body.removeUserId) {
    await db.user.updateMany({
      where: { id: body.removeUserId, guildId: guild.id },
      data: { guildId: null },
    })
  }
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'Доступ запрещён' }, { status: 403 })
  }
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Не указана гильдия' }, { status: 400 })
  await db.guild.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
