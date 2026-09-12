import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { login, getApiError } from "../../services";

/** Admin sign-in. Stores the JWT under `ss_token`. */
export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(username, password);
      navigate("/admin/projects", { replace: true });
    } catch (err: unknown) {
      const apiError = getApiError(err);
      setError(
        apiError.type === "auth" ? "Invalid credentials" : apiError.message,
      );
      setLoading(false);
    }
  };

  return (
    <div className="bg-background flex min-h-dvh items-center justify-center">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white p-8 shadow-sm"
      >
        <p className="text-label text-muted mb-2">SS Contractors</p>
        <h1 className="mb-8 text-xl font-medium">Admin Sign In</h1>

        {error && (
          <div className="mb-6 border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label
            htmlFor="admin-user"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500"
          >
            Username
          </label>
          <input
            id="admin-user"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            className="w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            autoComplete="username"
          />
        </div>
        <div className="mb-6">
          <label
            htmlFor="admin-pass"
            className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500"
          >
            Password
          </label>
          <input
            id="admin-pass"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
            autoComplete="current-password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-neutral-900 py-2.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
