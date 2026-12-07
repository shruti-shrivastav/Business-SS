/**
 * Page titles, descriptions and share images, used both by the browser
 * (client-side navigation) and by scripts/prerender.mjs (static HTML).
 * All text is the client's own wording from data/.
 */
import { useEffect } from "react";
import { ABOUT, HERO } from "../data/content";
import { coverOf, getProject } from "../data/projects";

export const SITE_NAME = "SS Contractors";

export interface PageMeta {
  title: string;
  description: string;
  /** Share image, path from the site root */
  image: string;
}

const HOME: PageMeta = {
  title: `${SITE_NAME} | Construction & Execution`,
  description: HERO.sub,
  image: "/mid/jim-corbett/front.webp",
};

export function metaFor(path: string): PageMeta {
  if (path === "/projects") return { title: `Projects | ${SITE_NAME}`, description: ABOUT.text, image: HOME.image };
  const m = /^\/projects\/([^/]+)$/.exec(path);
  const p = m ? getProject(m[1]) : undefined;
  if (p) return { title: `${p.title} | ${SITE_NAME}`, description: p.description ?? HERO.sub, image: coverOf(p).mid };
  return HOME;
}

/** Keeps the document title and description in step after client-side navigation */
export function usePageMeta({ title, description }: PageMeta) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [title, description]);
}
