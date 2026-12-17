"use client";

import { create } from "zustand";
import type { UserProfile } from "@playverse/shared-types";
import { generateGuestName } from "@playverse/game-utils";

interface AuthState {
  userId: string | null;
  profile: UserProfile | null;
  guestName: string;
  isGuest: boolean;
  isLoading: boolean;
  accessToken: string | null;
  favorites: string[];
  setAuth: (payload: {
    userId: string | null;
    profile: UserProfile | null;
    accessToken: string | null;
  }) => void;
  setLoading: (loading: boolean) => void;
  setFavorites: (gameIds: string[]) => void;
  toggleFavoriteLocal: (gameId: string) => void;
  initGuest: () => void;
}

function getOrCreateGuestName(): string {
  if (typeof window === "undefined") return "Guest_Player";
  const existing = window.localStorage.getItem("pv_guest_name");
  if (existing) return existing;
  const created = generateGuestName();
  window.localStorage.setItem("pv_guest_name", created);
  return created;
}

export const useAuthStore = create<AuthState>((set) => ({
  userId: null,
  profile: null,
  guestName: "Guest_Player",
  isGuest: true,
  isLoading: true,
  accessToken: null,
  favorites: [],
  setAuth: ({ userId, profile, accessToken }) =>
    set({
      userId,
      profile,
      accessToken,
      isGuest: !userId,
      isLoading: false,
    }),
  setLoading: (isLoading) => set({ isLoading }),
  setFavorites: (favorites) => set({ favorites }),
  toggleFavoriteLocal: (gameId) =>
    set((state) => {
      const exists = state.favorites.includes(gameId);
      const next = exists
        ? state.favorites.filter((id) => id !== gameId)
        : [...state.favorites, gameId];
      if (typeof window !== "undefined") {
        window.localStorage.setItem("pv_favorites", JSON.stringify(next));
      }
      return { favorites: next };
    }),
  initGuest: () => {
    const guestName = getOrCreateGuestName();
    let favorites: string[] = [];
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("pv_favorites");
        if (raw) favorites = JSON.parse(raw);
      } catch {
        favorites = [];
      }
    }
    set({ guestName, favorites });
  },
}));
