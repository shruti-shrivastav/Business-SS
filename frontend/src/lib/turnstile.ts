/**
 * Cloudflare Turnstile (bot check) for the contact form. Loads Cloudflare's
 * script on demand, renders one widget and keeps a fresh token ready.
 * With an Invisible-mode site key nothing is ever shown; with other modes
 * a checkbox appears in the container only if Cloudflare needs one.
 */

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
    __onTurnstileLoad?: () => void;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      window.__onTurnstileLoad = () => resolve(window.turnstile!);
      const s = document.createElement("script");
      // Cloudflare asks that this script is loaded from its own URL, uncached
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__onTurnstileLoad";
      s.async = true;
      s.onerror = () => {
        loading = null;
        s.remove();
        reject(new Error("Turnstile failed to load"));
      };
      document.head.appendChild(s);
    });
  }
  return loading;
}

export interface TurnstileHandle {
  /** Resolves with a token, or null if none arrives within `timeoutMs` */
  token(timeoutMs?: number): Promise<string | null>;
  /** Discards the current token (tokens are single-use) and fetches a new one */
  renew(): void;
  destroy(): void;
}

export function createTurnstile(el: HTMLElement, sitekey: string, action: string): TurnstileHandle {
  let api: TurnstileApi | null = null;
  let id: string | null = null;
  let current: string | null = null;
  let destroyed = false;
  let waiters: ((t: string | null) => void)[] = [];

  const deliver = (t: string | null) => {
    const w = waiters;
    waiters = [];
    w.forEach((fn) => fn(t));
  };

  const ready = loadScript().then((t) => {
    if (destroyed) return;
    api = t;
    id = t.render(el, {
      sitekey,
      action,
      appearance: "interaction-only",
      callback: (token: string) => {
        current = token;
        deliver(token);
      },
      "expired-callback": () => {
        current = null;
      },
    });
  });
  ready.catch(() => deliver(null));

  return {
    token(timeoutMs = 15000) {
      if (current) return Promise.resolve(current);
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          waiters = waiters.filter((w) => w !== done);
          resolve(null);
        }, timeoutMs);
        const done = (t: string | null) => {
          clearTimeout(timer);
          resolve(t);
        };
        waiters.push(done);
        ready.catch(() => done(null));
      });
    },
    renew() {
      current = null;
      if (api && id) api.reset(id);
    },
    destroy() {
      destroyed = true;
      deliver(null);
      if (api && id) api.remove(id);
    },
  };
}
