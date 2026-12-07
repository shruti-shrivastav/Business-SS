import { memo, useEffect, useState } from "react";

/**
 * Background wall of site photographs: brick-bond rows drifting sideways in
 * alternating directions. One set per chapter; sets cross-fade. Rows move
 * with CSS transforms only, so the main thread stays free.
 *
 *   |----|----|-----|
 *   --|----|----|----
 */
interface Props {
  sets: readonly (readonly string[])[];
  active: number;
  rows?: number;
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
      for (let r = 0; r < rows; r++) rowItems(sets[si]!, r, 6).forEach((id) => urls.add(`/thumbs/${id}.webp`));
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
                  {[...items, ...items].map((id, i) => (
                    <img key={i} src={`/thumbs/${id}.webp`} alt="" width={520} height={390} decoding="async" fetchPriority="low" draggable={false} />
                  ))}
                </div>
              );
            })}
        </div>
      ))}
    </div>
  );
}

export default memo(PhotoGrid);
