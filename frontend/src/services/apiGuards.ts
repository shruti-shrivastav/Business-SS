import axios from "axios";

/** True when the error is an aborted request (canceled fetch) — not a failure. */
export function isAxiosCancel(err: unknown): boolean {
  return axios.isCancel(err);
}
