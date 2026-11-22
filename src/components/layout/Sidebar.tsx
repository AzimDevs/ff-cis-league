"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  Palette,
  ShieldCheck,
  ShoppingBag,
  Swords,
  Trophy,
  Users,
  X,
  Youtube,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LevelChip } from "@/components/shared/LevelChip";
import { Logo } from "@/components/shared/Logo";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { RankBadge } from "@/components/shared/RankBadge";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { useLogout, useMe } from "@/hooks/use-data";
import { SIDEBAR_MAIN_ITEMS, SECTION_LABELS, type SectionId } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";

const NAV_ICONS: Record<SectionId, LucideIcon> = {
  home: LayoutDashboard,
  news: Newspaper,
  matches: Swords,
  zarubaAdmin: Gamepad2,
  leaderboard: Trophy,
  guilds: Users,
  streamers: Youtube,
  shop: ShoppingBag,
  profileSettings: Palette,
  profile: LayoutDashboard,
  contacts: Mail,
};

function NavList({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const section = useUiStore((s) => s.section);
  const { data: user } = useMe();

  const items: SectionId[] = [...SIDEBAR_MAIN_ITEMS, "contacts"];
  // Zaruba control room is for streamers and admins only.
  if (user?.role === "ADMIN" || user?.role === "STREAMER") {
    items.splice(2, 0, "zarubaAdmin");
  }

  return (
    <nav aria-label="Основная навигация" className="flex flex-col gap-0.5 px-3 py-3">
      {items.map((item) => {
        const Icon = NAV_ICONS[item];
        const active = section === item;
        return (
          <button
            key={item}
            onClick={() => onNavigate(item)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex h-10 items-center gap-3 rounded-md px-3 text-[13px] font-semibold uppercase tracking-wide transition-colors",
              active
                ? "bg-brand/10 text-brand"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            {active && (
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand"
              />
            )}
            <Icon
              aria-hidden="true"
              className={cn("h-4 w-4 shrink-0", active ? "text-brand" : "text-white")}
            />
            {SECTION_LABELS[item]}
          </button>
        );
      })}

      {user?.role === "ADMIN" && <AdminButton />}
    </nav>
  );
}

function AdminButton() {
  const openAdmin = useUiStore((s) => s.openAdmin);
  return (
    <button
      onClick={openAdmin}
      className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-[13px] font-semibold uppercase tracking-wide text-[#FFDD00] transition-colors hover:bg-accent"
    >
      <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-[#FFDD00]" />
      Админ-панель
    </button>
  );
}

function ProfileWidget({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  const openAuth = useUiStore((s) => s.openAuth);
  const { data: user } = useMe();
  const logout = useLogout();

  if (!user) {
    return (
      <div className="space-y-2 px-3 pb-3">
        <Button
          onClick={() => openAuth("register")}
          className="h-9 w-full text-[12px] font-bold uppercase tracking-wider"
        >
          Создать карточку
        </Button>
        <Button
          variant="outline"
          onClick={() => openAuth("login")}
          className="h-9 w-full text-[12px] font-bold uppercase tracking-wider"
        >
          Вход
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-3 mb-3 rounded-md border border-border bg-accent/60 p-3">
      <button
        onClick={() => onNavigate("profile")}
        className="flex w-full items-center gap-3 rounded text-left transition-opacity hover:opacity-80"
        aria-label={`Моя карточка: ${user.nickname}`}
      >
        <PlayerAvatar
          nickname={user.nickname}
          size="sm"
          playerId={user.id}
          hasAvatar={user.hasAvatar}
          version={user.avatarVersion}
        />
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-sm font-bold uppercase leading-tight">
            {user.nickname}
          </div>
          {user.role === "ADMIN" ? (
            <div className="mt-1">
              <RoleBadge role={user.role} />
            </div>
          ) : (
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="tabular-nums">{user.elo} ЭЛО</span>
              {user.rank !== null && <RankBadge rank={user.rank} size="sm" />}
            </div>
          )}
        </div>
        {user.role !== "ADMIN" && <LevelChip level={user.level} size="sm" />}
      </button>
      <button
        onClick={() => logout.mutate()}
        className="mt-2 flex h-8 w-full items-center justify-center gap-2 rounded border border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:border-loss/50 hover:text-loss"
      >
        <LogOut className="h-3.5 w-3.5" />
        Выйти
      </button>
    </div>
  );
}

function SidebarContent({ onNavigate }: { onNavigate: (s: SectionId) => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center border-b border-border px-4">
        <button
          onClick={() => onNavigate("home")}
          className="transition-opacity hover:opacity-85"
          aria-label="FF CIS LEAGUE — на дашборд"
        >
          <Logo />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <NavList onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 border-t border-border">
        <ProfileWidget onNavigate={onNavigate} />
      </div>
    </div>
  );
}

export function Sidebar() {
  const setSection = useUiStore((s) => s.setSection);
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);

  const go = (s: SectionId) => {
    setSection(s);
    setSidebarOpen(false);
  };

  return (
    <>
      {/* Desktop: fixed rail */}
      <aside
        aria-label="Боковая панель"
        className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-border bg-card lg:flex lg:flex-col"
      >
        <SidebarContent onNavigate={go} />
      </aside>

      {/* Mobile: drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              key="sidebar-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 bg-black/70 lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              key="sidebar-drawer"
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-border bg-card lg:hidden"
              aria-label="Мобильная навигация"
            >
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute right-2 top-3 flex h-8 w-8 items-center justify-center rounded-md text-white transition-colors hover:bg-accent hover:text-white"
                aria-label="Закрыть меню"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={go} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
