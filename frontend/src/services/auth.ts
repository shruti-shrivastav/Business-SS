import { apiClient, TOKEN_KEY } from "./apiClient";

interface LoginResponse {
  token: string;
}

export function login(username: string, password: string) {
  return apiClient
    .post<LoginResponse>("/auth/login", { username, password })
    .then((res) => {
      localStorage.setItem(TOKEN_KEY, res.data.token);
    });
}

export function checkAuth() {
  return apiClient.get<void>("/auth/me");
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}
