/**
 * The page's handle on the 3D stage. One canvas for the whole site; it can
 * move between hosts (the build story and the contact section).
 *
 * Where the browser allows it, the canvas is handed to a worker
 * (OffscreenCanvas) and all 3D work runs there (stage.worker.ts), so loading
 * the model, compiling shaders and drawing frames never block scrolling,
 * typing or the page's own animations. Otherwise the same code (core.ts) runs
 * on the page.
 */
import type { Core, CoreOptions, StageMsg, Stats } from "./core";
import type { ChapterState, Layout } from "./states";

export * from "./states";
export type { Stats } from "./core";

export interface Stage {
  attach(host: HTMLElement, layout: Layout): void;
  setState(s: ChapterState, instant?: boolean): void;
  /** Follow the scroll position through the chapters (see stateAt) */
  setProgress(p: number, instant?: boolean): void;
  setActive(on: boolean): void;
  /** Frame rate, build clock and draw stats, for tests */
  stats(): Stats;
  dispose(): void;
}

const MOBILE = "(max-width: 860px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

/** The worker the home page's HTML starts early (scripts/prerender.mjs),
 *  with its canvas and the messages it sent before this code loaded */
interface Boot {
  worker: Worker;
  canvas: HTMLCanvasElement;
  queue: unknown[];
}

/** Resolves once the page has painted and the main thread is free */
function idle(): Promise<void> {
  return new Promise((done) => {
    const go = () => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 700 }) : setTimeout(done, 120));
    requestAnimationFrame(() => setTimeout(go, 0));
  });
}

function makeCanvas() {
  const c = document.createElement("canvas");
  c.setAttribute("aria-hidden", "true");
  c.className = "stage-canvas";
  // the 3D core fades it in once its first frames are drawn
  c.style.opacity = "0";
  return c;
}

interface Backend {
  send(m: StageMsg): void;
  stats(): Stats;
  stop(): void;
}

/** Messages from the worker (stage.worker.ts) */
type FromWorker =
  | { type: "fade"; o: number }
  | { type: "stats"; stats: Stats }
  | { type: "ready"; stats: Stats }
  | { type: "error"; error: string };

/** Runs the stage in a worker (a new one, or the one the page started
 *  early); resolves once the first frame's shaders are built */
function inWorker(canvas: HTMLCanvasElement, opts: CoreOptions, onFade: (o: number) => void, boot?: Boot): Promise<Backend> {
  return new Promise((resolve, reject) => {
    const worker = boot?.worker ?? new Worker(new URL("./stage.worker.ts", import.meta.url), { type: "module" });
    let stats: Stats = { fps: 0, T: 0, settled: false, calls: 0, programs: 0 };
    const backend: Backend = {
      send: (m) => worker.postMessage(m),
      stats: () => stats,
      stop: () => worker.terminate(),
    };
    const onMessage = (m: FromWorker) => {
      if (m.type === "fade") onFade(m.o);
      else if (m.type === "stats") stats = m.stats;
      else if (m.type === "ready") {
        stats = m.stats;
        resolve(backend);
      } else if (m.type === "error") {
        worker.terminate();
        reject(new Error(m.error));
      }
    };
    worker.onmessage = (e: MessageEvent<FromWorker>) => onMessage(e.data);
    worker.onerror = (e) => {
      worker.terminate();
      reject(e);
    };
    if (boot) {
      // already running: catch up on what it said so far
      (boot.queue.splice(0) as FromWorker[]).forEach(onMessage);
      return;
    }
    const off = canvas.transferControlToOffscreen();
    worker.postMessage({ type: "init", canvas: off, opts }, [off]);
  });
}

/** Runs the stage on the page (browsers without OffscreenCanvas) */
async function onPage(canvas: HTMLCanvasElement, opts: CoreOptions, onFade: (o: number) => void): Promise<Backend> {
  const { createCore, handle } = await import("./core");
  const core: Core = await createCore(canvas, opts, onFade);
  return { send: (m) => handle(core, m), stats: () => core.stats(), stop: () => {} };
}

export async function createStage(): Promise<Stage> {
  const reducedMq = matchMedia(REDUCED);
  const opts: CoreOptions = { mobile: matchMedia(MOBILE).matches, dpr: devicePixelRatio || 1, reduced: reducedMq.matches };
  const w = window as { __stageBoot?: Boot };
  const boot = w.__stageBoot;
  delete w.__stageBoot;
  let canvas = boot?.canvas ?? makeCanvas();
  // The first frame fades in here, in CSS, so the fade keeps going while the
  // 3D core is busy building the rest (see core.ts); later dissolves follow
  // the core frame by frame
  let first = true;
  const fader = (o: number) => {
    if (first) {
      first = false;
      const c = canvas;
      void getComputedStyle(c).opacity; // start the transition from 0
      c.style.transition = "opacity 0.3s ease";
      c.addEventListener("transitionend", () => (c.style.transition = ""), { once: true });
    }
    canvas.style.opacity = o >= 1 ? "" : o.toFixed(3);
  };

  let backend: Backend;
  const workers = typeof Worker !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
  try {
    if (!workers) throw new Error("no OffscreenCanvas");
    backend = await inWorker(canvas, opts, fader, boot);
  } catch {
    // a canvas handed to a worker cannot be used here: start over with a new
    // one. On the page, the 3D is only set up once the page is on screen.
    canvas = makeCanvas();
    await idle();
    backend = await onPage(canvas, opts, fader);
  }

  let host: HTMLElement | null = null;
  let W = 0, H = 0;
  const resize = () => {
    if (!host) return;
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === W && h === H) return;
    W = w; H = h;
    backend.send({ type: "resize", w, h });
  };
  const ro = new ResizeObserver(resize);
  // browser zoom or a move to another screen changes the pixel density
  let dpr = devicePixelRatio || 1;
  const onWin = () => {
    const d = devicePixelRatio || 1;
    if (d !== dpr) backend.send({ type: "dpr", dpr: (dpr = d) });
  };
  addEventListener("resize", onWin);
  const onReduced = () => backend.send({ type: "reduced", on: reducedMq.matches });
  reducedMq.addEventListener("change", onReduced);

  return {
    attach(el, layout) {
      if (host !== el) {
        if (host) ro.unobserve(host);
        host = el;
        el.appendChild(canvas);
        ro.observe(el);
        W = H = 0;
      }
      resize();
      backend.send({ type: "layout", l: layout });
    },
    setState: (s, instant) => backend.send({ type: "state", s, instant }),
    setProgress: (p, instant) => backend.send({ type: "progress", p, instant }),
    setActive: (on) => backend.send({ type: "active", on }),
    stats: () => backend.stats(),
    dispose() {
      backend.send({ type: "dispose" });
      backend.stop();
      ro.disconnect();
      removeEventListener("resize", onWin);
      reducedMq.removeEventListener("change", onReduced);
      canvas.remove();
    },
  };
}
