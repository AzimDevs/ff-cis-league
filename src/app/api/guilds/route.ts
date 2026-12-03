import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { displayElo, getLevel, winrate } from '@/lib/elo'
import { getTopRankMap } from '@/lib/serialize'
import { guildZarubaStats } from '@/lib/zaruba'
import type { GuildCard, GuildMemberCard, Role } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [guilds, rankMap, zStats] = await Promise.all([
    db.guild.findMany({
      include: {
        members: {
          where: { role: { not: 'ADMIN' } },
          orderBy: [{ elo: 'desc' }, { wins: 'desc' }],
        },
      },
    }),
    getTopRankMap(),
    guildZarubaStats(),
  ])

  const cards: GuildCard[] = guilds
    .map((g) => {
      const members: GuildMemberCard[] = g.members.map((m) => ({
        id: m.id,
        nickname: m.nickname,
        role: m.role as Role,
        elo: displayElo(m.elo),
        wins: m.wins,
        losses: m.losses,
        winStreak: m.winStreak,
        level: getLevel(displayElo(m.elo)),
        winrate: winrate(m.wins, m.losses),
        rank: rankMap.get(m.id) ?? null,
        hasAvatar: m.hasAvatar,
      }))
      const totalElo = members.reduce((acc, m) => acc + m.elo, 0)
      // Победы гильдии — это выигранные зарубы (сколько других гильдий
      // побеждено), а не сумма личных побед игроков.
      const zs = zStats.get(g.id) ?? { wins: 0, total: 0, streak: 0 }
      return {
        id: g.id,
        name: g.name,
        description: g.description,
        membersCount: members.length,
        zarubaWins: zs.wins,
        zarubaTotal: zs.total,
        zarubaStreak: zs.streak,
        totalElo,
        avgElo: members.length ? Math.round(totalElo / members.length) : 0,
        rank: 0,
        members,
      }
    })
    .sort((a, b) => b.zarubaWins - a.zarubaWins || b.totalElo - a.totalElo)

  cards.forEach((c, i) => {
    c.rank = i + 1
  })

  return NextResponse.json({ guilds: cards })
}
