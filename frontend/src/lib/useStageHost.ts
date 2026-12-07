import { useCallback, useEffect, useRef } from "react";
import { hostVisible, isCurrent, loadStage, relayout, type HostEntry } from "./stageHost";
import type { ChapterState, Layout, Stage } from "../three/stage";

interface Options {
  layout: (mobile: boolean) => Layout;
  /** Chapter position to show (0 = finished building, 1..8 = services) */
  progress: () => number;
  /** This host plays the build-up intro the first time it shows */
  intro?: boolean;
  onNoGL?: () => void;
}

const MOBILE = "(max-width: 860px)";

/**
 * Lets a section show the shared 3D stage. Returns `push(progress)` for
 * sections that drive the model from their scroll position.
 */
export function useStageHost(el: React.RefObject<HTMLElement | null>, opts: Options) {
  const stageRef = useRef<Stage | null>(null);
  const entryRef = useRef<HostEntry | null>(null);
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });

  useEffect(() => {
    const host = el.current;
    if (!host) return;
    const mq = matchMedia(MOBILE);
    let stateAt: typeof import("../three/stage").stateAt | null = null;
    const scratch: ChapterState = { T: 0, pose: { az: 0, el: 0, dist: 0, tx: 0, ty: 0, tz: 0 }, dusk: 0, ghost: 0, overlay: 0, loop: 0, loopW: 0, spin: 0, sway: 0 };
    const entry: HostEntry = {
      el: host,
      layout: () => optsRef.current.layout(mq.matches),
      state: () => stateAt!(optsRef.current.progress(), scratch),
      intro: optsRef.current.intro,
    };
    entryRef.current = entry;
    let alive = true;
    let io: IntersectionObserver | null = null;
    const onMq = () => void relayout(entry);
    mq.addEventListener("change", onMq);
    // the framing depends on the screen size, so re-send it after a resize
    let rz = 0;
    const onResize = () => {
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(onMq);
    };
    addEventListener("resize", onResize);
    loadStage().then(async (s) => {
      if (!alive) return;
      if (!s) {
        optsRef.current.onNoGL?.();
        return;
      }
      const m = await import("../three/stage");
      if (!alive) return;
      stateAt = m.stateAt;
      stageRef.current = s;
      io = new IntersectionObserver(([e]) => hostVisible(entry, !!e?.isIntersecting));
      io.observe(host);
    });
    return () => {
      alive = false;
      mq.removeEventListener("change", onMq);
      removeEventListener("resize", onResize);
      cancelAnimationFrame(rz);
      io?.disconnect();
      hostVisible(entry, false);
      stageRef.current = null;
    };
  }, [el]);

  return useCallback((p: number, instant = false) => {
    const s = stageRef.current, e = entryRef.current;
    if (s && e && isCurrent(e)) s.setProgress(p, instant);
  }, []);
}
