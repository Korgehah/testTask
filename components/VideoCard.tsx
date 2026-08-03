"use client";

import { memo, forwardRef, useEffect, useRef, useState, useCallback } from "react";
import { FeedItem } from "@/lib/feed-data";
import { useFeedStore } from "@/lib/feedStore";

type VideoCardProps = {
  item: FeedItem;
  index: number;
  isActive: boolean;
  /** Следующая карточка — единственная, которую предзагружаем целиком. */
  isNext: boolean;
  /** Грузим медиа только для active / next / prev (±1). */
  shouldLoad: boolean;
  isRendered: boolean; // в окне виртуализации?
};

// ─────────────────────────────────────────────────────────────
// Предзагрузка относительно активного индекса + LRU в Feed:
//
//   active / next → src + preload="auto"
//   в LRU (ещё «тёплые») → src + preload="none", буфер в элементе
//   выпали из LRU и вне окна → плейсхолдер, память освобождается
//
// isPlaying и progress намеренно живут в ЛОКАЛЬНОМ состоянии.
// timeupdate стреляет ~4 раза/сек, play/pause — часто. Если
// положить их в стор, каждое событие будет ре-рендерить всю ленту.
// Локальность + memo гарантируют, что перерисовывается одна карточка.
// ─────────────────────────────────────────────────────────────

