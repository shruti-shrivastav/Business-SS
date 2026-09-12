/** Normalized API error shape used across the app. */
export type ApiErrorType =
  "network" | "notfound" | "validation" | "auth" | "server";

export interface ApiError {
  type: ApiErrorType;
  message: string;
  /** Field-keyed messages returned on 400 validation failures. */
  fieldErrors?: Record<string, string>;
}

/** Unknown record accessor — returns `{}` for non-object values. */
export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}
