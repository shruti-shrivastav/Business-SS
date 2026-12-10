/** Project category values — kept as string union for compatibility with the existing UI filters. */
export const PROJECT_CATEGORIES = [
  "INDUSTRIAL",
  "RESIDENTIAL",
  "COMMERCIAL",
] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

import SIZES from "./photo-sizes.json";

export interface ProjectImage {
  /** Original photograph (JPEG) */
  src: string;
  /** WebP versions (see scripts/thumbs.sh): 320px, 520px, 1024px, up to 1600px */
  sm: string;
  thumb: string;
  mid: string;
  large: string;
  /** Pixel size of the original, for reserving space before load */
  w: number;
  h: number;
  alt: string;
}

/** "/projects/<slug>/<name>.jpeg" -> "/<dir>/<slug>/<name>.webp" */
const webpOf = (src: string, dir: string) => src.replace(/^\/projects\//, `/${dir}/`).replace(/\.jpe?g$/i, ".webp");
export const thumbOf = (src: string) => webpOf(src, "thumbs");

/** Responsive `srcset` for a photo */
export const srcSetOf = (img: ProjectImage) => `${img.sm} 320w, ${img.thumb} 520w, ${img.mid} 1024w, ${img.large} 1600w`;

export interface Project {
  id: string;
  title: string;
  clientName: string | null;
  architect: string | null;
  category: ProjectCategory;
  categories?: readonly ProjectCategory[];
  siteAddress: string | null;
  description: string | null;
  area: string | null;
  areaUnit: string | null;
  costing: string | null;
  completionTime: string | null;
  images: ProjectImage[];
  /** Index of the cover photo (default: the first) */
  cover?: number;
}

export const coverOf = (p: Project) => p.images[p.cover ?? 0] ?? p.images[0]!;

/** Formats single or multi-type project categories for display (e.g. "INDUSTRIAL / COMMERCIAL"). */
export function formatProjectCategory(project: Project): string {
  return (project.categories ?? [project.category]).join(" / ");
}

/** Formats project area and unit (e.g. "20,000 sq ft"), or null if unavailable. */
export function formatProjectArea(project: Project): string | null {
  if (!project.area) return null;
  return `${project.area} ${project.areaUnit ?? ""}`.trim();
}

function makeImages(slug: string, total: number, hasFront: boolean, title: string): ProjectImage[] {
  return makeRawImages(slug, total, hasFront, title).map((i) => {
    const key = i.src.replace(/^\/projects\//, "").replace(/\.jpe?g$/i, "");
    const [w, h] = (SIZES as Record<string, number[]>)[key] as [number, number] | undefined ?? [1600, 1200];
    return { ...i, sm: webpOf(i.src, "sm"), thumb: thumbOf(i.src), mid: webpOf(i.src, "mid"), large: webpOf(i.src, "large"), w, h };
  });
}

function makeRawImages(
  slug: string,
  total: number,
  hasFront: boolean,
  title: string,
): Pick<ProjectImage, "src" | "alt">[] {
  if (hasFront) {
    const list: Pick<ProjectImage, "src" | "alt">[] = [
      { src: `/projects/${slug}/front.jpeg`, alt: `${title} — Cover` },
    ];
    for (let i = 2; i <= total; i++) {
      list.push({
        src: `/projects/${slug}/${String(i).padStart(2, "0")}.jpeg`,
        alt: `${title} — photograph ${i}`,
      });
    }
    return list;
  }
  return Array.from({ length: total }, (_, i) => ({
    src: `/projects/${slug}/${String(i + 1).padStart(2, "0")}.jpeg`,
    alt: `${title} — photograph ${i + 1}`,
  }));
}

/**
 * Centralized project data — served statically by the frontend.
 *
 * To add a new project:
 *   1. Drop its images into public/projects/<your-folder-name>/
 *      (Name the primary cover image `front.jpeg` or `front.jpg` if available)
 *   2. Add a project object below.
 *   3. Run `npm run build` and redeploy.
 */
export const projects: Project[] = [
  {
    id: "sirca-paint-badli",
    title: "Sirca Paint Factory — Badli",
    clientName: "Sirca Paints Pvt. Ltd. (Sanjay Arora)",
    architect: "Mr. Prabhat",
    category: "INDUSTRIAL",
    categories: ["INDUSTRIAL", "COMMERCIAL"],
    siteAddress: "Badli, Delhi",
    description:
      "Civil structure construction, interior and finishing work for an industrial and commercial paint facility in Badli, Delhi.",
    area: "10,000",
    areaUnit: "sq ft",
    costing: "₹3.5 Cr",
    completionTime: "12 Months",
    images: makeImages("sirca-paint-badli", 12, true, "Sirca Paint Factory Badli"),
  },
  {
    id: "sirca-paint-nathupur-1",
    title: "Sirca Paint Factory — Nathupur (Phase 1)",
    clientName: "Sirca Paints Pvt. Ltd. (Sanjay Arora)",
    architect: "Mr. Prabhat",
    category: "INDUSTRIAL",
    siteAddress: "Nathupur, Haryana",
    description:
      "Phase 1 civil and structural construction for the Sirca Paints manufacturing plant at Nathupur, Haryana.",
    area: "2+",
    areaUnit: "acres",
    costing: "₹10.5 Cr",
    completionTime: "12 Months",
    images: makeImages(
      "sirca-paint-nathupur-1",
      17,
      true,
      "Sirca Paint Factory Nathupur Phase 1",
    ),
  },
  {
    id: "sirca-paint-nathupur-2",
    title: "Sirca Paint Factory — Nathupur (Phase 2)",
    clientName: "Sirca Paints Pvt. Ltd. (Sanjay Arora)",
    architect: "Mr. Prabhat",
    category: "INDUSTRIAL",
    siteAddress: "Nathupur, Haryana",
    description:
      "Phase 2 expansion and construction works for the Sirca Paints facility at Nathupur, Haryana.",
    area: "2+",
    areaUnit: "acres",
    costing: "₹10.5 Cr",
    completionTime: "12 Months",
    images: makeImages(
      "sirca-paint-nathupur-2",
      22,
      true,
      "Sirca Paint Factory Nathupur Phase 2",
    ),
  },
  {
    id: "preet-vihar",
    title: "C-35 Preet Vihar",
    clientName: "Sanjay Arora",
    architect: "Zafar Masud Chaudhary (Habitat Architects)",
    category: "RESIDENTIAL",
    siteAddress: "C-35, Preet Vihar, Delhi",
    description:
      "Residential construction and finishing project at C-35, Preet Vihar, Delhi.",
    area: "20,000",
    areaUnit: "sq ft",
    costing: "₹5.5 Cr",
    completionTime: "18 Months",
    images: makeImages("preet-vihar", 39, true, "Preet Vihar C-35"),
  },
  {
    id: "vasant-vihar",
    title: "Vasant Vihar Residence",
    clientName: "Prakash Industries (Mr. Vikram Aggarwal)",
    architect: "Zafar Masud Chaudhary (Habitat Architects)",
    category: "RESIDENTIAL",
    siteAddress: "Vasant Vihar, Delhi",
    description:
      "Residential construction and execution at Vasant Vihar, South Delhi.",
    area: "22,000",
    areaUnit: "sq ft",
    costing: "₹5.0 Cr",
    completionTime: "18 Months",
    images: makeImages("vasant-vihar", 27, true, "Vasant Vihar Residence"),
  },
  {
    id: "jim-corbett",
    title: "Jim Corbett Project",
    clientName: "Mohmmad Wasif",
    architect: "Synthesis Architect",
    category: "COMMERCIAL",
    siteAddress: "Jim Corbett, Uttarakhand",
    description:
      "Commercial construction and execution work at the Jim Corbett project site in Uttarakhand.",
    area: "12,000",
    areaUnit: "sq ft",
    costing: "₹7.0 Cr",
    completionTime: "22 Months",
    images: makeImages("jim-corbett", 22, true, "Jim Corbett Project"),
  },
  {
    id: "goa-pilern",
    title: "Goa - Pilern Project",
    clientName: "Govind Verma",
    architect: "Siddharth Nayak",
    category: "RESIDENTIAL",
    siteAddress: "Pilern, Goa",
    description:
      "Residential construction and site execution works at Pilern, Goa.",
    area: "16,000",
    areaUnit: "sq ft",
    costing: "₹6.5 Cr",
    completionTime: "20 Months",
    images: makeImages("goa-pilern", 10, false, "Goa - Pilern Project"),
    cover: 7,
  },
  {
    id: "punjabi-bagh-east",
    title: "Punjabi Bagh East",
    clientName: "Sanjay Aggarwal",
    architect: "Zafar Masud Chaudhary (Habitat Architects)",
    category: "RESIDENTIAL",
    siteAddress: "Punjabi Bagh East, Delhi",
    description: "Residential construction project at Punjabi Bagh East, Delhi.",
    area: "18,000",
    areaUnit: "sq ft",
    costing: "₹3.5 Cr",
    completionTime: "12 Months",
    images: makeImages("punjabi-bagh-east", 1, false, "Punjabi Bagh East"),
  },
  {
    id: "punjabi-bagh-west",
    title: "Punjabi Bagh West",
    clientName: "Mr. Prince, Mr. Sanjay & Mr. Nikunj",
    architect: "Synthesis Architect",
    category: "RESIDENTIAL",
    siteAddress: "Punjabi Bagh West, Delhi",
    description: "Residential construction project at Punjabi Bagh West, Delhi.",
    area: "33,000",
    areaUnit: "sq ft",
    costing: "₹8.0 Cr",
    completionTime: "24 Months",
    images: makeImages("punjabi-bagh-west", 1, false, "Punjabi Bagh West"),
  },
  {
    id: "vijay-vihar",
    title: "Vijay Vihar",
    clientName: "Mr. Kishan Chabbra",
    architect: "Mr. Prabhat",
    category: "COMMERCIAL",
    siteAddress: "Vijay Vihar, Delhi",
    description: "Commercial construction project at Vijay Vihar, Delhi.",
    area: "6,500",
    areaUnit: "sq ft",
    costing: "₹2 Cr",
    completionTime: "10 Months",
    images: makeImages("vijay-vihar", 2, true, "Vijay Vihar"),
  },
];

/** Homepage "Our Work" featured project priority order */
export const FEATURED_PRIORITY_IDS: readonly string[] = [
  "sirca-paint-nathupur-2",
  "jim-corbett",
  "vasant-vihar",
  "goa-pilern",
];

/**
 * Returns projects ordered for the homepage "Our Work" section:
 * the projects in FEATURED_PRIORITY_IDS, in that order,
 * followed by all remaining projects in their original existing order.
 */
export function getFeaturedProjectsData(limit = 6): Project[] {
  const priorityMap = new Map<string, number>(
    FEATURED_PRIORITY_IDS.map((id, index) => [id, index]),
  );

  const priorityProjects: Project[] = [];
  const otherProjects: Project[] = [];

  for (const project of projects) {
    if (priorityMap.has(project.id)) {
      priorityProjects.push(project);
    } else {
      otherProjects.push(project);
    }
  }

  priorityProjects.sort(
    (a, b) => (priorityMap.get(a.id) ?? 0) - (priorityMap.get(b.id) ?? 0),
  );

  return [...priorityProjects, ...otherProjects].slice(0, limit);
}

export function getProject(id: string | undefined): Project | undefined {
  return projects.find((p) => p.id === id);
}

/** Projects of a type (a project can belong to several) */
export function projectsOfType(type: ProjectCategory): Project[] {
  return projects.filter((p) => (p.categories ?? [p.category]).includes(type));
}
