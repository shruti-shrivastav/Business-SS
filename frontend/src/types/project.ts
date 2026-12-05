/**
 * Project types — now sourced from src/data/projects.ts (static, no backend).
 * This shim file lets existing component imports continue to work unchanged.
 */
export type {
  Project,
  ProjectCategory,
  ProjectImage,
} from "../data/projects";

export {
  PROJECT_CATEGORIES,
  formatProjectCategory,
  formatProjectArea,
} from "../data/projects";

/** Area units (kept for reference). */
export const AREA_UNITS = ["sq ft", "sq m", "acres"] as const;
export type ProjectAreaUnit = (typeof AREA_UNITS)[number];
