import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Inter, Tektur } from "next/font/google";
import "./globals.css";
import { BrandGlyphSprite } from "@/components/shared/BrandGlyph";
import { Providers } from "@/components/providers";
import { getSiteUrl } from "@/lib/site-url";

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

const siteUrl = getSiteUrl();
const siteTitle = "FF CIS LEAGUE — Киберспортивная платформа Free Fire";
const siteDescription =
  "FF CIS LEAGUE (FFCL) — платформа для игроков и стримеров Free Fire: ЭЛО-рейтинг, уровни 1-10, Топ-100, история заруб, гильдии и live-статусы стримеров с YouTube. Регистрируйся, играй, поднимайся в топе.";
const metadataBase =
  siteUrl ??
  (process.env.VERCEL_URL
    ? new URL(`https://${process.env.VERCEL_URL}`)
    : new URL("http://localhost:3000"));

export const metadata: Metadata = {
  metadataBase,
  title: siteTitle,
  description: siteDescription,
  alternates: siteUrl ? { canonical: siteUrl.toString() } : undefined,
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
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "FF CIS LEAGUE",
    title: siteTitle,
    description: siteDescription,
    url: siteUrl?.toString(),
    images: [new URL("/ffcl-logo.png", metadataBase).toString()],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [new URL("/ffcl-logo.png", metadataBase).toString()],
  },
  robots:
    process.env.VERCEL_ENV === "preview"
      ? { index: false, follow: false }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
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
