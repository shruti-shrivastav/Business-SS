import { useSyncExternalStore } from "react";

/**
 * Light / dark theme. The choice lives in <html data-theme> (set before first
 * paint by the script in index.html) and in localStorage. Dark is the default.
 */
export type Theme = "dark" | "light";
const KEY = "ss-theme";
const listeners = new Set<() => void>();

const read = (): Theme => (typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark");

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  listeners.forEach((l) => l());
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "dark",
  );
}

/** The browser UI colour (phone status bar) */
export function setBrowserColor(color: string) {
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
}
