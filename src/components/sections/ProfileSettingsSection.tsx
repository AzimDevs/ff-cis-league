"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  Check,
  Crown,
  Image as ImageIcon,
  LayoutPanelTop,
  Loader2,
  Link2,
  Lock,
  ScanFace,
  Sparkles,
  Upload,
  X,
  Youtube,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { SectionHeader } from "@/components/shared/SectionHeader";
import {
  useMe,
  useSetBanner,
  useSetCountry,
  useSetStreamerEffect,
  useStreamerEffect,
  useStreamerProfile,
  useToastError,
  useUpdateStreamerProfile,
} from "@/hooks/use-data";
import { fileToBannerDataUrl } from "@/lib/avatar-client";
import { ProfileBanner } from "@/components/shared/ProfileBanner";
import { CountryFlag } from "@/components/shared/CountryFlag";
import {
  STREAMER_EFFECTS,
  streamerEffectByKey,
  type StreamerEffectDef,
} from "@/lib/streamer-effects";
import { PROFILE_BANNERS } from "@/lib/profile-banners";
import { COUNTRIES } from "@/lib/countries";
import { VerifiedBadge } from "@/components/shared/VerifiedBadge";
import { cn } from "@/lib/utils";

function EffectPreview({ effect }: { effect: StreamerEffectDef | null }) {
  const EffectIcon = effect?.icon;

  return (
    <span
      className={cn(
        "streamer-effect-preview",
        `streamer-card--${effect?.key ?? "arena"}`,
      )}
      aria-hidden="true"
    >
      <span className="streamer-effect-preview__cover">
        <span className="streamer-effect-preview__status">LIVE</span>
        {EffectIcon ? (
          <EffectIcon className="streamer-effect-preview__mark" />
        ) : (
          <Sparkles className="streamer-effect-preview__mark" />
        )}
      </span>
      <span className="streamer-effect-preview__identity">
        <span className="streamer-effect-preview__avatar" />
        <span className="streamer-effect-preview__lines">
          <i />
          <i />
        </span>
      </span>
    </span>
  );
}

/**
 * Настройка профиля: эффекты карточки стримера и баннер профиля работают
 * по-настоящему (для STREAMER/ADMIN); остальные разделы — витрина грядущего
 * магазина профиля («Скоро будет доступно»).
 */

function LockedNote({ text }: { text: string }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-md border border-border bg-black/40 px-3 py-2 text-[11px] text-muted-foreground"
    >
      <Lock aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-status-warn" />
      {text}
    </div>
  );
}

/* ---------------- Эффекты карточки стримера ---------------- */

