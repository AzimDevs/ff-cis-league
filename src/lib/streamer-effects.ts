// Client-safe: only icon references + plain data (no server imports).
// Каталог визуальных эффектов карточки стримера. Один источник правды
// и для рендера (StreamersSection), и для пикера, и для API-валидации.
import type { IconType } from "react-icons";
import {
  FaBolt,
  FaCrown,
  FaFire,
  FaMagic,
  FaSkullCrossbones,
  FaSnowflake,
} from "react-icons/fa";

export type StreamerEffectKey =
  | "none"
  | "fire"
  | "gold"
  | "neon"
  | "ice"
  | "storm"
  | "skull";

export interface StreamerEffectDef {
  key: Exclude<StreamerEffectKey, "none">;
  label: string; // Русское название эффекта
  description: string; // Короткое описание того, что видно на карточке
  icon: IconType; // react-icons/fa компонент
  color: string; // Основной цвет свечения (hex)
}

export const STREAMER_EFFECTS: readonly StreamerEffectDef[] = [
  {
    key: "fire",
    label: "Огонь",
    description:
      "Пламя по контуру, голубые частицы и живой огонёк в углу.",
    icon: FaFire,
    color: "#FF5A1E",
  },
  {
    key: "gold",
    label: "Золото",
    description:
      "Золотая рамка, парящие голубые частицы и корона чемпиона.",
    icon: FaCrown,
    color: "#FFD400",
  },
  {
    key: "neon",
    label: "Неон",
    description:
      "Бирюзовая неоновая рамка, голубые частицы и магический значок.",
    icon: FaMagic,
    color: "#00E5CF",
  },
  {
    key: "ice",
    label: "Лёд",
    description:
      "Морозная голубая рамка, ледяные искры и спокойное дыхание яркости.",
    icon: FaSnowflake,
    color: "#58C7F4",
  },
  {
    key: "storm",
    label: "Шторм",
    description:
      "Фиолетовые разряды по контуру и яркие голубые частицы.",
    icon: FaBolt,
    color: "#A66BFF",
  },
  {
    key: "skull",
    label: "Череп",
    description:
      "Красное сердцебиение, парящие голубые частицы и череп с костями.",
    icon: FaSkullCrossbones,
    color: "#FF2735",
  },
] as const;

/** Все допустимые значения, включая "none" — для пикера и API-валидации. */
export const STREAMER_EFFECT_KEYS: readonly string[] = [
  "none",
  ...STREAMER_EFFECTS.map((effect) => effect.key),
];

/** "none", пустая строка и неизвестные ключи -> null (эффект не выбран). */
export function streamerEffectByKey(
  key: string | null | undefined,
): StreamerEffectDef | null {
  if (!key || key === "none") return null;
  return STREAMER_EFFECTS.find((effect) => effect.key === key) ?? null;
}
