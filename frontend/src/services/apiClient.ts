import axios, { type AxiosInstance } from "axios";

export const TOKEN_KEY = "ss_token";

/** Shared axios instance — /api is proxied to the Spring backend by vite. */
export const apiClient: AxiosInstance = axios.create({
  baseURL: "/api",
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      const { pathname } = window.location;
      if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
        window.location.href = "/admin/login";
      }
    }
    return Promise.reject(error);
  },
);
