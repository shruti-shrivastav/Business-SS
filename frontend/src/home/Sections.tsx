import { useRef } from "react";
import { Link } from "react-router-dom";
import { ABOUT, APPROACH_STEPS, ARCHITECT_POINTS, ARCHITECTS, FOUNDER_PROFILE, PROJECT_TYPES, REACH, TYPE_PROJECTS } from "../data/content";
import { coverOf, formatProjectArea, formatProjectCategory, getFeaturedProjectsData, getProject, type ProjectCategory } from "../data/projects";
import { useReveal } from "../lib/hooks";
import { Icon } from "../components/Icon";
import Label from "../components/Label";
import Photo from "../components/Photo";

/* 02 — About ------------------------------------------------------- */
export function About() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="sec sec-about snap-pt" id="about" ref={ref}>
      <div className="wrap about-grid">
        <div className="about-copy rv">
          <Label num="06" text="About" />
          <h2 className="h2">{ABOUT.title}</h2>
          <p className="lead">{ABOUT.text}</p>
          <dl className="about-facts">
            <div>
              <dt>{REACH.yearsLabel}</dt>
              <dd className="big">{REACH.years}</dd>
            </div>
            <div>
              <dt>{REACH.placesLabel}</dt>
              <dd>
                <ul>
                  {REACH.places.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
        {/* framed portrait card with drafting corners */}
        <figure className="founder rv">
          <div className="founder-card">
            <i className="fc tl" aria-hidden="true" />
            <i className="fc tr" aria-hidden="true" />
            <i className="fc bl" aria-hidden="true" />
            <i className="fc br" aria-hidden="true" />
            <div className="founder-mat">
              <div className="founder-img">
                <img src={FOUNDER_PROFILE.image} alt={`${FOUNDER_PROFILE.name}, ${FOUNDER_PROFILE.role} of SS Contractors`} loading="lazy" decoding="async" width="585" height="577" />
              </div>
            </div>
            <figcaption>
              <span className="founder-rule" aria-hidden="true" />
              <blockquote>“{FOUNDER_PROFILE.quote}”</blockquote>
              <div className="founder-sign">
                <p className="founder-name">{FOUNDER_PROFILE.name}</p>
                <p className="founder-role">{FOUNDER_PROFILE.role}</p>
              </div>
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}

/* 03 — Selected Projects ------------------------------------------- */
export function Work() {
  const ref = useReveal<HTMLElement>();
  const track = useRef<HTMLDivElement>(null);
  const list = getFeaturedProjectsData(6);
  const scroll = (dir: number) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: "smooth" });
  };
  return (
    <section className="sec sec-work snap-pt" id="projects" ref={ref}>
      <div className="wrap">
        <div className="sec-head rv">
          <div>
            <Label num="02" text="Selected Projects" />
            <h2 className="h2">Our Work</h2>
          </div>
          <div className="sec-head-actions">
            <Link to="/projects" className="link-arrow">
              View All Projects <Icon name="arrow" size={16} />
            </Link>
            <div className="arrows">
              <button type="button" onClick={() => scroll(-1)} aria-label="Scroll projects left">
                <Icon name="left" />
              </button>
              <button type="button" onClick={() => scroll(1)} aria-label="Scroll projects right">
                <Icon name="right" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="work-track rv" ref={track}>
        {list.map((p, i) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="wcard">
            <div className="wcard-img">
              <Photo img={coverOf(p)} sizes="(max-width: 860px) 82vw, 440px" />
              <span className="tag">{String(i + 1).padStart(2, "0")}</span>
            </div>
            <p className="wcard-cat">{formatProjectCategory(p)}</p>
            <h3>{p.title}</h3>
            <p className="wcard-site">{p.siteAddress ?? p.description}</p>
            <p className="wcard-facts">{[formatProjectArea(p), p.costing, p.completionTime].filter(Boolean).join(" · ")}</p>
            <span className="wcard-go">
              View Project <Icon name="arrow" size={16} />
            </span>
          </Link>
        ))}
        <Link to="/projects" className="wcard wcard-all">
          <span className="label-sm">Explore All</span>
          <h3>All Projects</h3>
          <span className="btn btn-line btn-sm">
            View Portfolio <Icon name="arrow" size={16} />
          </span>
        </Link>
      </div>
    </section>
  );
}

/* 04 — For Architects ---------------------------------------------- */
export function Architects() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="sec sec-arch snap-pt" id="architects" ref={ref}>
      <div className="wrap arch-grid">
        <div className="rv">
          <Label num="03" text="For Architects" />
          <h2 className="h2">
            {ARCHITECTS.title[0]}
            <br />
            <span className="ac">{ARCHITECTS.title[1]}</span>
          </h2>
          <p className="lead">{ARCHITECTS.text}</p>
          <ul className="points">
            {ARCHITECT_POINTS.map((p) => (
              <li key={p}>
                <Icon name="check" size={18} />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="arch-img rv">
          <Photo img={getProject("vasant-vihar")!.images[11]!} alt="Vasant Vihar Residence" sizes="(max-width: 860px) 100vw, 46vw" />
        </div>
      </div>
    </section>
  );
}

/* 05 — What We Build ------------------------------------------------ */
export function WhatWeBuild() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="sec sec-types snap-pt" id="what-we-build" ref={ref}>
      <div className="wrap">
        <div className="rv">
          <Label num="04" text="What We Build" />
        </div>
        <div className="types">
          {PROJECT_TYPES.map((t) => {
            const key = t.toUpperCase() as ProjectCategory;
            return (
              <Link key={t} to={`/projects?category=${key}`} className="type rv">
                <Photo img={coverOf(getProject(TYPE_PROJECTS[t])!)} alt="" sizes="(max-width: 860px) 100vw, 32vw" />
                <span className="type-shade" />
                <span className="type-body">
                  <h3>{t}</h3>
                  <span className="wcard-go">
                    <span className="go-t">View Projects</span> <Icon name="arrow" size={16} />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* 06 — Our Approach -------------------------------------------------- */
export function Approach() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="sec sec-approach snap-pt" id="approach" ref={ref}>
      <div className="wrap">
        <div className="rv">
          <Label num="05" text="Our Approach" />
          <h2 className="h2">How We Work</h2>
        </div>
        <ol className="steps">
          {APPROACH_STEPS.map((s, i) => (
            <li key={s.num} className="step rv" style={{ transitionDelay: `${i * 70}ms` }}>
              <span className="step-num">{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
