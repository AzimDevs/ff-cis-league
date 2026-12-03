import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Builds a wa.me / t.me deep link for a streamer contact. */
export function streamerContactHref(
  type: "whatsapp" | "telegram",
  value: string
): string {
  return type === "whatsapp" ? `https://wa.me/${value}` : `https://t.me/${value}`
}

export function youtubeLiveHref(youtubeUrl: string): string {
  try {
    const url = new URL(youtubeUrl)
    if (!/(^|\.)youtube\.com$/i.test(url.hostname)) return youtubeUrl
    url.search = ""
    url.hash = ""
    url.pathname = `${url.pathname.replace(/\/(?:live|streams|videos|shorts|featured|about)\/?$/i, "").replace(/\/+$/, "")}/live`
    return url.toString()
  } catch {
    return youtubeUrl
  }
}
