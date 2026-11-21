// Server-only auth helpers: scrypt password hashing + DB-backed cookie sessions.
import crypto from 'crypto'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import type { Role } from '@/lib/types'

export const SESSION_COOKIE = 'ff_session'
const SESSION_DAYS = 30

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const candidate = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (candidate.length !== expected.length) return false
  return crypto.timingSafeEqual(candidate, expected)
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await db.session.create({
    data: { token: hashToken(token), userId, expiresAt },
  })
  const store = await cookies()
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  })
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) {
    await db.session.deleteMany({ where: { token: hashToken(token) } })
  }
  store.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}

export interface SessionUser {
  id: string
  nickname: string
  role: Role
  wins: number
  losses: number
  elo: number
  winStreak: number
  guildId: string | null
  createdAt: Date
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (!token) return null
  const session = await db.session.findUnique({
    where: { token: hashToken(token) },
    include: { user: true },
  })
  if (!session || session.expiresAt < new Date()) return null
  const u = session.user
  return {
    id: u.id,
    nickname: u.nickname,
    role: u.role as Role,
    wins: u.wins,
    losses: u.losses,
    elo: u.elo,
    winStreak: u.winStreak,
    guildId: u.guildId,
    createdAt: u.createdAt,
  }
}

export async function requireAdmin(): Promise<SessionUser | null> {
  const user = await getSessionUser()
  if (!user || user.role !== 'ADMIN') return null
  return user
}

/** Streamers and admins manage zarubas. */
export async function requireStaff(): Promise<SessionUser | null> {
  const user = await getSessionUser()
  if (!user || (user.role !== 'ADMIN' && user.role !== 'STREAMER')) return null
  return user
}
