import type { DeveloperContacts } from '@/lib/types'

export const DEFAULT_CONTACTS: DeveloperContacts = {
  telegram: '',
  discord: '',
  email: '',
  vk: '',
  note: 'Контакты ещё не настроены. Администратор может задать их в панели управления.',
}

export const CONTACT_LABELS: { key: keyof DeveloperContacts; label: string; placeholder: string }[] = [
  { key: 'telegram', label: 'Telegram', placeholder: '@username' },
  { key: 'discord', label: 'Discord', placeholder: 'username или инвайт-ссылка' },
  { key: 'email', label: 'Email', placeholder: 'mail@example.com' },
  { key: 'vk', label: 'VK', placeholder: 'vk.com/username' },
]
