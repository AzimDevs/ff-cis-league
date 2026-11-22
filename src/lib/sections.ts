export const SECTIONS = [
  "home",
  "news",
  "matches",
  "zarubaAdmin",
  "leaderboard",
  "guilds",
  "streamers",
  "shop",
  "profileSettings",
  "profile",
  "contacts",
] as const;

export type SectionId = (typeof SECTIONS)[number];

export const SECTION_LABELS: Record<SectionId, string> = {
  home: "Дашборд",
  news: "Новости",
  matches: "Зарубы",
  zarubaAdmin: "Управление зарубами",
  leaderboard: "Топ-100",
  guilds: "Гильдии",
  streamers: "Стримеры",
  shop: "Магазин профиля",
  profileSettings: "Настройка профиля",
  profile: "Моя карточка",
  contacts: "Контакты",
};

/** Items shown in the sidebar main menu (profile & contacts live at the bottom). */
export const SIDEBAR_MAIN_ITEMS: SectionId[] = [
  "home",
  "news",
  "matches",
  "leaderboard",
  "guilds",
  "streamers",
  "shop",
];
