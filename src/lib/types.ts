// Shared types between client and server (no server-only imports allowed here)

export type Role = 'ADMIN' | 'PLAYER' | 'STREAMER'
export type StreamerStatus = 'LIVE' | 'OFFLINE' | 'UNKNOWN'

export interface GuildBrief {
  id: string
  name: string
}

export interface PublicUser {
  id: string
  nickname: string
  role: Role
  wins: number
  losses: number
  elo: number
  winStreak: number
  level: number
  winrate: number | null
  rank: number | null
  guild: GuildBrief | null
  platform: string | null
  hasAvatar: boolean
  avatarVersion: number | null
}

export interface LeaderboardPlayer {
  id: string
  rank: number
  nickname: string
  role: Role
  elo: number
  wins: number
  losses: number
  winStreak: number
  level: number
  winrate: number | null
  hasAvatar: boolean
}

export interface GuildMemberCard {
  id: string
  nickname: string
  role: Role
  elo: number
  wins: number
  losses: number
  winStreak: number
  level: number
  winrate: number | null
  rank: number | null
  hasAvatar: boolean
}

export interface GuildCard {
  id: string
  name: string
  description: string | null
  membersCount: number
  /** Победы в зарубах: сколько других гильдий побеждено (не сумма личных побед игроков). */
  zarubaWins: number
  /** Всего завершённых заруб с участием гильдии. */
  zarubaTotal: number
  /** Текущая серия побед в зарубах. */
  zarubaStreak: number
  totalElo: number
  avgElo: number
  rank: number
  members: GuildMemberCard[]
}

export type StreamerContactType = 'whatsapp' | 'telegram'

export interface StreamerCard {
  id: string
  displayName: string
  channelTitle: string | null
  youtubeUrl: string
  subscriberCount: number | null
  isLive: boolean
  liveTitle: string | null
  lastCheckedAt: string | null
  status: StreamerStatus
  userNickname: string | null
  thumbnailUrl: string | null
  liveVideoId: string | null
  contactType: StreamerContactType | null
  contactValue: string | null
}

export interface PlatformStats {
  players: number
  guilds: number
  streamers: number
  liveNow: number
  matches: number
}

export interface DeveloperContacts {
  telegram: string
  discord: string
  email: string
  vk: string
  note: string
}

export interface AdminStreamerRow {
  id: string
  displayName: string
  youtubeUrl: string
  channelId: string | null
  channelTitle: string | null
  subscriberCount: number | null
  isLive: boolean
  liveTitle: string | null
  thumbnailUrl: string | null
  lastCheckedAt: string | null
  userId: string | null
  userNickname: string | null
  contactType: StreamerContactType | null
  contactValue: string | null
}

export interface AdminUserRow extends PublicUser {
  createdAt: string
  guildId: string | null
}

export interface AdminSettings {
  contacts: DeveloperContacts
  youtubeApiKey: string
}

export type NewsTag = 'NEWS' | 'STREAK' | 'UPSET' | 'TOURNAMENT'

export interface NewsCard {
  id: string
  tag: NewsTag
  title: string
  body: string
  createdAt: string
}

export interface MatchCard {
  id: string
  winnerId: string
  winnerNickname: string
  loserId: string
  loserNickname: string
  winnerScore: number
  loserScore: number
  eloDelta: number
  map: string | null
  mode: string | null
  createdAt: string
}

export type AdminMatchRow = MatchCard

export type AdminNewsRow = NewsCard

/* ---------- Zaruba (guild vs guild) ---------- */

export type ZarubaSide = 'A' | 'B'

export interface WidgetPlayerCard {
  id: string
  nickname: string
  elo: number
  level: number
  winrate: number | null
  wins: number
  losses: number
  winStreak: number
  rank: number | null
  hasAvatar: boolean
  avatarVersion: number | null
  eloHistory: number[]
}

export interface WidgetGuildCard {
  id: string
  name: string
  membersCount: number
  zarubaWins: number
  zarubaTotal: number
  winrate: number | null
  streak: number
  avgElo: number
}

/** Стример, привязанный к зарубе по ссылке на трансляцию. */
export interface ZarubaStreamerChip {
  id: string
  nickname: string
  hasAvatar: boolean
  avatarVersion: number | null
}

/** Раскладка одной карточки OBS-виджета: позиция в %, масштаб и видимость. */
export interface WidgetLayoutItem {
  x: number
  y: number
  ws: number
  on: boolean
}

export type WidgetLayoutMap = Record<string, WidgetLayoutItem>

/** Public zaruba state polled by the OBS widget. */
export interface ZarubaState {
  id: string
  status: 'live' | 'finished'
  format: number
  stage: number
  scoreA: number
  scoreB: number
  guildA: WidgetGuildCard
  guildB: WidgetGuildCard
  winnerGuildId: string | null
  room: {
    open: boolean
    stage: number
    scoreA: number
    scoreB: number
    playerA: WidgetPlayerCard | null
    playerB: WidgetPlayerCard | null
  }
  lastRoom: {
    id: string
    winnerId: string
    winnerNickname: string
    tpPlayerId: string | null
    tpReason: string | null
    endedAt: string
  } | null
  streamUrl: string | null
  streamer: ZarubaStreamerChip | null
  widget: {
    accent: string
    bg: string
    scale: number
    /** Раскладка карточек с сервера — OBS и предпросмотр всегда показывают одно и то же. */
    layout: WidgetLayoutMap | null
  }
  updatedAt: string
}

export interface ZarubaManagePlayer {
  id: string
  userId: string
  nickname: string
  elo: number
  side: ZarubaSide
  playedStage: number
  roomsWon: number
  roomsLost: number
  tpCount: number
}

export interface ZarubaRoomRow {
  id: string
  stage: number
  playerAId: string
  playerANickname: string
  playerBId: string
  playerBNickname: string
  scoreA: number
  scoreB: number
  winnerSide: ZarubaSide
  tpPlayerId: string | null
  tpReason: string | null
  createdAt: string
}

export interface ZarubaManageState extends ZarubaState {
  players: ZarubaManagePlayer[]
  rooms: ZarubaRoomRow[]
}

export interface ZarubaHistoryEntry {
  id: string
  format: number
  guildAId: string
  guildAName: string
  guildBId: string
  guildBName: string
  scoreA: number
  scoreB: number
  winnerGuildId: string | null
  stage: number
  createdAt: string
  finishedAt: string | null
  streamUrl: string | null
  streamer: ZarubaStreamerChip | null
  rooms: ZarubaRoomRow[]
}

/** Public player profile payload (viewing another player's card). */
export interface PlayerProfile {
  player: PublicUser
  matches: MatchCard[]
  eloHistory: Array<{ date: string; elo: number }>
}
