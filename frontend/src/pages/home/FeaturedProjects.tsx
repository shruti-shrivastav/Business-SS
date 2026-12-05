import { Link } from "react-router-dom";
import { useRef, useState, useEffect, useCallback } from "react";
import type { Project } from "../../types/project";
import { formatProjectCategory, formatProjectArea } from "../../types/project";
import SectionLabel from "../../components/SectionLabel";
import SmartImage from "../../components/SmartImage";
import ImageLightbox from "../../components/ImageLightbox";

interface FeaturedProjectsProps {
  projects: Project[];
  state: "loading" | "ready" | "failed";
}

/** "Our Work" section (id="projects") with horizontally scrollable project cards. */
export default function FeaturedProjects({
  projects,
  state,
}: FeaturedProjectsProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const checkScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener("resize", checkScroll);
    return () => window.removeEventListener("resize", checkScroll);
  }, [checkScroll, projects]);

  const scrollTrack = (dir: "left" | "right") => {
    const el = trackRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.75;
    el.scrollBy({
      left: dir === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="projects"
      data-snap
      className="bg-light relative min-h-dvh flex flex-col pt-18 pb-6 md:pb-10"
    >
      <div className="container pt-4 sm:pt-6">
        <SectionLabel number="02" label="Selected Projects" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-heading text-dark leading-none">Our Work</h2>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/projects"
              className="text-label text-dark/70 hover:text-earth font-medium tracking-wider uppercase transition-colors hidden sm:inline-block"
            >
              View All Projects →
            </Link>

            {/* Trackpad / Arrow buttons */}
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                aria-label="Scroll projects left"
                onClick={() => scrollTrack("left")}
                disabled={!canScrollLeft}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-dark/70 hover:text-dark hover:border-dark transition-all disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Scroll projects right"
                onClick={() => scrollTrack("right")}
                disabled={!canScrollRight}
                className="w-10 h-10 rounded-full border border-border flex items-center justify-center text-dark/70 hover:text-dark hover:border-dark transition-all disabled:opacity-20 disabled:pointer-events-none cursor-pointer"
              >
                →
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center min-h-0 py-4">
        {/* Horizontal Scrollable Projects Track */}
        {state === "loading" ? (
          <FeaturedSkeleton />
        ) : projects.length > 0 ? (
          <div className="container">
            <div
              ref={trackRef}
              onScroll={checkScroll}
              className="flex gap-4 sm:gap-6 lg:gap-8 overflow-x-auto scrollbar-none snap-x snap-mandatory py-4 -mx-4 px-4 sm:mx-0 sm:px-0"
              style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            >
              {projects.map((project, i) => (
                <div
                  key={project.id}
                  className="w-[82vw] sm:w-[360px] md:w-[400px] lg:w-[440px] shrink-0 snap-start group flex flex-col justify-between rounded-sm border border-border/80 bg-background/60 hover:bg-background hover:border-dark/40 transition-all duration-300 p-4 sm:p-5 shadow-xs"
                >
                  <div>
                    {/* Project Image */}
                    <div
                      className="aspect-[16/10] w-full overflow-hidden rounded-xs bg-muted/10 relative mb-4 cursor-zoom-in"
                      tabIndex={0}
                      role="button"
                      aria-label={`View full photographs of ${project.title}`}
                      onClick={() => {
                        setSelectedProject(project);
                        setSelectedImageIndex(0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProject(project);
                          setSelectedImageIndex(0);
                        }
                      }}
                    >
                      {project.images.length > 0 && (
                        <SmartImage
                          src={project.images[0]?.src}
                          alt={project.images[0]?.alt ?? project.title}
                          className="img-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                      )}
                      <span className="absolute top-2.5 left-2.5 bg-dark/85 text-light text-[0.625rem] font-medium tracking-widest uppercase px-2 py-0.5 rounded-xs">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>

                    {/* Metadata & Title */}
                    <div className="text-[0.6875rem] text-muted tracking-wider uppercase font-medium mb-1">
                      {formatProjectCategory(project)}
                    </div>
                    <h3 className="text-lg sm:text-xl font-medium text-dark group-hover:text-earth transition-colors line-clamp-1 mb-1.5">
                      {project.title}
                    </h3>
                    <p className="text-small text-muted line-clamp-1 mb-2 leading-snug">
                      {project.siteAddress ?? project.description}
                    </p>
                    <p className="text-xs text-dark/75 line-clamp-1 mb-4">
                      {[
                        formatProjectArea(project),
                        project.costing,
                        project.completionTime,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  {/* View link */}
                  <Link
                    to={`/projects/${project.id}`}
                    className="btn-text text-label text-dark font-medium group-hover:text-earth inline-flex items-center gap-2 pt-3 border-t border-border/50"
                  >
                    View Project <span>→</span>
                  </Link>
                </div>
              ))}

              {/* Explore All Card */}
              <div className="w-[60vw] sm:w-[240px] md:w-[280px] shrink-0 snap-start flex flex-col items-center justify-center text-center p-6 rounded-sm border border-dashed border-border hover:border-earth bg-background/40 hover:bg-background transition-all duration-300">
                <span className="text-label text-muted uppercase tracking-wider mb-2">
                  Explore All
                </span>
                <h3 className="text-lg sm:text-xl font-medium text-dark mb-4">
                  All Projects
                </h3>
                <Link
                  to="/projects"
                  className="btn btn-outline text-xs py-2 px-4"
                >
                  View Portfolio →
                </Link>
              </div>
            </div>

            {/* Mobile footer link */}
            <div className="mt-4 sm:hidden text-center">
              <Link
                to="/projects"
                className="text-label text-dark/70 hover:text-earth uppercase tracking-wider"
              >
                View All Projects →
              </Link>
            </div>
          </div>
        ) : (
          <FeaturedEmpty />
        )}
      </div>

      {/* Full photograph lightbox with circular navigation */}
      <ImageLightbox
        images={selectedProject?.images ?? []}
        currentIndex={selectedImageIndex}
        isOpen={selectedProject !== null}
        onClose={() => setSelectedProject(null)}
        onIndexChange={(newIdx) => setSelectedImageIndex(newIdx)}
        title={selectedProject?.title ?? "Project"}
      />
    </section>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="container">
      <div className="flex gap-4 sm:gap-6 lg:gap-8 overflow-hidden py-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-[82vw] sm:w-[360px] md:w-[400px] lg:w-[440px] shrink-0 rounded-sm border border-border/80 bg-background/40 p-4 sm:p-5"
          >
            <div className="aspect-[16/10] w-full bg-muted/10 animate-pulse rounded-xs mb-4" />
            <div className="h-3 w-20 bg-muted/10 animate-pulse rounded-xs mb-2" />
            <div className="h-6 w-48 bg-muted/10 animate-pulse rounded-xs mb-3" />
            <div className="h-4 w-full bg-muted/10 animate-pulse rounded-xs" />
          </div>
        ))}
      </div>
    </div>
  );
}

function FeaturedEmpty() {
  return (
    <div className="container py-8 text-center">
      <p className="text-body-lg text-dark mb-2">Projects coming soon</p>
      <p className="text-small text-muted mb-6">
        We're updating our portfolio. Check back shortly.
      </p>
      <a href="#contact" className="btn btn-outline">
        Enquire About a Project →
      </a>
    </div>
  );
}
