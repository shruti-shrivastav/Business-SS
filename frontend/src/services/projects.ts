/**
 * Static project service — replaces the Spring Boot API.
 * All data is sourced from src/data/projects.ts.
 */
import { projects, getFeaturedProjectsData } from "../data/projects";
import type { Project, ProjectCategory } from "../data/projects";

/** Simulate async API response shape so callers need no changes. */
type StaticResponse<T> = Promise<{ data: T }>;

function ok<T>(data: T): StaticResponse<T> {
  return Promise.resolve({ data });
}

/** Featured projects for Homepage "Our Work" with custom priority ordering. */
export function getFeaturedProjects(limit = 6): StaticResponse<Project[]> {
  return ok(getFeaturedProjectsData(limit));
}

/** All projects, optionally filtered by category. */
export function getProjects(
  category?: ProjectCategory | null,
  _config?: object,
): StaticResponse<Project[]> {
  const filtered = category
    ? projects.filter((p) =>
        p.categories ? p.categories.includes(category) : p.category === category,
      )
    : projects;
  return ok(filtered);
}

export function getProject(
  id: number | string,
  _config?: object,
): StaticResponse<Project> {
  const project = projects.find((p) => p.id === String(id));
  if (!project) return Promise.reject(new Error("Project not found"));
  return ok(project);
}
