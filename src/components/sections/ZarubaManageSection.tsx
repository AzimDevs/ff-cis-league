"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  Copy,
  ExternalLink,
  Gamepad2,
  Link2,
  Minus,
  Pencil,
  Plus,
  Radio,
  RotateCcw,
  Swords,
  Trash2,
  Trophy,
  TriangleAlert,
  Users,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/EmptyState";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { RowSkeleton } from "@/components/shared/Skeletons";
import { Widget } from "@/components/shared/Widget";
import {
  useCancelZaruba,
  useCreateZaruba,
  useMe,
  useToastError,
  useZarubaManage,
  useZarubaRoomAction,
  useZarubaRosterEdit,
  useZarubaStream,
  useZarubaWidgetStyle,
} from "@/hooks/use-data";
import { ROOM_WIN_SCORE, TP_REASONS, ZARUBA_FORMATS } from "@/lib/zaruba-constants";
import { cn } from "@/lib/utils";
import type { ZarubaManageState } from "@/lib/types";

/**
 * Пульт зарубы для стримеров и админов. Гильдии и игроки создаются
 * автоматически из имён, которые вводит стример. Комната 1-на-1 до 4 раундов,
 * счёт можно откатывать, ТП с причинами, история сыгранных комнат под пультом,
 * редактирование состава, привязка стрима и настройка OBS-виджета с финальной
 * анимацией ПОБЕДА!
 */
export function ZarubaManageSection() {
  const { data: me } = useMe();
  const isStaff = me?.role === "ADMIN" || me?.role === "STREAMER";
  const { data, isLoading } = useZarubaManage(isStaff);
  const zaruba = data?.zaruba ?? null;

  const [celebrate, setCelebrate] = useState<{
    guild: string;
    scoreA: number;
    scoreB: number;
  } | null>(null);
  const [prevSnap, setPrevSnap] = useState<{ id: string; status: string } | null>(null);
  // "Новая заруба" is attached to the zaruba id it was clicked on, so a
  // freshly created zaruba (new id) closes the form automatically.
  const [createForId, setCreateForId] = useState<string | null>(null);
  const showCreate = Boolean(zaruba && createForId === zaruba.id);

  // Финальная анимация ПОБЕДА! срабатывает ровно один раз — когда просматриваемая
  // заруба переключается live -> finished.
  // Derived-state adjustment during render (React-recommended pattern).
  if (zaruba) {
    const snap = { id: zaruba.id, status: zaruba.status };
    if (!prevSnap || prevSnap.id !== snap.id || prevSnap.status !== snap.status) {
      if (
        prevSnap &&
        prevSnap.id === snap.id &&
        prevSnap.status === "live" &&
        snap.status === "finished" &&
        zaruba.winnerGuildId
      ) {
        setCelebrate({
          guild:
            zaruba.winnerGuildId === zaruba.guildA.id
              ? zaruba.guildA.name
              : zaruba.guildB.name,
          scoreA: zaruba.scoreA,
          scoreB: zaruba.scoreB,
        });
      }
      setPrevSnap(snap);
    }
  }

  if (!isStaff) {
    return (
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <EmptyState
          icon={Gamepad2}
          title="Только для стримеров и админов"
          description="Управление зарубами доступно аккаунтам с ролью STREAMER или ADMIN."
          className="border-0"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <SectionHeader
        title="Управление зарубами"
        badge="Пульт"
        subtitle="Напиши названия двух гильдий и имена игроков — карточки создадутся сами. Комната: 1 на 1 до 4 побед раундов (4:3, 4:2, 4:1, 4:0), победитель приносит гильдии очко. При ничьей ровно по половине цели (3:3 при цели 6) начинается этап 2 — тай-брейк победителей. Первая гильдия, набравшая цель, побеждает."
      />

      <AnimatePresence>
        {celebrate && (
          <DominatingOverlay
            guild={celebrate.guild}
            scoreA={celebrate.scoreA}
            scoreB={celebrate.scoreB}
            onClose={() => setCelebrate(null)}
          />
        )}
      </AnimatePresence>

      {isLoading ? (
        <div
          className="overflow-hidden rounded-md border border-border bg-card"
          role="status"
          aria-live="polite"
        >
          <RowSkeleton />
          <RowSkeleton />
        </div>
      ) : !zaruba || showCreate ? (
        <CreateZarubaForm hasZaruba={Boolean(zaruba)} onBack={() => setCreateForId(null)} />
      ) : (
        <ZarubaConsole zaruba={zaruba} onNewZaruba={() => setCreateForId(zaruba.id)} />
      )}
    </div>
  );
}

/* ---------------- DOMINATING! финал ---------------- */

function DominatingOverlay({
  guild,
  scoreA,
  scoreB,
  onClose,
}: {
  guild: string;
  scoreA: number;
  scoreB: number;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <motion.div
      key="dominating"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      role="button"
      tabIndex={0}
      aria-label={`Победа гильдии ${guild}. Нажми, чтобы закрыть`}
      onKeyDown={(e) => e.key === "Enter" && onClose()}
      className="fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center bg-black/95 px-4 text-center"
    >
      <motion.div
        initial={{ scale: 2.6, rotate: -7, opacity: 0, filter: "blur(14px)" }}
        animate={{ scale: 1, rotate: 0, opacity: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.55, ease: [0.16, 1.2, 0.3, 1] }}
      >
        <span className="bg-gradient-to-b from-[#FFF3B0] via-[#FFD700] to-[#FF8A00] bg-clip-text font-display text-6xl font-black tracking-tight text-transparent drop-shadow-[0_0_34px_rgba(255,215,0,0.45)] sm:text-7xl md:text-8xl">
          ПОБЕДА!
        </span>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.4 }}
        className="mt-6 flex items-center gap-3 font-display text-xl font-bold uppercase tracking-widest text-[#FFD700] sm:text-2xl"
      >
        <Trophy aria-hidden="true" className="h-6 w-6" />
        {guild}
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.4 }}
        className="mt-2 font-display text-base font-bold tabular-nums text-muted-foreground"
      >
        {scoreA} : {scoreB} · финал
      </motion.div>
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-10 text-[11px] font-semibold uppercase tracking-[0.3em] text-muted-foreground/60"
      >
        нажми, чтобы закрыть
      </motion.span>
    </motion.div>
  );
}

