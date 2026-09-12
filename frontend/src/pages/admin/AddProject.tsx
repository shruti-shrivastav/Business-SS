import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createProject, uploadProjectImage, getApiError } from "../../services";
import ProjectFormFields from "../../components/admin/ProjectFormFields";
import { usePendingImages } from "../../hooks/usePendingImages";
import type { ProjectRequest } from "../../types/project";

const EMPTY_FORM: ProjectRequest = {
  title: "",
  clientName: "",
  category: "INDUSTRIAL",
  siteAddress: "",
  description: "",
  area: "",
  areaUnit: "sq ft",
  costing: "",
};

/** Admin — create a project, then upload any staged images. */
export default function AddProject() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ProjectRequest>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [partialFail, setPartialFail] = useState("");
  const { items, errors, add, remove, clear } = usePendingImages();

  const handleChange = (field: keyof ProjectRequest, value: string): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setPartialFail("");
    try {
      const res = await createProject(form);
      const newId = res.data.id;

      if (items.length > 0) {
        const results = await Promise.allSettled(
          items.map((item) => uploadProjectImage(newId, item.file)),
        );
        const failed = results.filter((r) => r.status === "rejected").length;
        if (failed > 0) {
          setPartialFail(
            `Project saved, but ${failed} of ${items.length} images failed to upload. Retry from the project's edit page.`,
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
        <h1 className="text-2xl font-medium">Add Project</h1>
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

          {items.length > 0 && (
            <div className="mb-4 grid grid-cols-3 gap-3">
              {items.map((item, i) => (
                <div
                  key={item.url}
                  className="relative aspect-[4/3] overflow-hidden bg-neutral-100"
                >
                  <img
                    src={item.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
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
            {saving ? "Saving..." : "Save Project"}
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
