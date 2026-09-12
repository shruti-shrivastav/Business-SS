import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  getProject,
  updateProject,
  uploadProjectImage,
  getApiError,
  isAxiosCancel,
} from "../../services";
import ProjectFormFields from "../../components/admin/ProjectFormFields";
import ImageManager from "../../components/admin/ImageManager";
import { usePendingImages } from "../../hooks/usePendingImages";
import type { Project, ProjectRequest } from "../../types/project";

type LoadState = "loading" | "ready" | "error";

/** Admin — edit a project: same form as add, plus existing-image management. */
export default function EditProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const projectId = Number(id);

  const [project, setProject] = useState<Project | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [form, setForm] = useState<ProjectRequest | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [partialFail, setPartialFail] = useState("");
  const { items, errors, add, remove, clear } = usePendingImages();

  const [prevProjectId, setPrevProjectId] = useState(projectId);
  if (prevProjectId !== projectId) {
    setPrevProjectId(projectId);
    setState("loading");
    setError("");
  }

  useEffect(() => {
    getProject(projectId)
      .then((res) => {
        const p = res.data;
        setProject(p);
        setForm({
          title: p.title,
          clientName: p.clientName ?? "",
          category: p.category,
          siteAddress: p.siteAddress ?? "",
          description: p.description ?? "",
          area: p.area ?? "",
          areaUnit: (p.areaUnit as ProjectRequest["areaUnit"]) ?? "sq ft",
          costing: p.costing ?? "",
        });
        setState("ready");
      })
      .catch((err: unknown) => {
        if (isAxiosCancel(err)) return;
        setError(getApiError(err).message);
        setState("error");
      });
  }, [projectId]);

  if (state === "loading") {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-700" />
      </div>
    );
  }

  if (state === "error" || !project || !form) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error || "Could not load this project."}{" "}
        <Link to="/admin/projects" className="underline">
          Back to list
        </Link>
      </div>
    );
  }

  const handleChange = (field: keyof ProjectRequest, value: string): void => {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setPartialFail("");
    try {
      await updateProject(projectId, form);

      if (items.length > 0) {
        const results = await Promise.allSettled(
          items.map((item) => uploadProjectImage(projectId, item.file)),
        );
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          setPartialFail(
            `Changes saved, but ${failed} of ${items.length} images failed to upload.`,
          );
          clear();
          setSaving(false);
          return;
        }
      }

      clear();
      navigate("/admin/projects");
    } catch (err: unknown) {
      setError(getApiError(err).message);
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-medium">Edit Project</h1>
        <Link
          to="/admin/projects"
          className="text-sm text-neutral-500 underline"
        >
          Back to list
        </Link>
      </div>

      {error && (
        <div className="mb-6 border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}
      {partialFail && (
        <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
          {partialFail}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="rounded border border-[#e5e5e5] bg-white p-6">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-neutral-500">
            Details
          </h2>
          <ProjectFormFields form={form} onChange={handleChange} />
        </div>

        <div className="rounded border border-[#e5e5e5] bg-white p-6">
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-neutral-500">
            Photos
          </h2>

          <ImageManager
            projectId={projectId}
            images={project.images}
            onChanged={() => {
              getProject(projectId).then((res) => setProject(res.data));
            }}
          />

          {items.length > 0 && (
            <div className="mt-4 mb-4 grid grid-cols-3 gap-3">
              {items.map((item, i) => (
                <div
                  key={item.url}
                  className="relative aspect-[4/3] overflow-hidden border-2 border-dashed border-green-300 bg-neutral-100"
                >
                  <img
                    src={item.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-1 left-1 rounded bg-green-600 px-1.5 py-0.5 text-xs text-white">
                    New
                  </span>
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="absolute top-1 right-1 rounded bg-neutral-800 px-1.5 py-0.5 text-xs text-white"
                    aria-label="Remove image"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          {errors.length > 0 && (
            <div className="mb-4 border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {errors.map((msg) => (
                <p key={msg}>{msg}</p>
              ))}
            </div>
          )}

          <label className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-neutral-300 py-8 text-sm text-neutral-500 hover:border-neutral-400">
            <span>+ Add photos (JPG, PNG, WebP or GIF — up to 10MB each)</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded bg-neutral-900 px-6 py-2.5 text-sm text-white hover:bg-neutral-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <Link
            to="/admin/projects"
            className="text-sm text-neutral-500 underline"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
