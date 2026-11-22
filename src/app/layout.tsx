import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Inter, Tektur } from "next/font/google";
import "./globals.css";
import { BrandGlyphSprite } from "@/components/shared/BrandGlyph";
import { Providers } from "@/components/providers";

// Body font (Cyrillic-capable neutral sans).
const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

// Esports display font for Latin/digits (logo, ELO, nicknames, counters).
const chakra = Chakra_Petch({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-chakra",
  display: "swap",
});

// Cyrillic fallback in the same stack — Chakra Petch has no Cyrillic glyphs,
// so Russian headings resolve to Tektur (same squarish techno style).
const tektur = Tektur({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
  variable: "--font-tektur",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FF CIS LEAGUE — Киберспортивная платформа Free Fire",
  description:
    "FF CIS LEAGUE (FFCL) — платформа для игроков и стримеров Free Fire: ЭЛО-рейтинг, уровни 1-10, Топ-100, история заруб, гильдии и live-статусы стримеров с YouTube. Регистрируйся, играй, поднимайся в топе.",
  keywords: [
    "Free Fire",
    "FFCL",
    "FF CIS LEAGUE",
    "ЭЛО",
    "рейтинг",
    "топ-100",
    "гильдии",
    "стримеры",
    "киберспорт",
  ],
  authors: [{ name: "FF CIS LEAGUE" }],
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${chakra.variable} ${tektur.variable} font-sans antialiased bg-background text-foreground`}
      >
        <BrandGlyphSprite />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
