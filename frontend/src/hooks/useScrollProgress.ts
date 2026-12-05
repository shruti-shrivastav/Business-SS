import { useEffect, useRef, useState } from "react";

interface ScrollProgress {
  /** Fraction 0..1 scrolled through the observed element's scrollable span. */
  progress: number;
  /** Active index across `steps`, clamped — unchanged values don't re-render. */
  index: number;
}

/**
 * Drives the services flashcard from the **global** scrollbar: the observed
 * strip is `steps × 100dvh` tall; the fraction of it scrolled past maps to
 * the active index. rAF-throttled; index updates only when it changes.
 */
export function useScrollProgress(
  stripRef: React.RefObject<HTMLElement | null>,
  steps: number,
): ScrollProgress {
  const [state, setState] = useState<ScrollProgress>({ progress: 0, index: 0 });
  const indexRef = useRef(0);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return undefined;

    let raf = 0;
    let ticking = false;

    const measure = (): void => {
      ticking = false;
      const rect = strip.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      if (span <= 0) return;
      const progress = Math.min(1, Math.max(0, -rect.top / span));
      const index = Math.min(steps - 1, Math.floor(progress * steps));
      if (index !== indexRef.current) {
        indexRef.current = index;
        setState({ progress, index });
      } else {
        setState((prev) =>
          prev.progress === progress ? prev : { progress, index: prev.index },
        );
      }
    };

    const onScroll = (): void => {
      if (ticking) return;
      ticking = true;
      raf = requestAnimationFrame(measure);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    measure();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [stripRef, steps]);

  return state;
}

/** Scrolls the strip so that service `i` becomes active — still via scroll.
 * Targets the band center ((i + 0.5)/steps into the span) so the arrival
 * position sits strictly inside service i's index band, matching the snap
 * markers. */
export function scrollToStripIndex(
  strip: HTMLElement,
  i: number,
  steps: number,
): void {
  const top = window.scrollY + strip.getBoundingClientRect().top;
  const span = strip.offsetHeight - window.innerHeight;
  const target = span > 0 ? top + ((i + 0.5) / steps) * span : top;
  window.scrollTo({ top: target, behavior: "smooth" });
}
