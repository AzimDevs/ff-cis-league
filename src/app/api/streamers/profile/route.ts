import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ensureStreamersFresh } from "@/lib/streamers";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function normalizeYoutubeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > 200) return null;

  if (/^@[A-Za-z0-9._-]{2,}$/.test(raw)) {
    return `https://www.youtube.com/${raw}`;
  }
  if (/^UC[A-Za-z0-9_-]{22}$/.test(raw)) {
    return `https://www.youtube.com/channel/${raw}`;
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname.toLowerCase())) {
    return null;
  }

  const handle = url.pathname.match(/^\/(@[A-Za-z0-9._-]{2,})(?:\/(?:live|videos|streams))?\/?$/i);
  if (handle) return `https://www.youtube.com/${handle[1]}`;

  const channel = url.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/i);
  if (channel) return `https://www.youtube.com/channel/${channel[1]}`;

  const legacy = url.pathname.match(/^\/(c|user)\/([A-Za-z0-9._-]{2,})\/?$/i);
  if (legacy) return `https://www.youtube.com/${legacy[1]}/${legacy[2]}`;

  return null;
}

function normalizeContact(type: unknown, value: unknown): {
  contactType: "telegram" | "whatsapp" | null;
  contactValue: string | null;
} | null {
  if (type === "none" || type === null) {
    return { contactType: null, contactValue: null };
  }
  if (type !== "telegram" && type !== "whatsapp") return null;

  const raw = typeof value === "string" ? value.trim() : "";
  if (type === "whatsapp") {
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) return null;
    return { contactType: "whatsapp", contactValue: digits };
  }

  const username = raw.replace(/^@/, "");
  if (!/^[A-Za-z0-9_]{3,32}$/.test(username)) return null;
  return { contactType: "telegram", contactValue: username };
}

async function getLinkedStreamer() {
  const session = await getSessionUser();
  if (!session || (session.role !== "STREAMER" && session.role !== "ADMIN")) {
    return { session: null, row: null };
  }
  const row = await db.streamer.findUnique({
    where: { userId: session.id },
    select: { id: true, youtubeUrl: true, contactType: true, contactValue: true },
  });
  return { session, row };
}

export async function GET() {
  const { session, row } = await getLinkedStreamer();
  if (!session) {
    return NextResponse.json({ error: "Доступно только стримерам" }, { status: 403 });
  }
  return NextResponse.json({
    profile: row
      ? {
          youtubeUrl: row.youtubeUrl,
          contactType:
            row.contactType === "telegram" || row.contactType === "whatsapp"
              ? row.contactType
              : null,
          contactValue: row.contactValue,
        }
      : null,
  });
}

export async function PATCH(req: NextRequest) {
  const { session, row } = await getLinkedStreamer();
  if (!session) {
    return NextResponse.json({ error: "Доступно только стримерам" }, { status: 403 });
  }
  if (!row) {
    return NextResponse.json(
      { error: "Сначала попроси администратора привязать канал к аккаунту" },
      { status: 404 },
    );
  }

  let body: {
    youtubeUrl?: unknown;
    contactType?: unknown;
    contactValue?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Неверный формат запроса" }, { status: 400 });
  }

  const data: {
    youtubeUrl?: string;
    channelId?: null;
    channelTitle?: null;
    subscriberCount?: null;
    isLive?: boolean;
    liveTitle?: null;
    liveVideoId?: null;
    thumbnailUrl?: null;
    latestStreamTitle?: null;
    latestStreamVideoId?: null;
    lastCheckedAt?: null;
    contactType?: string | null;
    contactValue?: string | null;
  } = {};
  let urlChanged = false;

  if (body.youtubeUrl !== undefined) {
    const youtubeUrl = normalizeYoutubeUrl(body.youtubeUrl);
    if (!youtubeUrl) {
      return NextResponse.json(
        { error: "Укажи ссылку YouTube на канал, например youtube.com/@nickname" },
        { status: 400 },
      );
    }
    if (youtubeUrl !== row.youtubeUrl) {
      urlChanged = true;
      Object.assign(data, {
        youtubeUrl,
        channelId: null,
        channelTitle: null,
        subscriberCount: null,
        isLive: false,
        liveTitle: null,
        liveVideoId: null,
        thumbnailUrl: null,
        latestStreamTitle: null,
        latestStreamVideoId: null,
        lastCheckedAt: null,
      });
    }
  }

  if (body.contactType !== undefined) {
    const contact = normalizeContact(body.contactType, body.contactValue);
    if (!contact) {
      return NextResponse.json(
        {
          error:
            body.contactType === "whatsapp"
              ? "Укажи WhatsApp номер: 7–15 цифр в международном формате"
              : body.contactType === "telegram"
                ? "Укажи Telegram username: 3–32 символа, латиница, цифры и _"
                : "Выбери Telegram, WhatsApp или «Не указывать»",
        },
        { status: 400 },
      );
    }
    data.contactType = contact.contactType;
    data.contactValue = contact.contactValue;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ ok: true });
  }

  await db.streamer.update({ where: { id: row.id }, data });
  if (urlChanged) {
    after(() => ensureStreamersFresh({ forceAll: true, streamerId: row.id }));
  }
  return NextResponse.json({ ok: true });
}
