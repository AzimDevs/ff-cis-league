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
  color: string; // CSS accent used by the flat card treatment
}

export const STREAMER_EFFECTS: readonly StreamerEffectDef[] = [
  {
    key: "fire",
    label: "Пламя",
    description: "Оранжевая рамка и акцент на карточке.",
    icon: FaFire,
    color: "var(--accent-primary)",
  },
  {
    key: "gold",
    label: "Золото",
    description: "Золотистая рамка и статусный акцент.",
    icon: FaCrown,
    color: "var(--status-warn)",
  },
  {
    key: "neon",
    label: "Оранжевый акцент",
    description: "Контрастная оранжевая рамка и маркер.",
    icon: FaMagic,
    color: "var(--accent-primary)",
  },
  {
    key: "ice",
    label: "Лёд",
    description: "Холодный нейтральный акцент.",
    icon: FaSnowflake,
    color: "var(--text-secondary)",
  },
  {
    key: "storm",
    label: "Шторм",
    description: "Усиленная рамка и сдержанный маркер.",
    icon: FaBolt,
    color: "var(--border-strong)",
  },
  {
    key: "skull",
    label: "Череп",
    description: "Красная рамка и предупреждающий маркер.",
    icon: FaSkullCrossbones,
    color: "var(--status-danger)",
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
