import { lazy, Suspense, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { coverOf, formatProjectArea, formatProjectCategory, getProject, projects } from "../data/projects";
import { Icon } from "../components/Icon";
import Photo from "../components/Photo";
import { metaFor, usePageMeta } from "../lib/meta";

// only needed once someone opens a photo
const Lightbox = lazy(() => import("../components/Lightbox"));

export default function ProjectDetail() {
  const { id } = useParams();
  const p = getProject(id);
  const [lb, setLb] = useState<{ id?: string; i: number } | null>(null);
  usePageMeta(metaFor(`/projects/${id}`));

  if (!p) return <Navigate to="/projects" replace />;
  const idx = projects.indexOf(p);
  const next = projects[(idx + 1) % projects.length]!;
  const prev = projects[(idx - 1 + projects.length) % projects.length]!;
  const cover = coverOf(p);
  const coverIdx = p.images.indexOf(cover);
  // the cover leads; the wall shows every other photo in order
  const wall = p.images.map((img, i) => ({ img, i })).filter(({ i }) => i !== coverIdx);
  const open = lb && lb.id === p.id ? lb.i : null;
  const setOpen = (i: number | null) => setLb(i === null ? null : { id: p.id, i });

  const facts = (
    [
      ["Client", p.clientName],
      ["Architect", p.architect],
      ["Site", p.siteAddress],
      ["Area (Inclusive of All Floors)", formatProjectArea(p)],
      ["Estimated Cost", p.costing],
      ["Overall Time of Completion", p.completionTime],
    ] as const
  ).filter(([, v]) => v);

  return (
    <div className="page pd" key={p.id}>
      <aside className="pd-info">
        <div className="pd-sticky">
          <Link to="/projects" className="back">
            <Icon name="left" size={16} /> All Projects
          </Link>
          <p className="pcat">
            <span className="pd-num">{String(idx + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
            {formatProjectCategory(p)}
          </p>
          <h1 className="pd-title">{p.title}</h1>
          {p.description && <p className="pdesc">{p.description}</p>}
          <dl className="pd-facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="pd-actions">
            <Link to="/#contact" className="btn btn-earth btn-sm">
              Start a Project <Icon name="arrow" size={16} />
            </Link>
            <span className="pd-step">
              <Link to={`/projects/${prev.id}`} className="round" aria-label={`Previous project: ${prev.title}`}>
                <Icon name="left" />
              </Link>
              <Link to={`/projects/${next.id}`} className="round" aria-label={`Next project: ${next.title}`}>
                <Icon name="right" />
              </Link>
            </span>
          </div>
        </div>
      </aside>

      <div className="pd-photos">
        <button type="button" className="pd-cover" onClick={() => setOpen(coverIdx)} aria-label={`${p.images.length} ${p.images.length === 1 ? "photo" : "photos"}, open full screen`}>
          <Photo img={cover} sizes="(max-width: 860px) 100vw, 62vw" priority />
          <span className="pd-count">
            <Icon name="expand" size={16} /> {p.images.length} {p.images.length === 1 ? "photo" : "photos"}
          </span>
        </button>
        {wall.length > 0 && (
          <div className="pd-wall">
            {wall.map(({ img, i }) => (
              <button key={img.src} type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${p.images.length}`}>
                <Photo img={img} sizes="(max-width: 860px) 50vw, 31vw" />
              </button>
            ))}
          </div>
        )}
      </div>

      <Link to={`/projects/${next.id}`} className="pd-next">
        <Photo img={coverOf(next)} sizes="60vw" alt="" className="pd-next-img" />
        <span className="pd-next-body">
          <span className="label-sm">Next Project</span>
          <b>{next.title}</b>
          <span className="wcard-go">
            View Project <Icon name="arrow" size={16} />
          </span>
        </span>
      </Link>

      {open !== null && (
        <Suspense fallback={null}>
          <Lightbox photos={p.images} index={open} title={p.title} onChange={setOpen} />
        </Suspense>
      )}
    </div>
  );
}
