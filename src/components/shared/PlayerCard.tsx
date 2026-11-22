"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Camera, Loader2, LogOut, RefreshCw, Settings, Swords, Target, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AnimatedNumber } from "@/components/shared/AnimatedNumber";
import { LevelChip } from "@/components/shared/LevelChip";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { PlatformChip } from "@/components/shared/PlatformChip";
import { ProfileBanner } from "@/components/shared/ProfileBanner";
import { RankBadge } from "@/components/shared/RankBadge";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { StatTile } from "@/components/shared/StatTile";
import { StreamerAccountPanel } from "@/components/shared/StreamerAccountPanel";
import { useInvalidateAll, useLogout, useSetAvatar, useToastError } from "@/hooks/use-data";
import { fileToAvatarDataUrl } from "@/lib/avatar-client";
import { getLevelProgress } from "@/lib/elo";
import type { PublicUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

/**
 * Player card. Rendered on the dashboard and profile section
 * (editable — the owner can change their avatar).
 */
export function PlayerCard({ user, editable = false }: { user: PublicUser; editable?: boolean }) {
  const logout = useLogout();
  const onErr = useToastError();
  const refresh = useInvalidateAll();
  const setSection = useUiStore((s) => s.setSection);
  const setAvatar = useSetAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setPicking(true);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      await setAvatar.mutateAsync({ image: dataUrl });
      toast.success("Аватарка обновлена");
    } catch (e) {
      onErr(e, "Не удалось загрузить аватарку");
    } finally {
      setPicking(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    try {
      await setAvatar.mutateAsync({ remove: true });
      toast.success("Аватарка удалена — вернулась стандартная");
    } catch (e) {
      onErr(e, "Не удалось удалить аватарку");
    }
  };

  if (user.role === "ADMIN") {
    return (
      <motion.article
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="overflow-hidden rounded-md border-x border-b border-border bg-card"
      >
        <div className={cn("relative", !user.bannerUrl && "flex items-center p-4 md:p-5")}>
          {user.bannerUrl && <ProfileBanner src={user.bannerUrl} asBackground />}
          <div
            className={cn(
              "z-30 flex min-w-0 items-center gap-4",
              user.bannerUrl
                ? "absolute inset-x-4 bottom-9 items-end md:inset-x-5 md:bottom-10"
                : "relative w-full",
            )}
          >
            <div className={cn("relative shrink-0", user.bannerUrl && "rounded-full border-4 border-card bg-card")}>
              <PlayerAvatar
                nickname={user.nickname}
                size="xl"
                playerId={user.id}
                hasAvatar={user.hasAvatar}
                version={user.avatarVersion}
              />
              {editable && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={picking || setAvatar.isPending}
                    aria-label="Сменить аватарку"
                    title="Сменить аватарку"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-popover text-foreground transition-colors hover:border-border-strong hover:bg-accent"
                  >
                    {picking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {user.hasAvatar && (
                    <button
                      type="button"
                      onClick={handleRemove}
                      disabled={picking || setAvatar.isPending}
                      aria-label="Удалить аватарку"
                      title="Удалить аватарку"
                      className="absolute -left-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground transition-colors hover:border-loss/50 hover:text-loss"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-xl font-bold uppercase leading-tight md:text-2xl">
                {user.nickname}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <RoleBadge role={user.role} />
              </div>
            </div>
            {editable && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSection("profileSettings")}
                aria-label="Настройки профиля"
                title="Настройки профиля"
                className="h-8 w-8 shrink-0 p-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 px-4 py-4 md:px-5">
          <Button
            variant="outline"
            size="sm"
            onClick={refresh}
            className="h-8 border-border bg-transparent text-[11px] uppercase tracking-wider"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Обновить
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-[11px] uppercase tracking-wider text-loss hover:bg-loss/10 hover:text-loss"
            onClick={() => {
              logout.mutate(undefined, {
                onSuccess: () => {
                  toast.success("Ты вышел из аккаунта");
                  setSection("home");
                },
                onError: (e) => onErr(e),
              });
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Выйти
          </Button>
        </div>
      </motion.article>
    );
  }

  const lp = getLevelProgress(user.elo);

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="overflow-hidden rounded-md border-x border-b border-border bg-card"
    >
      <div
        className={cn("relative", !user.bannerUrl && "flex items-center p-4 md:p-5")}
      >
        {user.bannerUrl && (
          <ProfileBanner src={user.bannerUrl} asBackground />
        )}
        {/* Header */}
        <div
          className={cn(
            "z-30 flex min-w-0 items-center gap-4",
            user.bannerUrl
              ? "absolute inset-x-4 bottom-9 items-end md:inset-x-5 md:bottom-10"
              : "relative w-full",
          )}
        >
            <div
              className={cn(
                "relative shrink-0",
                user.bannerUrl && "rounded-full border-4 border-card bg-card",
              )}
            >
              <PlayerAvatar
                nickname={user.nickname}
                size="xl"
                playerId={user.id}
                hasAvatar={user.hasAvatar}
                version={user.avatarVersion}
              />
              {editable && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={picking || setAvatar.isPending}
                    aria-label="Сменить аватарку"
                    title="Сменить аватарку"
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-popover text-foreground transition-colors hover:border-border-strong hover:bg-accent"
                  >
                    {picking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                  {user.hasAvatar && (
                    <button
                      type="button"
                      onClick={handleRemove}
                      disabled={picking || setAvatar.isPending}
                      aria-label="Удалить аватарку"
                      title="Удалить аватарку"
                      className="absolute -left-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground transition-colors hover:border-loss/50 hover:text-loss"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/*"
                    className="hidden"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-xl font-bold uppercase leading-tight md:text-2xl">
                {user.nickname}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <RoleBadge role={user.role} />
                <PlatformChip platform={user.platform} editable={editable} />
                {user.guild ? (
                  <button
                    type="button"
                    onClick={() => setSection("guilds")}
                    className="inline-flex items-center gap-1 rounded border border-brand/40 bg-brand/10 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand transition-colors hover:bg-brand/20"
                  >
                    <Swords className="h-3 w-3" />
                    {user.guild.name}
                  </button>
                ) : (
                  <span className="inline-flex items-center rounded border border-border bg-accent px-1.5 py-0.5 text-[11px] text-muted-foreground">
                    Без гильдии
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LevelChip size="xl" withProgress elo={user.elo} level={user.level} />
              {editable && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSection("profileSettings")}
                  aria-label="Настройки профиля"
                  title="Настройки профиля"
                  className="h-8 w-8 p-0 text-muted-foreground hover:bg-transparent hover:text-foreground"
                >
                  <Settings className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
            </div>
        </div>
      </div>

      <div className="px-4 pb-4 md:px-5 md:pb-5">
        {/* Level + ELO */}
        <div className="mt-4 flex items-center justify-between gap-4 rounded-md border border-border bg-accent/50 px-4 py-3">
          <div>
            <div className="section-title text-[10px]">Уровень {user.level}</div>
            <div className="mt-1 flex items-baseline gap-2">
              <AnimatedNumber
                value={user.elo}
                className="font-display text-3xl font-bold leading-none text-brand tabular-nums"
              />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                ЭЛО
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {lp.next !== null
                ? `До уровня ${lp.level + 1}: ${lp.next - user.elo} ЭЛО`
                : "Максимальный уровень достигнут"}
            </p>
          </div>

          {user.rank !== null ? (
            <div className="flex items-center gap-3">
              <RankBadge rank={user.rank} size="lg">
                #<AnimatedNumber value={user.rank} />
              </RankBadge>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.05em] text-muted-foreground">
                  Место в топе
                </div>
                <div className="text-[11px] text-muted-foreground">
                  Рейтинг ЭЛО · топ-100 платформы
                </div>
              </div>
            </div>
          ) : (
            <div className="hidden items-center gap-3 rounded-md border border-dashed border-border px-3.5 py-2.5 sm:flex">
              <Target className="h-5 w-5 shrink-0 text-white" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.05em] text-muted-foreground">
                  Топ-100
                </div>
                <div className="text-sm font-semibold text-muted-foreground">
                  "Вне топ-100"
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <StatTile label="Победы" value={user.wins} accent="green" />
          <StatTile label="Поражения" value={user.losses} accent="red" />
          <StatTile label="Винрейт" value={user.winrate === null ? "—" : `${user.winrate}%`} />
          <StatTile label="Винстрик" value={user.winStreak} accent="gold" />
          <StatTile label="Хэдшоты" value={user.headshots} accent="gold" />
        </div>

        {user.role === "STREAMER" && (
          <StreamerAccountPanel userId={user.id} />
        )}

        {/* Footer */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refresh} className="h-8 border-border bg-transparent text-[11px] uppercase tracking-wider">
              <RefreshCw className="h-3.5 w-3.5" />
              Обновить
            </Button>
            {editable && user.hasAvatar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemove}
                disabled={picking || setAvatar.isPending}
                className="h-8 text-[11px] uppercase tracking-wider text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Убрать аву
              </Button>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-[11px] uppercase tracking-wider text-loss hover:bg-loss/10 hover:text-loss"
            onClick={() => {
              logout.mutate(undefined, {
                onSuccess: () => {
                  toast.success("Ты вышел из аккаунта");
                  setSection("home");
                },
                onError: (e) => onErr(e),
              });
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            Выйти
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
