import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HERO, SERVICES } from "../data/content";
import PhotoGrid from "../components/PhotoGrid";
import { Icon } from "../components/Icon";
import Label from "../components/Label";
import { useStageHost } from "../lib/useStageHost";
import { useReducedMotion } from "../lib/hooks";
import { scrollToY } from "../lib/pager";

/**
 * The pinned opening: the hero, then one screen per service in build order.
 *
 * One 3D scene runs through all of it. The hero's finished building is the
 * one that gets dismantled in the first service, then the site is cleared
 * and the building goes back up stage by stage. Model, camera and text
 * follow the scroll position continuously, so nothing jumps or cuts.
 *
 * Every screen is a resting point. Inside the services a slow scroll stops
 * at each one and a fast one carries on past them (data-snap-group, see
 * lib/pager.ts).
 */
const STEPS = 1 + SERVICES.length;
// phones: how far the model may reach into the text area (0 = stops above it)
const FIT_INTO_TEXT = 0.4;
// how far past the screen sides the (rounded-out) footprint may reach
const FIT_BLEED = 0.04;
// the hero's ground may run further off the sides, so its building is big
const HERO_BLEED = 0.16;
const PHOTO_SETS = [HERO.photos, ...SERVICES.map((s) => s.photos)];

export default function BuildStory() {
  const storyRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const progressRef = useRef(0);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const push = useStageHost(stageRef, {
    // phones: the stage fills the screen. The 3D core fits the model, for
    // every chapter and build stage, between the nav and a line part-way
    // into the text, so its ground runs down behind the text. The hero text
    // starts higher than the services', so the hero has its own space; the
    // core blends between the two with the scroll. Re-sent on every resize.
    layout: (mobile) => {
      if (!mobile) return { shiftX: 0.19, shiftY: 0.01, zoom: 1 };
      const h = stageRef.current?.offsetHeight || 1;
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 62;
      const heroTop = textRefs.current[0]?.offsetTop ?? h * 0.6;
      const svcTop = textRefs.current[1]?.offsetTop ?? h * 0.65;
      const top = (nav + 14) / h;
      const side = { left: -FIT_BLEED, right: 1 + FIT_BLEED };
      return {
        shiftX: 0,
        shiftY: 0,
        zoom: 1,
        fit: { top, bottom: (svcTop + (h - svcTop) * FIT_INTO_TEXT) / h, ...side },
        heroFit: { top, bottom: (heroTop + (h - heroTop) * FIT_INTO_TEXT) / h, left: -HERO_BLEED, right: 1 + HERO_BLEED },
      };
    },
    progress: () => progressRef.current,
    intro: true,
    onNoGL: () => setNoGL(true),
  });

  // scroll -> progress -> text, stage, active step
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const story = storyRef.current;
      if (!story) return;
      // one step = one 100svh screen, the unit the snap points use. On phones
      // innerHeight grows when the address bar hides, so it can't be used.
      const unit = story.offsetHeight / STEPS;
      const p = Math.max(0, Math.min(STEPS - 1, -story.getBoundingClientRect().top / unit));
      progressRef.current = p;
      // where the model starts fading: the hero text line, then the services'
      const pin = pinRef.current, t0 = textRefs.current[0], t1 = textRefs.current[1];
      pin?.style.setProperty("--lt", Math.min(1, p).toFixed(3));
      if (pin && t0 && t1) {
        const k = Math.min(1, p);
        pin.style.setProperty("--fy", `${Math.round(t0.offsetTop + (t1.offsetTop - t0.offsetTop) * k)}px`);
      }
      const red = reducedRef.current;
      textRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = p - i;
        const o = red ? (Math.abs(d) < 0.5 ? 1 : 0) : Math.max(0, 1 - Math.abs(d) * 1.7);
        el.style.opacity = o.toFixed(3);
        el.style.transform = red ? "" : `translate3d(0, ${(-d * 56).toFixed(1)}px, 0)`;
        el.style.visibility = o > 0.01 ? "visible" : "hidden";
        el.inert = o < 0.6;
      });
      push(p, red);
      const a = Math.round(p);
      if (a !== activeRef.current) {
        activeRef.current = a;
        setActive(a);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [push]);

  // phones: the hero text and the service texts each start on one fixed
  // line, set from their measured heights; the model gets the space above
  useEffect(() => {
    const pin = pinRef.current;
    const els = textRefs.current.filter((e): e is HTMLDivElement => !!e);
    if (!pin || !els.length) return;
    const ro = new ResizeObserver(() => {
      const hs = els.map((e) => e.offsetHeight);
      pin.style.setProperty("--th", `${Math.ceil(hs[0]!)}px`);
      pin.style.setProperty("--ts", `${Math.ceil(Math.max(...hs.slice(1)))}px`);
    });
    els.forEach((e) => ro.observe(e));
    return () => ro.disconnect();
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY, reduced);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <section ref={storyRef} className={`story${noGL ? " no-3d" : ""}`} style={{ height: `${STEPS * 100}svh` }} aria-label="What we do">
      {/* resting points, one per screen; services form a group a fast scroll can skip */}
      <span className="snap-pt story-pt" id="top" style={{ top: 0 }} aria-hidden="true" />
      <span className="story-pt" id="services" style={{ top: "100svh" }} aria-hidden="true" />
      {SERVICES.map((s, i) => (
        <span key={s.id} className="snap-pt story-pt" data-snap-group="services" id={s.id} style={{ top: `${(i + 1) * 100}svh` }} aria-hidden="true" />
      ))}

      <div className="pin" ref={pinRef}>
        <PhotoGrid sets={PHOTO_SETS} active={active} />
        <div className="pin-shade" />
        <div className="pin-paper" />
        <div className="stage" ref={stageRef} />

        <div className="story-text">
          <div className="st st-hero" ref={(el) => void (textRefs.current[0] = el)}>
            <h1 className="hero-title">
              {HERO.title.map((l, i) => (
                <span key={l} className={i === 2 ? "ac" : undefined}>
                  {l}{" "}
                </span>
              ))}
            </h1>
            <p className="hero-sub">{HERO.sub}</p>
            <div className="hero-ctas">
              <Link to="/projects" className="btn btn-light">
                View Projects <Icon name="arrow" size={18} />
              </Link>
              <a href="#contact" className="btn btn-earth">
                Start a Project <Icon name="arrow" size={18} />
              </a>
            </div>
          </div>

          {SERVICES.map((s, i) => (
            <div key={s.id} className="st st-svc" ref={(el) => void (textRefs.current[i + 1] = el)}>
              <Label num="01" text="What We Do" />
              <p className="svc-count" aria-hidden="true">
                <b>{String(i + 1).padStart(2, "0")}</b> / {String(SERVICES.length).padStart(2, "0")}
              </p>
              <h2 className="svc-name">{s.name}</h2>
              <p className="svc-desc">{s.desc}</p>
            </div>
          ))}
        </div>

        <nav className={`svc-rail${active > 0 ? " on" : ""}`} aria-label="Services">
          {SERVICES.map((s, i) => (
            <a key={s.id} href={`#${s.id}`} onClick={go(s.id)} className={active === i + 1 ? "cur" : undefined} aria-current={active === i + 1 ? "step" : undefined}>
              <span className="rail-name">{s.name}</span>
              <span className="rail-tick" />
            </a>
          ))}
        </nav>

        <a href="#dismantling" onClick={go("dismantling")} className={`scroll-cue${active === 0 ? "" : " off"}`} aria-label="Scroll to services">
          <span>Scroll</span>
          <i />
        </a>
      </div>
    </section>
  );
}
