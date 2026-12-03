/**
 * Справочник стран платформы. Фокус — СНГ и соседние регионы (Free Fire CIS),
 * плюс популярные в игре страны. Код — ISO 3166-1 alpha-2 в нижнем регистре,
 * флаг — emoji (на системах без флагов покажется код страны).
 */
export interface Country {
  /** ISO-код в нижнем регистре ("ru"). */
  code: string
  /** Русское название для селектов и тултипов. */
  name: string
  /** Emoji-флаг. */
  flag: string
}

export const COUNTRIES: Country[] = [
  { code: 'ru', name: 'Россия', flag: '🇷🇺' },
  { code: 'ua', name: 'Украина', flag: '🇺🇦' },
  { code: 'by', name: 'Беларусь', flag: '🇧🇾' },
  { code: 'kz', name: 'Казахстан', flag: '🇰🇿' },
  { code: 'uz', name: 'Узбекистан', flag: '🇺🇿' },
  { code: 'kg', name: 'Кыргызстан', flag: '🇰🇬' },
  { code: 'tj', name: 'Таджикистан', flag: '🇹🇯' },
  { code: 'tm', name: 'Туркменистан', flag: '🇹🇲' },
  { code: 'az', name: 'Азербайджан', flag: '🇦🇿' },
  { code: 'am', name: 'Армения', flag: '🇦🇲' },
  { code: 'ge', name: 'Грузия', flag: '🇬🇪' },
  { code: 'md', name: 'Молдова', flag: '🇲🇩' },
  { code: 'id', name: 'Индонезия', flag: '🇮🇩' },
  { code: 'br', name: 'Бразилия', flag: '🇧🇷' },
  { code: 'tr', name: 'Турция', flag: '🇹🇷' },
  { code: 'th', name: 'Таиланд', flag: '🇹🇭' },
  { code: 'vn', name: 'Вьетнам', flag: '🇻🇳' },
  { code: 'ph', name: 'Филиппины', flag: '🇵🇭' },
  { code: 'in', name: 'Индия', flag: '🇮🇳' },
  { code: 'pk', name: 'Пакистан', flag: '🇵🇰' },
  { code: 'eg', name: 'Египет', flag: '🇪🇬' },
  { code: 'ma', name: 'Марокко', flag: '🇲🇦' },
  { code: 'us', name: 'США', flag: '🇺🇸' },
  { code: 'ca', name: 'Канада', flag: '🇨🇦' },
  { code: 'de', name: 'Германия', flag: '🇩🇪' },
  { code: 'pl', name: 'Польша', flag: '🇵🇱' },
  { code: 'lv', name: 'Латвия', flag: '🇱🇻' },
  { code: 'lt', name: 'Литва', flag: '🇱🇹' },
  { code: 'ee', name: 'Эстония', flag: '🇪🇪' },
  { code: 'other', name: 'Другая страна', flag: '🌍' },
]

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function getCountry(code: string | null | undefined): Country | null {
  if (!code) return null
  return BY_CODE.get(code.toLowerCase()) ?? null
}

/** Валидация значения из клиентских форм: null | "" → null, иначе код из справочника. */
export function isValidCountryCode(code: string | null | undefined): boolean {
  if (code === null || code === undefined || code === '') return true
  return BY_CODE.has(String(code).toLowerCase())
}
