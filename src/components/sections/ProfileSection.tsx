"use client";

import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/EmptyState";
import { PlayerCard } from "@/components/shared/PlayerCard";
import { PlayerProfileView } from "@/components/shared/PlayerProfileView";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useMe } from "@/hooks/use-data";
import { useUiStore } from "@/store/ui-store";

export function ProfileSection() {
  const { data: user, isLoading } = useMe();
  const openAuth = useUiStore((s) => s.openAuth);
  const playerViewId = useUiStore((s) => s.playerViewId);
  const closePlayerView = useUiStore((s) => s.closePlayerView);

  // Viewing another player's public card
  if (playerViewId) {
    return (
      <PlayerProfileView id={playerViewId} onBack={closePlayerView} />
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-5">
        <SectionHeader title="Моя карточка" badge="Профиль" />
        <div className="h-72 max-w-2xl animate-pulse rounded-md border border-border bg-card" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-5">
        <SectionHeader title="Моя карточка" badge="Профиль" />
        <EmptyState
          icon={UserPlus}
          title="Карточка игрока недоступна"
          description="Войди в аккаунт или создай карточку — это займёт 10 секунд: только ник и пароль."
          className="max-w-2xl"
          action={
            <div className="flex gap-2">
              <Button onClick={() => openAuth("register")} className="bg-brand hover:bg-brand-strong">
                Создать карточку
              </Button>
              <Button variant="outline" onClick={() => openAuth("login")}>
                Войти
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader title="Моя карточка" badge="Профиль" />
      <div className="max-w-2xl">
        <PlayerCard user={user} editable />
      </div>
    </div>
  );
}
