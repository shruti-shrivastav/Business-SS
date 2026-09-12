import { useEffect, useRef, useState } from "react";
import ServicesScroller from "../../components/services/ServicesScroller";
import { useScrollProgress } from "../../hooks/useScrollProgress";
import { SERVICES } from "../../data/content";

/**
 * Services section — reference layout (heading, full list left, image right)
 * driven by the global scrollbar: the section is an N×100dvh strip on desktop
 * (one wheel tick = one service) and N×50dvh on mobile (a normal swipe advances
 * 1–2 services instead of requiring a full screen-height drag). A sticky panel
 * rides the strip and the fraction scrolled picks the active service.
 */
export default function ServicesSection() {
  const stripRef = useRef<HTMLDivElement>(null);
  const steps = SERVICES.length;
  const { index: scrollIndex } = useScrollProgress(stripRef, steps);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const lockTimerRef = useRef<number | null>(null);

  const isLocked = targetIndex !== null && targetIndex !== scrollIndex;
  const activeIndex = isLocked ? targetIndex : scrollIndex;

  const [prev, setPrev] = useState(0);
  const prevRef = useRef(0);
  const [direction, setDirection] = useState<"down" | "up">("down");

  useEffect(() => {
    if (activeIndex !== prevRef.current) {
      setDirection(activeIndex >= prevRef.current ? "down" : "up");
      setPrev(prevRef.current);
      prevRef.current = activeIndex;
    }
  }, [activeIndex]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, []);

  const handleSelectService = (i: number) => {
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    setTargetIndex(i);
    lockTimerRef.current = window.setTimeout(() => {
      setTargetIndex(null);
      lockTimerRef.current = null;
    }, 700);
  };

  return (
    <section id="services" data-snap className="bg-dark relative">
      {/* Strip: responsive dvh per step — see .services-strip in index.css */}
      <div
        ref={stripRef}
        style={{ "--services-steps": steps } as React.CSSProperties}
        className="services-strip relative"
      >
        {/* Snap markers at each service's band CENTER — service k's index
            band is [k/steps, (k+1)/steps) of the scrollable span, so a marker
            at (k + 0.5)/steps lands solidly inside service k's range instead
            of on the flip boundary (which made the first item overstay and
            the last one unreachable when pixel rounding fell short). */}
        {SERVICES.slice(1).map((service, i) => (
          <div
            key={service.num}
            data-snap
            aria-hidden="true"
            className="pointer-events-none absolute left-0 h-px w-0"
            style={{
              top: `${((i + 1.5) * (steps - 1) * 100) / (steps * steps)}%`,
            }}
          />
        ))}

        <div className="services-sticky">
          <ServicesScroller
            stripRef={stripRef}
            active={activeIndex}
            prev={prev}
            direction={direction}
            onSelect={handleSelectService}
          />
        </div>
      </div>
    </section>
  );
}
