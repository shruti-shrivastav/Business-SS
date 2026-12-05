import { useState, useEffect, useCallback, useRef } from "react";
import type { ProjectImage } from "../data/projects";
import { useReducedMotion } from "../hooks/useReducedMotion";
import SmartImage from "./SmartImage";
import ImageLightbox from "./ImageLightbox";

interface ProjectSlideshowProps {
  images: ProjectImage[];
  alt?: string;
  className?: string;
  loading?: "eager" | "lazy";
  intervalMs?: number;
}

/**
 * ProjectSlideshow
 *
 * Requirements:
 * - Initially displays only the primary (front) image.
 * - Automatically advances to the next photograph every ~2.5s.
 * - Smooth 500ms crossfade between photographs.
 * - Only ONE image visually displayed at any time (no vertical stacking).
 * - Left and Right manual navigation arrows with circular wrapping.
 * - Manual arrow clicks immediately switch image, reset the 2.5s interval,
 *   and do NOT trigger the lightbox (stopPropagation).
 * - Pauses on hover, on keyboard focus, when lightbox is open, and when tab is hidden.
 * - Resumes cycling from the current image when unhovered.
 * - Clicking the image opens the full-screen lightbox at that exact photograph.
 * - Lightbox and slideshow are strictly synchronized (single source of truth).
 * - Projects with only 1 image remain completely static with arrows hidden.
 */
export default function ProjectSlideshow({
  images,
  alt = "Project photograph",
  className = "",
  loading = "lazy",
  intervalMs = 2500,
}: ProjectSlideshowProps) {
  const reducedMotion = useReducedMotion();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== "undefined" ? document.hidden : false,
  );
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  const total = images.length;

  // Preload upcoming image
  useEffect(() => {
    if (total > 1 && typeof window !== "undefined") {
      const nextIdx = (currentIndex + 1) % total;
      if (images[nextIdx]?.src) {
        const img = new Image();
        img.src = images[nextIdx].src;
      }
    }
  }, [currentIndex, total, images]);

  // Tab visibility detection
  useEffect(() => {
    const onVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  // Circular navigation functions
  const goToNext = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((current) => {
      setPrevIndex(current);
      return (current + 1) % total;
    });
  }, [total]);

  const goToPrev = useCallback(() => {
    if (total <= 1) return;
    setCurrentIndex((current) => {
      setPrevIndex(current);
      return (current - 1 + total) % total;
    });
  }, [total]);

  const goToIndex = useCallback(
    (index: number) => {
      if (total <= 1 || index === currentIndex) return;
      setPrevIndex(currentIndex);
      setCurrentIndex(index);
    },
    [total, currentIndex],
  );

  // Clear transition timer when settled
  useEffect(() => {
    if (currentIndex !== prevIndex) {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
      transitionTimerRef.current = window.setTimeout(() => {
        setPrevIndex(currentIndex);
      }, 500);
    }
    return () => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, [currentIndex, prevIndex]);

  // Pause conditions
  const isPaused =
    reducedMotion ||
    isHovered ||
    isFocused ||
    isTabHidden ||
    isLightboxOpen ||
    total <= 1;

  // 2.5s Automatic Interval Timer (re-arms after each index change)
  useEffect(() => {
    if (isPaused) return undefined;

    const timer = window.setInterval(() => {
      goToNext();
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPaused, intervalMs, currentIndex, goToNext]);

  // Handle opening lightbox
  const handleOpenLightbox = () => {
    setIsLightboxOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleOpenLightbox();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goToNext();
    }
  };

  // If no images, return placeholder
  if (total === 0) {
    return <div className={`relative h-full w-full bg-muted/10 ${className}`} />;
  }

  // If single image or reduced motion, render static single image
  if (total <= 1 || reducedMotion) {
    const singleImage = images[0];
    return (
      <>
        <div
          className={`relative h-full w-full overflow-hidden cursor-zoom-in ${className}`}
          tabIndex={0}
          role="button"
          aria-label={`View full image of ${alt}`}
          onClick={handleOpenLightbox}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOpenLightbox();
            }
          }}
        >
          {singleImage && (
            <SmartImage
              src={singleImage.src}
              alt={singleImage.alt || alt}
              className="img-cover h-full w-full"
              loading={loading}
            />
          )}
        </div>

        <ImageLightbox
          images={images}
          currentIndex={0}
          isOpen={isLightboxOpen}
          onClose={() => setIsLightboxOpen(false)}
          onIndexChange={() => {}}
          title={alt}
        />
      </>
    );
  }

  const baseImg = images[prevIndex] || images[0];
  const activeImg = images[currentIndex] || images[0];

  return (
    <>
      <div
        className={`group relative h-full w-full overflow-hidden select-none outline-none cursor-zoom-in ${className}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`${alt} image slideshow`}
        onClick={handleOpenLightbox}
        onKeyDown={handleKeyDown}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      >
        {/* Base Layer: shows previous image during crossfade */}
        <div className="absolute inset-0 h-full w-full z-0 pointer-events-none">
          {baseImg && (
            <SmartImage
              src={baseImg.src}
              alt={baseImg.alt || alt}
              className="img-cover h-full w-full"
              loading="lazy"
            />
          )}
        </div>

        {/* Active Layer: incoming image smoothly crossfading in */}
        {currentIndex !== prevIndex ? (
          <div
            key={currentIndex}
            className="absolute inset-0 h-full w-full z-10 pointer-events-none slideshow-fade-in"
          >
            {activeImg && (
              <SmartImage
                src={activeImg.src}
                alt={activeImg.alt || alt}
                className="img-cover h-full w-full"
                loading="eager"
              />
            )}
          </div>
        ) : (
          <div className="absolute inset-0 h-full w-full z-10 pointer-events-none">
            {activeImg && (
              <SmartImage
                src={activeImg.src}
                alt={activeImg.alt || alt}
                className="img-cover h-full w-full"
                loading={currentIndex === 0 ? loading : "lazy"}
              />
            )}
          </div>
        )}

        {/* Manual Left Navigation Arrow */}
        <button
          type="button"
          aria-label="Previous photograph"
          onClick={(e) => {
            e.stopPropagation();
            goToPrev();
          }}
          className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-dark/75 text-light backdrop-blur-xs transition-all duration-300 hover:bg-earth hover:text-white hover:scale-110 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-earth/80 shadow-md opacity-90 sm:opacity-75 group-hover:opacity-100"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        {/* Manual Right Navigation Arrow */}
        <button
          type="button"
          aria-label="Next photograph"
          onClick={(e) => {
            e.stopPropagation();
            goToNext();
          }}
          className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-dark/75 text-light backdrop-blur-xs transition-all duration-300 hover:bg-earth hover:text-white hover:scale-110 active:scale-95 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-earth/80 shadow-md opacity-90 sm:opacity-75 group-hover:opacity-100"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        {/* Image Counter Pill */}
        <div className="absolute bottom-3 right-3 z-20 px-2.5 py-1 rounded-xs bg-dark/80 backdrop-blur-xs text-light text-[0.625rem] font-mono tracking-wider pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
          {currentIndex + 1} / {total}
        </div>
      </div>

      {/* Lightbox — Synchronized with current slide */}
      <ImageLightbox
        images={images}
        currentIndex={currentIndex}
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        onIndexChange={goToIndex}
        title={alt}
      />
    </>
  );
}
