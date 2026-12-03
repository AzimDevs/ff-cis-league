/**
 * FF CIS LEAGUE seed script.
 * Seeds: admin account, platform settings, demo players, demo guilds, demo streamer, demo matches.
 * Idempotent — safe to run multiple times.
 *
 * Run: bun prisma/seed.ts
 */
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

async function upsertUser(data: {
  nickname: string
  password: string
  role?: string
  wins?: number
  losses?: number
  elo?: number
  winStreak?: number
  country?: string
  verified?: boolean
}) {
  const existing = await prisma.user.findUnique({ where: { nickname: data.nickname } })
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { country: data.country ?? null, verified: data.verified ?? false },
    })
  }
  return prisma.user.create({
    data: {
      nickname: data.nickname,
      password: hashPassword(data.password),
      role: data.role ?? 'PLAYER',
      wins: data.wins ?? 0,
      losses: data.losses ?? 0,
      elo: data.elo ?? 800,
      winStreak: data.winStreak ?? 0,
      country: data.country ?? null,
      verified: data.verified ?? false,
    },
  })
}

async function main() {
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error('Set ADMIN_INITIAL_PASSWORD to a password of at least 12 characters before seeding.')
  }

  // ---- Admin ----
  const admin = await upsertUser({
    nickname: 'ADMIN',
    password: adminPassword,
    role: 'ADMIN',
    elo: 2400,
    wins: 120,
    losses: 40,
    winStreak: 7,
  })

  // ---- Settings (public developer contacts, editable in admin panel) ----
  const defaultContacts = JSON.stringify({
    telegram: '@ffcl_support',
    discord: 'ff-cis-league',
    email: 'support@ffcl.gg',
    vk: '',
    note: 'По всем вопросам сотрудничества, добавления гильдий и назначению стримеров обращайтесь к разработчику.',
  })
  await prisma.setting.upsert({
    where: { key: 'contacts' },
    update: {},
    create: { key: 'contacts', value: defaultContacts },
  })

  if (process.env.SEED_DEMO_DATA !== 'true') {
    console.log(`Seed done. Admin: ${admin.nickname}. Demo data skipped.`)
    return
  }

  // ---- Demo players (so the top-100 / guilds look alive out of the box) ----
  const demoPlayers = [
    { nickname: 'NeRo', elo: 2340, wins: 512, losses: 214, winStreak: 14, country: 'ru', verified: true },
    { nickname: 'SkyLorD', elo: 2185, wins: 430, losses: 201, winStreak: 9, country: 'ua', verified: true },
    { nickname: 'Vortex', elo: 2020, wins: 389, losses: 187, winStreak: 6, country: 'by' },
    { nickname: 'KABAN', elo: 1930, wins: 350, losses: 176, winStreak: 11, country: 'kz', verified: true },
    { nickname: 'Mirage', elo: 1815, wins: 312, losses: 160, winStreak: 4, country: 'ru' },
    { nickname: 'PhoenixFF', elo: 1670, wins: 280, losses: 152, winStreak: 8, country: 'ua' },
    { nickname: 'Wolfy', elo: 1540, wins: 240, losses: 141, winStreak: 2, country: 'kz' },
    { nickname: 'Zed', elo: 1420, wins: 211, losses: 130, winStreak: 5, country: 'ru', verified: true },
    { nickname: 'Smile', elo: 1290, wins: 180, losses: 122, winStreak: 3, country: 'by' },
    { nickname: 'Grom', elo: 1140, wins: 150, losses: 110, winStreak: 1, country: 'uz' },
    { nickname: 'Tracer', elo: 1010, wins: 120, losses: 95, winStreak: 6, country: 'ru' },
    { nickname: 'Kotik', elo: 900, wins: 90, losses: 80, winStreak: 0, country: 'ua' },
    { nickname: 'Rift', elo: 860, wins: 60, losses: 55, winStreak: 2 },
  ]
  const players: Record<string, { id: string }> = {}
  for (const p of demoPlayers) {
    const u = await upsertUser({ ...p, password: crypto.randomBytes(16).toString('hex') })
    players[p.nickname] = u
  }

  // ---- Demo guilds ----
  const falcon = await prisma.guild.upsert({
    where: { name: 'FALCON' },
    update: {},
    create: { name: 'FALCON', description: 'Элитное подразделение снайперов и штурмовиков.' },
  })
  const arctic = await prisma.guild.upsert({
    where: { name: 'ARCTIC' },
    update: {},
    create: { name: 'ARCTIC', description: 'Холодная голова, горячие руки. Играем тактикой.' },
  })
  const falconMembers = ['NeRo', 'SkyLorD', 'Vortex', 'PhoenixFF']
  const arcticMembers = ['KABAN', 'Mirage', 'Zed', 'Grom']
  for (const n of falconMembers) {
    await prisma.user.update({ where: { nickname: n }, data: { guildId: falcon.id } })
  }
  for (const n of arcticMembers) {
    await prisma.user.update({ where: { nickname: n }, data: { guildId: arctic.id } })
  }

  // ---- Demo streamer ----
  const streamerExists = await prisma.streamer.count()
  if (streamerExists === 0) {
    await prisma.streamer.create({
      data: {
        displayName: 'TheGrefg',
        youtubeUrl: 'https://www.youtube.com/@TheGrefg',
      },
    })
  }

  // ---- Demo matches (so the match feed looks alive out of the box) ----
  const matchCount = await prisma.match.count()
  if (matchCount === 0) {
    const maps = ['BERMUDA', 'PURGATORY', 'KALAHARI', 'ALPINE', 'NEXTERRA']
    const demoMatchSpecs = [
      { w: 'NeRo', l: 'SkyLorD', ws: 3, ls: 1, delta: 11, mode: 'BO3' },
      { w: 'KABAN', l: 'Vortex', ws: 3, ls: 2, delta: 18, mode: 'BO3' },
      { w: 'Mirage', l: 'PhoenixFF', ws: 3, ls: 0, delta: 22, mode: 'BO3' },
      { w: 'NeRo', l: 'Mirage', ws: 3, ls: 1, delta: 9, mode: 'BO5' },
      { w: 'Wolfy', l: 'Zed', ws: 2, ls: 1, delta: 26, mode: 'BO3' },
      { w: 'KABAN', l: 'SkyLorD', ws: 3, ls: 2, delta: 24, mode: 'BO5' },
      { w: 'Vortex', l: 'Smile', ws: 3, ls: 0, delta: 15, mode: 'BO3' },
      { w: 'Tracer', l: 'Kotik', ws: 2, ls: 0, delta: 31, mode: 'BO3' },
      { w: 'PhoenixFF', l: 'Grom', ws: 3, ls: 1, delta: 14, mode: 'BO3' },
      { w: 'NeRo', l: 'KABAN', ws: 3, ls: 2, delta: 8, mode: 'BO5' },
      { w: 'Zed', l: 'Rift', ws: 2, ls: 1, delta: 19, mode: 'BO3' },
      { w: 'SkyLorD', l: 'Wolfy', ws: 3, ls: 0, delta: 17, mode: 'BO3' },
    ]
    const now = Date.now()
    let i = 0
    for (const spec of demoMatchSpecs) {
      const winner = players[spec.w]
      const loser = players[spec.l]
      if (!winner || !loser) continue
      await prisma.match.create({
        data: {
          winnerId: winner.id,
          loserId: loser.id,
          winnerScore: spec.ws,
          loserScore: spec.ls,
          eloDelta: spec.delta,
          map: maps[i % maps.length],
          mode: spec.mode,
          winnerStreakBefore: Math.max(0, i % 5),
          loserStreakBefore: 0,
          createdAt: new Date(now - (i + 1) * 53 * 60 * 1000),
        },
      })
      i++
    }
  }

  const totalUsers = await prisma.user.count()
  console.log(`Seed done. Admin: ${admin.nickname}. Total users: ${totalUsers}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