const VideoCardComponent = forwardRef<HTMLElement, VideoCardProps>(
  function VideoCard(
    { item, index, isActive, isNext, shouldLoad, isRendered },
    ref
  ) {
    const videoRef = useRef<HTMLVideoElement>(null);
    // ref на заливку полосы прогресса. rAF пишет ширину напрямую в DOM,
    // минуя React — иначе 60 ре-рендеров в секунду на каждое движение полосы.
    const progressFillRef = useRef<HTMLDivElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    // Звук — в глобальном сторе: один тап управляет всеми карточками.
    // Это редко меняющееся значение (разовый клик), а не событийный
    // поток, поэтому безопасно лежит в сторе без лишних ре-рендеров.
    const isMuted = useFeedStore((s) => s.isMuted);
    const toggleMute = useFeedStore((s) => s.toggleMute);
    // Флаг «источник не загрузился». Показываем фоллбэк вместо
    // чёрного экрана и не пытаемся играть повторно.
    const [failed, setFailed] = useState(false);
    const recordProgress = useFeedStore((s) => s.recordProgress);

    // «Хотим ли играть» активную карточку. Храню в ref, а не в state,
    // чтобы не вызывать ре-рендер. Реальный play стартует, когда
    // видео готово (canPlay), а не в момент эффекта — иначе ловим
    // NotSupportedError («no supported sources») на свежесмонтированном
    // элементе, чей src браузер ещё не успел обработать.
    const wantPlayRef = useRef(false);
    // Явная пауза пользователя: пока true, автоплей не должен
    // возобновлять ролик (например, после записи прогресса в стор).
    const userPausedRef = useRef(false);

    // Безопасный запуск воспроизведения: проверяем, что источник
    // на месте, и ЛОВИМ промис play() (иначе режект превращается
    // в unhandledRejection).
    const playVideo = useCallback(() => {
      const video = videoRef.current;
      if (!video) return;
      userPausedRef.current = false;
      if (!video.src || video.networkState === video.NETWORK_NO_SOURCE) {
        // Источника нет — откладываем до события canPlay.
        wantPlayRef.current = true;
        return;
      }
      wantPlayRef.current = true;
      const p = video.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => setIsPlaying(false));
      }
    }, []);

    const pauseVideo = useCallback((fromUser = false) => {
      if (fromUser) userPausedRef.current = true;
      wantPlayRef.current = false;
      const video = videoRef.current;
      if (!video) return;
      video.pause();
    }, []);

    // Управление воспроизведением только при смене активной карточки.
    // Позицию между сессиями не восстанавливаем — всегда с текущего
    // буфера элемента (или с 0 после remount / закрытия вкладки).
    useEffect(() => {
      if (isActive) {
        if (!userPausedRef.current) playVideo();
      } else {
        userPausedRef.current = false;
        pauseVideo();
      }
    }, [isActive, item.id, playVideo, pauseVideo]);

    // Запись прогресса просмотра — для resume после возврата.
    useEffect(() => {
      if (!isActive) return;
      const video = videoRef.current;
      if (!video) return;

      const tick = () => {
        recordProgress(item.id, video.currentTime, video.ended);
      };
      const timer = window.setInterval(tick, 2000);
      return () => window.clearInterval(timer);
    }, [isActive, item.id, recordProgress]);

    // Плавная полоса прогресса на requestAnimationFrame.
    // timeupdate стреляет лишь ~4 раза/сек, поэтому полоса «скакала».
    // rAF даёт честные 60 fps, и пишет ширину напрямую в DOM через ref,
    // а не в React-state — иначе карточка ре-ренилась бы 60 раз в секунду.
    // Цикл гоняет только пока карточка активна и видео играет.
    useEffect(() => {
      const video = videoRef.current;
      const fill = progressFillRef.current;
      if (!video || !fill) return;

      let raf = 0;
      const draw = () => {
        const pct = video.duration > 0
          ? (video.currentTime / video.duration) * 100
          : 0;
        fill.style.width = `${pct}%`;
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      return () => cancelAnimationFrame(raf);
    }, [isActive]);

    // Элементы вне окна виртуализации — пустые плейсхолдеры той же
    // высоты. Полоса прокрутки и scroll-snap остаются корректными,
    // а число живых видеоэлементов держится в районе 5, а не длины фида.
    if (!isRendered) {
      return (
        <article
          ref={ref as React.LegacyRef<HTMLElement>}
          data-index={index}
          className="feed-item placeholder"
          aria-hidden="true"
        />
      );
    }

    // Пересчёт процента для шкалы прогресса больше не нужен как хендлер:
    // полосу гоняет rAF-цикл выше, читая currentTime напрямую.

    return (
      <article
        ref={ref as React.LegacyRef<HTMLElement>}
        className="feed-item"
        data-index={index}
      >
        <video
          ref={videoRef}
          className="feed-video"
          src={shouldLoad ? item.src : undefined}
          poster={item.poster}
          // Accent — фоллбэк, пока постер не подгрузился.
          style={{ background: item.accent }}
          // playsInline критичен на iOS: без него видео открывается
          // в нативном фуллскрин-плеере и ломает scroll-snap.
          playsInline
          muted={isMuted}
          loop
          preload={isActive || isNext ? "auto" : "none"}
          // Источник подготовился — если активны и стоит wantPlay,
          // стартуем сейчас (закрывает гонку при монтировании).
          onCanPlay={() => {
            if (wantPlayRef.current && !videoRef.current?.paused) return;
            if (wantPlayRef.current) playVideo();
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={() => {
            setFailed(true);
            // Сброс полосы при ошибке — напрямую через ref, без state.
            const fill = progressFillRef.current;
            if (fill) fill.style.width = "0%";
          }}
          // Тап по видео — переключение play/pause (как в TikTok).
          // Промис play() обязательно ловим — иначе unhandledRejection.
          onClick={() => {
            const v = videoRef.current;
            if (!v) return;
            if (v.paused) playVideo();
            else pauseVideo(true);
          }}
        />

        {failed && (
          <div className="feed-error" role="status">
            Не удалось загрузить видео
          </div>
        )}

        <div className="feed-overlay">
          <h2>{item.title}</h2>
          <p>@{item.author}</p>
          <span className="feed-badge">
            {isActive ? (isPlaying ? "▶ playing" : "⏸ paused") : "·"}
          </span>
        </div>

        {/* Кнопка mute/unmute. Звук стартует выключенным (политика
            автозапуска), а тап по кнопке — это жест пользователя,
            который разблокирует звук. Состояние в сторе: один тап
            управляет всеми карточками сразу. */}
        <button
          type="button"
          className="feed-mute"
          aria-label={isMuted ? "Включить звук" : "Выключить звук"}
          aria-pressed={!isMuted}
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
        >
          {isMuted ? "🔇" : "🔊"}
        </button>

        {/* Шкала «сколько осталось»: внизу, на всю ширину карточки.
            Ширину заливки пишет rAF-цикл напрямую в style.width —
            поэтому тут нет inline-style и нет перерисовок React. */}
        <div className="feed-progress" aria-hidden="true">
          <div className="feed-progress-fill" ref={progressFillRef} />
        </div>
      </article>
    );
  }
);

// memo: карточка перерисовывается только при изменении своих
// пропсов, а не при любом апдейте стора фида.
export const VideoCard = memo(VideoCardComponent);
