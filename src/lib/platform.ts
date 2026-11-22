// Player device platform (Free Fire competition device).
// Shared constants for UI + validation.

export const PLATFORM_IDS = ["android", "ios", "emulator"] as const

export type PlayerPlatform = (typeof PLATFORM_IDS)[number]

export const PLATFORMS: Array<{
  id: PlayerPlatform
  label: string
  hint: string
}> = [
  { id: "android", label: "Android", hint: "Телефон или планшет" },
  { id: "ios", label: "iOS", hint: "iPhone или iPad" },
  { id: "emulator", label: "Эмулятор", hint: "PC-клиент" },
]

export function isPlayerPlatform(value: unknown): value is PlayerPlatform {
  return (
    typeof value === "string" &&
    (PLATFORM_IDS as readonly string[]).includes(value)
  )
}

/** Label like "Android" / "iOS" / "Эмулятор" or null when not set. */
export function platformLabel(value: string | null | undefined): string | null {
  return PLATFORMS.find((p) => p.id === value)?.label ?? null
}
