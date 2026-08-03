"use client";

import { create } from "zustand";
import { FEED, FeedItem } from "./feed-data";

// ─────────────────────────────────────────────────────────────
// Глобальное состояние фида.
//
// Прогресс просмотра НЕ персистим: при закрытии вкладки позиция
// сбрасывается, ролики снова стартуют с начала.
// ─────────────────────────────────────────────────────────────

type WatchProgress = {
  position: number;
  completed: boolean;
};

type FeedState = {
  feed: FeedItem[];
  activeIndex: number;
  isMuted: boolean;
  loadStatus: "idle" | "loading" | "hasMore" | "exhausted";
  progress: Record<string, WatchProgress>;

  setActive: (index: number) => void;
  toggleMute: () => void;
  ensurePageLoaded: (currentIndex: number) => Promise<void>;
  recordProgress: (id: string, position: number, completed: boolean) => void;
  clearProgress: () => void;
};

const STORE_KEY = "feed-store";

// Старый persist из localStorage больше не используем — чистим хвосты.
if (typeof window !== "undefined") {
  try {
    window.localStorage.removeItem(STORE_KEY);
  } catch {
    // ignore
  }
}

export const useFeedStore = create<FeedState>()((set, get) => ({
  feed: FEED,
  activeIndex: 0,
  isMuted: true,
  loadStatus: "exhausted",
  progress: {},

  setActive: (index) => {
    if (index === get().activeIndex) return;
    set({ activeIndex: index });
  },

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

  ensurePageLoaded: async (currentIndex) => {
    const { feed, loadStatus } = get();
    const needFetch = currentIndex >= feed.length - 2;
    if (!needFetch || loadStatus !== "hasMore") return;

    set({ loadStatus: "loading" });
  },

  recordProgress: (id, position, completed) =>
    set((state) => ({
      progress: {
        ...state.progress,
        [id]: { position, completed },
      },
    })),

  clearProgress: () => set({ progress: {} }),
}));

// При закрытии / уходе со страницы сбрасываем позицию.
if (typeof window !== "undefined") {
  const wipe = () => {
    useFeedStore.getState().clearProgress();
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch {
      // ignore
    }
  };
  window.addEventListener("pagehide", wipe);
  window.addEventListener("beforeunload", wipe);
}
