/**
 * One gesture = one screen, for mouse wheels, trackpads and keyboards.
 *
 * Browsers' CSS scroll-snap handles touch well, but with a wheel it snaps
 * back small notches and fights trackpad momentum. So on fine-pointer
 * devices we take over the wheel:
 *
 * - The first wheel event of a gesture starts a glide to the next screen.
 * - The rest of that gesture (including trackpad momentum, which can run
 *   for a second or more) is swallowed.
 * - A new gesture is a pause in the wheel stream, a direction change, or a
 *   fresh swipe rising out of a decaying momentum tail.
 * - A new gesture during a glide continues on to the following screen.
 * - Sections taller than the screen are paged through, never skipped.
 * - Points can belong to a group (the services list). Inside a group, a
 *   slow scroll stops at every point; a hard swipe, a fast spin of the
 *   wheel or scrolling again before the last move has landed leaves the
 *   group instead of making the reader sit through all of it.
 *
 * Touch devices keep native scrolling with CSS scroll-snap (html.snap in
 * global.css), which is what their users expect.
 */

export interface SnapPoint {
  y: number;
  /** Points sharing a group can be skipped as a whole by a fast scroll */
  group?: string;
}

export interface Pager {
  /** Glide to an absolute scroll position */
  goTo(y: number): void;
  destroy(): void;
}

const GAP_MS = 180; // a pause longer than this starts a new gesture
const STALL_MS = 450; // ...but a slower, still-decaying stream is momentum
const FAST_SCREENS = 2; // one gesture this long (in screens) is "fast"
const SETTLE_MS = 220; // idle time before snapping after scrollbar drags etc.

const ease = (t: number) => {
  // fast response, long soft landing
  const out = 1 - Math.pow(1 - t, 3);
  const inOut = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  return out * 0.6 + inOut * 0.4;
};

let active: Pager | null = null;

/** Scroll to y with the pager if it is running, else natively */
export function scrollToY(y: number, reduced: boolean) {
  if (active) active.goTo(y);
  else window.scrollTo({ top: y, behavior: reduced ? "instant" : "smooth" });
}