/* ---------------- Создание зарубы ---------------- */

function CreateZarubaForm({
  hasZaruba,
  onBack,
}: {
  hasZaruba: boolean;
  onBack: () => void;
}) {
  const create = useCreateZaruba();
  const toastError = useToastError();

  const [guildAName, setGuildAName] = useState("");
  const [guildBName, setGuildBName] = useState("");
  const [format, setFormat] = useState("6");

  const same =
    Boolean(guildAName.trim()) &&
    guildAName.trim().toLowerCase() === guildBName.trim().toLowerCase();
  const ready = Boolean(guildAName.trim() && guildBName.trim() && !same);

  function submit() {
    if (!ready) return;
    create.mutate(
      { guildAName: guildAName.trim(), guildBName: guildBName.trim(), format: Number(format) },
      { onError: (e) => toastError(e, "Не удалось создать зарубу") },
    );
  }

  return (
    <Widget title="Новая заруба" ariaLabel="Создание зарубы" className="min-w-0">
      <div className="space-y-4 p-4">
        {hasZaruba && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            К пульту предыдущей зарубы
          </button>
        )}

        <p className="text-[12px] leading-relaxed text-muted-foreground">
          Гильдии создаются автоматически и остаются в базе — просто напиши их
          названия. Формат фиксирует только цель: сколько очков нужно для
          победы. В комнате двое из разных гильдий играют до {ROOM_WIN_SCORE} побед
          раундов ({ROOM_WIN_SCORE}:3, {ROOM_WIN_SCORE}:2, {ROOM_WIN_SCORE}:1, {ROOM_WIN_SCORE}:0),
          победитель приносит гильдии очко. При ничьей по половине цели — этап 2,
          тай-брейк победителей.
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="zaruba-guild-a">Гильдия 1</Label>
            <Input
              id="zaruba-guild-a"
              value={guildAName}
              onChange={(e) => setGuildAName(e.target.value)}
              placeholder="Введите название гильдии 1"
              maxLength={32}
              autoComplete="off"
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="zaruba-guild-b">Гильдия 2</Label>
            <Input
              id="zaruba-guild-b"
              value={guildBName}
              onChange={(e) => setGuildBName(e.target.value)}
              placeholder="Введите название гильдии 2"
              maxLength={32}
              autoComplete="off"
              className="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="zaruba-format">Формат — цель</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger id="zaruba-format" aria-label="Формат зарубы">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ZARUBA_FORMATS.map((f) => (
                  <SelectItem key={f} value={String(f)}>
                    {f} на {f} — цель {f} очков
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {same && <p className="text-xs text-loss">Гильдии должны быть разными</p>}

        <Button
          onClick={submit}
          disabled={!ready || create.isPending}
          className="h-11 w-full font-display text-base font-bold uppercase tracking-wider"
        >
          <Swords aria-hidden="true" className="mr-2 h-4 w-4" />
          {create.isPending ? "Создаём..." : "Создать зарубу"}
        </Button>
      </div>
    </Widget>
  );
}

/* ---------------- Пульт живой зарубы ---------------- */

