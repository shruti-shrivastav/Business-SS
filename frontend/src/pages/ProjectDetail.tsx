import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import {
  isAxiosCancel,
  getProject,
  getProjects,
  getApiError,
} from "../services";
import { useSnapScroll } from "../hooks/useSnapScroll";
import SmartImage from "../components/SmartImage";
import type { Project } from "../types/project";

type LoadState = "loading" | "ready" | "error";

/** ProjectDetail — hero, info, one screen per gallery image, next project. */
export default function ProjectDetail() {
  const { id } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [nextProject, setNextProject] = useState<Project | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  useSnapScroll();

  const [prevId, setPrevId] = useState(id);
  if (prevId !== id) {
    setPrevId(id);
    setState("loading");
    setError("");
  }

  useEffect(() => {
    const abort = new AbortController();

    window.scrollTo(0, 0);

    Promise.all([
      getProject(id ?? "", { signal: abort.signal }),
      getProjects(null, { signal: abort.signal }),
    ])
      .then(([projectRes, projectsRes]) => {
        const all = projectsRes.data;
        setProject(projectRes.data);
        const idx = all.findIndex((p) => p.id === projectRes.data.id);

        if (idx !== -1 && idx < all.length - 1) {
          setNextProject(all[idx + 1] ?? null);
        } else if (all.length > 1) {
          setNextProject(all[0] ?? null);
        } else {
          setNextProject(null);
        }
        setState("ready");
        requestAnimationFrame(() => window.scrollTo(0, 0));
      })
      .catch((err: unknown) => {
        if (isAxiosCancel(err)) return;
        setError(getApiError(err).message);
        setState("error");
      });
    return () => abort.abort();
  }, [id]);

  if (state === "loading") {
    return (
      <div
        data-snap
        className="bg-background flex min-h-dvh items-center justify-center"
      >
        <div className="border-muted/30 border-t-earth h-8 w-8 animate-spin rounded-full border-2" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div
        data-snap
        className="bg-background flex min-h-dvh items-center justify-center"
      >
        <div className="text-center">
          <h2 className="text-subheading text-dark mb-4">
            Something went wrong
          </h2>
          <p className="text-small text-muted mb-8">{error}</p>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-primary"
            >
              Retry
            </button>
            <Link to="/projects" className="btn btn-outline">
              ← Back to Projects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div
        data-snap
        className="bg-background flex min-h-dvh items-center justify-center"
      >
        <div className="text-center">
          <h2 className="text-subheading text-dark mb-4">Project not found</h2>
          <Link to="/projects" className="btn btn-outline">
            ← Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const images = project.images;
  const screenCls = "relative flex min-h-dvh flex-col justify-center pt-18";

  return (
    <>
      {/* Hero */}
      <section data-snap className={`${screenCls} bg-dark overflow-hidden`}>
        <div className="h-[55vh] w-full overflow-hidden md:h-[70vh]">
          {images.length > 0 && (
            <SmartImage
              src={images[0]?.imageUrl}
              alt={project.title}
              className="img-cover"
              loading="eager"
            />
          )}
        </div>
      </section>

      {/* Info */}
      <section data-snap className={`${screenCls} bg-background`}>
        <div className="container py-16">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-20">
            <div className="lg:col-span-7">
              <div className="mb-6 flex items-center gap-3">
                <span className="text-label border-border text-muted border px-3 py-1">
                  {project.category}
                </span>
              </div>
              <h1 className="text-heading text-dark mb-8">{project.title}</h1>
              {project.description && (
                <p className="text-body-lg text-muted leading-relaxed">
                  {project.description}
                </p>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="space-y-6 lg:pt-4">
                {(
                  [
                    ["Client", project.clientName],
                    ["Site", project.siteAddress],
                    [
                      "Area",
                      project.area
                        ? `${project.area} ${project.areaUnit ?? ""}`
                        : null,
                    ],
                    ["Costing", project.costing],
                  ] as const
                ).map(([label, value]) =>
                  value ? (
                    <div key={label} className="border-border pb-4 border-b">
                      <p className="text-label text-muted mb-1">{label}</p>
                      <p className="text-body text-dark">{value}</p>
                    </div>
                  ) : null,
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery — one screen per image */}
      {images.length > 1 &&
        images.map((img, i) => (
          <section
            key={img.id}
            data-snap
            className={`${screenCls} ${i % 2 === 0 ? "bg-background" : "bg-light"}`}
          >
            <div className="container py-12">
              <div className="aspect-video max-h-[65vh] w-full overflow-hidden bg-muted/10">
                <SmartImage
                  src={img.imageUrl}
                  alt={`${project.title} — ${i + 1}`}
                  className="img-cover"
                  loading="lazy"
                />
              </div>
              <div className="mt-4 text-center">
                <span className="text-label text-muted">
                  {i + 1} / {images.length}
                </span>
              </div>
            </div>
          </section>
        ))}

      {/* Next project */}
      {nextProject && (
        <section data-snap className={`${screenCls} bg-dark`}>
          <Link to={`/projects/${nextProject.id}`} className="group block">
            <div className="container py-16 text-center">
              <p className="text-label text-light/40 mb-4">Next Project</p>
              <h2 className="text-heading text-light transition-colors duration-300 group-hover:text-earth-light">
                {nextProject.title}
              </h2>
              <span className="text-label text-light/50 group-hover:text-light mt-6 inline-block transition-colors">
                View Project →
              </span>
            </div>
          </Link>
        </section>
      )}
    </>
  );
}
