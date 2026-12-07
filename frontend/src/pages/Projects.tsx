import { Link, useSearchParams } from "react-router-dom";
import {
  PROJECT_CATEGORIES,
  coverOf,
  formatProjectArea,
  formatProjectCategory,
  projects,
  projectsOfType,
  type Project,
  type ProjectCategory,
} from "../data/projects";
import { useReveal } from "../lib/hooks";
import { metaFor, usePageMeta } from "../lib/meta";
import { Icon } from "../components/Icon";
import Photo from "../components/Photo";

const FILTERS = ["ALL", ...PROJECT_CATEGORIES] as const;
const num = (i: number) => String(i + 1).padStart(2, "0");

function Facts({ p }: { p: Project }) {
  const facts = (
    [
      ["Area", formatProjectArea(p)],
      ["Est. Cost", p.costing],
      ["Completion", p.completionTime],
    ] as const
  ).filter(([, v]) => v);
  return (
    <dl className="pfacts">
      {facts.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function People({ p }: { p: Project }) {
  if (!p.clientName && !p.architect) return null;
  return (
    <dl className="ppeople">
      {p.clientName && (
        <div>
          <dt>Client</dt>
          <dd>{p.clientName}</dd>
        </div>
      )}
      {p.architect && (
        <div>
          <dt>Architect</dt>
          <dd>{p.architect}</dd>
        </div>
      )}
    </dl>
  );
}

/** Wide card: photo on one side, details on the other */
function Feature({ p, i, flip, priority }: { p: Project; i: number; flip?: boolean; priority?: boolean }) {
  return (
    <Link to={`/projects/${p.id}`} className={`pfeat${priority ? "" : " rv"}${flip ? " flip" : ""}`}>
      <div className="pfeat-img">
        <Photo img={coverOf(p)} sizes="(max-width: 860px) 100vw, 58vw" priority={priority} />
        <span className="tag">{num(i)}</span>
      </div>
      <div className="pfeat-body">
        <p className="pcat">{formatProjectCategory(p)}</p>
        <h2>{p.title}</h2>
        {p.siteAddress && <p className="psite">{p.siteAddress}</p>}
        {p.description && <p className="pdesc">{p.description}</p>}
        <Facts p={p} />
        <People p={p} />
        <span className="wcard-go">
          View Project <Icon name="arrow" size={16} />
        </span>
      </div>
    </Link>
  );
}

function Card({ p, i }: { p: Project; i: number }) {
  return (
    <Link to={`/projects/${p.id}`} className="pcard rv" style={{ transitionDelay: `${(i % 2) * 80}ms` }}>
      <div className="pcard-img">
        <Photo img={coverOf(p)} sizes="(max-width: 860px) 100vw, 46vw" />
        <span className="tag">{num(i)}</span>
        <span className="pcard-count">{p.images.length} {p.images.length === 1 ? "photo" : "photos"}</span>
      </div>
      <div className="pcard-body">
        <p className="pcat">{formatProjectCategory(p)}</p>
        <h2>{p.title}</h2>
        {p.siteAddress && <p className="psite">{p.siteAddress}</p>}
        <Facts p={p} />
        <People p={p} />
      </div>
    </Link>
  );
}

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const raw = params.get("category");
  const category = (PROJECT_CATEGORIES as readonly string[]).includes(raw ?? "") ? (raw as ProjectCategory) : null;
  const list = category ? projectsOfType(category) : projects;
  const ref = useReveal<HTMLDivElement>();
  usePageMeta(metaFor("/projects"));

  // first project wide; the rest in pairs; an odd one out closes wide too
  const [first, ...rest] = list;
  const pairs = rest.length % 2 ? rest.slice(0, -1) : rest;
  const last = rest.length % 2 ? rest[rest.length - 1] : undefined;

  return (
    <div className="page pp">
      <header className="pp-head">
        <p className="label">
          <span>Projects</span>
        </p>
        <h1 className="h1">Our Work</h1>
        <div className="chips" role="group" aria-label="Filter projects">
          {FILTERS.map((f) => {
            const on = (f === "ALL" && !category) || f === category;
            const count = f === "ALL" ? projects.length : projectsOfType(f).length;
            return (
              <button
                key={f}
                type="button"
                className={on ? "on" : ""}
                aria-pressed={on}
                onClick={() => setParams(f === "ALL" ? {} : { category: f }, { replace: true })}
              >
                {f}
                <sup>{count}</sup>
              </button>
            );
          })}
        </div>
      </header>
      {!first ? (
        <p className="empty">No projects in this category yet.</p>
      ) : (
        <div className="plist" ref={ref} key={category ?? "all"}>
          <Feature p={first} i={0} priority />
          {pairs.length > 0 && (
            <div className="pgrid2">
              {pairs.map((p, k) => (
                <Card key={p.id} p={p} i={k + 1} />
              ))}
            </div>
          )}
          {last && <Feature p={last} i={list.length - 1} flip />}
        </div>
      )}
    </div>
  );
}
