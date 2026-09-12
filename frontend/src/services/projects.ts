import { apiClient } from "./apiClient";
import type {
  Project,
  ProjectCategory,
  ProjectRequest,
} from "../types/project";

/** All projects, optionally filtered by category. */
export function getProjects(
  category?: ProjectCategory | null,
  config?: object,
) {
  const params = category ? { category } : undefined;
  return apiClient.get<Project[]>("/projects", { params, ...config });
}

export function getProject(id: number | string, config?: object) {
  return apiClient.get<Project>(`/projects/${String(id)}`, config);
}

export function createProject(data: ProjectRequest) {
  return apiClient.post<Project>("/projects", data);
}

export function updateProject(id: number, data: ProjectRequest) {
  return apiClient.put<Project>(`/projects/${id}`, data);
}

export function deleteProject(id: number) {
  return apiClient.delete<void>(`/projects/${id}`);
}

export function uploadProjectImage(projectId: number, file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiClient.post(`/projects/${projectId}/images`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export function deleteProjectImage(projectId: number, imageId: number) {
  return apiClient.delete<void>(`/projects/${projectId}/images/${imageId}`);
}

export function reorderProjectImages(projectId: number, imageIds: number[]) {
  return apiClient.put<void>(`/projects/${projectId}/images/reorder`, {
    imageIds,
  });
}