function ZarubaConsole({
  zaruba: z,
  onNewZaruba,
}: {
  zaruba: ZarubaManageState;
  onNewZaruba: () => void;
}) {
  const cancel = useCancelZaruba();
  const toastError = useToastError();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const finished = z.status === "finished";
  const winnerName = z.winnerGuildId
    ? z.winnerGuildId === z.guildA.id
      ? z.guildA.name
      : z.guildB.name
    : null;

  return (
    <div className="space-y-3">
      {/* Табло */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 rounded-md border border-border bg-card p-4">
        <div className="min-w-0 text-left">
          <div
            className={cn(
              "truncate font-display text-lg font-bold uppercase tracking-wide sm:text-xl",
              finished && z.winnerGuildId && (z.winnerGuildId === z.guildA.id ? "text-win" : "text-loss"),
            )}
          >
            {z.guildA.name}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            WR {z.guildA.winrate ?? "—"}% · ЭЛО {z.guildA.avgElo} · Серия {z.guildA.streak}
          </div>
        </div>
        <div className="flex flex-col items-center px-2">
          <div className="flex items-center gap-2 font-display text-3xl font-bold tabular-nums sm:text-4xl">
            <span>{z.scoreA}</span>
            <span className="text-border-strong">:</span>
            <span>{z.scoreB}</span>
          </div>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            цель {z.format} · этап {z.stage}
          </span>
        </div>
        <div className="min-w-0 text-right">
          <div
            className={cn(
              "truncate font-display text-lg font-bold uppercase tracking-wide sm:text-xl",
              finished && z.winnerGuildId && (z.winnerGuildId === z.guildB.id ? "text-win" : "text-loss"),
            )}
          >
            {z.guildB.name}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            WR {z.guildB.winrate ?? "—"}% · ЭЛО {z.guildB.avgElo} · Серия {z.guildB.streak}
          </div>
        </div>
      </div>

      {finished ? (
        <FinishedBanner
          winnerName={winnerName}
          scoreA={z.scoreA}
          scoreB={z.scoreB}
          onNewZaruba={onNewZaruba}
        />
      ) : (
        <RoomPanel zaruba={z} />
      )}

      {/* Сыгранные комнаты — прямо под пультом, чтобы подсмотреть имена */}
      <RoomsHistory zaruba={z} />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] xl:items-start">
        <RosterPanel zaruba={z} />
        <div className="flex min-w-0 flex-col gap-3">
          <WidgetPanel zaruba={z} />
          <StreamPanel zaruba={z} />
        </div>
      </div>

      {/* Отмена */}
      {!finished && (
        <div className="rounded-md border border-border bg-card p-4">
          {confirmCancel ? (
            <div className="flex flex-wrap items-center gap-3">
              <TriangleAlert aria-hidden="true" className="h-4 w-4 text-loss" />
              <span className="text-[13px] text-muted-foreground">
                Отменить зарубу без победителя? Комнаты и ЭЛО игроков останутся в истории.
              </span>
              <div className="ml-auto flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(false)}>
                  Нет
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-loss/50 text-loss hover:bg-loss/10"
                  disabled={cancel.isPending}
                  onClick={() =>
                    cancel.mutate(z.id, {
                      onError: (e) => toastError(e, "Не удалось отменить"),
                      onSuccess: () => setConfirmCancel(false),
                    })
                  }
                >
                  Да, отменить
                </Button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-loss"
            >
              <Ban aria-hidden="true" className="h-3.5 w-3.5" />
              Отменить зарубу
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function FinishedBanner({
  winnerName,
  scoreA,
  scoreB,
  onNewZaruba,
}: {
  winnerName: string | null;
  scoreA: number;
  scoreB: number;
  onNewZaruba: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-[#FFD700]/40 bg-[#FFD700]/5 p-4">
      <Trophy aria-hidden="true" className="h-6 w-6 shrink-0 text-[#FFD700]" />
      <div className="min-w-0 flex-1">
        <div className="font-display text-lg font-bold uppercase tracking-wide text-[#FFD700]">
          {winnerName ? `ПОБЕДА! Забирает — ${winnerName}` : "Заруба отменена без победителя"}
        </div>
        <div className="text-[12px] text-muted-foreground">
          Финальный счёт: {scoreA} : {scoreB}. Результат уже в истории заруб.
        </div>
      </div>
      <Button onClick={onNewZaruba} className="h-10 shrink-0 font-display text-[13px] font-bold uppercase tracking-wider">
        <Swords aria-hidden="true" className="mr-2 h-4 w-4" />
        Новая заруба
      </Button>
    </div>
  );
}

/* ---------------- Комната: пары, раунды, ТП ---------------- */

function RoomPanel({ zaruba: z }: { zaruba: ZarubaManageState }) {
  return z.room.open ? <OpenRoom zaruba={z} /> : <PickPlayers zaruba={z} />;
}

function PickPlayers({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const action = useZarubaRoomAction();
  const toastError = useToastError();
  const [nameA, setNameA] = useState("");
  const [nameB, setNameB] = useState("");

  const ready = Boolean(nameA.trim() && nameB.trim());

  function openRoom() {
    if (!ready) return;
    action.mutate(
      {
        zarubaId: z.id,
        action: "open",
        playerANickname: nameA.trim(),
        playerBNickname: nameB.trim(),
      },
      {
        onError: (e) => toastError(e, "Не удалось открыть комнату"),
        onSuccess: () => {
          setNameA("");
          setNameB("");
        },
      },
    );
  }

  return (
    <Widget title={`Комната · этап ${z.stage}`} ariaLabel="Открытие комнаты" className="min-w-0">
      <div className="space-y-3 p-4">
        {z.stage === 2 && (
          <p className="text-[12px] text-[#FFDD00]">
            Ничья {z.format / 2}:{z.format / 2} — этап 2. Играют только победители
            первого этапа: победители гильдий сходятся в кросс-матчах против
            победителей соперника.
          </p>
        )}
        {z.stage > 2 && (
          <p className="text-[12px] text-[#FFDD00]">
            Этап {z.stage} — тай-брейк сыгран, пары снова любые до достижения цели.
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="room-player-a">Игрок — {z.guildA.name}</Label>
            <Input
              id="room-player-a"
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              placeholder="Введите имя игрока"
              maxLength={24}
              autoComplete="off"
              onKeyDown={(e) => e.key === "Enter" && ready && openRoom()}
              className="h-10"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="room-player-b">Игрок — {z.guildB.name}</Label>
            <Input
              id="room-player-b"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              placeholder="Введите имя игрока"
              maxLength={24}
              autoComplete="off"
              onKeyDown={(e) => e.key === "Enter" && ready && openRoom()}
              className="h-10"
            />
          </div>
        </div>

        <Button
          onClick={openRoom}
          disabled={!ready || action.isPending}
          className="h-11 w-full font-display text-base font-bold uppercase tracking-wider"
        >
          <Radio aria-hidden="true" className="mr-2 h-4 w-4" />
          {action.isPending ? "Открываем..." : "Открыть комнату"}
        </Button>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Карточки создаются автоматически: если игрока ещё нет на платформе,
          появится новая карточка с нулевой статистикой. Один игрок — одна
          комната в этапе; сыгранные пары можно подсмотреть в списке ниже.
        </p>
      </div>
    </Widget>
  );
}

function OpenRoom({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const action = useZarubaRoomAction();
  const toastError = useToastError();

  const [tpPlayerId, setTpPlayerId] = useState("");
  const [tpReason, setTpReason] = useState<string>(TP_REASONS[0]);
  const [tpPoints, setTpPoints] = useState<1 | 2>(1);
  const [customReason, setCustomReason] = useState("");
  const [initializedFor, setInitializedFor] = useState<string | null>(null);

  const a = z.room.playerA;
  const b = z.room.playerB;

  // Reset the TP panel whenever the open room changes (render-time reset).
  const roomKey = `${a?.id ?? ""}|${b?.id ?? ""}`;
  if (initializedFor !== roomKey) {
    setInitializedFor(roomKey);
    setTpPlayerId(a?.id ?? "");
    setTpReason(TP_REASONS[0]);
    setTpPoints(1);
    setCustomReason("");
  }

  if (!a || !b) return null;

  const custom = tpReason === "__custom__";
  const tpReasonText = custom ? customReason.trim() : tpReason;
  const tpReady = Boolean(tpPlayerId && tpReasonText);

  function round(side: "A" | "B", delta: 1 | -1) {
    action.mutate(
      { zarubaId: z.id, action: "round", side, delta },
      { onError: (e) => toastError(e, delta === 1 ? "Раунд не засчитан" : "Откат не сработал") },
    );
  }

  function giveTp() {
    if (!tpPlayerId || !tpReasonText) return;
    action.mutate(
      { zarubaId: z.id, action: "tp", playerId: tpPlayerId, reason: tpReasonText, points: tpPoints },
      { onError: (e) => toastError(e, "ТП не выдано") },
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:items-stretch">
      {/* Счёт комнаты с откатом */}
      <Widget title="Комната · раунды" ariaLabel="Счёт комнаты" className="min-w-0">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 p-4">
          <div className="flex min-w-0 items-center gap-2">
            <PlayerAvatar
              nickname={a.nickname}
              size="sm"
              playerId={a.id}
              hasAvatar={a.hasAvatar}
              version={a.avatarVersion}
            />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold uppercase">{a.nickname}</div>
              <div className="text-[10px] text-muted-foreground">
                {a.elo} ЭЛО · Серия {a.winStreak}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 font-display text-3xl font-bold tabular-nums">
              <span>{z.room.scoreA}</span>
              <span className="text-border-strong">:</span>
              <span>{z.room.scoreB}</span>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
              до {ROOM_WIN_SCORE}
            </span>
          </div>
          <div className="flex min-w-0 items-center justify-end gap-2">
            <div className="min-w-0 text-right">
              <div className="truncate font-display text-sm font-bold uppercase">{b.nickname}</div>
              <div className="text-[10px] text-muted-foreground">
                {b.elo} ЭЛО · Серия {b.winStreak}
              </div>
            </div>
            <PlayerAvatar
              nickname={b.nickname}
              size="sm"
              playerId={b.id}
              hasAvatar={b.hasAvatar}
              version={b.avatarVersion}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 px-4 pb-4 sm:grid-cols-2">
          {([["A", a.nickname], ["B", b.nickname]] as const).map(([side, nick]) => (
            <div key={side} className="flex items-center gap-2">
              <Button
                onClick={() => round(side, 1)}
                disabled={action.isPending}
                variant={side === "A" ? "default" : "outline"}
                className="h-12 min-w-0 flex-1 font-display text-sm font-bold uppercase tracking-wider"
              >
                <Plus aria-hidden="true" className="mr-1 h-4 w-4" />
                Раунд — {nick}
              </Button>
              <Button
                onClick={() => round(side, -1)}
                disabled={action.isPending || (side === "A" ? z.room.scoreA : z.room.scoreB) <= 0}
                variant="outline"
                size="icon"
                className="h-12 w-12 shrink-0"
                aria-label={`Откатить раунд — ${nick}`}
                title={`Откатить раунд — ${nick}`}
              >
                <Minus aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </Widget>

      {/* Панель ТП */}
      <Widget title="ТП · техническое поражение" ariaLabel="Панель ТП" className="min-w-0">
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2">
            {[a, b].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setTpPlayerId(p.id)}
                aria-pressed={tpPlayerId === p.id}
                className={cn(
                  "min-h-11 truncate rounded-md border px-2 py-2 text-[12px] font-bold uppercase tracking-wide transition-colors",
                  tpPlayerId === p.id
                    ? "border-[#FFDD00] bg-[#FFDD00]/10 text-[#FFDD00]"
                    : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
                )}
              >
                {p.nickname}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Штраф:
            </span>
            {([1, 2] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTpPoints(p)}
                aria-pressed={tpPoints === p}
                className={cn(
                  "h-8 rounded-md border px-2.5 text-[11px] font-bold transition-colors",
                  tpPoints === p
                    ? "border-[#FFDD00] bg-[#FFDD00]/10 text-[#FFDD00]"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                +{p} раунд{p === 2 ? "а" : ""}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tp-reason">Причина</Label>
            <Select value={tpReason} onValueChange={setTpReason}>
              <SelectTrigger id="tp-reason" aria-label="Причина ТП">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {TP_REASONS.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
                <SelectItem value="__custom__">Ввести свой вариант</SelectItem>
              </SelectContent>
            </Select>
            {custom && (
              <Input
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Своя формулировка причины"
                maxLength={120}
                className="mt-1.5"
              />
            )}
          </div>

          <Button
            onClick={giveTp}
            disabled={!tpReady || action.isPending}
            className="h-11 w-full bg-[#FFDD00] font-display text-sm font-bold uppercase tracking-wider text-black hover:bg-[#FFDD00]/85"
          >
            Дать ТП
          </Button>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            ТП завершает комнату: противнику +1 или +2 раунда (0:1 / 0:2),
            результат помечается жёлтым с причиной в истории.
          </p>
        </div>
      </Widget>
    </div>
  );
}

/* ---------------- Участники ---------------- */

function RosterPanel({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const [editSide, setEditSide] = useState<"A" | "B" | null>(null);
  const sideA = z.players.filter((p) => p.side === "A");
  const sideB = z.players.filter((p) => p.side === "B");

  return (
    <Widget
      title="Участники"
      ariaLabel="Участники зарубы"
      className="min-w-0"
      action={
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
          <Users aria-hidden="true" className="h-3 w-3" />
          {z.players.length}
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <RosterSide
          title={z.guildA.name}
          players={sideA}
          stage={z.stage}
          onEdit={() => setEditSide("A")}
        />
        <RosterSide
          title={z.guildB.name}
          players={sideB}
          stage={z.stage}
          onEdit={() => setEditSide("B")}
        />
      </div>
      <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
        Игроки записываются автоматически, когда ты вводишь их имена. Нажми на
        название гильдии — можно исправить ник игрока или убрать его из состава.
        «Сыграл» — провёл комнату в текущем этапе. ×N — побед в комнатах, ТП —
        технические поражения. Один игрок — одна комната в этапе.
      </p>

      {editSide && (
        <RosterEditor
          zaruba={z}
          side={editSide}
          open
          onClose={() => setEditSide(null)}
        />
      )}
    </Widget>
  );
}

function RosterSide({
  title,
  players,
  stage,
  onEdit,
}: {
  title: string;
  players: ZarubaManageState["players"];
  stage: number;
  onEdit: () => void;
}) {
  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Редактировать состав: ${title}`}
        className="group mb-2 flex w-full items-center gap-1.5 text-left"
      >
        <span className="min-w-0 truncate font-display text-[12px] font-bold uppercase tracking-wider text-muted-foreground transition-colors group-hover:text-foreground">
          {title}
        </span>
        <Pencil
          aria-hidden="true"
          className="h-3 w-3 shrink-0 text-muted-foreground/50 transition-colors group-hover:text-foreground"
        />
      </button>
      <div
        className="max-h-72 space-y-1 overflow-y-auto pr-1"
        style={{ scrollbarWidth: "thin" }}
      >
        {players.length === 0 && (
          <p className="text-[11px] text-muted-foreground/70">Ещё никого — открой первую комнату.</p>
        )}
        {players.map((p) => (
          <div
            key={p.id}
            className="flex items-center gap-2 rounded border border-border px-2 py-1.5 text-[12px]"
          >
            <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
              {p.nickname}
            </span>
            <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">{p.elo}</span>
            {p.playedStage >= stage && (
              <span className="shrink-0 text-[10px] font-bold uppercase text-brand">сыграл</span>
            )}
            {p.roomsWon > 0 && (
              <span className="shrink-0 text-[10px] font-bold tabular-nums text-win">×{p.roomsWon}</span>
            )}
            {p.tpCount > 0 && (
              <span
                className="shrink-0 text-[10px] font-bold uppercase text-[#FFDD00]"
                title="Технические поражения"
              >
                ТП{p.tpCount}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Редактор состава ---------------- */

function RosterEditor({
  zaruba: z,
  side,
  open,
  onClose,
}: {
  zaruba: ZarubaManageState;
  side: "A" | "B";
  open: boolean;
  onClose: () => void;
}) {
  const edit = useZarubaRosterEdit();
  const toastError = useToastError();
  // Only the *edited* values live in state; anything else falls back to the
  // server nickname. Cleared with a render-time reset when the dialog opens.
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [armedId, setArmedId] = useState<string | null>(null);
  const [syncedOpen, setSyncedOpen] = useState(false);

  if (syncedOpen !== open) {
    setSyncedOpen(open);
    if (open) setOverrides({});
  }

  const players = z.players.filter((p) => p.side === side);
  const guildName = side === "A" ? z.guildA.name : z.guildB.name;

  // Auto-disarm the delete button after a moment.
  useEffect(() => {
    if (!armedId) return;
    const t = setTimeout(() => setArmedId(null), 2500);
    return () => clearTimeout(t);
  }, [armedId]);

  function save(p: ZarubaManageState["players"][number]) {
    const name = (overrides[p.id] ?? p.nickname).trim();
    if (name === p.nickname || name.length < 2) return;
    edit.mutate(
      { zarubaId: z.id, playerId: p.id, nickname: name },
      { onError: (e) => toastError(e, "Не удалось переименовать") },
    );
  }

  function remove(p: ZarubaManageState["players"][number]) {
    edit.mutate(
      { zarubaId: z.id, playerId: p.id, remove: true },
      {
        onError: (e) => toastError(e, "Не удалось убрать игрока"),
        onSuccess: () => setArmedId(null),
      },
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Состав — {guildName}</DialogTitle>
          <DialogDescription>
            Исправь ник (Enter — сохранить) или убери игрока, который ещё не
            сыграл ни одной комнаты.
          </DialogDescription>
        </DialogHeader>
        <div
          className="max-h-80 space-y-1.5 overflow-y-auto pr-1"
          style={{ scrollbarWidth: "thin" }}
        >
          {players.length === 0 && (
            <p className="py-6 text-center text-[12px] text-muted-foreground">
              Состав пуст — игроки появятся, когда ты введёшь их имена в комнате.
            </p>
          )}
          {players.map((p) => {
            const armed = armedId === p.id;
            return (
              <div key={p.id} className="flex items-center gap-2">
                <Input
                  value={overrides[p.id] ?? p.nickname}
                  onChange={(e) =>
                    setOverrides((d) => ({ ...d, [p.id]: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === "Enter" && save(p)}
                  onBlur={() => save(p)}
                  className="h-8 min-w-0 flex-1 text-[13px]"
                  aria-label={`Ник игрока ${p.nickname}`}
                />
                <span
                  className="shrink-0 tabular-nums text-[11px] text-muted-foreground"
                  title="ЭЛО"
                >
                  {p.elo}
                </span>
                <Button
                  variant={armed ? "destructive" : "ghost"}
                  size="icon"
                  className="h-8 w-8 shrink-0"
                  disabled={edit.isPending}
                  aria-label={armed ? `Точно убрать ${p.nickname}` : `Убрать игрока ${p.nickname}`}
                  title={armed ? "Нажми ещё раз для удаления" : "Убрать из состава"}
                  onClick={() => (armed ? remove(p) : setArmedId(p.id))}
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Ник меняется по всей платформе: в истории комнат, на карточке игрока и
          в виджете OBS. Удалить можно только того, кто ещё не сыграл комнат.
        </p>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------- Стрим зарубы ---------------- */

function StreamPanel({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const stream = useZarubaStream();
  const toastError = useToastError();
  const [url, setUrl] = useState(z.streamUrl ?? "");
  const [synced, setSynced] = useState({ id: z.id, url: z.streamUrl ?? "" });

  // Re-sync the input when the server-side link changes (render-time reset).
  if (synced.id !== z.id || synced.url !== (z.streamUrl ?? "")) {
    setSynced({ id: z.id, url: z.streamUrl ?? "" });
    setUrl(z.streamUrl ?? "");
  }

  function save() {
    const clean = url.trim();
    if (clean === (z.streamUrl ?? "")) return;
    stream.mutate(
      { zarubaId: z.id, url: clean === "" ? null : clean },
      { onError: (e) => toastError(e, "Не удалось сохранить ссылку") },
    );
  }

  function clear() {
    setUrl("");
    stream.mutate(
      { zarubaId: z.id, url: null },
      { onError: (e) => toastError(e, "Не удалось убрать ссылку") },
    );
  }

  const hasStream = Boolean(z.streamUrl);

  return (
    <Widget
      title="Стрим зарубы"
      ariaLabel="Ссылка на трансляцию зарубы"
      className="min-w-0"
      action={
        <Video aria-hidden="true" className="h-3.5 w-3.5 text-muted-foreground/60" />
      }
    >
      <div className="space-y-3 p-4">
        {hasStream ? (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-black/40 px-3 py-2">
            {z.streamer && (
              <PlayerAvatar
                nickname={z.streamer.nickname}
                size="sm"
                playerId={z.streamer.id}
                hasAvatar={z.streamer.hasAvatar}
                version={z.streamer.avatarVersion}
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-semibold">
                {z.streamer?.nickname ?? "Стример"}
              </div>
              <a
                href={z.streamUrl ?? "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 truncate text-[11px] text-muted-foreground underline-offset-2 hover:underline"
              >
                <span className="truncate">{z.streamUrl}</span>
                <ExternalLink aria-hidden="true" className="h-3 w-3 shrink-0" />
              </a>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 shrink-0 text-[11px]"
              disabled={stream.isPending}
              onClick={clear}
            >
              Убрать
            </Button>
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="https://twitch.tv/… или https://youtube.com/…"
            className="h-9 min-w-0 flex-1 text-[13px]"
            aria-label="Ссылка на стрим зарубы"
            inputMode="url"
          />
          <Button
            size="sm"
            className="h-9 shrink-0"
            disabled={stream.isPending || url.trim() === (z.streamUrl ?? "")}
            onClick={save}
          >
            {stream.isPending ? "…" : "Сохранить"}
          </Button>
        </div>

        <div className="rounded-md border border-border bg-black/30 p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Video aria-hidden="true" className="h-3 w-3" />
            Инструкция для стримера
          </div>
          <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-muted-foreground">
            <li>Веди счёт зарубы через этот пульт — комната, +/− раунды, ТП.</li>
            <li>
              В OBS добавь «Источник — браузер» со ссылкой из блока «Виджет для
              OBS» и поставь размер источника ровно 1920×1080 — так картинка
              будет чёткой. Карточки двигай в предпросмотре на сайте — OBS
              подхватит раскладку сам.
            </li>
            <li>Начни трансляцию и вставь её ссылку в поле выше — она сохранится за этой зарубой.</li>
            <li>
              Твой ник с аватаром и ссылка появятся в истории во вкладке
              «Зарубы» — зрители найдут трансляцию и запись.
            </li>
          </ol>
        </div>
      </div>
    </Widget>
  );
}

/* ---------------- Сыгранные комнаты + откат ---------------- */

function RoomsHistory({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const action = useZarubaRoomAction();
  const toastError = useToastError();
  const [confirmRevert, setConfirmRevert] = useState(false);
  const rooms = useMemo(() => [...z.rooms].reverse(), [z.rooms]);

  function revert() {
    action.mutate(
      { zarubaId: z.id, action: "revert" },
      {
        onError: (e) => toastError(e, "Откат не сработал"),
        onSuccess: () => setConfirmRevert(false),
      },
    );
  }

  return (
    <Widget
      title="Сыгранные комнаты"
      ariaLabel="История комнат зарубы"
      className="min-w-0"
      action={
        rooms.length > 0 ? (
          confirmRevert ? (
            <span className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">Откатить последнюю?</span>
              <Button variant="ghost" size="sm" className="h-7" onClick={() => setConfirmRevert(false)}>
                Нет
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 border-loss/50 text-loss hover:bg-loss/10"
                disabled={action.isPending}
                onClick={revert}
              >
                Да
              </Button>
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="h-7"
              onClick={() => setConfirmRevert(true)}
              title="Отменить последнюю комнату: счёт гильдий, ЭЛО и серии вернутся"
            >
              <RotateCcw aria-hidden="true" className="mr-1.5 h-3 w-3" />
              Откатить последнюю
            </Button>
          )
        ) : null
      }
    >
      {rooms.length === 0 ? (
        <p className="px-4 py-4 text-[12px] text-muted-foreground">
          Комнат пока не было — открой первую, и пары появятся здесь.
        </p>
      ) : (
        <div className="max-h-64 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {rooms.map((r) => {
            const aWin = r.winnerSide === "A";
            return (
              <div
                key={r.id}
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 border-b border-border/60 px-4 py-2 text-[12px] last:border-b-0"
              >
                <span className="hidden w-12 shrink-0 text-[10px] font-bold uppercase text-muted-foreground/50 sm:block">
                  Этап {r.stage}
                </span>
                <span
                  className={cn(
                    "min-w-0 max-w-[45%] truncate font-semibold",
                    aWin ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {r.playerANickname}
                  {r.tpPlayerId === r.playerAId && <TpHint reason={r.tpReason} />}
                </span>
                <span className="shrink-0 font-display font-bold tabular-nums">
                  <span className={cn(aWin ? "text-win" : "text-loss")}>{r.scoreA}</span>
                  <span className="text-border-strong">:</span>
                  <span className={cn(!aWin ? "text-win" : "text-loss")}>{r.scoreB}</span>
                </span>
                <span
                  className={cn(
                    "min-w-0 max-w-[45%] truncate font-semibold",
                    !aWin ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {r.playerBNickname}
                  {r.tpPlayerId === r.playerBId && <TpHint reason={r.tpReason} />}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </Widget>
  );
}

function TpHint({ reason }: { reason: string | null }) {
  return (
    <span className="ml-1 text-[11px] font-semibold text-[#FFDD00]">
      (ТП{reason ? `: ${reason}` : ""})
    </span>
  );
}

/* ---------------- Виджет OBS ---------------- */

const ACCENT_PRESETS = ["#FFDD00", "#00E5CF", "#22DD55", "#FF2E3E", "#FFFFFF", "#FF8A3D"];
const BG_PRESETS = ["#000000", "#0B0C0E", "#101216", "transparent"];
const SCALE_PRESETS = [1, 1.25, 1.5, 1.75, 2, 2.5];

function WidgetPanel({ zaruba: z }: { zaruba: ZarubaManageState }) {
  const style = useZarubaWidgetStyle();
  const [accent, setAccent] = useState(z.widget.accent ?? "#FFDD00");
  const [bg, setBg] = useState(z.widget.bg ?? "#000000");
  const [scale, setScale] = useState<number>(z.widget.scale ?? 1.25);
  const [copied, setCopied] = useState<string | null>(null);
  const [synced, setSynced] = useState({
    id: z.id,
    accent: z.widget.accent,
    bg: z.widget.bg,
    scale: z.widget.scale,
  });

  // Re-sync local pickers when the server-side style changes (render-time reset).
  if (
    synced.id !== z.id ||
    synced.accent !== z.widget.accent ||
    synced.bg !== z.widget.bg ||
    synced.scale !== z.widget.scale
  ) {
    setSynced({
      id: z.id,
      accent: z.widget.accent,
      bg: z.widget.bg,
      scale: z.widget.scale,
    });
    setAccent(z.widget.accent);
    setBg(z.widget.bg);
    setScale(z.widget.scale);
  }

  const url = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/api/zaruba/${z.id}/widget`;
  }, [z.id]);
  // Предпросмотр = редактор (?edit=1): карточки можно таскать мышью,
  // раскладка сохраняется на сервере и подхватывается OBS-источниками.
  const previewUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/api/zaruba/${z.id}/widget?edit=1`;
  }, [z.id]);

  function save(next: { accent?: string; bg?: string; scale?: number }) {
    style.mutate({ zarubaId: z.id, ...next });
  }

  function copy(link: string, tag: string) {
    navigator.clipboard
      .writeText(link)
      .then(() => {
        setCopied(tag);
        setTimeout(() => setCopied(null), 1600);
      })
      .catch(() => {});
  }

  return (
    <Widget title="Виджет для OBS" ariaLabel="Настройка виджета" className="min-w-0">
      <div className="space-y-3 p-4">
        {/* Предпросмотр = редактор раскладки */}
        <div className="overflow-hidden rounded-md border border-border bg-black">
          <iframe
            src={previewUrl}
            title="Предпросмотр виджета зарубы"
            className="aspect-video w-full"
            sandbox="allow-scripts allow-same-origin"
          />
        </div>

        {/* Цвета */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="widget-accent">Акцентный цвет</Label>
            <div className="flex items-center gap-2">
              <input
                id="widget-accent"
                type="color"
                value={accent}
                onChange={(e) => {
                  setAccent(e.target.value);
                  save({ accent: e.target.value });
                }}
                className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent"
              />
              <div className="flex gap-1">
                {ACCENT_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Акцент ${c}`}
                    onClick={() => {
                      setAccent(c);
                      save({ accent: c });
                    }}
                    className={cn(
                      "h-7 w-7 rounded border transition-transform hover:scale-110",
                      accent === c ? "border-white" : "border-border",
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Фон карточек</Label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                aria-label="Цвет фона виджета"
                type="color"
                value={bg === "transparent" ? "#000000" : bg}
                onChange={(e) => {
                  setBg(e.target.value);
                  save({ bg: e.target.value });
                }}
                className="h-9 w-12 cursor-pointer rounded border border-border bg-transparent"
              />
              <div className="flex gap-1">
                {BG_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c === "transparent" ? "Прозрачный фон" : `Фон ${c}`}
                    onClick={() => {
                      setBg(c);
                      save({ bg: c });
                    }}
                    className={cn(
                      "h-7 w-7 rounded border transition-transform hover:scale-110",
                      bg === c ? "border-white" : "border-border",
                      c === "transparent" &&
                        "bg-[linear-gradient(45deg,#222_25%,transparent_25%,transparent_75%,#222_75%),linear-gradient(45deg,#222_25%,transparent_25%,transparent_75%,#222_75%)] bg-[length:8px_8px] bg-[position:0_0,4px_4px]",
                    )}
                    style={c === "transparent" ? undefined : { backgroundColor: c }}
                  />
                ))}
              </div>
              <span className="text-[11px] text-muted-foreground">
                тёмный фон читается поверх игры; прозрачный — для хромакея
              </span>
            </div>
          </div>
        </div>

        {/* Масштаб карточек */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="widget-scale">Масштаб карточек (база 1920×1080)</Label>
            <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
              ×{scale.toFixed(2)}
            </span>
          </div>
          <Slider
            id="widget-scale"
            aria-label="Масштаб карточек виджета"
            min={0.8}
            max={2.5}
            step={0.05}
            value={[scale]}
            onValueChange={([v]) => setScale(v)}
            onValueCommit={([v]) => save({ scale: v })}
            className="[&_[role=slider]]:h-4 [&_[role=slider]]:w-4"
          />
          <div className="flex flex-wrap gap-1">
            {SCALE_PRESETS.map((v) => (
              <button
                key={v}
                type="button"
                aria-label={`Масштаб ${v}`}
                onClick={() => {
                  setScale(v);
                  save({ scale: v });
                }}
                className={cn(
                  "rounded border px-2 py-0.5 text-[10px] font-semibold tabular-nums transition-colors",
                  Math.abs(scale - v) < 0.001
                    ? "border-white text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                ×{v}
              </button>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Ширину и высоту каждого блока меняй прямо в предпросмотре: тяни за
            уголок карточки — размер растёт вместе с текстом и остаётся чётким.
          </p>
        </div>

        {/* Ссылка */}
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-black/60 px-3 py-2">
            <Link2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-[12px] text-muted-foreground">{url}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => copy(url, "all")}
            className="h-9 shrink-0"
          >
            <Copy aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
            {copied === "all" ? "Скопировано" : "Всё вместе"}
          </Button>
        </div>

        {/* Отдельные виджеты как независимые источники OBS */}
        <div className="space-y-1.5">
          <Label>Отдельные карточки — отдельные источники</Label>
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "playerA", label: "Игрок 1" },
              { key: "playerB", label: "Игрок 2" },
              { key: "score", label: "Счёт" },
              { key: "guildA", label: "Гильдия 1" },
              { key: "guildB", label: "Гильдия 2" },
              { key: "rounds", label: "Раунды" },
              { key: "anim", label: "Анимация" },
            ].map((w) => (
              <Button
                key={w.key}
                variant="outline"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                onClick={() => copy(`${url}?only=${w.key}`, w.key)}
              >
                {copied === w.key ? "Скопировано" : w.label}
              </Button>
            ))}
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Виджет — набор отдельных карточек: гильдии, счёт, игроки, раунды и
          анимации победы. Перетаскивай карточки мышью прямо в предпросмотре —
          позиции и размеры сохраняются на сервере, и OBS подхватывает их за
          секунду (в самом OBS ничего двигать не нужно). В OBS виден только
          чистый оверлей — без панелей и уголков. Всё обновляется в реальном
          времени: ПОБЕДА! за комнату и финальная ПОБЕДА! с золотой карточкой
          победителя.
        </p>
      </div>
    </Widget>
  );
}
