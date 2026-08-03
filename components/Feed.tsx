"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { VideoCard } from "./VideoCard";
import { useActiveIndex } from "@/hooks/useActiveIndex";
import { useFeedStore } from "@/lib/feedStore";

// ─────────────────────────────────────────────────────────────
// Виртуализация ±2: дальние — плейсхолдеры (scroll-snap целый).
// LRU_CAPACITY: держим src только у последних N прогретых роликов.
// Скролл — нативный CSS scroll-snap (см. globals.css + README).
const RENDER_WINDOW = 2;
const LRU_CAPACITY = 4;

function touchLru(order: number[], index: number, length: number): number[] {
  if (index < 0 || index >= length) return order;
  const next = order.filter((i) => i !== index);
  next.push(index);
  return next;
}

export function Feed() {
  const feed = useFeedStore((s) => s.feed);
  const activeIndex = useFeedStore((s) => s.activeIndex);

  const containerRef = useRef<HTMLDivElement>(null);
  const itemEls = useRef<(HTMLElement | null)[]>([]);

  const [lru, setLru] = useState<number[]>(() =>
    [0, 1].filter((i) => i < feed.length)
  );

  useActiveIndex(containerRef, itemEls);

  useEffect(() => {
    setLru((prev) => {
      let next = touchLru(prev, activeIndex, feed.length);
      next = touchLru(next, activeIndex + 1, feed.length);
      while (next.length > LRU_CAPACITY) next.shift();
      if (
        next.length === prev.length &&
        next.every((value, i) => value === prev[i])
      ) {
        return prev;
      }
      return next;
    });
  }, [activeIndex, feed.length]);

  const warmed = useMemo(() => new Set(lru), [lru]);

  return (
    <div className="feed" ref={containerRef}>
      {feed.map((item, index) => {
        const inWindow =
          index >= activeIndex - RENDER_WINDOW &&
          index <= activeIndex + RENDER_WINDOW;
        const isWarmed = warmed.has(index);
        const isRendered = inWindow || isWarmed;
        const isActive = index === activeIndex;
        const isNext = index === activeIndex + 1;

        return (
          <VideoCard
            key={item.id}
            item={item}
            index={index}
            isActive={isActive}
            isNext={isNext}
            shouldLoad={isActive || isNext || isWarmed}
            isRendered={isRendered}
            ref={(el: HTMLElement | null) => {
              itemEls.current[index] = el;
            }}
          />
        );
      })}
    </div>
  );
}
