"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./PartnerFindDirectoryDetailShell.module.css";

export type PartnerProfilePhotoItem = {
  imageUrl: string;
  title: string | null;
};

type Props = {
  items: PartnerProfilePhotoItem[];
  initialIndex: number;
  partnerTitle: string;
  onClose: () => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
};

export function PartnerProfilePhotoViewer({
  items,
  initialIndex,
  partnerTitle,
  onClose,
  returnFocusRef,
}: Props) {
  const [index, setIndex] = useState(initialIndex);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);

  const item = items[index];
  const caption = item?.title?.trim() || `Фото ${partnerTitle}`;

  const go = useCallback(
    (delta: number) => {
      setIndex((i) => (i + delta + items.length) % items.length);
    },
    [items.length],
  );

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const node = dialogRef.current;
    if (!node) return;
    const focusable = node.querySelectorAll<HTMLElement>(
      'button, [href], input, [tabindex]:not([tabindex="-1"])',
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(1);
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(-1);
      }
      if (event.key !== "Tab") return;
      const list = Array.from(focusable).filter((el) => el.getClientRects().length > 0);
      if (!list.length) return;
      const first = list[0]!;
      const last = list[list.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [go, onClose]);

  useEffect(
    () => () => {
      returnFocusRef.current?.focus({ preventScroll: true });
    },
    [returnFocusRef],
  );

  if (!item) return null;

  return (
    <div
      ref={dialogRef}
      className={styles.photoViewer}
      role="dialog"
      aria-modal="true"
      aria-label="Просмотр фото"
      data-testid="partner-profile-photo-viewer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current == null) return;
        const dx = event.changedTouches[0]!.clientX - touchStartX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchStartX.current = null;
      }}
    >
      <button
        ref={closeRef}
        type="button"
        className={styles.photoViewerClose}
        aria-label="Закрыть просмотр"
        onClick={onClose}
      >
        ×
      </button>
      <button
        type="button"
        className={`${styles.photoViewerNav} ${styles.photoViewerPrev}`}
        aria-label="Предыдущее фото"
        onClick={() => go(-1)}
      >
        ‹
      </button>
      <figure className={styles.photoViewerFigure}>
        <img src={item.imageUrl} alt={caption} />
        <figcaption>{caption}</figcaption>
      </figure>
      <button
        type="button"
        className={`${styles.photoViewerNav} ${styles.photoViewerNext}`}
        aria-label="Следующее фото"
        onClick={() => go(1)}
      >
        ›
      </button>
      <div className={styles.photoViewerCount} aria-live="polite">
        {index + 1} из {items.length}
      </div>
      <div className={styles.photoViewerThumbs}>
        {items.map((thumb, thumbIndex) => (
          <button
            key={`${thumb.imageUrl}-${thumbIndex}`}
            type="button"
            className={thumbIndex === index ? styles.photoViewerThumbOn : undefined}
            aria-label={`Фото ${thumbIndex + 1}`}
            aria-current={thumbIndex === index ? "true" : undefined}
            onClick={() => setIndex(thumbIndex)}
          >
            <img src={thumb.imageUrl} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}