"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
  Settings2,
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
  useWidgetConfig,
  useWidgetConfigPatch,
  useZarubaManage,
  useZarubaRoomAction,
  useZarubaRosterEdit,
  useZarubaStream,
} from "@/hooks/use-data";
import { BODY_TP_LIMIT, ROOM_WIN_SCORE, MIN_HS, TP_REASONS, ZARUBA_FORMATS } from "@/lib/zaruba-constants";
import { cn } from "@/lib/utils";
import type {
  WidgetAnimStyle,
  WidgetConfigState,
  WidgetIdleData,
  WidgetLayoutConfig,
  WidgetLayoutItem,
  WidgetPlayerFields,
  WidgetUserConfig,
  ZarubaManageState,
} from "@/lib/types";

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
  const { data, isLoading } = useZarubaManage(isStaff, me?.id ?? null);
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

      {/* Виджет для OBS — всегда под пультом: стабильная ссылка, настройка
          и idle-подписи доступны даже когда активной зарубы нет. */}
      <WidgetPanel key={me?.id ?? "signed-out"} userId={me?.id ?? null} />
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
          повторные игры без ограничения до первого поражения игрока.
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
            Ничья {z.format / 2}:{z.format / 2} — этап 2. Ограничений на повторные
            игры нет: каждый игрок играет до своего первого поражения.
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
          появится новая карточка с нулевой статистикой. На первом и следующих
          этапах один игрок — одна комната в этапе. Во втором этапе повторные
          игры разрешены до первого поражения.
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
  // Правило «минимум 2 хэдшота из 4»: сервер отклонил победный +1 — комната
  // осталась открытой, показываем предупреждение с быстрым путём к ТП.
  const [hsWarn, setHsWarn] = useState<{ side: "A" | "B"; message: string } | null>(null);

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
    setHsWarn(null);
  }

  if (!a || !b) return null;

  const custom = tpReason === "__custom__";
  const tpReasonText = custom ? customReason.trim() : tpReason;
  const tpReady = Boolean(tpPlayerId && tpReasonText);

  function round(side: "A" | "B", delta: 1 | -1, hs?: boolean) {
    action.mutate(
      { zarubaId: z.id, action: "round", side, delta, hs },
      {
        onError: (e) => {
          toastError(e, delta === 1 ? "Раунд не засчитан" : "Откат не сработал");
          // Отказ по правилу хэдшотов — красный бокс с быстрым ТП вместо молчания.
          if (delta === 1 && e instanceof Error && e.message.includes("хэдшот")) {
            setHsWarn({ side, message: e.message });
          }
        },
        onSuccess: () => setHsWarn(null),
      },
    );
  }

  /** Ручная правка счётчика хэдшотов (клампится сервером в [0, счёт стороны]). */
  function markHs(side: "A" | "B", delta: 1 | -1) {
    action.mutate(
      { zarubaId: z.id, action: "hs", side, delta },
      {
        onError: (e) => toastError(e, "Не удалось править хэдшоты"),
        onSuccess: () => setHsWarn(null),
      },
    );
  }

  /** Быстрый ТП из предупреждения: виновник выбран, причина уже вписана. */
  function applyTpForHs(side: "A" | "B") {
    const player = side === "A" ? a : b;
    if (!player) return;
    const hsCount = side === "A" ? z.roomHsA : z.roomHsB;
    setTpPlayerId(player.id);
    setTpReason("__custom__");
    setCustomReason(`Мало хэдшотов (${hsCount} из ${ROOM_WIN_SCORE})`);
    setHsWarn(null);
  }

  const hsWarnPlayer = hsWarn ? (hsWarn.side === "A" ? a.nickname : b.nickname) : null;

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
        <div className="grid grid-cols-2 items-start gap-x-2 gap-y-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center sm:gap-3 sm:p-4">
          <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-1.5 sm:gap-2">
            <PlayerAvatar
              nickname={a.nickname}
              size="sm"
              playerId={a.id}
              hasAvatar={a.hasAvatar}
              version={a.avatarVersion}
            />
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-bold uppercase sm:text-sm">{a.nickname}</div>
              <div className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
                {a.elo} ЭЛО · Серия {a.winStreak}
              </div>
            </div>
          </div>
          <div className="col-span-2 row-start-2 flex min-w-0 flex-col items-center sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <div className="flex items-center gap-2 font-display text-3xl font-bold tabular-nums">
              <span>{z.room.scoreA}</span>
              <span className="text-border-strong">:</span>
              <span>{z.room.scoreB}</span>
            </div>
            <span className="max-w-full whitespace-normal text-center text-[8px] font-bold uppercase leading-tight tracking-[0.12em] text-muted-foreground sm:whitespace-nowrap sm:text-[9px] sm:tracking-[0.2em]">
              до {ROOM_WIN_SCORE} · мин. {MIN_HS} HS · {BODY_TP_LIMIT} тела = ТП
            </span>
          </div>
          <div className="col-start-2 row-start-1 flex min-w-0 items-center justify-end gap-1.5 sm:col-start-3 sm:gap-2">
            <div className="min-w-0 text-right">
              <div className="truncate font-display text-xs font-bold uppercase sm:text-sm">{b.nickname}</div>
              <div className="truncate text-[9px] text-muted-foreground sm:text-[10px]">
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
        <div className="grid grid-cols-1 gap-3 px-4 pb-4 sm:grid-cols-2">
          {([["A", a.nickname], ["B", b.nickname]] as const).map(([side, nick]) => {
            const score = side === "A" ? z.room.scoreA : z.room.scoreB;
            const hs = side === "A" ? z.roomHsA : z.roomHsB;
            const body = Math.max(0, score - hs);
            return (
              <div key={side} className="min-w-0 space-y-1.5">
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] gap-1.5 sm:flex sm:items-center sm:gap-2">
                  <Button
                    onClick={() => round(side, 1, true)}
                    disabled={action.isPending}
                    className="h-11 min-w-0 px-1 font-display text-[10px] font-bold uppercase tracking-wide text-[#FFD700] border border-[#FFD700]/60 bg-[#FFD700]/15 hover:bg-[#FFD700]/25 sm:h-12 sm:flex-1 sm:px-3 sm:text-[13px] sm:tracking-wider"
                    title="Раунд в голову: +1 к счёту и +1 к хэдшотам"
                  >
                    <Plus aria-hidden="true" className="mr-0.5 h-3.5 w-3.5 shrink-0 sm:mr-1 sm:h-4 sm:w-4" />
                    +1 ГОЛОВА
                  </Button>
                  <Button
                    onClick={() => round(side, 1)}
                    disabled={action.isPending}
                    variant={side === "A" ? "default" : "outline"}
                    className="h-11 min-w-0 px-1 font-display text-[10px] font-bold uppercase tracking-wide sm:h-12 sm:flex-1 sm:px-3 sm:text-[13px] sm:tracking-wider"
                    title={`Раунд в тело: +1 к счёту. ${BODY_TP_LIMIT} тела — автоматическое ТП`}
                  >
                    <Plus aria-hidden="true" className="mr-0.5 h-3.5 w-3.5 shrink-0 sm:mr-1 sm:h-4 sm:w-4" />
                    +1 ТЕЛО
                  </Button>
                  <Button
                    onClick={() => round(side, -1)}
                    disabled={action.isPending || score <= 0}
                    variant="outline"
                    size="icon"
                    className="h-11 w-10 shrink-0 sm:h-12 sm:w-12"
                    aria-label={`Откатить раунд — ${nick}`}
                    title={`Откатить раунд — ${nick}`}
                  >
                    <Minus aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </div>
                {/* Живые счётчики стороны: хэдшоты и тела (счёт без хэдшотов).
                    Третье тело закрывает комнату ТП автоматически. */}
                <div className="grid grid-cols-[24px_minmax(0,1fr)_24px] items-center gap-2 rounded-md border border-border/70 bg-black/10 px-2 py-1">
                  <button
                    type="button"
                    onClick={() => markHs(side, -1)}
                    disabled={action.isPending || hs <= 0}
                    aria-label={`Убрать хэдшот — ${nick}`}
                    title={`Убрать хэдшот — ${nick}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Minus aria-hidden="true" className="h-3 w-3" />
                  </button>
                  <span
                    className={cn(
                      "min-w-0 whitespace-normal text-center text-[9px] font-bold uppercase leading-tight tracking-wide tabular-nums sm:text-[11px] sm:tracking-wider",
                      body >= BODY_TP_LIMIT - 1 ? "text-loss" : "text-[#FFD700]",
                    )}
                    title={`Тела = счёт − хэдшоты. ${BODY_TP_LIMIT} тела — автоматическое ТП`}
                  >
                    Хэдшоты: {hs} · Тело: {body}
                  </span>
                  <button
                    type="button"
                    onClick={() => markHs(side, 1)}
                    disabled={action.isPending || hs >= score}
                    aria-label={`Отметить хэдшот — ${nick}`}
                    title="Отметить хэдшот задним числом (не больше счёта раундов)"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border text-muted-foreground transition-colors hover:border-border-strong hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus aria-hidden="true" className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Правило «минимум 2 хэдшота из 4» отклонило победный +1: комната
            ещё открыта — правь счётчик или забирай победу через ТП. */}
        {hsWarn && (
          <div className="mx-4 mb-4 rounded-md border border-loss/50 bg-loss/10 p-3" role="alert">
            <div className="flex items-start gap-2">
              <TriangleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-loss" />
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-semibold leading-snug text-loss">
                  {hsWarnPlayer}: {hsWarn.message}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                  Отметь недостающие хэдшоты кнопкой «+1 ГОЛОВА» или ± у счётчика — либо дай ТП.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 shrink-0 border-loss/50 text-loss hover:bg-loss/10"
                onClick={() => applyTpForHs(hsWarn.side)}
              >
                Дать ТП
              </Button>
            </div>
          </div>
        )}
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
            результат помечается жёлтым с причиной в истории. Правила сработают
            и сами: {BODY_TP_LIMIT} тела у игрока или меньше {MIN_HS} хэдшотов
            из {ROOM_WIN_SCORE} — комната закрывается ТП автоматически с
            причиной, нажимать ничего не нужно.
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
        технические поражения. Во втором этапе повторы разрешены до поражения.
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
                {(aWin ? r.hsA : r.hsB) > 0 && (
                  <span
                    className="shrink-0 text-[10px] font-bold uppercase text-[#FFD700]"
                    title="Хэдшоты победителя комнаты"
                  >
                    HS {aWin ? r.hsA : r.hsB}
                  </span>
                )}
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

const WIDGET_LIST = [
  { key: "playerA", label: "Игрок 1" },
  { key: "playerB", label: "Игрок 2" },
  { key: "score", label: "Счёт" },
  { key: "guildA", label: "Гильдия 1" },
  { key: "guildB", label: "Гильдия 2" },
  { key: "rounds", label: "Раунды" },
  { key: "anim", label: "Анимации раунда и победы" },
] as const;

type WidgetCardKey = (typeof WIDGET_LIST)[number]["key"];

const WIDGET_ITEM_STYLES = [
  {
    id: "arena",
    label: "Арена",
    color: "#FFDD00",
    accent: "#FFDD00",
    bgOpacity: 0.94,
    borderRadius: 6,
    borderWidth: 1,
    glowIntensity: 0.6,
  },
  {
    id: "neon",
    label: "Неон",
    color: "#00E5CF",
    accent: "#00E5CF",
    bgOpacity: 0.92,
    borderRadius: 10,
    borderWidth: 1,
    glowIntensity: 0.75,
  },
  {
    id: "fire",
    label: "Пламя",
    color: "#FF5B39",
    accent: "#FF5B39",
    bgOpacity: 0.97,
    borderRadius: 4,
    borderWidth: 1.5,
    glowIntensity: 0.55,
  },
  {
    id: "glass",
    label: "Стекло",
    color: "#DCEEFF",
    accent: "#DCEEFF",
    bgOpacity: 0.64,
    borderRadius: 12,
    borderWidth: 1,
    glowIntensity: 0.35,
  },
  {
    id: "champion",
    label: "Чемпион",
    color: "#FFD45C",
    accent: "#FFD45C",
    bgOpacity: 0.96,
    borderRadius: 4,
    borderWidth: 1.5,
    glowIntensity: 0.7,
  },
  {
    id: "violet",
    label: "Астрал",
    color: "#B078FF",
    accent: "#B078FF",
    bgOpacity: 0.94,
    borderRadius: 9,
    borderWidth: 1,
    glowIntensity: 0.6,
  },
  {
    id: "blood",
    label: "Кровь",
    color: "#FF1744",
    accent: "#FF1744",
    bgOpacity: 0.97,
    borderRadius: 3,
    borderWidth: 2,
    glowIntensity: 0.8,
  },
  {
    id: "matrix",
    label: "Матрица",
    color: "#00FF41",
    accent: "#00FF41",
    bgOpacity: 0.96,
    borderRadius: 2,
    borderWidth: 1,
    glowIntensity: 0.9,
  },
  {
    id: "ice",
    label: "Лёд",
    color: "#7DD8FF",
    accent: "#7DD8FF",
    bgOpacity: 0.9,
    borderRadius: 14,
    borderWidth: 1,
    glowIntensity: 0.65,
  },
  {
    id: "gold",
    label: "Золото",
    color: "#FFB800",
    accent: "#FFB800",
    bgOpacity: 0.97,
    borderRadius: 5,
    borderWidth: 2,
    glowIntensity: 1.0,
  },
] as const;

/** Оценка натурального размера карточки (px, база 1920×1080 при зуме 1).
    Точный размер приходит из предпросмотра через postMessage. */
const WIDGET_EST: Record<WidgetCardKey, { w: number; h: number }> = {
  guildA: { w: 360, h: 92 },
  guildB: { w: 360, h: 92 },
  score: { w: 220, h: 140 },
  playerA: { w: 440, h: 118 },
  playerB: { w: 440, h: 118 },
  rounds: { w: 170, h: 112 },
  anim: { w: 1920, h: 1080 },
};

/** Дефолтная раскладка (должна совпадать с DEF в route.ts виджета). */
const WIDGET_DEF: Record<WidgetCardKey, WidgetLayoutItem> = {
  guildA: { x: 2.5, y: 4.6, ws: 1, on: true, w: 360, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  guildB: { x: 66.7, y: 4.6, ws: 1, on: true, w: 360, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  score: { x: 40.8, y: 4.6, ws: 1, on: true, w: 220, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  playerA: { x: 2.5, y: 17.4, ws: 1, on: true, w: 440, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  playerB: { x: 58.2, y: 17.4, ws: 1, on: true, w: 440, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  rounds: { x: 43.3, y: 18.3, ws: 1, on: true, w: 170, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
  anim: { x: 0, y: 0, ws: 1, on: true, w: 0, h: 0, zoom: 1, bgOpacity: 0.94, accent: "", skin: "arena", borderWidth: 1, borderRadius: 6, glowIntensity: 0.6, glowSpeed: 2.8, rgbSpeed: 7, anim: "default", animSpeed: 600 },
};

const ANIM_OPTIONS: Array<{ v: WidgetAnimStyle; label: string }> = [
  { v: "default", label: "По умолчанию" },
  { v: "none", label: "Нет" },
  { v: "pop", label: "Pop" },
  { v: "slide", label: "Slide" },
  { v: "fade", label: "Fade" },
  { v: "flash", label: "Flash" },
  { v: "bounce", label: "Пружина" },
  { v: "zoom", label: "Масштаб" },
  { v: "tilt", label: "Наклон" },
  { v: "glow", label: "Свечение" },
  { v: "rgb", label: "RGB-подсветка" },
];

const FIELD_OPTIONS: Array<{ f: keyof WidgetPlayerFields; label: string }> = [
  { f: "wr", label: "WR" },
  { f: "wins", label: "Победы" },
  { f: "losses", label: "Поражения" },
  { f: "matches", label: "Матчи FFCL" },
  { f: "hsPerMatch", label: "HS за матч" },
  { f: "elo", label: "ЭЛО" },
  { f: "spark", label: "График" },
  { f: "rank", label: "Топ" },
  { f: "level", label: "Уровень" },
  { f: "hs", label: "Хэдшоты" },
];

type WidgetPatch = {
  accent?: string;
  bg?: string;
  keys?: Record<string, Partial<WidgetLayoutItem>>;
  animGlobal?: boolean;
  animPopScore?: boolean;
};

const WIDGET_THEMES = [
  {
    id: "arena",
    label: "Арена",
    description: "Фирменный жёлтый",
    accent: "#FFDD00",
    bg: "#050609",
    style: { skin: "arena" as const, borderRadius: 4, borderWidth: 1, bgOpacity: 0.96, glowIntensity: 0.45, anim: "default" as const },
  },
  {
    id: "neon",
    label: "Неон",
    description: "Бирюза, сетка и пульс",
    accent: "#00E5CF",
    bg: "#061016",
    style: { skin: "neon" as const, borderRadius: 14, borderWidth: 1, bgOpacity: 0.9, glowIntensity: 1.15, anim: "glow" as const },
  },
  {
    id: "fire",
    label: "Пламя",
    description: "Жар, огненный край",
    accent: "#FF4B24",
    bg: "#140806",
    style: { skin: "fire" as const, borderRadius: 2, borderWidth: 2, bgOpacity: 0.97, glowIntensity: 0.7, anim: "flash" as const },
  },
  {
    id: "violet",
    label: "Астрал",
    description: "Фиолетовый контур",
    accent: "#B078FF",
    bg: "#0C0618",
    style: { skin: "violet" as const, borderRadius: 12, borderWidth: 1, bgOpacity: 0.92, glowIntensity: 0.9, anim: "glow" as const },
  },
  {
    id: "blood",
    label: "Кровь",
    description: "Агрессивный красный",
    accent: "#FF1744",
    bg: "#120208",
    style: { skin: "blood" as const, borderRadius: 3, borderWidth: 2, bgOpacity: 0.97, glowIntensity: 0.8, anim: "flash" as const },
  },
  {
    id: "matrix",
    label: "Матрица",
    description: "Зелёный код, дождь символов",
    accent: "#00FF41",
    bg: "#020D04",
    style: { skin: "matrix" as const, borderRadius: 2, borderWidth: 1, bgOpacity: 0.96, glowIntensity: 0.9, anim: "glow" as const },
  },
  {
    id: "ice",
    label: "Лёд",
    description: "Морозный иней и блик",
    accent: "#7DD8FF",
    bg: "#060E18",
    style: { skin: "ice" as const, borderRadius: 14, borderWidth: 1, bgOpacity: 0.9, glowIntensity: 0.65, anim: "glow" as const },
  },
  {
    id: "gold",
    label: "Золото",
    description: "Чемпионский блеск",
    accent: "#FFB800",
    bg: "#100A00",
    style: { skin: "gold" as const, borderRadius: 5, borderWidth: 2, bgOpacity: 0.97, glowIntensity: 1.0, anim: "glow" as const },
  },
  {
    id: "clean",
    label: "Минимал",
    description: "Спокойный и строгий",
    accent: "#E9EDF2",
    bg: "#101216",
    style: { skin: "glass" as const, borderRadius: 3, borderWidth: 1, bgOpacity: 0.98, glowIntensity: 0, anim: "fade" as const },
  },
] as const;

function defaultWidgetCfg(): WidgetLayoutConfig {
  return {
    keys: JSON.parse(JSON.stringify(WIDGET_DEF)) as WidgetLayoutConfig["keys"],
    animGlobal: true,
    animPopScore: true,
  };
}

/** Личный конфиг с сервера -> полная локальная конфигурация (что отсутствует — дефолт). */
function widgetCfgOfConfig(config: WidgetUserConfig): WidgetLayoutConfig {
  const base = defaultWidgetCfg();
  const keys = { ...base.keys };
  for (const [k, item] of Object.entries(config.keys)) {
    if (item && k in keys) {
      keys[k] = { ...keys[k], ...item };
    }
  }
  return {
    keys,
    animGlobal: config.animGlobal !== false,
    animPopScore: config.animPopScore !== false,
  };
}

/** Числовое поле с мгновенным локальным вводом и отложенным сохранением. */
function NumField({ label, value, min, max, step, onCommit }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onCommit: (v: number) => void;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => {
    setText(String(value));
  }, [value]);
  return (
    <div className="space-y-1">
      <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</Label>
      <Input
        type="number"
        className="h-8 text-[12px]"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, n)));
        }}
        onBlur={() => setText(String(value))}
      />
    </div>
  );
}

function WidgetPanel({ userId }: { userId: string | null }) {
  const { data } = useWidgetConfig(true, userId);
  const patch = useWidgetConfigPatch(userId);
  const toastError = useToastError();

  const config = data?.config;
  const token = data?.token ?? "";
  const zarubaId = data?.zarubaId ?? null;

  const [accent, setAccent] = useState("#FFDD00");
  const [bg, setBg] = useState("#000000");
  const [scale, setScale] = useState<number>(1.25);
  const [copied, setCopied] = useState<string | null>(null);
  const [advancedKey, setAdvancedKey] = useState<WidgetCardKey | null>(null);
  const [cfg, setCfg] = useState<WidgetLayoutConfig>(() => defaultWidgetCfg());
  const [openWidget, setOpenWidget] = useState<WidgetCardKey | null>("playerA");
  const [idle, setIdle] = useState<WidgetIdleData>({
    guildA: "",
    guildB: "",
    playerA: "",
    playerB: "",
  });
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [previewScale, setPreviewScale] = useState(0.35);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pendRef = useRef<WidgetPatch>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [hasPending, setHasPending] = useState(false);
  const [syncedSig, setSyncedSig] = useState<string | null>(null);

  // Re-sync local state with the personal server config (render-time reset):
  // dragging cards in the preview edits the layout, so the panel follows it.
  // Skipped while our own debounced PATCH is queued or in flight.
  const serverSig = config ? JSON.stringify(config) : "";
  if (config && syncedSig !== serverSig && !hasPending && !patch.isPending) {
    setSyncedSig(serverSig);
    setAccent(config.accent);
    setBg(config.bg);
    setScale(config.scale);
    setCfg(widgetCfgOfConfig(config));
    setIdle(config.idle);
  }

  /* Предпросмотр: внутренний канвас iframe ровно 1920x1080 — как источник OBS,
     визуально ужат transform:scale до ширины контейнера. */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setPreviewScale(el.clientWidth / 1920);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Точные размеры карточек из страницы виджета (postMessage из предпросмотра). */
  useEffect(() => {
    function onMsg(e: MessageEvent) {
      const d = e.data as
        | { source?: string; sizes?: Record<string, { w: number; h: number }> }
        | null;
      if (d && d.source === "zaruba-widget" && d.sizes) {
        setSizes(d.sizes);
      }
    }
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const url = useMemo(() => {
    if (!token || typeof window === "undefined") return "";
    return `${window.location.origin}/api/widget/${token}`;
  }, [token]);

  // Предпросмотр = редактор (?edit=1): карточки можно таскать мышью,
  // раскладка сохраняется в личный конфиг и подхватывается OBS-источниками.
  const previewUrl = useMemo(() => {
    if (!token || typeof window === "undefined") return "";
    return zarubaId
      ? `${window.location.origin}/api/zaruba/${zarubaId}/widget?edit=1`
      : `${window.location.origin}/api/widget/${token}?edit=1`;
  }, [token, zarubaId]);

  /** Отправляет накопленные изменения (debounce ~400 мс) на сервер. */
  function flushPatch() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const body = pendRef.current;
    pendRef.current = {};
    setHasPending(false);
    if (
      !body.keys &&
      body.accent === undefined &&
      body.bg === undefined &&
      body.animGlobal === undefined &&
      body.animPopScore === undefined
    ) {
      return;
    }
    patch.mutate(body, {
      onError: (err) => toastError(err, "Не удалось сохранить настройки виджета"),
    });
  }

  function queuePatch(p: WidgetPatch, immediate = false) {
    const merged: WidgetPatch = { ...pendRef.current };
    if (p.keys) {
      const keys = { ...(merged.keys ?? {}) };
      for (const [k, item] of Object.entries(p.keys)) {
        keys[k] = { ...keys[k], ...item };
      }
      merged.keys = keys;
    }
    if (p.accent !== undefined) merged.accent = p.accent;
    if (p.bg !== undefined) merged.bg = p.bg;
    if (p.animGlobal !== undefined) merged.animGlobal = p.animGlobal;
    if (p.animPopScore !== undefined) merged.animPopScore = p.animPopScore;
    pendRef.current = merged;
    setHasPending(true);
    if (immediate) {
      flushPatch();
      return;
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flushPatch, 400);
  }

  function setItem(key: WidgetCardKey, p: Partial<WidgetLayoutItem>, immediate = false) {
    const enableAnimations = p.anim === "glow" || p.anim === "rgb";
    setCfg((c) => ({
      ...c,
      ...(enableAnimations ? { animGlobal: true } : {}),
      keys: { ...c.keys, [key]: { ...c.keys[key], ...p } },
    }));
    queuePatch(
      {
        keys: { [key]: p },
        ...(enableAnimations ? { animGlobal: true } : {}),
      },
      immediate,
    );
  }

  function setGlobal(p: { animGlobal?: boolean; animPopScore?: boolean }) {
    setCfg((c) => ({ ...c, ...p }));
    queuePatch(p, true);
  }

  function applyTheme(theme: (typeof WIDGET_THEMES)[number]) {
    const styling: Partial<WidgetLayoutItem> = {
      ...theme.style,
      accent: "",
    };
    const keys: Record<string, Partial<WidgetLayoutItem>> = {};
    for (const { key } of WIDGET_LIST) keys[key] = styling;
    const enableAnimations =
      theme.style.anim === "glow" || theme.style.anim === "flash";
    setAccent(theme.accent);
    setBg(theme.bg);
    setCfg((current) => {
      const nextKeys = { ...current.keys };
      for (const { key } of WIDGET_LIST) {
        nextKeys[key] = { ...nextKeys[key], ...styling };
      }
      return {
        ...current,
        ...(enableAnimations ? { animGlobal: true } : {}),
        keys: nextKeys,
      };
    });
    queuePatch(
      {
        accent: theme.accent,
        bg: theme.bg,
        keys,
        ...(enableAnimations ? { animGlobal: true } : {}),
      },
      true,
    );
  }

  /** Копирует размер/зум/фон/акцент/анимацию этой карточки на все остальные. */
  function applyToAll(key: WidgetCardKey) {
    const src = cfg.keys[key];
    const styling: Partial<WidgetLayoutItem> = {
      w: src.w,
      h: src.h,
      zoom: src.zoom,
      bgOpacity: src.bgOpacity,
      accent: src.accent,
      skin: src.skin,
      borderWidth: src.borderWidth,
      borderRadius: src.borderRadius,
      glowIntensity: src.glowIntensity,
      glowSpeed: src.glowSpeed,
      rgbSpeed: src.rgbSpeed,
      anim: src.anim,
      animSpeed: src.animSpeed,
    };
    const keys: Record<string, Partial<WidgetLayoutItem>> = {};
    for (const { key: k } of WIDGET_LIST) {
      if (k !== key) keys[k] = { ...styling };
    }
    setCfg((c) => {
      const next = { ...c.keys };
      for (const k of Object.keys(keys)) {
        next[k] = { ...next[k], ...styling };
      }
      return {
        ...c,
        ...(src.anim === "glow" || src.anim === "rgb" ? { animGlobal: true } : {}),
        keys: next,
      };
    });
    queuePatch(
      {
        keys,
        ...(src.anim === "glow" || src.anim === "rgb" ? { animGlobal: true } : {}),
      },
      true,
    );
  }

  function resetItem(key: WidgetCardKey) {
    setItem(key, { ...WIDGET_DEF[key] }, true);
  }

  function resetAll() {
    pendRef.current = {};
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHasPending(false);
    setCfg(defaultWidgetCfg());
    patch.mutate(
      { reset: true },
      { onError: (err) => toastError(err, "Не удалось сбросить раскладку виджета") },
    );
  }

  function commitIdle(next: WidgetIdleData) {
    setIdle(next);
    patch.mutate(
      { idle: next },
      { onError: (err) => toastError(err, "Не удалось сохранить подписи") },
    );
  }

  function copy(text: string, tag: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(tag);
        setTimeout(() => setCopied(null), 1600);
      })
      .catch(() => {});
  }

  /** Размер источника OBS для карточки: точный (из предпросмотра) или расчётный. */
  function obsSize(key: WidgetCardKey): string {
    const m = sizes[key];
    if (m && m.w > 0 && m.h > 0) return `${m.w}x${m.h}`;
    if (key === "anim") return "1920x1080";
    const it = cfg.keys[key];
    const zoom = Math.min(6, Math.max(0.3, (it.zoom ?? 1) * (scale || 1)));
    const est = WIDGET_EST[key];
    const w = (it.w ?? 0) > 0 ? Math.round((it.w ?? 0) * zoom) : Math.round(est.w * zoom);
    const h = (it.h ?? 0) > 0 ? Math.round((it.h ?? 0) * zoom) : Math.round(est.h * zoom);
    return `${w}x${h}`;
  }

  const livePreview = Boolean(zarubaId);

  return (
    <Widget
      title="Виджет для OBS — стабильная ссылка"
      ariaLabel="Настройка виджета"
      className="min-w-0"
    >
      <div className="space-y-4 p-4">
        {/* Стабильная ссылка — главная фишка */}
        <div className="rounded-md border border-[#FFDD00]/40 bg-[#FFDD00]/5 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <Link2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#FFDD00]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFDD00]">
              Одна ссылка на все зарубы
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            Добавь её в OBS один раз и забудь: ссылка не меняется от зарубы к зарубе.
            Заруба идёт — виджет показывает её счёт и игроков; зарубы нет — висят
            подписи ниже («Имя гильдии», «Игрок»). Настройки меняешь на сайте —
            OBS подхватывает за секунду, ссылку трогать не нужно.
          </p>
          {!url ? (
            <p className="mt-2 text-[11px] text-muted-foreground">Загружаем ссылку…</p>
          ) : (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-black/60 px-3 py-2">
                <span className="truncate text-[12px] text-foreground">{url}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copy(url, "stable")}
                className="h-9 shrink-0"
              >
                <Copy aria-hidden="true" className="mr-1.5 h-3.5 w-3.5" />
                {copied === "stable" ? "Скопировано" : "Копировать"}
              </Button>
            </div>
          )}
        </div>

        {/* Idle-подписи: что висит, когда зарубы нет */}
        <div className="space-y-1.5">
          <Label>Подписи без активной зарубы (idle-режим)</Label>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["guildA", "Гильдия 1"],
                ["guildB", "Гильдия 2"],
                ["playerA", "Игрок 1"],
                ["playerB", "Игрок 2"],
              ] as const
            ).map(([field, label]) => (
              <div key={field} className="flex items-center gap-2">
                <span className="w-20 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
                <Input
                  value={idle[field]}
                  onChange={(e) => setIdle((d) => ({ ...d, [field]: e.target.value }))}
                  onBlur={() => commitIdle(idle)}
                  onKeyDown={(e) => e.key === "Enter" && commitIdle(idle)}
                  placeholder={`Название — ${label.toLowerCase()}`}
                  maxLength={32}
                  className="h-8 min-w-0 flex-1 text-[12px]"
                  aria-label={`Idle-подпись: ${label}`}
                />
              </div>
            ))}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Как только ты откроешь зарубу, карточки сами переключатся на её счёт,
            а после финала вернутся к этим подписям.
          </p>
        </div>

        {/* Предпросмотр = редактор раскладки */}
        <div className="space-y-1.5">
          <Label>
            Предпросмотр — редактор раскладки (канвас 1920×1080,{" "}
            {livePreview ? "активная заруба" : "idle-режим"})
          </Label>
          <div
            ref={wrapRef}
            className="relative w-full overflow-hidden rounded-md border border-border bg-black"
            style={{ aspectRatio: "16 / 9" }}
          >
            {token ? (
              <iframe
                src={previewUrl}
                title="Предпросмотр виджета"
                width={1920}
                height={1080}
                sandbox="allow-scripts allow-same-origin"
                className="absolute left-0 top-0 origin-top-left border-0"
                style={{ width: 1920, height: 1080, transform: `scale(${previewScale})` }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-[12px] text-muted-foreground">
                Загружаем предпросмотр…
              </div>
            )}
          </div>
        </div>

        {/* Подсказка про чёткость в OBS */}
        <p className="rounded-md border border-border bg-black/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Чёткость в OBS: задайте размер источника «браузер» ровно{" "}
          <span className="font-semibold text-foreground">WxH</span> пикселей — кнопка «WxH» у
          каждой карточки копирует размер (для всех карточек вместе — 1920×1080). Тогда отрисовка
          идёт 1:1, без растяжения и мыла. Зум карточек сделан через CSS zoom — текст остаётся
          чётким при любом увеличении.
        </p>

        <div className="space-y-2 rounded-md border border-border bg-black/40 p-3">
          <div>
            <Label>Готовые стили виджета</Label>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              Выбери оформление — цвета, форма карточек и свечение применятся сразу.
              Позиции, размеры и видимость статистики останутся твоими.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {WIDGET_THEMES.map((theme) => {
              const selected = accent === theme.accent && bg === theme.bg;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => applyTheme(theme)}
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors hover:bg-accent/50",
                    selected ? "border-foreground/70 bg-accent/40" : "border-border",
                  )}
                >
                  <span
                    className={`widget-skin-preview widget-skin-preview--${theme.style.skin} widget-theme-swatch`}
                    aria-hidden="true"
                  >
                    <span className="widget-skin-preview__label">FFCL</span>
                    <span className="widget-skin-preview__score">
                      <b>4</b><i>:</i><b>2</b>
                    </span>
                    <span className="widget-skin-preview__meter" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold">{theme.label}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      {theme.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="rounded-md border border-sky-400/20 bg-sky-400/5 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          В Free Fire нет открытого игрового API для автоматической статистики. Здесь показаны
          данные FFCL по сыгранным и записанным зарубам: победы, поражения, ЭЛО и отмеченные
          хэдшоты. Это не официальный профиль Free Fire; новые матчи нужно фиксировать в пульте.
        </p>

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
                  patch.mutate(
                    { accent: e.target.value },
                    { onError: (err) => toastError(err, "Не удалось сохранить акцент") },
                  );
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
                      patch.mutate(
                        { accent: c },
                        { onError: (err) => toastError(err, "Не удалось сохранить акцент") },
                      );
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
                  patch.mutate(
                    { bg: e.target.value },
                    { onError: (err) => toastError(err, "Не удалось сохранить фон") },
                  );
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
                      patch.mutate(
                        { bg: c },
                        { onError: (err) => toastError(err, "Не удалось сохранить фон") },
                      );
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

        {/* Общий масштаб */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="widget-scale">Общий масштаб (множитель зума карточек)</Label>
            <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
              ×{scale.toFixed(2)}
            </span>
          </div>
          <Slider
            id="widget-scale"
            aria-label="Общий масштаб виджета"
            min={0.8}
            max={2.5}
            step={0.05}
            value={[scale]}
            onValueChange={([v]) => setScale(v)}
            onValueCommit={([v]) =>
              patch.mutate(
                { scale: v },
                { onError: (err) => toastError(err, "Не удалось сохранить масштаб") },
              )
            }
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
                  patch.mutate(
                    { scale: v },
                    { onError: (err) => toastError(err, "Не удалось сохранить масштаб") },
                  );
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
            Общий масштаб умножается на зум каждой карточки. Размер, прозрачность, акцент и
            анимации каждой карточки настраиваются ниже по отдельности; тянуть мышью и менять
            размер уголком можно прямо в предпросмотре.
          </p>
        </div>

        {/* Глобальные анимации + сброс раскладки */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border bg-black/40 px-3 py-2">
          <label className="flex cursor-pointer items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[#FFDD00]"
              checked={cfg.animGlobal}
              onChange={(e) => setGlobal({ animGlobal: e.target.checked })}
            />
            Анимации раунда и победы
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 accent-[#FFDD00]"
              checked={cfg.animPopScore}
              onChange={(e) => setGlobal({ animPopScore: e.target.checked })}
            />
            Pop цифр счёта
          </label>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-7 px-2.5 text-[11px]"
            onClick={resetAll}
          >
            <RotateCcw aria-hidden="true" className="mr-1.5 h-3 w-3" />
            Сбросить раскладку
          </Button>
        </div>

        {/* Карточки по отдельности */}
        <div className="space-y-1.5">
          <Label>Индивидуальное оформление элементов</Label>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Открой карточку, чтобы задать только ей свой фон, цвет, форму, анимацию и набор
            показателей. Для победного экрана доступны отдельные варианты анимации.
          </p>
          {WIDGET_LIST.map(({ key, label }) => {
            const it = cfg.keys[key];
            const isPlayer = key === "playerA" || key === "playerB";
            const sizeTag = `${key}:size`;
            return (
              <details
                key={key}
                open={openWidget === key}
                onToggle={(event) => {
                  const isOpen = event.currentTarget.open;
                  setOpenWidget((current) =>
                    isOpen ? key : current === key ? null : current,
                  );
                }}
                className="rounded-md border border-border bg-black/40"
              >
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-3 py-2">
                  <span className="flex-1 text-[12px] font-semibold uppercase tracking-wide">
                    {label}
                  </span>
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    OBS: {obsSize(key)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Копировать ссылку: ${label}`}
                    onClick={(e) => {
                      e.preventDefault();
                      copy(`${url}?only=${key}`, key);
                    }}
                    className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Link2 aria-hidden="true" className="h-3 w-3" />
                    {copied === key ? "Ок" : "Ссылка"}
                  </button>
                  <button
                    type="button"
                    aria-label={`Копировать размер источника OBS: ${label}`}
                    onClick={(e) => {
                      e.preventDefault();
                      copy(obsSize(key), sizeTag);
                    }}
                    className="flex items-center gap-1 rounded border border-border px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Copy aria-hidden="true" className="h-3 w-3" />
                    {copied === sizeTag ? "Ок" : "WxH"}
                  </button>
                </summary>

                <div className="space-y-3 border-t border-border px-3 py-3">
                  {key !== "anim" ? (
                    <div className="space-y-2">
                      <div>
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Визуальный стиль этой карточки
                        </Label>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          У каждого варианта своя форма, фактура и поведение подсветки — только у выбранного элемента.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {WIDGET_ITEM_STYLES.map((style) => (
                          <button
                            key={style.id}
                            type="button"
                            aria-pressed={it.skin === style.id}
                            onClick={() =>
                              setItem(
                                key,
                                {
                                  skin: style.id,
                                  accent: style.accent,
                                  bgOpacity: style.bgOpacity,
                                  borderRadius: style.borderRadius,
                                  borderWidth: style.borderWidth,
                                  glowIntensity: style.glowIntensity,
                                },
                                true,
                              )
                            }
                            className={cn(
                              "group flex flex-col gap-1.5 rounded-md border p-1.5 text-left transition-colors",
                              it.skin === style.id
                                ? "border-foreground/70 bg-accent"
                                : "border-border hover:border-foreground/40",
                            )}
                          >
                            <span
                              className={`widget-skin-preview widget-skin-preview--${style.id}`}
                              aria-hidden="true"
                            >
                              <span className="widget-skin-preview__label">FFCL · LIVE</span>
                              <span className="widget-skin-preview__score">
                                <b>4</b><i>:</i><b>2</b>
                              </span>
                              <span className="widget-skin-preview__meter" />
                            </span>
                            <span className="flex items-center gap-1.5 px-0.5 text-[10px] font-semibold">
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: style.color }}
                              />
                              {style.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Экран победы занимает всю сцену, поэтому карточечная рамка к нему не применяется.
                    </p>
                  )}

                  {key !== "anim" ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <NumField
                        label="X, %"
                        value={it.x}
                        min={0}
                        max={100}
                        step={0.5}
                        onCommit={(v) => setItem(key, { x: Math.round(v * 100) / 100 })}
                      />
                      <NumField
                        label="Y, %"
                        value={it.y}
                        min={0}
                        max={100}
                        step={0.5}
                        onCommit={(v) => setItem(key, { y: Math.round(v * 100) / 100 })}
                      />
                      <NumField
                        label="Ширина, px"
                        value={it.w ?? 0}
                        min={0}
                        max={2000}
                        step={10}
                        onCommit={(v) => setItem(key, { w: Math.round(v) })}
                      />
                      <NumField
                        label="Высота, px"
                        value={it.h ?? 0}
                        min={0}
                        max={2000}
                        step={10}
                        onCommit={(v) => setItem(key, { h: Math.round(v) })}
                      />
                    </div>
                  ) : null}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Зум
                        </Label>
                        <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">
                          ×{(it.zoom ?? 1).toFixed(2)}
                        </span>
                      </div>
                      <Slider
                        aria-label={`Зум: ${label}`}
                        min={0.4}
                        max={3}
                        step={0.05}
                        value={[it.zoom ?? 1]}
                        onValueChange={([v]) => setItem(key, { zoom: Math.round(v * 100) / 100 })}
                        onValueCommit={([v]) =>
                          setItem(key, { zoom: Math.round(v * 100) / 100 }, true)
                        }
                        className="[&_[role=slider]]:h-3.5 [&_[role=slider]]:w-3.5"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          Фон, прозрачность
                        </Label>
                        <span className="text-[10px] font-semibold tabular-nums text-muted-foreground">
                          {Math.round((it.bgOpacity ?? 0.94) * 100)}%
                        </span>
                      </div>
                      <Slider
                        aria-label={`Прозрачность фона: ${label}`}
                        min={0}
                        max={1}
                        step={0.05}
                        value={[it.bgOpacity ?? 0.94]}
                        onValueChange={([v]) =>
                          setItem(key, { bgOpacity: Math.round(v * 100) / 100 })
                        }
                        onValueCommit={([v]) =>
                          setItem(key, { bgOpacity: Math.round(v * 100) / 100 }, true)
                        }
                        className="[&_[role=slider]]:h-3.5 [&_[role=slider]]:w-3.5"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        id={`${key}-accent`}
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#FFDD00]"
                        checked={!!it.accent}
                        onChange={(e) =>
                          setItem(key, { accent: e.target.checked ? it.accent || accent : "" }, true)
                        }
                      />
                      <Label htmlFor={`${key}-accent`} className="text-[11px]">
                        Свой акцент
                      </Label>
                      <input
                        aria-label={`Цвет акцента: ${label}`}
                        type="color"
                        value={it.accent || accent}
                        disabled={!it.accent}
                        onChange={(e) => setItem(key, { accent: e.target.value })}
                        className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent disabled:opacity-40"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Анимация
                      </Label>
                      <Select
                        value={it.anim ?? "default"}
                        onValueChange={(v) => setItem(key, { anim: v as WidgetAnimStyle }, true)}
                      >
                        <SelectTrigger
                          className="h-8 w-[150px] text-[12px]"
                          aria-label={`Анимация: ${label}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ANIM_OPTIONS.map((o) => (
                            <SelectItem key={o.v} value={o.v}>
                              {o.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <NumField
                      label="Скорость, мс"
                      value={it.animSpeed ?? 600}
                      min={150}
                      max={3000}
                      step={50}
                      onCommit={(v) => setItem(key, { animSpeed: Math.round(v) })}
                    />

                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px]">
                      <input
                        type="checkbox"
                        className="h-3.5 w-3.5 accent-[#FFDD00]"
                        checked={it.on}
                        onChange={(e) => setItem(key, { on: e.target.checked }, true)}
                      />
                      Показывать
                    </label>
                  </div>

                  {isPlayer ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        Поля
                      </Label>
                      {FIELD_OPTIONS.map(({ f, label: fLabel }) => {
                        const checked = it.fields ? it.fields[f] !== false : true;
                        return (
                          <label key={f} className="flex cursor-pointer items-center gap-1 text-[11px]">
                            <input
                              type="checkbox"
                              className="h-3 w-3 accent-[#FFDD00]"
                              checked={checked}
                              onChange={(e) => {
                                const fields: WidgetPlayerFields = {
                                  ...it.fields,
                                  [f]: e.target.checked,
                                };
                                setItem(key, { fields }, true);
                              }}
                            />
                            {fLabel}
                          </label>
                        );
                      })}
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => setAdvancedKey(key)}
                    >
                      <Settings2 className="mr-1.5 h-3 w-3" aria-hidden="true" />
                      Свечение и рамка
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => applyToAll(key)}
                    >
                      Применить ко всем
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-[11px]"
                      onClick={() => resetItem(key)}
                    >
                      <RotateCcw aria-hidden="true" className="mr-1.5 h-3 w-3" />
                      Сброс
                    </Button>
                  </div>
                </div>
              </details>
            );
          })}
          <Dialog open={advancedKey !== null} onOpenChange={(open) => !open && setAdvancedKey(null)}>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display uppercase">
                  Настройка свечения и рамки
                </DialogTitle>
                <DialogDescription>
                  {advancedKey ? `Оформление карточки «${WIDGET_LIST.find((item) => item.key === advancedKey)?.label}»` : ""}
                </DialogDescription>
              </DialogHeader>
              {advancedKey && cfg.keys[advancedKey] && (() => {
                const item = cfg.keys[advancedKey];
                const label = WIDGET_LIST.find((entry) => entry.key === advancedKey)?.label ?? advancedKey;
                return (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label>Эффект подсветки</Label>
                      <Select
                        value={item.anim ?? "default"}
                        onValueChange={(value) => setItem(advancedKey, { anim: value as WidgetAnimStyle }, true)}
                      >
                        <SelectTrigger aria-label={`Эффект подсветки: ${label}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ANIM_OPTIONS.filter((option) => ["default", "none", "glow", "rgb"].includes(option.v)).map((option) => (
                            <SelectItem key={option.v} value={option.v}>{option.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {([
                        { label: "Толщина рамки, px", value: item.borderWidth ?? 1, min: 0, max: 8, step: 0.5, field: "borderWidth" },
                        { label: "Скругление, px", value: item.borderRadius ?? 6, min: 0, max: 32, step: 1, field: "borderRadius" },
                        { label: "Сила свечения", value: item.glowIntensity ?? 0.6, min: 0, max: 2, step: 0.05, field: "glowIntensity" },
                        { label: "Скорость свечения, сек", value: item.glowSpeed ?? 2.8, min: 0.5, max: 12, step: 0.1, field: "glowSpeed" },
                        { label: "Скорость RGB, сек", value: item.rgbSpeed ?? 7, min: 1, max: 20, step: 0.5, field: "rgbSpeed" },
                      ] as const).map((setting) => (
                        <div key={setting.field} className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <Label className="text-[11px]">{setting.label}</Label>
                            <span className="text-[11px] tabular-nums text-muted-foreground">
                              {setting.value.toFixed(setting.step < 0.1 ? 2 : setting.step < 1 ? 1 : 0)}
                            </span>
                          </div>
                          <Slider
                            aria-label={`${setting.label}: ${label}`}
                            min={setting.min}
                            max={setting.max}
                            step={setting.step}
                            value={[setting.value]}
                            onValueChange={([value]) => setItem(advancedKey, { [setting.field]: value })}
                            onValueCommit={([value]) => setItem(advancedKey, { [setting.field]: value }, true)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </DialogContent>
          </Dialog>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Виджет — набор отдельных карточек: гильдии, счёт, игроки, раунды и анимации победы.
          Каждая карточка настраивается отдельно: позиция, размер в пикселях, зум, прозрачность
          фона, свой акцент, тип и скорость анимации, видимые поля игрока; кнопка «Применить ко
          всем» копирует оформление карточки на остальные. Раскладка хранится в твоём личном
          профиле — она одна для всех заруб и не слетает при создании новой. Анимации можно
          выключить целиком — на случай слабого ПК. Всё обновляется в реальном времени: ПОБЕДА!
          за комнату и финальная ПОБЕДА! с золотой карточкой победителя (сама гаснет через
          несколько секунд).
        </p>
      </div>
    </Widget>
  );
}