function EffectsBlock() {
  const { data: me } = useMe();
  const canSetEffect = me?.role === "STREAMER" || me?.role === "ADMIN";
  const { data: current, isLoading: effectLoading } = useStreamerEffect(
    canSetEffect,
    me?.id ?? null,
  );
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
            Стиль карточки стримера
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Выбери оформление: оно заметно меняет рамку, обложку и акцент карточки.
          </p>
        </div>
        <span className="ml-auto inline-flex items-center gap-1 rounded border border-status-warn/50 bg-surface-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-status-warn">
          {canSetEffect ? "Доступно" : "Стримерам"}
        </span>
      </div>

      {!canSetEffect ? (
        <div className="mt-3 space-y-2">
          <LockedNote text="Эффекты выбирают стримеры платформы. Остальным — после запуска магазина профиля." />
          <div className="grid grid-cols-2 gap-2 opacity-50 sm:grid-cols-3" aria-hidden="true">
            {STREAMER_EFFECTS.map((e) => (
              <div key={e.key} className="flex h-16 items-center justify-center rounded-md border border-border bg-black/40">
                <e.icon className="h-5 w-5" style={{ color: e.color }} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {!effectLoading && !current?.linked && (
            <LockedNote text="Сначала привяжи YouTube-канал к аккаунту в админ-панели — тогда эффект появится на его карточке." />
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            <button
              type="button"
              onClick={() => choose(null)}
              disabled={setEffect.isPending || !current?.linked}
              aria-pressed={activeKey === null}
              className={cn(
                "group flex flex-col gap-2 rounded-md border p-2 text-left transition-colors",
                activeKey === null
                  ? "border-foreground/70 bg-accent"
                  : "border-border hover:border-border-strong",
              )}
            >
              <EffectPreview effect={null} />
              <span className="flex w-full items-center justify-between gap-1 text-[11px] font-semibold uppercase tracking-wide">
                Арена
                {activeKey === null && <Check aria-hidden="true" className="h-3 w-3" />}
              </span>
            </button>

            {STREAMER_EFFECTS.map((e) => {
              const selected = activeKey === e.key;
              return (
                <button
                  key={e.key}
                  type="button"
                  onClick={() => choose(e.key)}
                  disabled={setEffect.isPending || !current?.linked}
                  aria-pressed={selected}
                  title={e.description}
                  className={cn(
                    "group flex flex-col gap-2 rounded-md border p-2 text-left transition-colors",
                    selected
                      ? "border-foreground/70 bg-accent"
                      : "border-border hover:border-border-strong",
                  )}
                >
                  <EffectPreview effect={e} />
                  <span className="flex w-full items-center justify-between gap-1 text-[11px] font-semibold uppercase tracking-wide">
                    {e.label}
                    {selected && <Check aria-hidden="true" className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Варианты отличаются цветом рамки и маркера карточки. Стиль
            применяется в разделе «Стримеры».
          </p>
        </div>
      )}
    </article>
  );
}

function StreamerLinksBlock() {
  const { data: me } = useMe();
  const canEdit = me?.role === "STREAMER" || me?.role === "ADMIN";
  const { data, isLoading } = useStreamerProfile(canEdit, me?.id ?? null);
  const update = useUpdateStreamerProfile(me?.id ?? null);
  const toastError = useToastError();
  const profile = data?.profile ?? null;

  if (!canEdit) return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const contactType = form.get("contactType");
    if (
      contactType !== "none" &&
      contactType !== "telegram" &&
      contactType !== "whatsapp"
    ) {
      return;
    }

    update.mutate(
      {
        youtubeUrl: String(form.get("youtubeUrl") ?? ""),
        contactType,
        contactValue: String(form.get("contactValue") ?? ""),
      },
      {
        onSuccess: () => toast.success("Ссылки и способ связи сохранены"),
        onError: (error) => toastError(error, "Не удалось сохранить данные стримера"),
      },
    );
  }

  return (
    <article className="rounded-md border border-border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-youtube/30 bg-surface-1">
          <Link2 aria-hidden="true" className="h-4 w-4 text-youtube" />
        </span>
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wide">
            Ссылки и связь стримера
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Обновляй сам — обращаться к администратору не нужно.
          </p>
        </div>
      </div>

      {isLoading ? (
        <p className="mt-3 text-xs text-muted-foreground">Загружаем настройки канала…</p>
      ) : !profile ? (
        <p className="mt-3 rounded-md border border-border bg-black/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Канал ещё не привязан к аккаунту. Попроси администратора выполнить первичную привязку —
          после этого ссылку и контакты можно будет менять самостоятельно.
        </p>
      ) : (
        <form
          key={JSON.stringify(profile)}
          onSubmit={submit}
          className="mt-3 space-y-3"
        >
          <label className="block space-y-1.5">
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <Youtube aria-hidden="true" className="h-3.5 w-3.5 text-youtube" />
              Ссылка на YouTube-канал
            </span>
            <Input
              name="youtubeUrl"
              defaultValue={profile.youtubeUrl}
              placeholder="youtube.com/@nickname"
              maxLength={200}
              required
              className="h-9 text-xs"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Способ связи
              </span>
              <select
                name="contactType"
                defaultValue={profile.contactType ?? "none"}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="none">Не указывать</option>
                <option value="telegram">Telegram</option>
                <option value="whatsapp">WhatsApp</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Контакт
              </span>
              <Input
                name="contactValue"
                defaultValue={profile.contactValue ?? ""}
                placeholder="Telegram username или номер WhatsApp"
                maxLength={40}
                className="h-9 text-xs"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-muted-foreground">
              YouTube обновится автоматически; контакт появится на карточке стримера.
            </p>
            <Button
              type="submit"
              size="sm"
              disabled={update.isPending}
              className="h-8"
            >
              {update.isPending ? (
                <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              Сохранить
            </Button>
          </div>
        </form>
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
    setBanner.mutate(
      { image: src },
      {
        onSuccess: () => toast.success("Баннер установлен — фон карточки обновлён"),
        onError: (e) => toastError(e, "Не удалось установить баннер"),
        onSettled: () => setApplying(null),
      },
    );
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setApplying("upload");
    try {
      const dataUrl = await fileToBannerDataUrl(file);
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
        <span className="ml-auto inline-flex items-center gap-1 rounded border border-status-warn/50 bg-surface-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-status-warn">
          {canUse ? "Доступно" : "Скоро"}
        </span>
      </div>

      {!canUse ? (
        <div className="mt-3 space-y-2">
          <LockedNote text="Первый баннер уже доступен стримерам и админам. Для игроков откроется вместе с магазином профиля." />
          <div className="overflow-hidden rounded-md border border-border opacity-50">
            <ProfileBanner
              src={PROFILE_BANNERS[0].src}
              className="aspect-[5/2] w-full"
            />
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {/* Превью текущего баннера */}
          <div className="relative overflow-hidden rounded-md border border-border bg-black/60">
            {current ? (
              <>
                <ProfileBanner src={current} className="aspect-[5/2] w-full" />
                <span className="absolute bottom-1.5 left-2 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  Текущий баннер
                </span>
              </>
            ) : (
              <div className="flex h-36 items-center justify-center text-[11px] text-muted-foreground sm:h-44">
                Баннер не установлен — карточка со стандартным фоном
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Библиотека баннеров
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PROFILE_BANNERS.map((b, i) => (
                <button
                  key={b.src}
                  type="button"
                  disabled={setBanner.isPending || applying !== null}
                  onClick={() => applyPreset(b.src, `preset-${i}`)}
                  aria-pressed={current === b.src}
                  className={cn(
                    "group relative overflow-hidden rounded-md border text-left transition-colors hover:border-brand",
                    current === b.src ? "border-brand" : "border-border",
                  )}
                  title={`Поставить: ${b.label}`}
                >
                  <img
                    src={b.src}
                    alt=""
                    loading="lazy"
                    className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="flex min-h-8 items-center justify-between gap-1 bg-card px-2 text-[10px] font-semibold">
                    <span className="truncate">{b.label}</span>
                    {applying === `preset-${i}` ? (
                      <Loader2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin" />
                    ) : current === b.src ? (
                      <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-brand" />
                    ) : null}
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
            Широкое изображение сохранит пропорции; анимированные баннеры тоже поддерживаются.
            До 12 МБ, PNG/JPG/WebP/GIF.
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
    description: "Оформление шапки профиля: эмблема FFCL, узоры и плоские цветовые акценты.",
    swatches: [
      "var(--bg-canvas)",
      "var(--bg-surface-1)",
      "var(--bg-surface-2)",
      "var(--bg-surface-3)",
      "var(--accent-primary)",
    ],
  },
  {
    icon: ScanFace,
    title: "Рамка аватара",
    description: "Обводка вокруг аватарки: оранжевый, стальной, золотой и красный акценты.",
    swatches: [
      "var(--accent-primary)",
      "var(--text-secondary)",
      "var(--status-warn)",
      "var(--status-danger)",
      "var(--border-strong)",
    ],
  },
];

/* ---------------- Страна и верификация ---------------- */

function CountryBlock() {
  const { data: me } = useMe();
  const setCountry = useSetCountry();
  const toastError = useToastError();
  const mePlayer = me && me.role !== "ADMIN" ? me : null;

  if (!mePlayer) return null;
  const country = mePlayer.country ?? null;

  return (
    <article className="rounded-md border border-border bg-card p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-accent">
          <MapPin aria-hidden="true" className="h-4.5 w-4.5 text-white" />
        </span>
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wide">
            Страна
          </h3>
          <p className="text-[11px] text-muted-foreground">
            Флаг показывается в топ-100 и на карточке игрока.
          </p>
        </div>
        {mePlayer.verified && (
          <span className="ml-auto inline-flex items-center gap-1.5 rounded border border-brand/50 bg-surface-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-brand">
            <VerifiedBadge size="sm" />
            Оригинал
          </span>
        )}
      </div>
      <div className="mt-3 max-w-xs space-y-1.5">
        <Select
          value={country ?? "none"}
          onValueChange={(v) =>
            setCountry.mutate(v === "none" ? null : v, {
              onSuccess: () => toast.success("Страна обновлена"),
              onError: (e) => toastError(e, "Не удалось сохранить страну"),
            })
          }
        >
          <SelectTrigger aria-label="Твоя страна" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Не указана</SelectItem>
            {COUNTRIES.map((item) => (
              <SelectItem key={item.code} value={item.code}>
                <span className="flex items-center gap-2">
                  <CountryFlag code={item.code} />
                  <span>{item.name}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {country && (
          <p className="text-[11px] text-muted-foreground">
            Сейчас: <CountryFlag code={country} withName />
          </p>
        )}
        {!mePlayer.verified && (
          <p className="text-[11px] leading-snug text-muted-foreground">
            Значок «оригинал» выдаёт администрация — он показывает, что за ником
            играешь именно ты, а не подражатель.
          </p>
        )}
      </div>
    </article>
  );
}

export function ProfileSettingsSection() {
  return (
    <div className="space-y-3">
      <SectionHeader
        title="Настройка профиля"
        badge="Новое"
      />

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2 xl:items-start">
        <EffectsBlock />
        <StreamerLinksBlock />
        <BannerBlock />
        <CountryBlock />

        {LOCKED_GROUPS.map((group) => {
          const Icon = group.icon;
          return (
            <article
              key={group.title}
              className="relative rounded-md border border-border bg-card p-4"
            >
              <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded border border-status-warn/50 bg-surface-1 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-status-warn">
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
