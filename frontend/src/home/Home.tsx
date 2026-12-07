import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import BuildStory from "./BuildStory";
import { About, Approach, Architects, Work, WhatWeBuild } from "./Sections";
import Contact from "./Contact";
import { createPager, type Pager } from "../lib/pager";
import { useReducedMotion } from "../lib/hooks";
import { metaFor, usePageMeta } from "../lib/meta";

export default function Home() {
  const { hash } = useLocation();

  // every screen on the home page is a resting point: CSS scroll-snap for
  // touch, the gesture pager for mouse, trackpad and keyboard
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("snap");
    const fine = matchMedia("(pointer: fine)");
    let pager: Pager | null = null;
    const sync = () => {
      pager?.destroy();
      pager = fine.matches
        ? createPager({
            points: () =>
              [...document.querySelectorAll<HTMLElement>(".snap-pt")].map((el) => ({
                y: el.getBoundingClientRect().top + window.scrollY,
                group: el.closest<HTMLElement>("[data-snap-group]")?.dataset.snapGroup,
              })),
            reduced: () => reducedRef.current,
          })
        : null;
    };
    sync();
    fine.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      pager?.destroy();
      html.classList.remove("snap");
    };
  }, []);

  usePageMeta(metaFor("/"));

  // deep links: /#about, /#piling etc.
  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1));
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
  }, [hash]);

  return (
    <>
      <BuildStory />
      <Work />
      <Architects />
      <WhatWeBuild />
      <Approach />
      <About />
      <Contact />
    </>
  );
}
