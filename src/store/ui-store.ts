"use client";

import { create } from "zustand";
import type { SectionId } from "@/lib/sections";

interface UiState {
  section: SectionId;
  setSection: (section: SectionId) => void;
  /** Public profile of another player currently opened in the profile section. */
  playerViewId: string | null;
  openPlayer: (id: string) => void;
  closePlayerView: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  authOpen: boolean;
  authMode: "login" | "register";
  openAuth: (mode?: "login" | "register") => void;
  closeAuth: () => void;
  adminOpen: boolean;
  openAdmin: () => void;
  closeAdmin: () => void;
  findMatchOpen: boolean;
  openFindMatch: () => void;
  closeFindMatch: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  section: "home",
  setSection: (section) => set({ section }),
  playerViewId: null,
  openPlayer: (id) => set({ playerViewId: id, section: "profile" }),
  closePlayerView: () => set({ playerViewId: null }),
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  authOpen: false,
  authMode: "login",
  openAuth: (mode = "login") => set({ authOpen: true, authMode: mode }),
  closeAuth: () => set({ authOpen: false }),
  adminOpen: false,
  openAdmin: () => set({ adminOpen: true }),
  closeAdmin: () => set({ adminOpen: false }),
  findMatchOpen: false,
  openFindMatch: () => set({ findMatchOpen: true }),
  closeFindMatch: () => set({ findMatchOpen: false }),
}));
