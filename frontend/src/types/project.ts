/** Category enum served by the backend (`ProjectCategory.java`). */
export const PROJECT_CATEGORIES = [
  "INDUSTRIAL",
  "RESIDENTIAL",
  "COMMERCIAL",
] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

/** Area units offered on project forms. */
export const AREA_UNITS = ["sq ft", "sq m", "acres"] as const;
export type ProjectAreaUnit = (typeof AREA_UNITS)[number];

export interface ProjectImage {
  id: number;
  imageUrl: string;
  displayOrder: number | null;
}

/** Project as served by GET responses. Nullable strings are optional on the server. */
export interface Project {
  id: number;
  title: string;
  clientName: string | null;
  category: ProjectCategory;
  siteAddress: string | null;
  description: string | null;
  area: string | null;
  areaUnit: string | null;
  costing: string | null;
  images: ProjectImage[];
  createdAt: string;
  updatedAt: string;
}

/** Project payload for create/update — form fields are normalized to strings. */
export interface ProjectRequest {
  title: string;
  clientName: string;
  category: ProjectCategory;
  siteAddress: string;
  description: string;
  area: string;
  areaUnit: ProjectAreaUnit;
  costing: string;
}

/** A single project in the featured/home carousel — the subset Home renders. */
export type FeaturedProject = Pick<
  Project,
  "id" | "title" | "category" | "siteAddress" | "area" | "areaUnit" | "images"
>;
