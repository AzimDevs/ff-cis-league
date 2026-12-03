import type { WidgetLayoutItem, WidgetPlayerFields } from "@/lib/types";

export const WIDGET_LAYOUT_KEYS = [
  "guildA",
  "guildB",
  "score",
  "playerA",
  "playerB",
  "rounds",
  "anim",
] as const;

export type WidgetLayoutKey = (typeof WIDGET_LAYOUT_KEYS)[number];
export type WidgetCardKey = Exclude<WidgetLayoutKey, "anim">;

export const WIDGET_DEFAULT_BG_OPACITY = 0.82;
export const WIDGET_DEFAULT_ACCENT = "#FC3103";

const DEFAULT_PLAYER_FIELDS: WidgetPlayerFields = {
  wr: true,
  wins: true,
  losses: true,
  matches: true,
  hsPerMatch: false,
  streak: true,
  elo: true,
  spark: false,
  rank: true,
  level: false,
  hs: false,
};

const DEFAULT_ITEM: Omit<WidgetLayoutItem, "x" | "y" | "w" | "h"> = {
  ws: 1,
  on: true,
  zoom: 1,
  bgOpacity: WIDGET_DEFAULT_BG_OPACITY,
  accent: "",
  skin: "arena",
  borderWidth: 2,
  borderRadius: 8,
  glowIntensity: 0,
  glowSpeed: 2.8,
  rgbSpeed: 7,
  anim: "none",
  animSpeed: 220,
};

export const WIDGET_DEFAULT_LAYOUT: Record<WidgetLayoutKey, WidgetLayoutItem> = {
  guildA: { ...DEFAULT_ITEM, x: 20.94, y: 84.5, w: 400, h: 100 },
  guildB: { ...DEFAULT_ITEM, x: 58.23, y: 84.5, w: 400, h: 100 },
  score: { ...DEFAULT_ITEM, x: 44.27, y: 85.24, w: 220, h: 84 },
  playerA: {
    ...DEFAULT_ITEM,
    x: 20.94,
    y: 9,
    w: 400,
    h: 148,
    fields: { ...DEFAULT_PLAYER_FIELDS },
  },
  playerB: {
    ...DEFAULT_ITEM,
    x: 58.23,
    y: 9,
    w: 400,
    h: 148,
    fields: { ...DEFAULT_PLAYER_FIELDS },
  },
  rounds: { ...DEFAULT_ITEM, x: 44.27, y: 9, w: 220, h: 72 },
  anim: { ...DEFAULT_ITEM, x: 0, y: 0, w: 0, h: 0, anim: "default" },
};

type PreviousWidgetGeometry = {
  x: number;
  y: number;
  ws: number;
  zoom: number;
  w: number;
  h: number;
};

export const WIDGET_PREVIOUS_DEFAULT_LAYOUT: Record<WidgetLayoutKey, PreviousWidgetGeometry> = {
  guildA: { x: 2.5, y: 4.6, ws: 1, zoom: 1, w: 360, h: 0 },
  guildB: { x: 66.7, y: 4.6, ws: 1, zoom: 1, w: 360, h: 0 },
  score: { x: 40.8, y: 4.6, ws: 1, zoom: 1, w: 220, h: 0 },
  playerA: { x: 2.5, y: 17.4, ws: 1, zoom: 1, w: 440, h: 0 },
  playerB: { x: 58.2, y: 17.4, ws: 1, zoom: 1, w: 440, h: 0 },
  rounds: { x: 43.3, y: 18.3, ws: 1, zoom: 1, w: 170, h: 0 },
  anim: { x: 0, y: 0, ws: 1, zoom: 1, w: 0, h: 0 },
};

export function isPreviousWidgetDefault(
  key: WidgetLayoutKey,
  item: Partial<WidgetLayoutItem>,
): boolean {
  if (key === "anim") return false;
  const previous = WIDGET_PREVIOUS_DEFAULT_LAYOUT[key];
  const matches = (actual: number | undefined, expected: number) =>
    actual === undefined || Math.abs(actual - expected) < 0.01;

  return (
    typeof item.x === "number" &&
    typeof item.y === "number" &&
    matches(item.x, previous.x) &&
    matches(item.y, previous.y) &&
    matches(item.ws, previous.ws) &&
    matches(item.zoom, previous.zoom) &&
    matches(item.w, previous.w) &&
    matches(item.h, previous.h)
  );
}

export function isPreviousWidgetLayout(keys: Record<string, unknown>): boolean {
  return WIDGET_LAYOUT_KEYS.filter((key) => key !== "anim").every((key) => {
    const item = keys[key];
    return (
      Boolean(item) &&
      typeof item === "object" &&
      isPreviousWidgetDefault(key, item as Partial<WidgetLayoutItem>)
    );
  });
}

export function isPreviousWidgetLayoutJson(raw: string | null): boolean {
  if (!raw) return true;
  try {
    const data = JSON.parse(raw) as { keys?: unknown };
    return (
      Boolean(data?.keys) &&
      typeof data.keys === "object" &&
      isPreviousWidgetLayout(data.keys as Record<string, unknown>)
    );
  } catch {
    return false;
  }
}

export function migrateWidgetLayoutItem(
  key: WidgetLayoutKey,
  item: Partial<WidgetLayoutItem>,
): Partial<WidgetLayoutItem> {
  if (!isPreviousWidgetDefault(key, item)) return item;

  const defaults = WIDGET_DEFAULT_LAYOUT[key];
  const next: Partial<WidgetLayoutItem> = {
    ...item,
    x: defaults.x,
    y: defaults.y,
    ws: defaults.ws,
    zoom: defaults.zoom,
    w: defaults.w,
    h: defaults.h,
  };

  if (item.bgOpacity === 0.94) next.bgOpacity = defaults.bgOpacity;
  if (item.borderRadius === 6) next.borderRadius = defaults.borderRadius;
  if (item.glowIntensity === 0.6) next.glowIntensity = defaults.glowIntensity;
  if (item.anim === "default") next.anim = defaults.anim;
  if (item.animSpeed === 600) next.animSpeed = defaults.animSpeed;
  if ((key === "playerA" || key === "playerB") && !item.fields) {
    next.fields = { ...DEFAULT_PLAYER_FIELDS };
  }

  return next;
}
