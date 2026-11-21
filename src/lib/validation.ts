// Shared validation (client + server)

export const NICKNAME_RE = /^[A-Za-z0-9_]{3,16}$/

export function validateNickname(nickname: string): string | null {
  if (!nickname) return 'Введите никнейм'
  if (!NICKNAME_RE.test(nickname)) {
    return 'Никнейм: 3-16 символов, латиница, цифры и _'
  }
  return null
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Введите пароль'
  if (password.length < 6) return 'Пароль должен быть не короче 6 символов'
  if (password.length > 64) return 'Пароль слишком длинный (макс. 64 символа)'
  return null
}

export function validateYoutubeUrl(url: string): string | null {
  if (!url || !url.trim()) return 'Укажите ссылку на YouTube канал'
  const v = url.trim()
  const hasHandle = /@([A-Za-z0-9._-]{2,})/.test(v)
  const hasChannelId = /UC[A-Za-z0-9_-]{22}/.test(v)
  const isYoutube = /youtube\.com|youtu\.be/i.test(v) || v.trim().startsWith('@') || /^UC[A-Za-z0-9_-]{22}$/.test(v) || /^[A-Za-z0-9._-]{2,}$/.test(v)
  if (!isYoutube || (!hasHandle && !hasChannelId)) {
    return 'Поддерживаются: youtube.com/@канал, youtube.com/channel/UC... или @ник'
  }
  return null
}
