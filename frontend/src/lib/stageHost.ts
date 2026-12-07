/**
 * Shares one lazily-loaded 3D stage between the sections that show it.
 * The most recently visible host owns the canvas; when no host is visible
 * the render loop stops.
 */
import type { ChapterState, Layout, Stage } from "../three/stage";

let stagePromise: Promise<Stage | null> | null = null;

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Resolves once the page has painted and the main thread is free */
function idle(): Promise<void> {
  return new Promise((done) => {
    const go = () => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 700 }) : setTimeout(done, 120));
    requestAnimationFrame(() => setTimeout(go, 0));
  });
}

export function loadStage(): Promise<Stage | null> {
  if (!stagePromise) {
    // the 3D code downloads at once, in parallel with everything else; it is
    // only set up after the page is on screen, so text and photos come first
    stagePromise = webglAvailable()
      ? Promise.all([import("../three/stage"), idle()])
          .then(([m]) => m.createStage())
          .then((s) => {
            (window as unknown as { __stage?: Stage }).__stage = s;
            return s;
          })
          .catch((e) => {
            console.error(e);
            return null;
          })
      : Promise.resolve(null);
  }
  return stagePromise;
}

export interface HostEntry {
  el: HTMLElement;
  layout: () => Layout;
  state: () => ChapterState;
  /** This host may play the build-up intro the first time it is shown */
  intro?: boolean;
}

const visible: HostEntry[] = [];
let current: HostEntry | null = null;
let lastEl: HTMLElement | null = null;

async function refresh() {
  const stage = await loadStage();
  if (!stage) return;
  const top = visible[visible.length - 1] ?? null;
  if (!top) {
    stage.setActive(false);
    return;
  }
  if (top !== current) {
    // moving the canvas to another section: show that section's state at
    // once instead of animating from wherever the other section left it
    const moved = lastEl !== null ? lastEl !== top.el : !top.intro;
    current = top;
    lastEl = top.el;
    stage.attach(top.el, top.layout());
    stage.setState(top.state(), moved);
  }
  stage.setActive(true);
}

export function hostVisible(entry: HostEntry, isVisible: boolean) {
  const i = visible.indexOf(entry);
  if (isVisible && i < 0) visible.push(entry);
  if (!isVisible && i >= 0) visible.splice(i, 1);
  if (!isVisible && current === entry) current = null;
  void refresh();
}

export function isCurrent(entry: HostEntry) {
  return current === entry;
}

/** Re-apply a host's layout (e.g. after crossing the mobile breakpoint) */
export async function relayout(entry: HostEntry) {
  const stage = await loadStage();
  if (stage && current === entry) stage.attach(entry.el, entry.layout());
}
