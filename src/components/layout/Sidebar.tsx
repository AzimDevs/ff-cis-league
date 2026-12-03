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
import { GlobalSearch } from "@/components/shared/GlobalSearch";
import { LogoMark } from "@/components/shared/Logo";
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

function NavList({
  onNavigate,
  mobile = false,
}: {
  onNavigate: (s: SectionId) => void;
  mobile?: boolean;
}) {
  const section = useUiStore((s) => s.section);
  const { data: user } = useMe();

  const items: SectionId[] = [...SIDEBAR_MAIN_ITEMS, "contacts"];
  const mobilePrimaryItems: SectionId[] = ["home", "leaderboard", "news", "streamers"];
  const visibleItems = mobile
    ? items.filter((item) => !mobilePrimaryItems.includes(item))
    : items;
  // Zaruba control room is for streamers and admins only.
  if (user?.role === "ADMIN" || user?.role === "STREAMER") {
    visibleItems.splice(2, 0, "zarubaAdmin");
  }

  return (
    <nav aria-label="Основная навигация" className="site-sidebar__nav flex flex-col gap-1 px-3 py-4">
      <span className="sidebar-nav__label">РАЗДЕЛЫ ПЛАТФОРМЫ</span>
      {visibleItems.map((item) => {
        const Icon = NAV_ICONS[item];
        const active = section === item;
        return (
          <button
            key={item}
            onClick={() => onNavigate(item)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "site-nav-link group relative flex h-10 items-center gap-3 rounded-md px-3 text-[13px] font-semibold tracking-[0.01em] transition-colors",
              active
                ? "site-nav-link--active"
                : "text-muted-foreground"
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn("h-[18px] w-[18px] shrink-0", active ? "text-foreground" : "text-muted-foreground")}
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
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);
  return (
    <button
      onClick={() => {
        setSidebarOpen(false);
        openAdmin();
      }}
      className="site-nav-link site-nav-link--admin flex h-10 w-full items-center gap-3 rounded-md px-3 text-[13px] font-semibold tracking-wide text-status-warn transition-colors hover:bg-accent"
    >
      <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-status-warn" />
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
    <div className="sidebar-profile mx-3 mb-3 rounded-md border border-border bg-background p-3">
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

function SidebarContent({
  onNavigate,
  mobile = false,
}: {
  onNavigate: (s: SectionId) => void;
  mobile?: boolean;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="site-sidebar__brand flex h-14 shrink-0 items-center border-b border-border px-4">
        <button
          onClick={() => onNavigate("home")}
          className="transition-opacity hover:opacity-85"
          aria-label="FF CIS LEAGUE — на дашборд"
        >
          <LogoMark variant="header" className="h-9 w-9" />
        </button>
      </div>

      <div className="site-sidebar__search shrink-0 px-3 py-3">
        <GlobalSearch />
      </div>

      <div className="flex-1 overflow-y-auto">
        <NavList onNavigate={onNavigate} mobile={mobile} />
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
        className="site-sidebar fixed inset-y-0 left-0 z-40 hidden w-[232px] border-r border-border bg-card lg:flex lg:flex-col"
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
              className="site-sidebar__drawer fixed inset-y-0 left-0 z-50 flex w-[min(84vw,320px)] flex-col border-r border-border bg-card lg:hidden"
              aria-label="Мобильная навигация"
            >
              <button
                onClick={() => setSidebarOpen(false)}
                className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-md text-white transition-colors hover:bg-accent hover:text-white"
                aria-label="Закрыть меню"
              >
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={go} mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

const MOBILE_NAV_ITEMS: Array<{ id: SectionId; label: string }> = [
  { id: "home", label: "Дашборд" },
  { id: "leaderboard", label: "Топ-100" },
  { id: "news", label: "Новости" },
  { id: "streamers", label: "Стримеры" },
];

export function MobileBottomNav() {
  const section = useUiStore((s) => s.section);
  const setSection = useUiStore((s) => s.setSection);

  return (
    <nav
      aria-label="Основные разделы"
      className="site-mobile-nav fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {MOBILE_NAV_ITEMS.map(({ id, label }) => {
        const Icon = NAV_ICONS[id];
        const active = section === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[9px] font-bold uppercase tracking-wide transition-colors",
              active ? "text-brand" : "text-muted-foreground",
            )}
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
