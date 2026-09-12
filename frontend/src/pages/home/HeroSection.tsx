import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { HOME_IMAGES } from "../../data/content";
import SmartImage from "../../components/SmartImage";

/**
 * Hero — full-bleed image with scrims and a staggered text entrance
 * (transform-only GSAP; skipped under prefers-reduced-motion).
 */
export default function HeroSection() {
  const rootRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".hero-title > span > span",
        { y: 80 },
        { y: 0, duration: 1.2, ease: "power3.out", stagger: 0.1, delay: 0.3 },
      );
      gsap.fromTo(
        ".hero-subtitle",
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: 0.8 },
      );
      gsap.fromTo(
        ".hero-cta",
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay: 1 },
      );
      gsap.fromTo(
        ".hero-image",
        { scale: 1.15, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.8, ease: "power2.out", delay: 0.1 },
      );
    }, rootRef);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      ref={rootRef}
      data-snap
      className="relative flex min-h-dvh items-end overflow-hidden"
    >
      <div className="absolute inset-0">
        <SmartImage
          src={HOME_IMAGES.hero}
          alt="Architectural construction site"
          className="hero-image img-cover"
          loading="eager"
        />
        <div className="from-dark/85 via-dark/45 to-dark/15 absolute inset-0 bg-gradient-to-t" />
        {/* top scrim keeps the nav readable over bright skies */}
        <div className="from-dark/95 via-dark/60 absolute inset-x-0 top-0 h-44 bg-gradient-to-b to-transparent" />
      </div>

      <div className="container relative z-10 pb-16 md:pb-24">
        <h1 className="hero-title text-display text-light max-w-5xl mb-6">
          <span className="inline-block overflow-hidden">
            <span className="inline-block">We Build</span>
          </span>{" "}
          <span className="inline-block overflow-hidden">
            <span className="inline-block">What You</span>
          </span>{" "}
          <span className="inline-block overflow-hidden">
            <span className="inline-block text-earth-light">Design.</span>
          </span>
        </h1>
        <p className="hero-subtitle text-body-lg text-light/70 max-w-xl mb-10">
          Construction and execution for industrial, residential and commercial
          projects.
        </p>
        <div className="hero-cta flex flex-wrap gap-4">
          <a href="#work" className="btn btn-primary">
            View Projects →
          </a>
          <a
            href="#contact"
            className="border-light/30 text-light hover:bg-light/10 btn px-5 py-2.5 transition-all"
          >
            Start a Project →
          </a>
        </div>
      </div>
    </section>
  );
}
