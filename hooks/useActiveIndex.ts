"use client";

import { useEffect } from "react";
import { useFeedStore } from "@/lib/feedStore";

// ─────────────────────────────────────────────────────────────
// Отслеживает активную карточку через IntersectionObserver.
// Как в README: threshold 0.6, без JS-карусели — скролл только
// через CSS scroll-snap (mandatory + scroll-snap-stop: always).
// ─────────────────────────────────────────────────────────────

export function useActiveIndex(
  containerRef: React.RefObject<HTMLDivElement | null>,
  itemEls: React.MutableRefObject<(HTMLElement | null)[]>
) {
  const setActive = useFeedStore((s) => s.setActive);
  const ensurePageLoaded = useFeedStore((s) => s.ensurePageLoaded);
  const activeIndex = useFeedStore((s) => s.activeIndex);
  const feedLength = useFeedStore((s) => s.feed.length);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (!visible) return;

        const index = Number(
          (visible.target as HTMLElement).dataset.index
        );
        if (Number.isNaN(index)) return;

        setActive(index);
        void ensurePageLoaded(index);
      },
      {
        root,
        threshold: [0.6],
      }
    );

    // Переподписка при смене окна: плейсхолдеры ↔ карточки меняют DOM.
    itemEls.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [
    containerRef,
    itemEls,
    setActive,
    ensurePageLoaded,
    feedLength,
    activeIndex,
  ]);
}
