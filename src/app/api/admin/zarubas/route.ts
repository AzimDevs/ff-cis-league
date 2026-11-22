import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  deleteZarubaHistory,
  deleteZarubaHistoryRoom,
  getZarubaHistory,
  updateZarubaHistory,
} from "@/lib/zaruba";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }
  return NextResponse.json({ zarubas: await getZarubaHistory(1000) });
}

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }

  let body: {
    id?: string;
    guildAName?: string;
    guildBName?: string;
    scoreA?: number;
    scoreB?: number;
    rooms?: Array<{
      id?: string;
      playerANickname?: string;
      playerBNickname?: string;
      scoreA?: number;
      scoreB?: number;
    }>;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Неверный формат запроса" }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    typeof body.id !== "string" ||
    typeof body.guildAName !== "string" ||
    typeof body.guildBName !== "string" ||
    typeof body.scoreA !== "number" ||
    typeof body.scoreB !== "number" ||
    !Array.isArray(body.rooms) ||
    body.rooms.some(
      (room) =>
        !room ||
        typeof room !== "object" ||
        typeof room.id !== "string" ||
        typeof room.playerANickname !== "string" ||
        typeof room.playerBNickname !== "string" ||
        typeof room.scoreA !== "number" ||
        typeof room.scoreB !== "number",
    )
  ) {
    return NextResponse.json({ error: "Не заполнены поля истории зарубы" }, { status: 400 });
  }

  try {
    await updateZarubaHistory({
      id: body.id,
      guildAName: body.guildAName,
      guildBName: body.guildBName,
      scoreA: body.scoreA,
      scoreB: body.scoreB,
      rooms: body.rooms.map((room) => ({
        id: room.id!,
        playerANickname: room.playerANickname!,
        playerBNickname: room.playerBNickname!,
        scoreA: room.scoreA!,
        scoreB: room.scoreB!,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось изменить зарубу";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Доступ запрещён" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  const roomId = req.nextUrl.searchParams.get("roomId");
  if (!id) {
    return NextResponse.json({ error: "Не указана заруба" }, { status: 400 });
  }

  try {
    if (roomId) await deleteZarubaHistoryRoom(id, roomId);
    else await deleteZarubaHistory(id);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось удалить историю";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
