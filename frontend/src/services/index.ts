/**
 * Services index — static-only exports after backend removal.
 * Axios and all backend-dependent services have been removed.
 */
export { getProjects, getProject, getFeaturedProjects } from "./projects";
export { submitContact } from "./enquiries";
export type { EnquiryRequest } from "./enquiries";

/** Kept for compatibility: static services never cancel. */
export function isAxiosCancel(_err: unknown): boolean {
  return false;
}

/** Kept for compatibility: extracts a user-visible message from any error. */
export function getApiError(err: unknown): { message: string } {
  if (err instanceof Error) return { message: err.message };
  return { message: "An unexpected error occurred." };
}
