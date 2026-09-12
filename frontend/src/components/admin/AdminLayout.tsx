import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { checkAuth, logout, getApiError } from "../../services";
import type { ApiError } from "../../types/api";

type AuthState =
  | { phase: "checking" }
  | { phase: "authenticated" }
  | { phase: "unreachable"; message: string };

/**
 * Admin guard + shell. No token → login. Invalid token → login. Server
 * unreachable → keeps the session alive and offers a retry (never kills a
 * valid session over a network blip).
 */
export default function AdminLayout() {
  const navigate = useNavigate();
  const [auth, setAuth] = useState<AuthState>({ phase: "checking" });

  const verify = (): void => {
    setAuth({ phase: "checking" });
    const token = localStorage.getItem("ss_token");
    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }
    checkAuth()
      .then(() => setAuth({ phase: "authenticated" }))
      .catch((err: unknown) => {
        const apiError: ApiError = getApiError(err);
        if (apiError.type === "auth") {
          localStorage.removeItem("ss_token");
          navigate("/admin/login", { replace: true });
        } else {
          setAuth({ phase: "unreachable", message: apiError.message });
        }
      });
  };

  useEffect(() => {
    verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  if (auth.phase === "checking") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#fafafa]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-700" />
      </div>
    );
  }

  if (auth.phase === "unreachable") {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#fafafa]">
        <div className="text-center">
          <h2 className="mb-4 text-xl font-medium">Can't reach the server</h2>
          <p className="mb-2 text-sm text-neutral-500">{auth.message}</p>
          <p className="mb-8 text-sm text-neutral-400">
            Your session is safe — retry when the server is back.
          </p>
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={verify}
              className="rounded bg-neutral-800 px-4 py-2 text-sm text-white"
            >
              Retry
            </button>
            <Link to="/" className="text-sm text-neutral-500 underline">
              View site
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleLogout = (): void => {
    logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-dvh bg-[#fafafa] text-neutral-800">
      <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <Link
              to="/admin/projects"
              className="text-sm font-semibold tracking-wide"
            >
              SS CONTRACTORS
            </Link>
            <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">
              Admin
            </span>
          </div>
          <nav className="flex items-center gap-6 text-sm">
            <Link
              to="/admin/projects"
              className="text-neutral-600 hover:text-neutral-900"
            >
              Projects
            </Link>
            <Link
              to="/admin/enquiries"
              className="text-neutral-600 hover:text-neutral-900"
            >
              Enquiries
            </Link>
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="text-neutral-600 hover:text-neutral-900"
            >
              View Site ↗
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="text-neutral-500 hover:text-neutral-900"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
