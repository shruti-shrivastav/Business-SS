import axios from "axios";
import { asRecord, type ApiError, type ApiErrorType } from "../types/api";

interface ServerErrorBody {
  message?: unknown;
  errors?: unknown;
}

/** Maps any thrown value to the app's `ApiError` shape. */
export function getApiError(err: unknown): ApiError {
  if (!axios.isAxiosError(err) || !err.response) {
    return {
      type: "network",
      message: "Can't reach the server. Check your connection and try again.",
    };
  }

  const { status, data } = err.response;
  const body = asRecord(data) as ServerErrorBody;
  const serverMessage =
    typeof body.message === "string" ? body.message : undefined;

  if (status === 404) {
    return { type: "notfound", message: serverMessage ?? "Not found." };
  }

  if (status === 400 && body.errors !== undefined) {
    const fieldErrors: Record<string, string> = {};
    for (const [key, value] of Object.entries(asRecord(body.errors))) {
      fieldErrors[key] = typeof value === "string" ? value : String(value);
    }
    const message =
      Object.values(fieldErrors).join(" ") ||
      serverMessage ||
      "Please check the form and try again.";
    return { type: "validation", message, fieldErrors };
  }

  let type: ApiErrorType = "server";
  if (status === 401 || status === 403) type = "auth";

  return {
    type,
    message:
      serverMessage ??
      (type === "auth"
        ? "Session expired. Please sign in again."
        : "Server error. Please try again."),
  };
}
