// Shared types between client and server (no server-only imports allowed here)

export type Role = 'ADMIN' | 'PLAYER' | 'STREAMER'
export type StreamerStatus = 'LIVE' | 'OFFLINE' | 'UNKNOWN'

export interface GuildBrief {
  id: string
  name: string
}

export interface PublicUserBase {
  id: string
  nickname: string
  role: Role
  hasAvatar: boolean
  avatarVersion: number | null
  /** Баннер профиля (data URL): фон карточки игрока. Опционально. */
  bannerUrl?: string | null
}

export interface PublicAdminUser extends PublicUserBase {
  role: 'ADMIN'
  /** У админов страны и верификации нет — поля всегда отсутствуют. */
  country?: null
  verified?: false
}

export interface PublicPlayerUser extends PublicUserBase {
  role: 'PLAYER' | 'STREAMER'
  wins: number
  losses: number
  elo: number
  winStreak: number
  /** Суммарные хэдшоты по всем комнатам заруб. */
  headshots: number
  level: number
  winrate: number | null
  rank: number | null
  guild: GuildBrief | null
  platform: string | null
  /** ISO-код страны из src/lib/countries.ts или null. */
  country: string | null
  /** Верификация от администрации: оригинальный игрок, не фейк. */
  verified: boolean
}

export type PublicUser = PublicAdminUser | PublicPlayerUser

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
  /** ISO-код страны из src/lib/countries.ts или null. */
  country: string | null
  /** Верификация от администрации: оригинальный игрок, не фейк. */
  verified: boolean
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
  latestStreamTitle: string | null
  latestStreamVideoId: string | null
  lastCheckedAt: string | null
  status: StreamerStatus
  userId: string | null
  userNickname: string | null
  thumbnailUrl: string | null
  liveVideoId: string | null
  contactType: StreamerContactType | null
  contactValue: string | null
  /** Эффект карточки, выбранный стримером: "fire" | "gold" | ... | null */
  effect: string | null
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

export type AdminUserRow = PublicUser & {
  createdAt: string
  guildId: string | null
}

export interface AdminSettings {
  contacts: DeveloperContacts
  youtubeApiKey: string
}

export const NEWS_TAGS = ['NEWS', 'STREAK', 'UPSET', 'TOURNAMENT', 'LEAK'] as const
export type NewsTag = (typeof NEWS_TAGS)[number]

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
  /** Суммарные хэдшоты по всем комнатам заруб (подпись HS в карточке). */
  headshots: number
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

/** Стиль анимации одной карточки виджета. */
export const WIDGET_ANIM_STYLES = [
  'default',
  'none',
  'pop',
  'slide',
  'fade',
  'flash',
  'bounce',
  'zoom',
  'tilt',
  'glow',
  'rgb',
] as const
export type WidgetAnimStyle = (typeof WIDGET_ANIM_STYLES)[number]
export const WIDGET_CARD_SKINS = [
  'arena',
  'neon',
  'fire',
  'violet',
  'blood',
  'matrix',
  'ice',
  'gold',
  'glass',
  'champion',
] as const
export type WidgetCardSkin = (typeof WIDGET_CARD_SKINS)[number]


/** Видимость отдельных полей карточки игрока (undefined = показывать всё). */
export interface WidgetPlayerFields {
  wr?: boolean
  wins?: boolean
  losses?: boolean
  matches?: boolean
  hsPerMatch?: boolean
  streak?: boolean
  elo?: boolean
  spark?: boolean
  rank?: boolean
  level?: boolean
  /** Подпись «HS N» (суммарные хэдшоты) в подстроке карточки. */
  hs?: boolean
}

/**
 * Раскладка одной карточки OBS-виджета: позиция в %, размер в px, зум,
 * прозрачность фона, свой акцент, анимация и видимость.
 * Старые записи содержали только {x,y,ws,on} — отсутствующие поля
 * подставляются значениями по умолчанию при парсинге.
 */
export interface WidgetLayoutItem {
  x: number
  y: number
  ws: number
  on: boolean
  /** Ширина карточки в px (0 = авто по содержимому). */
  w?: number
  /** Высота карточки в px (0 = авто). */
  h?: number
  /** Зум карточки (1 = 100%). Применяется через CSS zoom — текст остаётся чётким. */
  zoom?: number
  /** Прозрачность фона карточки 0..1. */
  bgOpacity?: number
  /** Свой акцентный цвет карточки ('' = наследовать глобальный). */
  accent?: string
  skin?: WidgetCardSkin
  /** Thickness of the card border in CSS pixels. */
  borderWidth?: number
  /** Corner radius in CSS pixels. */
  borderRadius?: number
  /** Glow strength from 0 to 2. */
  glowIntensity?: number
  /** Accent glow pulse duration in seconds. */
  glowSpeed?: number
  /** RGB cycle duration in seconds. */
  rgbSpeed?: number
  /** Стиль анимации этой карточки. */
  anim?: WidgetAnimStyle
  /** Длительность анимации в мс. */
  animSpeed?: number
  /** Видимость полей карточки игрока (только playerA/playerB). */
  fields?: WidgetPlayerFields
}

export type WidgetLayoutMap = Record<string, WidgetLayoutItem>

/** Раскладка + глобальные настройки виджета (хранятся в одном JSON). */
export interface WidgetLayoutConfig {
  keys: WidgetLayoutMap
  /** Главный выключатель анимаций (по умолчанию включено). */
  animGlobal: boolean
  /** Pop-анимация цифр счёта (по умолчанию включена). */
  animPopScore: boolean
}

/** Данные карточек виджета, когда заруба ещё не идёт (стабильная ссылка OBS). */
export interface WidgetIdleData {
  guildA: string
  guildB: string
  playerA: string
  playerB: string
}

/**
 * Персональная композиция виджета стримера: живёт на пользователе, а не на
 * зарубе — настроил один раз, OBS-ссылка не меняется от зарубы к зарубе.
 */
export interface WidgetUserConfig {
  accent: string
  bg: string
  scale: number
  keys: WidgetLayoutMap
  animGlobal: boolean
  animPopScore: boolean
  idle: WidgetIdleData
}

/** GET /api/widget/config — персональный виджет + стабильный OBS-токен. */
export interface WidgetConfigState {
  config: WidgetUserConfig
  token: string
  zarubaId: string | null
  zarubaStatus: 'live' | 'finished' | null
}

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
    winnerId: string | null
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
    /** Раскладка карточек + глобальные настройки анимации с сервера. */
    layout: WidgetLayoutConfig | null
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
  playerAId: string | null
  playerANickname: string
  playerBId: string | null
  playerBNickname: string
  scoreA: number
  scoreB: number
  /** Хэдшоты каждой стороны в этой комнате (правило: минимум 2 из 4). */
  hsA: number
  hsB: number
  winnerSide: ZarubaSide
  tpPlayerId: string | null
  tpReason: string | null
  createdAt: string
}

export interface ZarubaManageState extends ZarubaState {
  players: ZarubaManagePlayer[]
  rooms: ZarubaRoomRow[]
  /** Живые счётчики хэдшотов открытой комнаты (сторона A / сторона B). */
  roomHsA: number
  roomHsB: number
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