export function createPager(opts: { points: () => SnapPoint[]; reduced: () => boolean }): Pager {
  let anim = 0;
  let animTo = 0;
  let animT0 = 0, animDur = 1;
  let writing = false; // scroll events caused by our own scrollTo
  let lastT = -1e9, lastAbs = 0, peak = 0, gDir = 0;
  let acc = 0; // distance travelled by the current gesture
  let eager = 0; // gestures started before the previous move landed
  let escaped = false; // the current gesture already left a group
  let startGroup: string | undefined; // group the current gesture began in
  let holdUntil = 0; // after leaving a group, the rest of the scroll is spent
  let settleTimer = 0;

  const vh = () => window.innerHeight;
  const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
  const blocked = () => {
    const c = document.documentElement.classList;
    return c.contains("lb-open") || c.contains("menu-open");
  };
  const points = (): SnapPoint[] => {
    const m = maxY();
    const seen = new Map<number, SnapPoint>();
    for (const p of opts.points()) {
      const y = Math.min(Math.round(p.y), m);
      if (!seen.has(y)) seen.set(y, { y, group: p.group });
    }
    if (!seen.has(m)) seen.set(m, { y: m });
    return [...seen.values()].sort((a, b) => a.y - b.y);
  };
  const pts = () => points().map((p) => p.y);
  const groupAt = (y: number) => points().find((p) => Math.abs(p.y - y) < 2)?.group;

  /** First point outside `group` in direction `dir` from `from` */
  function exitGroup(from: number, dir: number, group: string): number | null {
    const list = dir > 0 ? points() : points().reverse();
    const out = list.find((p) => (dir > 0 ? p.y > from + 2 : p.y < from - 2) && p.group !== group);
    return out ? out.y : null;
  }

  function stop() {
    if (anim) cancelAnimationFrame(anim);
    anim = 0;
  }

  function goTo(to: number) {
    stop();
    clearTimeout(settleTimer);
    to = Math.max(0, Math.min(maxY(), Math.round(to)));
    const from = window.scrollY;
    const d = to - from;
    animTo = to;
    if (Math.abs(d) < 1) return;
    if (opts.reduced()) {
      writing = true;
      window.scrollTo({ top: to, behavior: "instant" });
      return;
    }
    const dur = Math.min(1250, 760 + Math.abs(d) * 0.12);
    const t0 = performance.now();
    animT0 = t0;
    animDur = dur;
    const frame = (now: number) => {
      // rAF time can be a little before t0: never step backwards
      const t = Math.min(1, Math.max(0, (now - t0) / dur));
      writing = true;
      window.scrollTo({ top: from + d * ease(t), behavior: "instant" });
      anim = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    anim = requestAnimationFrame(frame);
  }

  /** Next resting place from `from` in direction `dir` */
  function next(from: number, dir: number): number | null {
    const p = pts();
    const h = vh();
    if (dir > 0) {
      const n = p.find((y) => y > from + 2);
      if (n === undefined) return null;
      // inside a section taller than the screen: page through it
      return n - from > h * 1.08 ? from + h * 0.85 : n;
    }
    const prev = [...p].reverse().find((y) => y < from - 2);
    if (prev === undefined) return null;
    return from - prev > h * 1.08 ? from - h * 0.85 : prev;
  }

  function step(dir: number) {
    const from = anim ? animTo : window.scrollY;
    const to = next(from, dir);
    if (to !== null) goTo(to);
  }

  /** Leave the group the current move is heading into or through */
  function escape(dir: number) {
    const from = anim ? animTo : window.scrollY;
    const g = groupAt(from) ?? groupAt(window.scrollY);
    if (!g) return false;
    const to = exitGroup(from, dir, g);
    if (to === null) return false;
    escaped = true;
    goTo(to);
    holdUntil = performance.now() + animDur * 0.85;
    return true;
  }

  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey || blocked()) return;
    // let sideways scrolling through the project rail stay native
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vh() : 1);
    const a = Math.abs(d);
    if (a < 0.5) return;
    const dir = Math.sign(d);
    const now = e.timeStamp;
    const gap = now - lastT;
    // a pause starts a new gesture -- unless the stream is still decaying,
    // which is trackpad momentum delivered late by a busy main thread.
    // (Mouse wheel notches are all the same size, so they never decay.)
    let fresh = dir !== gDir || (gap > GAP_MS && (gap > STALL_MS || a >= lastAbs));
    // a new swipe rising out of the momentum tail of the previous one
    if (!fresh && a > lastAbs * 1.6 && a > 18 && lastAbs < peak * 0.45) fresh = true;
    // a duplicate right at the start of a move is part of the same intent
    const progress = anim ? (now - animT0) / animDur : 1;
    if (fresh && dir === gDir && anim && progress < 0.3) fresh = false;
    // the skim that just left a group does not carry on past the next section
    if (fresh && dir === gDir && now < holdUntil) fresh = false;
    if (fresh) {
      // scrolling again well before the last move landed = skimming
      eager = anim && dir === gDir && progress < 0.75 ? eager + 1 : 0;
      startGroup = groupAt(anim ? animTo : window.scrollY);
      peak = a;
      acc = 0;
      gDir = dir;
      escaped = false;
      if (!(eager >= 2 && startGroup && escape(dir))) step(dir);
    } else peak = Math.max(peak, a);
    acc += a;
    // a long, hard gesture inside a group carries on past the group
    if (!escaped && startGroup && acc > vh() * FAST_SCREENS) escape(dir);
    lastT = now;
    lastAbs = a;
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || blocked()) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key === " " && t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName)) return;
    let dir = 0;
    if (e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) dir = 1;
    else if (e.key === "ArrowUp" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) dir = -1;
    else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
      return;
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(maxY());
      return;
    }
    if (!dir) return;
    e.preventDefault();
    step(dir);
  };

  // scrollbar drags, find-in-page, etc: come to rest on a screen
  const onScroll = () => {
    if (writing) {
      writing = false;
      return;
    }
    if (anim) return;
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (anim) return;
      const y = window.scrollY;
      const p = pts();
      if (p.some((v) => Math.abs(v - y) < 2)) return;
      // inside a tall section is a valid place to rest
      const i = p.findLastIndex((v) => v <= y);
      const top = p[i] ?? 0, bottom = p[i + 1] ?? maxY();
      if (bottom - top > vh() * 1.08 && y < bottom - vh() + 2) return;
      const nearest = p.reduce((b, v) => (Math.abs(v - y) < Math.abs(b - y) ? v : b), p[0]!);
      goTo(nearest);
    }, SETTLE_MS);
  };
  const onDown = () => stop();

  // plain in-page links (#work, #contact) glide like everything else
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="#"]');
    const id = a?.getAttribute("href")?.slice(1);
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    goTo(el.getBoundingClientRect().top + window.scrollY);
  };

  addEventListener("wheel", onWheel, { passive: false });
  addEventListener("keydown", onKey);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("mousedown", onDown);
  addEventListener("click", onClick);

  const pager: Pager = {
    goTo,
    destroy() {
      stop();
      clearTimeout(settleTimer);
      removeEventListener("wheel", onWheel);
      removeEventListener("keydown", onKey);
      removeEventListener("scroll", onScroll);
      removeEventListener("mousedown", onDown);
      removeEventListener("click", onClick);
      if (active === pager) active = null;
    },
  };
  active = pager;
  return pager;
}
