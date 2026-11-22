"use client";

import { useRef, useState } from "react";
import {
  Check,
  Crown,
  Image as ImageIcon,
  LayoutPanelTop,
  Loader2,
  Lock,
  ScanFace,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useMe, useSetBanner, useSetStreamerEffect, useStreamerEffect, useToastError } from "@/hooks/use-data";
import { fileToAvatarDataUrl } from "@/lib/avatar-client";
import { STREAMER_EFFECTS, streamerEffectByKey } from "@/lib/streamer-effects";
import { cn } from "@/lib/utils";

/**
 * Настройка профиля: эффекты карточки стримера и баннер профиля работают
 * по-настоящему (для STREAMER/ADMIN); остальные разделы — витрина грядущего
 * магазина профиля («Скоро будет доступно»).
 */

const PRESET_BANNERS = [
  { src: "/banners/banner-01.png", label: "Стримеры FFCL — баннер №1" },
];

function LockedNote({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-md border border-border bg-black/40 px-3 py-2 text-[11px] text-muted-foreground"
    >
      <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#FFDD00]" />
      {text}
    </div>
  );
}

/* ---------------- Эффекты карточки стримера ---------------- */

function EffectsBlock() {
  const { data: me } = useMe();
  const isStreamer = me?.role === "STREAMER";
  const { data: current } = useStreamerEffect(isStreamer);
  const setEffect = useSetStreamerEffect();
  const toastError = useToastError();
  const activeKey = current?.effect ?? null;

  function choose(key: string | null) {
    setEffect.mutate(
      { effect: key },
      {
        onSuccess: () =>
          toast.success(key === null ? "Эффект снят" : "Эффект обновлён — уже в ленте стримеров"),
        onError: (e) => toastError(e, "Не удалось сохранить эффект"),
      },
    );
  }

  return (
    <article className="rounded-md border border-border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-accent">
          <Sparkles aria-hidden="true" className="h-4.5 w-4.5 text-white" />
        </span>
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wide">
            Эффекты карточки
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Твои блоки в разделе «Стримеры»: свечение по контуру + иконка в углу.
          </p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1 rounded border border-[#FFDD00]/50 bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFDD00]">
          {isStreamer ? "Доступно" : "Стримерам"}
        </span>
      </div>

      {!isStreamer ? (
        <div className="mt-3 space-y-2">
          <LockedNote text="Эффекты выбирают стримеры платформы. Остальным — после запуска магазина профиля." />
          <div className="grid grid-cols-3 gap-2 opacity-50 sm:grid-cols-6" aria-hidden="true">
            {STREAMER_EFFECTS.map((e) => (
              <div key={e.key} className="flex h-16 items-center justify-center rounded-md border border-border bg-black/40">
                <e.icon className="h-5 w-5" style={{ color: e.color }} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {/* Без эффекта */}
            <button
              type="button"
              onClick={() => choose(null)}
              disabled={setEffect.isPending}
              aria-pressed={activeKey === null}
              className={cn(
                "group flex flex-col items-center justify-center gap-1.5 rounded-md border p-3 text-center transition-colors",
                activeKey === null
                  ? "border-[#FFDD00] bg-[#FFDD00]/10"
                  : "border-border hover:border-border-strong",
              )}
            >
              <X aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
              <span className="text-[11px] font-semibold uppercase tracking-wide">
                Без эффекта
              </span>
              {activeKey === null && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#FFDD00]">
                  <Check aria-hidden="true" className="h-3 w-3" />
                  Выбрано
                </span>
              )}
            </button>

            {STREAMER_EFFECTS.map((e) => {
              const selected = activeKey === e.key;
              return (
                <button
                  key={e.key}
                  type="button"
                  onClick={() => choose(e.key)}
                  disabled={setEffect.isPending}
                  aria-pressed={selected}
                  title={e.description}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-md border p-3 transition-colors",
                    selected
                      ? "border-[#FFDD00] bg-[#FFDD00]/10"
                      : "border-border hover:border-border-strong",
                  )}
                >
                  {/* Мини-превью карточки с живым эффектом */}
                  <span className="relative block h-12 w-full overflow-hidden rounded-md border border-border bg-black/60">
                    <span
                      aria-hidden="true"
                      className={cn("fx-card absolute inset-0", `fx-card--${e.key}`)}
                    />
                    <e.icon
                      aria-hidden="true"
                      className="relative z-[1] h-5 w-5"
                      style={{ color: e.color }}
                    />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-wide">
                    {e.label}
                  </span>
                  {selected && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#FFDD00]">
                      <Check aria-hidden="true" className="h-3 w-3" />
                      Выбрано
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Эффект виден всем: в разделе «Стримеры» карточка светится выбранным
            стилем, а в эфире свечение усиливается.
          </p>
        </div>
      )}
    </article>
  );
}

/* ---------------- Баннер профиля ---------------- */

function BannerBlock() {
  const { data: me } = useMe();
  const canUse = me?.role === "STREAMER" || me?.role === "ADMIN";
  const setBanner = useSetBanner();
  const toastError = useToastError();
  const fileRef = useRef<HTMLInputElement>(null);
  const [applying, setApplying] = useState<string | null>(null);

  const current = me?.bannerUrl ?? null;

  /** Ставит картинку как баннер (data URL уже готов). */
  function applyImage(dataUrl: string, tag: string) {
    setApplying(tag);
    setBanner.mutate(
      { image: dataUrl },
      {
        onSuccess: () => toast.success("Баннер установлен — фон карточки обновлён"),
        onError: (e) => toastError(e, "Не удалось установить баннер"),
        onSettled: () => setApplying(null),
      },
    );
  }

  /** Пресет из библиотеки: скачиваем файл и превращаем в data URL. */
  function applyPreset(src: string, tag: string) {
    setApplying(tag);
    fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error("Баннер недоступен");
        return r.blob();
      })
      .then(
        (blob) =>
          new Promise<string>((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result));
            fr.onerror = () => reject(new Error("Не удалось прочитать файл"));
            fr.readAsDataURL(blob);
          }),
      )
      .then((dataUrl) => applyImage(dataUrl, tag))
      .catch((e) => {
        toastError(e, "Не удалось установить баннер");
        setApplying(null);
      });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setApplying("upload");
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      applyImage(dataUrl, "upload");
    } catch (e) {
      toastError(e, "Не удалось обработать картинку");
      setApplying(null);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <article className="rounded-md border border-border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-accent">
          <ImageIcon aria-hidden="true" className="h-4.5 w-4.5 text-white" />
        </span>
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wide">
            Баннер профиля
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Фон сверху твоей карточки — на «Моей карточке» и в чужих просмотрах профиля.
          </p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1 rounded border border-[#FFDD00]/50 bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFDD00]">
          {canUse ? "Доступно" : "Скоро"}
        </span>
      </div>

      {!canUse ? (
        <div className="mt-3 space-y-2">
          <LockedNote text="Первый баннер уже доступен стримерам и админам. Для игроков откроется вместе с магазином профиля." />
          <div className="h-24 overflow-hidden rounded-md border border-border opacity-50" aria-hidden="true">
            <img src={PRESET_BANNERS[0].src} alt="" className="h-full w-full object-cover" />
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {/* Превью текущего баннера */}
          <div className="relative h-24 overflow-hidden rounded-md border border-border bg-black/60 sm:h-28">
            {current ? (
              <>
                <img src={current} alt="Текущий баннер профиля" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/70" />
                <span className="absolute bottom-1.5 left-2 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  Текущий баннер
                </span>
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-muted-foreground">
                Баннер не установлен — карточка со стандартным фоном
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Библиотека баннеров
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESET_BANNERS.map((b, i) => (
                <button
                  key={b.src}
                  type="button"
                  disabled={setBanner.isPending || applying !== null}
                  onClick={() => applyPreset(b.src, `preset-${i}`)}
                  className="group relative h-16 w-40 overflow-hidden rounded-md border border-border transition-colors hover:border-[#FFDD00]"
                  title={`Поставить: ${b.label}`}
                >
                  <img src={b.src} alt={b.label} className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] font-bold uppercase tracking-wider text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {applying === `preset-${i}` ? (
                      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                    ) : (
                      "Поставить"
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/*"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-[11px] uppercase tracking-wider"
              disabled={setBanner.isPending || applying !== null}
              onClick={() => fileRef.current?.click()}
            >
              <Upload aria-hidden="true" className="h-3.5 w-3.5" />
              Загрузить свою
            </Button>
            {current && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-[11px] uppercase tracking-wider text-muted-foreground hover:text-loss"
                disabled={setBanner.isPending || applying !== null}
                onClick={() =>
                  setBanner.mutate(
                    { remove: true },
                    {
                      onSuccess: () => toast.success("Баннер снят — стандартный фон"),
                      onError: (e) => toastError(e, "Не удалось убрать баннер"),
                    },
                  )
                }
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
                Убрать
              </Button>
            )}
            {setBanner.isPending && (
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                Сохраняем…
              </span>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Картинка обрежется в ленту сверху карточки (как в OBS-баннере канала).
            До ~3 МБ, PNG/JPG/WebP.
          </p>
        </div>
      )}
    </article>
  );
}

/* ---------------- Витрина грядущего магазина ---------------- */

const LOCKED_GROUPS = [
  {
    icon: LayoutPanelTop,
    title: "Шапки",
    description: "Оформление шапки профиля: эмблема FFCL, узоры и градиенты.",
    swatches: ["#0A0A0A", "#14181D", "#1C1206", "#0F1C12", "#1A0F14"],
  },
  {
    icon: ScanFace,
    title: "Рамка аватара",
    description: "Обводка вокруг аватарки: бронза, серебро, золото, огонь.",
    swatches: ["#FF8A1E", "#F4F6F9", "#FFD400", "#FF2735", "#00E5CF"],
  },
];

export function ProfileSettingsSection() {
  return (
    <div className="space-y-3">
      <SectionHeader
        title="Настройка профиля"
        badge="Новое"
        subtitle="Эффекты карточки стримера и баннер профиля работают уже сейчас. Шапки и рамки аватара появятся вместе с магазином профиля."
      />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start">
        <EffectsBlock />
        <BannerBlock />

        {LOCKED_GROUPS.map((group) => {
          const Icon = group.icon;
          return (
            <article
              key={group.title}
              className="relative rounded-md border border-border bg-card p-4"
            >
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded border border-[#FFDD00]/50 bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFDD00]">
                <Lock aria-hidden="true" className="h-3 w-3" />
                Скоро
              </span>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-accent">
                  <Icon aria-hidden="true" className="h-4.5 w-4.5 text-white" />
                </span>
                <h3 className="font-display text-sm font-bold uppercase tracking-wide">
                  {group.title}
                </h3>
              </div>
              <p className="mt-2 text-[12px] leading-snug text-muted-foreground">
                {group.description}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2" aria-hidden="true">
                {group.swatches.map((c) => (
                  <span
                    key={c}
                    className="relative h-9 w-9 rounded-md border-2 border-transparent opacity-60"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Button variant="outline" size="sm" disabled className="h-8 text-[11px] uppercase tracking-wider">
                  <Lock aria-hidden="true" className="h-3.5 w-3.5" />
                  Выбрать
                </Button>
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Crown aria-hidden="true" className="h-3.5 w-3.5" />
                  Все варианты будут бесплатны для топ-100
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
