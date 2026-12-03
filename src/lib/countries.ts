/**
 * Справочник стран платформы. Фокус — СНГ и соседние регионы (Free Fire CIS),
 * плюс популярные в игре страны. Код — ISO 3166-1 alpha-2 в нижнем регистре.
 */
export interface Country {
  /** ISO-код в нижнем регистре ("ru"). */
  code: string
  /** Русское название для селектов и тултипов. */
  name: string
}

export const COUNTRIES: Country[] = [
  { code: 'ru', name: 'Россия' },
  { code: 'ua', name: 'Украина' },
  { code: 'by', name: 'Беларусь' },
  { code: 'kz', name: 'Казахстан' },
  { code: 'uz', name: 'Узбекистан' },
  { code: 'kg', name: 'Кыргызстан' },
  { code: 'tj', name: 'Таджикистан' },
  { code: 'tm', name: 'Туркменистан' },
  { code: 'az', name: 'Азербайджан' },
  { code: 'am', name: 'Армения' },
  { code: 'ge', name: 'Грузия' },
  { code: 'md', name: 'Молдова' },
  { code: 'id', name: 'Индонезия' },
  { code: 'br', name: 'Бразилия' },
  { code: 'tr', name: 'Турция' },
  { code: 'th', name: 'Таиланд' },
  { code: 'vn', name: 'Вьетнам' },
  { code: 'ph', name: 'Филиппины' },
  { code: 'in', name: 'Индия' },
  { code: 'pk', name: 'Пакистан' },
  { code: 'eg', name: 'Египет' },
  { code: 'ma', name: 'Марокко' },
  { code: 'us', name: 'США' },
  { code: 'ca', name: 'Канада' },
  { code: 'de', name: 'Германия' },
  { code: 'pl', name: 'Польша' },
  { code: 'lv', name: 'Латвия' },
  { code: 'lt', name: 'Литва' },
  { code: 'ee', name: 'Эстония' },
  { code: 'other', name: 'Другая страна' },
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
