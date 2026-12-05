import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProjects } from "../services";
import { useSnapScroll } from "../hooks/useSnapScroll";
import ProjectSlideshow from "../components/ProjectSlideshow";
import type { Project, ProjectCategory } from "../types/project";
import {
  PROJECT_CATEGORIES,
  formatProjectCategory,
  formatProjectArea,
} from "../types/project";

const FILTERS: ReadonlyArray<"ALL" | ProjectCategory> = [
  "ALL",
  ...PROJECT_CATEGORIES,
];

type LoadState = "loading" | "ready" | "error";

/** Projects — filter screen + one snap screen per project. */
export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  useSnapScroll();

  const activeCategory = searchParams.get("category") ?? "ALL";

  const [prevCategory, setPrevCategory] = useState(activeCategory);
  if (prevCategory !== activeCategory) {
    setPrevCategory(activeCategory);
    setState("loading");
    setError("");
  }

  useEffect(() => {
    const category =
      activeCategory === "ALL" ? null : (activeCategory as ProjectCategory);

    window.scrollTo(0, 0);

    getProjects(category)
      .then((res) => {
        setProjects(res.data);
        setState("ready");
        requestAnimationFrame(() => window.scrollTo(0, 0));
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load projects.");
        setState("error");
      });
  }, [activeCategory]);

  const handleFilter = (cat: "ALL" | ProjectCategory): void => {
    setSearchParams(cat === "ALL" ? {} : { category: cat });
  };

  const renderHeader = (isCombined: boolean) => (
    <div className={`container ${isCombined ? "mb-8 md:mb-12" : ""}`}>
      <h1 className="text-heading text-dark">Projects</h1>
      <div className="mt-8 md:mt-12 flex flex-wrap gap-3">
        {FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleFilter(cat)}
            className={`text-label border px-5 py-2.5 transition-all duration-300 ${
              activeCategory === cat
                ? "bg-dark text-light border-dark"
                : "bg-transparent text-dark border-border hover:border-dark"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>
  );

  const screenCls = "relative flex min-h-dvh flex-col justify-center pt-18";

  return (
    <>
      {!(state === "ready" && projects.length > 0) && (
        <section
          data-snap
          className="relative bg-background pt-32 pb-12 md:pb-20"
        >
          {renderHeader(false)}
        </section>
      )}

      {state === "loading" ? (
        <section data-snap className={`${screenCls} bg-background`}>
          <div className="flex justify-center">
            <div className="border-muted/30 border-t-earth h-8 w-8 animate-spin rounded-full border-2" />
          </div>
        </section>
      ) : state === "error" ? (
        <section data-snap className={`${screenCls} bg-background`}>
          <div className="container text-center">
            <p className="text-body-lg text-dark mb-2">
              Couldn't load projects
            </p>
            <p className="text-small text-muted mb-8">{error}</p>
            <button
              type="button"
              onClick={() =>
                handleFilter(activeCategory as "ALL" | ProjectCategory)
              }
              className="btn btn-outline"
            >
              Retry
            </button>
          </div>
        </section>
      ) : projects.length > 0 ? (
        projects.map((project, i) => (
          <section
            key={project.id}
            data-snap
            className={`relative min-h-dvh flex flex-col ${i === 0 ? "pt-32" : "pt-18"} pb-6 md:pb-10 ${i % 2 === 0 ? "bg-background" : "bg-light"}`}
          >
            {i === 0 && renderHeader(true)}

            <div className={`container ${i === 0 ? "" : "pt-4 sm:pt-6"}`}>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-label text-muted uppercase">
                  {String(i + 1).padStart(2, "0")} — PROJECT
                </span>
                <div className="bg-border h-px w-24"></div>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center">
              <div className="container py-8 md:py-14">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                  <div
                    className={`img-reveal lg:col-span-7 ${i % 2 === 1 ? "lg:order-last" : ""}`}
                  >
                    <div className="relative aspect-[16/10] max-h-[55vh] w-full overflow-hidden bg-muted/10 shadow-sm rounded-sm">
                      {project.images.length > 0 && (
                        <ProjectSlideshow
                          images={project.images}
                          alt={project.title}
                          loading={i === 0 ? "eager" : "lazy"}
                        />
                      )}
                    </div>
                  </div>
                  <div
                    className={`flex flex-col justify-center lg:col-span-5 ${i % 2 === 1 ? "lg:order-first" : ""}`}
                  >
                    <h2 className="text-subheading text-dark transition-colors duration-300 hover:text-earth">
                      {project.title}
                    </h2>
                    <div className="text-small text-muted mt-3 flex flex-wrap items-center gap-3">
                      <span className="border-border text-xs border px-2 py-0.5">
                        {formatProjectCategory(project)}
                      </span>
                      {project.siteAddress && (
                        <span>{project.siteAddress}</span>
                      )}
                    </div>
                    <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3.5 border-t border-border pt-4">
                      {(
                        [
                          ["Client", project.clientName],
                          ["Architect", project.architect],
                          ["Area (All Floors)", formatProjectArea(project)],
                          ["Est. Cost", project.costing],
                          ["Completion", project.completionTime],
                        ] as const
                      ).map(([label, value]) =>
                        value ? (
                          <div
                            key={label}
                            className={label === "Client" ? "col-span-2" : ""}
                          >
                            <dt className="text-label text-muted mb-0.5">
                              {label}
                            </dt>
                            <dd className="text-small text-dark font-medium leading-snug">
                              {value}
                            </dd>
                          </div>
                        ) : null,
                      )}
                    </dl>
                    <Link
                      to={`/projects/${project.id}`}
                      className="btn btn-outline mt-6 self-start"
                    >
                      View Project →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ))
      ) : (
        <section data-snap className={`${screenCls} bg-background`}>
          <div className="container text-center">
            <p className="text-body-lg text-dark mb-2">
              No projects in this category yet.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
