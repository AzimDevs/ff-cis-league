import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getLevel, winrate } from '@/lib/elo'
import { getTopRankMap } from '@/lib/serialize'
import type { GuildCard, GuildMemberCard, Role } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const [guilds, rankMap] = await Promise.all([
    db.guild.findMany({
      include: {
        members: {
          orderBy: [{ elo: 'desc' }, { wins: 'desc' }],
        },
      },
    }),
    getTopRankMap(),
  ])

  const cards: GuildCard[] = guilds
    .map((g) => {
      const members: GuildMemberCard[] = g.members.map((m) => ({
        id: m.id,
        nickname: m.nickname,
        role: m.role as Role,
        elo: m.elo,
        wins: m.wins,
        losses: m.losses,
        winStreak: m.winStreak,
        level: getLevel(m.elo),
        winrate: winrate(m.wins, m.losses),
        rank: rankMap.get(m.id) ?? null,
        hasAvatar: m.hasAvatar,
      }))
      const totalElo = members.reduce((acc, m) => acc + m.elo, 0)
      const totalWins = members.reduce((acc, m) => acc + m.wins, 0)
      const bestStreak = members.reduce((acc, m) => Math.max(acc, m.winStreak), 0)
      return {
        id: g.id,
        name: g.name,
        description: g.description,
        membersCount: members.length,
        totalWins,
        totalElo,
        avgElo: members.length ? Math.round(totalElo / members.length) : 0,
        bestStreak,
        rank: 0,
        members,
      }
    })
    .sort((a, b) => b.totalElo - a.totalElo || b.totalWins - a.totalWins)

  cards.forEach((c, i) => {
    c.rank = i + 1
  })

  return NextResponse.json({ guilds: cards })
}
