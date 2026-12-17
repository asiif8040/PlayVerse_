"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface GameSettings {
  soundVolume: number; // 0-100
  musicVolume: number; // 0-100
  graphicsQuality: "low" | "medium" | "high";
  reducedMotion: boolean;
  autoBotFallback: boolean;
}

export interface RecentPlayEntry {
  gameId: string;
  mode: string;
  lastPlayedAt: string;
}

interface ProgressionState {
  xp: number;
  level: number;
  streakDays: number;
  lastPlayedDate: string | null;
  highScores: Record<string, number>;
  recentGames: RecentPlayEntry[];
  settings: GameSettings;
  recordPlay: (gameId: string, mode: string) => void;
  recordCompletion: (payload: {
    gameId: string;
    score: number;
    won?: boolean;
    xpEarned?: number;
  }) => number;
  updateSettings: (partial: Partial<GameSettings>) => void;
}

export function xpForLevel(level: number): number {
  return level * 250;
}

export const useProgressionStore = create<ProgressionState>()(
  persist(
    (set, get) => ({
      xp: 0,
      level: 1,
      streakDays: 0,
      lastPlayedDate: null,
      highScores: {},
      recentGames: [],
      settings: {
        soundVolume: 80,
        musicVolume: 40,
        graphicsQuality: "high",
        reducedMotion: false,
        autoBotFallback: false,
      },
      recordPlay: (gameId, mode) => {
        const today = new Date().toISOString().slice(0, 10);
        const state = get();
        let streak = state.streakDays;
        if (state.lastPlayedDate !== today) {
          const yesterday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);
          streak = state.lastPlayedDate === yesterday ? streak + 1 : 1;
        }
        const filtered = state.recentGames.filter((g) => g.gameId !== gameId);
        const nextRecent: RecentPlayEntry[] = [
          { gameId, mode, lastPlayedAt: new Date().toISOString() },
          ...filtered,
        ].slice(0, 8);

        set({
          recentGames: nextRecent,
          lastPlayedDate: today,
          streakDays: streak,
        });
      },
      recordCompletion: ({ gameId, score, won, xpEarned }) => {
        const earned = xpEarned ?? (won ? 60 : 25) + Math.min(100, Math.floor(score / 20));
        const state = get();
        let nextXp = state.xp + earned;
        let nextLevel = state.level;
        while (nextXp >= xpForLevel(nextLevel)) {
          nextXp -= xpForLevel(nextLevel);
          nextLevel += 1;
        }
        const prevHigh = state.highScores[gameId] ?? 0;
        set({
          xp: nextXp,
          level: nextLevel,
          highScores: {
            ...state.highScores,
            [gameId]: Math.max(prevHigh, score),
          },
        });
        return earned;
      },
      updateSettings: (partial) =>
        set((s) => ({
          settings: { ...s.settings, ...partial },
        })),
    }),
    {
      name: "playverse-v2-progression",
    }
  )
);
