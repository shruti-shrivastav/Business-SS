import { memo, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../lib/hooks";

/**
 * Background wall of site photographs: brick-bond rows drifting sideways in
 * alternating directions. One set per chapter; sets cross-fade. Rows move
 * with CSS transforms only, so the main thread stays free.
 *
 * An id "video:<name>" is a muted, looping site clip (public/videos, made by
 * scripts/videos.py) instead of a photo.
 *
 *   |----|----|-----|
 *   --|----|----|----
 */
interface Props {
  sets: readonly (readonly string[])[];
  active: number;
  rows?: number;
}

const VIDEO = "video:";
const tileSrc = (id: string) => (id.startsWith(VIDEO) ? `/videos/${id.slice(VIDEO.length)}.webp` : `/thumbs/${id}.webp`);

/** A clip tile: plays only while its chapter is showing and it is on
 *  screen (the rows drift), so few decode at once. Poster until then. */
function WallVideo({ name, on }: { name: string; on: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [inView, setInView] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => setInView(!!e?.isIntersecting));
    io.observe(v);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (on && inView && !reduced) {
      v.muted = true; // autoplay needs it set as a property
      void v.play().catch(() => {});
    } else v.pause();
  }, [on, inView, reduced]);
  return (
    <video ref={ref} poster={tileSrc(VIDEO + name)} muted loop playsInline preload="none" disablePictureInPicture width={520} height={390}>
      <source src={`/videos/${name}.webm`} type='video/webm; codecs="av01.0.04M.08"' />
      <source src={`/videos/${name}.mp4`} type='video/mp4; codecs="avc1.64001F"' />
    </video>
  );
}

function rowItems(list: readonly string[], row: number, perRow: number) {
  const out: string[] = [];
  for (let i = 0; i < perRow; i++) out.push(list[(row * 4 + i) % list.length]!);
  return out;
}

function PhotoGrid({ sets, active, rows = 3 }: Props) {
  // mount a set's images once it is near the active chapter, then keep them.
  // Until the page has settled only the visible set loads, so the photos
  // never compete with the text and the 3D model for the first paint.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 2500);
    return () => clearTimeout(t);
  }, []);
  const [mounted, setMounted] = useState<Set<number>>(() => new Set([active]));
  const near = settled ? [active - 1, active, active + 1] : [active];
  const need = near.filter((i) => i >= 0 && i < sets.length && !mounted.has(i));
  if (need.length) {
    const next = new Set(mounted);
    need.forEach((i) => next.add(i));
    setMounted(next);
  }

  // a set fades in only once its photos are downloaded and decoded, so they
  // arrive together instead of popping in one by one
  const [ready, setReady] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    let alive = true;
    mounted.forEach((si) => {
      if (ready.has(si)) return;
      const urls = new Set<string>();
      for (let r = 0; r < rows; r++) rowItems(sets[si]!, r, 6).forEach((id) => urls.add(tileSrc(id)));
      void Promise.all(
        [...urls].map((u) => {
          const img = new Image();
          img.src = u;
          return img.decode().catch(() => {});
        }),
      ).then(() => alive && setReady((prev) => (prev.has(si) ? prev : new Set(prev).add(si))));
    });
    return () => {
      alive = false;
    };
  }, [mounted, ready, rows, sets]);

  return (
    <div className="pgrid" aria-hidden="true">
      {sets.map((list, si) => (
        <div key={si} className={`pg-set${si === active ? " on" : ""}${ready.has(si) ? " ready" : ""}`}>
          {mounted.has(si) &&
            Array.from({ length: rows }, (_, r) => {
              const items = rowItems(list, r, 6);
              return (
                <div key={r} className={`pg-row ${r % 2 ? "rev" : ""}`} style={{ animationDuration: `${70 + r * 14}s` }}>
                  {[...items, ...items].map((id, i) =>
                    id.startsWith(VIDEO) ? (
                      <WallVideo key={i} name={id.slice(VIDEO.length)} on={si === active} />
                    ) : (
                      <img key={i} src={tileSrc(id)} alt="" width={520} height={390} decoding="async" fetchPriority="low" draggable={false} />
                    ),
                  )}
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}

export default memo(PhotoGrid);
