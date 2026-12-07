import { useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ProjectImage } from "../data/projects";
import { Icon } from "./Icon";

interface Props {
  photos: readonly ProjectImage[];
  index: number | null;
  title: string;
  onChange: (i: number | null) => void;
}

export default function Lightbox({ photos, index, title, onChange }: Props) {
  const open = index !== null;
  const n = photos.length;
  const go = useCallback((d: number) => index !== null && onChange((index + d + n) % n), [index, n, onChange]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChange(null);
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    addEventListener("keydown", onKey);
    document.documentElement.classList.add("lb-open");
    return () => {
      removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("lb-open");
      prev?.focus?.();
    };
  }, [open, go, onChange]);

  // preload neighbours
  useEffect(() => {
    if (index === null) return;
    [1, -1].forEach((d) => {
      const p = photos[(index + d + n) % n];
      if (p) new Image().src = p.large;
    });
  }, [index, photos, n]);

  if (!open) return null;
  const p = photos[index]!;
  return createPortal(
    <div
      className="lb"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — photo ${index + 1} of ${n}`}
      onClick={(e) => e.target === e.currentTarget && onChange(null)}
      onTouchStart={(e) => (touch.current = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY })}
      onTouchEnd={(e) => {
        const t = touch.current;
        if (!t) return;
        const dx = e.changedTouches[0]!.clientX - t.x, dy = e.changedTouches[0]!.clientY - t.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (dy > 90) onChange(null);
        touch.current = null;
      }}
    >
      <img key={p.src} src={p.large} width={p.w} height={p.h} alt={p.alt} className="lb-img" />
      <div className="lb-bar">
        <span>
          {title} · {index + 1} / {n}
        </span>
        <button ref={closeRef} type="button" className="round light" aria-label="Close" onClick={() => onChange(null)}>
          <Icon name="close" />
        </button>
      </div>
      {n > 1 && (
        <>
          <button type="button" className="round light lb-prev" aria-label="Previous photo" onClick={() => go(-1)}>
            <Icon name="left" />
          </button>
          <button type="button" className="round light lb-next" aria-label="Next photo" onClick={() => go(1)}>
            <Icon name="right" />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
