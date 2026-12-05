import { type MouseEvent, type KeyboardEvent } from "react";
import { SERVICES } from "../../data/content";
import { scrollToStripIndex } from "../../hooks/useScrollProgress";
import SectionLabel from "../SectionLabel";

interface ServicesScrollerProps {
  /** Strip element ref — owned by the Home services section. */
  stripRef: React.RefObject<HTMLElement | null>;
  /** Index derived from scroll — single source of truth. */
  active: number;
  /** Index that was active before `active` — drives the exit animation. */
  prev: number;
  /** Scroll direction — drives the entrance/exit direction of flashcard swap. */
  direction?: "down" | "up";
  /** Optional callback when a service is explicitly selected. */
  onSelect?: (i: number) => void;
}

/**
 * The sticky panel riding the services strip — reference layout: the full
 * 8-row list on the left (active row highlighted, description expanded),
 * crossfading image on the right (desktop). The parent derives the active
 * index from the global scrollbar; clicking a row smooth-scrolls the page
 * to that service's position.
 */
export default function ServicesScroller({
  stripRef,
  active,
  prev,
  direction = "down",
  onSelect,
}: ServicesScrollerProps) {
  const steps = SERVICES.length;

  const handleClick = (i: number) => (e: MouseEvent | KeyboardEvent) => {
    e.preventDefault();
    onSelect?.(i);
    const strip = stripRef.current;
    if (strip) scrollToStripIndex(strip, i, steps);
  };

  const cardState = (i: number): string => {
    if (i === active) return "services-card-active";
    if (i === prev && prev !== active) {
      return direction === "down"
        ? "services-card-exit-up"
        : "services-card-exit-down";
    }
    return i > active ? "services-card-enter-down" : "services-card-enter-up";
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between">
      <div className="container pt-4 sm:pt-6">
        <SectionLabel number="03" label="What We Do" light />
      </div>

      <div className="container my-auto py-2 sm:py-4">
        {/* 2-column grid: Left heading + list, Right image spanning top of heading to bottom of list */}
        <div className="grid w-full grid-cols-1 gap-1 sm:gap-4 lg:grid-cols-12 lg:gap-12 items-stretch">
          {/* Left column — heading at top, accordion rows, bottom border at bottom */}
          <div className="flex justify-center lg:col-span-7">
            <div className="w-full max-w-[52rem] flex flex-col justify-between">
              <div>
                <h2 className="text-heading text-light mb-8 sm:mb-10 lg:mb-6 leading-none">
                  Services
                </h2>
                <div>
                  {SERVICES.map((service, i) => (
                    <div
                      key={service.num}
                      role="button"
                      tabIndex={0}
                      aria-expanded={i === active}
                      className={`service-item border-t border-border-dark cursor-pointer py-3 sm:py-4 lg:py-2.5 transition-colors duration-300 ${
                        i === active ? "" : "group"
                      }`}
                      onClick={handleClick(i)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ")
                          handleClick(i)(e);
                      }}
                    >
                      <div className="flex items-start gap-3 sm:gap-5">
                        <span
                          className={`text-[0.6875rem] sm:text-label mt-0.5 sm:mt-1 shrink-0 transition-colors duration-300 ${
                            i === active
                              ? "text-earth-light font-medium"
                              : "text-light/30"
                          }`}
                        >
                          {service.num}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className={`text-[0.9375rem] sm:text-base lg:text-xl font-medium leading-snug transition-colors duration-300 ${
                                i === active
                                  ? "text-earth-light"
                                  : "text-light/80 group-hover:text-light"
                              }`}
                            >
                              {service.name}
                            </h3>
                            <span
                              aria-hidden="true"
                              className={`text-xs sm:text-label inline-block shrink-0 transition-all duration-300 ${
                                i === active
                                  ? "rotate-90 text-earth-light opacity-100"
                                  : "text-light/30 opacity-60 group-hover:opacity-100 group-hover:text-light"
                              }`}
                            >
                              →
                            </span>
                          </div>

                          {/* Expandable Accordion Body (CSS Grid 0fr -> 1fr) */}
                          <div
                            className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                              i === active
                                ? "grid-rows-[1fr] opacity-100 mt-1 pb-1 sm:mt-1.5"
                                : "grid-rows-[0fr] opacity-0 mt-0 pb-0 pointer-events-none"
                            }`}
                          >
                            <div className="overflow-hidden min-h-0">
                              <p className="text-body text-light/50 max-w-lg text-xs sm:text-sm md:text-base leading-relaxed mb-1 sm:mb-2 line-clamp-2 lg:h-12">
                                {service.desc}
                              </p>
                              {/* Mobile-only image inside accordion */}
                              <div className="lg:hidden relative w-full aspect-[4/3] max-h-56 sm:max-h-72 mt-3 mb-3 overflow-hidden rounded-sm border border-border-dark/60 bg-dark-light shadow-sm flex-shrink-0">
                                <img
                                  src={service.image}
                                  alt={service.name}
                                  loading="lazy"
                                  className="absolute inset-0 w-full h-full object-cover"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <div className="border-t border-border-dark" />
                </div>
              </div>
            </div>
          </div>

          {/* Right column — Image panel aligned with top of Services heading and bottom of accordion */}
          <div className="hidden lg:col-span-5 lg:flex lg:justify-center">
            <div className="services-img-track">
              {SERVICES.map((service, i) => (
                <img
                  key={service.num}
                  src={service.image}
                  alt={service.name}
                  loading="lazy"
                  className={`services-card ${cardState(i)}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
