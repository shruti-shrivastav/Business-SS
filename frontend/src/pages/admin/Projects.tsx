import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getProjects,
  deleteProject,
  getApiError,
  isAxiosCancel,
} from "../../services";
import SmartImage from "../../components/SmartImage";
import type { Project } from "../../types/project";

/** Admin — projects table with delete. */
export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = (): void => {
    setLoading(true);
    setError("");
    getProjects()
      .then((res) => {
        setProjects(res.data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (isAxiosCancel(err)) return;
        setError(getApiError(err).message);
        setLoading(false);
      });
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  const handleDelete = async (project: Project): Promise<void> => {
    if (
      !window.confirm(
        `Delete project "${project.title}"? This action cannot be undone.`,
      )
    )
      return;
    try {
      await deleteProject(project.id);
      load();
    } catch (err: unknown) {
      window.alert(getApiError(err).message);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Projects</h1>
        <Link
          to="/admin/projects/new"
          className="rounded bg-neutral-900 px-4 py-2 text-sm text-white hover:bg-neutral-700"
        >
          + Add Project
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-700" />
        </div>
      ) : error ? (
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}{" "}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <p className="py-20 text-center text-sm text-neutral-500">
          No projects yet — add your first one.
        </p>
      ) : (
        <div className="overflow-x-auto rounded border border-[#e5e5e5] bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e5e5e5] text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="hidden px-4 py-3 md:table-cell">Category</th>
                <th className="hidden px-4 py-3 lg:table-cell">Client</th>
                <th className="hidden px-4 py-3 lg:table-cell">Images</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[#f0f0f0] last:border-0"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 shrink-0 overflow-hidden bg-neutral-100">
                        {p.images[0] ? (
                          <SmartImage
                            src={p.images[0].imageUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                            {p.title.charAt(0)}
                          </span>
                        )}
                      </span>
                      <span className="font-medium">{p.title}</span>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">
                    <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs">
                      {p.category}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-neutral-600 lg:table-cell">
                    {p.clientName ?? "—"}
                  </td>
                  <td className="hidden px-4 py-3 text-neutral-600 lg:table-cell">
                    {p.images.length}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/admin/projects/${p.id}/edit`}
                      className="text-neutral-600 underline hover:text-neutral-900"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="ml-4 text-red-600 underline hover:text-red-800"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
