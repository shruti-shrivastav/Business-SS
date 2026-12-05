import { useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import type { ProjectImage } from "../data/projects";

interface ImageLightboxProps {
  images: ProjectImage[];
  currentIndex: number;
  isOpen: boolean;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  title?: string;
}

/**
 * ImageLightbox
 *
 * Full-screen modal for viewing complete photographs in their original aspect ratio.
 *
 * Features:
 * - Displays complete original image using object-fit: contain (never cropped or distorted).
 * - Left and Right navigation arrows for circular image browsing.
 * - Keyboard navigation (Left/Right arrows, Escape to close).
 * - Synchronized with the parent project slideshow via `onIndexChange`.
 * - Deep dark background (bg-black/95) with smooth fade transitions.
 * - Image centered with generous padding for portrait and landscape.
 * - Prominent close button in top-right corner.
 * - Closes on Escape, close button, and backdrop click.
 * - Clicking inside photograph or on arrows does not close preview.
 * - Locks body scroll while open without layout shifts.
 * - Restores focus on close.
 */
export default function ImageLightbox({
  images,
  currentIndex,
  isOpen,
  onClose,
  onIndexChange,
  title = "Project",
}: ImageLightboxProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevActiveElementRef = useRef<HTMLElement | null>(null);

  const total = images.length;
  const currentImage = images[currentIndex] || images[0];

  const goToPrev = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (total <= 1) return;
      const prevIdx = (currentIndex - 1 + total) % total;
      onIndexChange(prevIdx);
    },
    [currentIndex, total, onIndexChange],
  );

  const goToNext = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      if (total <= 1) return;
      const nextIdx = (currentIndex + 1) % total;
      onIndexChange(nextIdx);
    },
    [currentIndex, total, onIndexChange],
  );

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToNext();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, goToPrev, goToNext]);

  // Open/Close side effects (scroll lock, focus)
  useEffect(() => {
    if (!isOpen) return undefined;

    if (typeof document !== "undefined") {
      prevActiveElementRef.current = document.activeElement as HTMLElement | null;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      if (prevActiveElementRef.current && prevActiveElementRef.current.focus) {
        prevActiveElementRef.current.focus();
      }
    };
  }, [isOpen]);

  if (typeof document === "undefined" || !isOpen || !currentImage) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image preview`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xs select-none transition-opacity duration-300"
      onClick={onClose}
    >
      {/* Top right close button */}
      <button
        ref={closeBtnRef}
        type="button"
        aria-label="Close image preview"
        onClick={onClose}
        className="fixed top-4 right-4 sm:top-6 sm:right-6 z-[120] flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/90 backdrop-blur-md transition-all duration-200 hover:bg-earth hover:text-white hover:scale-105 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-earth/80 shadow-lg"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* Top left title & counter */}
      <div className="fixed top-4 left-4 sm:top-6 sm:left-6 z-[110] flex items-center gap-3 pointer-events-none">
        <span className="text-white/80 text-xs sm:text-sm font-medium tracking-wide uppercase">
          {title}
        </span>
        {total > 1 && (
          <span className="text-white/40 text-xs font-mono">
            {currentIndex + 1} / {total}
          </span>
        )}
      </div>

      {/* Left Navigation Arrow */}
      {total > 1 && (
        <button
          type="button"
          aria-label="Previous photograph"
          onClick={goToPrev}
          className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-[120] flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white/10 text-white/90 backdrop-blur-md transition-all duration-200 hover:bg-earth hover:text-white hover:scale-105 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-earth/80 shadow-lg"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      )}

      {/* Right Navigation Arrow */}
      {total > 1 && (
        <button
          type="button"
          aria-label="Next photograph"
          onClick={goToNext}
          className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-[120] flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-white/10 text-white/90 backdrop-blur-md transition-all duration-200 hover:bg-earth hover:text-white hover:scale-105 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-earth/80 shadow-lg"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      )}

      {/* Center Image Container */}
      <div
        className="flex h-full w-full items-center justify-center p-4 sm:p-10 md:p-14"
        onClick={onClose}
      >
        <img
          key={currentImage.src}
          src={currentImage.src}
          alt={currentImage.alt || title}
          className="max-h-[85vh] max-w-[90vw] sm:max-h-[88vh] sm:max-w-[88vw] w-auto h-auto object-contain select-none shadow-2xl rounded-xs lightbox-fade-in"
          onClick={(e) => {
            // Clicking directly on the image must not close the lightbox
            e.stopPropagation();
          }}
        />
      </div>

      {/* Bottom Counter Badge */}
      {total > 1 && (
        <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-[110] px-4 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white/80 text-xs font-mono tracking-widest select-none pointer-events-none">
          {currentIndex + 1} / {total}
        </div>
      )}
    </div>,
    document.body,
  );
}
