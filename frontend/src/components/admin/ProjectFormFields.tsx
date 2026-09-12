import type {
  ProjectCategory,
  ProjectAreaUnit,
  ProjectRequest,
} from "../../types/project";
import { PROJECT_CATEGORIES, AREA_UNITS } from "../../types/project";

export interface ProjectFormFieldsProps {
  form: ProjectRequest;
  onChange: (field: keyof ProjectRequest, value: string) => void;
}

/** The shared project form field grid used by Add and Edit. */
export default function ProjectFormFields({
  form,
  onChange,
}: ProjectFormFieldsProps) {
  const inputCls =
    "w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none";

  const handle =
    (field: keyof ProjectRequest) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ): void => {
      onChange(field, e.target.value);
    };

  return (
    <div className="grid grid-cols-1 gap-x-6 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Project Title *
        </label>
        <input
          type="text"
          value={form.title}
          onChange={handle("title")}
          required
          className={inputCls}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Client Name
        </label>
        <input
          type="text"
          value={form.clientName}
          onChange={handle("clientName")}
          className={inputCls}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Category *
        </label>
        <select
          value={form.category}
          onChange={(e) =>
            onChange("category", e.target.value as ProjectCategory)
          }
          className={inputCls}
        >
          {PROJECT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Site Address
        </label>
        <input
          type="text"
          value={form.siteAddress}
          onChange={handle("siteAddress")}
          className={inputCls}
        />
      </div>

      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Description
        </label>
        <textarea
          value={form.description}
          onChange={handle("description")}
          rows={4}
          className={`${inputCls} resize-y`}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Area
        </label>
        <input
          type="text"
          value={form.area}
          onChange={handle("area")}
          placeholder="e.g. 50,000"
          className={inputCls}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Area Unit
        </label>
        <select
          value={form.areaUnit}
          onChange={(e) =>
            onChange("areaUnit", e.target.value as ProjectAreaUnit)
          }
          className={inputCls}
        >
          {AREA_UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Costing
        </label>
        <input
          type="text"
          value={form.costing}
          onChange={handle("costing")}
          placeholder="e.g. ₹2.5 Cr"
          className={inputCls}
        />
      </div>
    </div>
  );
}
