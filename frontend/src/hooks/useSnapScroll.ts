import { useEffect } from "react";

/**
 * Opts the current page into full-page scroll-snap (proximity — sections
 * settle on boundaries, wheel input is never trapped). Admin pages never
 * call this.
 */
export function useSnapScroll(enabled = true): void {
  useEffect(() => {
    if (!enabled) return undefined;
    document.documentElement.classList.add("snap-scroll");
    return () => document.documentElement.classList.remove("snap-scroll");
  }, [enabled]);
}
