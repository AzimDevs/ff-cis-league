"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useMe, useLogout } from "@/hooks/use-data";
import { useUiStore } from "@/store/ui-store";
import { SECTIONS, SECTION_LABELS, type SectionId } from "@/lib/sections";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/Logo";
import { PlayerAvatar } from "@/components/shared/PlayerAvatar";
import { LevelBadge } from "@/components/shared/LevelBadge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogOut, Menu, ShieldCheck, User, X } from "lucide-react";
import { APP_VERSION } from "@/lib/version";

const NAV_ITEMS: SectionId[] = ["home", "leaderboard", "guilds", "streamers", "contacts"];

export function Navbar() {
  const section = useUiStore((s) => s.section);
  const setSection = useUiStore((s) => s.setSection);
  const openAuth = useUiStore((s) => s.openAuth);
  const openAdmin = useUiStore((s) => s.openAdmin);
  const { data: user } = useMe();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (s: SectionId) => {
    setSection(s);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/8 bg-[#0c0d10]/85 backdrop-blur-xl">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-faceit focus:px-3 focus:py-2 focus:text-white"
      >
        Перейти к содержимому
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:px-6">
        <button
          onClick={() => go("home")}
          className="shrink-0 transition-opacity hover:opacity-85"
          aria-label="FF-FACEIT — на главную"
        >
          <span className="flex items-center gap-2">
            <Logo />
            <span
              className="rounded border border-faceit/40 bg-faceit/10 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-widest text-faceit"
              title="Версия платформы"
            >
              {APP_VERSION}
            </span>
          </span>
        </button>

        <nav aria-label="Основная навигация" className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item}
              onClick={() => go(item)}
              aria-current={section === item ? "page" : undefined}
              className={cn(
                "relative rounded-md px-3.5 py-2 font-display text-sm font-semibold uppercase tracking-wider transition-colors",
                section === item
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {SECTION_LABELS[item]}
              {section === item && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute inset-x-3 -bottom-[13px] h-[3px] rounded-full bg-faceit"
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              {user.role === "ADMIN" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openAdmin}
                  className="hidden border-white/15 bg-transparent font-display uppercase tracking-wider sm:inline-flex"
                >
                  <ShieldCheck className="text-faceit" />
                  Админка
                </Button>
              )}
              <button
                onClick={() => go("profile")}
                className="hidden items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 transition-colors hover:border-faceit/50 hover:bg-faceit/10 md:flex"
                aria-label={`Профиль ${user.nickname}`}
              >
                <PlayerAvatar nickname={user.nickname} size="sm" />
                <span className="max-w-[120px] truncate font-display text-sm font-semibold uppercase tracking-wide">
                  {user.nickname}
                </span>
                <LevelBadge level={user.level} size="sm" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="border-white/15 bg-transparent md:hidden"
                    aria-label="Меню пользователя"
                  >
                    <User />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-display uppercase tracking-wider">
                    {user.nickname}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => go("profile")}>
                    <User /> Моя карточка
                  </DropdownMenuItem>
                  {user.role === "ADMIN" && (
                    <DropdownMenuItem onClick={openAdmin}>
                      <ShieldCheck /> Панель админа
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      logout.mutate();
                      go("home");
                    }}
                  >
                    <LogOut /> Выйти
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="ghost"
                size="icon"
                className="hidden text-muted-foreground hover:text-destructive md:inline-flex"
                onClick={() => {
                  logout.mutate();
                  go("home");
                }}
                aria-label="Выйти из аккаунта"
              >
                <LogOut />
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button
                variant="ghost"
                onClick={() => openAuth("login")}
                className="font-display uppercase tracking-wider"
              >
                Вход
              </Button>
              <Button onClick={() => openAuth("register")} className="font-display uppercase tracking-wider">
                Регистрация
              </Button>
            </div>
          )}

          <Button
            variant="outline"
            size="icon"
            className="border-white/15 bg-transparent lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Закрыть меню" : "Открыть меню"}
          >
            {mobileOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Мобильная навигация"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden border-t border-white/8 bg-[#0c0d10]/95 lg:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item}
                  onClick={() => go(item)}
                  className={cn(
                    "block w-full rounded-md px-3 py-2.5 text-left font-display text-base font-semibold uppercase tracking-wider transition-colors",
                    section === item
                      ? "bg-faceit/15 text-faceit"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  {SECTION_LABELS[item]}
                </button>
              ))}
              {!user && (
                <div className="flex gap-2 pt-3 sm:hidden">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuth("login");
                    }}
                  >
                    Вход
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setMobileOpen(false);
                      openAuth("register");
                    }}
                  >
                    Регистрация
                  </Button>
                </div>
              )}
              {user && (
                <button
                  onClick={() => go("profile")}
                  className={cn(
                    "block w-full rounded-md px-3 py-2.5 text-left font-display text-base font-semibold uppercase tracking-wider transition-colors",
                    section === "profile"
                      ? "bg-faceit/15 text-faceit"
                      : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  {SECTION_LABELS.profile}
                </button>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
