import { useRef, useState } from "react";
import SmartImage from "../SmartImage";
import { reorderProjectImages, deleteProjectImage } from "../../services";
import type { ProjectImage } from "../../types/project";

interface ImageManagerProps {
  projectId: number;
  images: ProjectImage[];
  onChanged: () => void;
}

/**
 * Existing-image manager: delete + drag-to-reorder (persists via the
 * reorder API). Purely existing server images — pending files render
 * separately in the form.
 */
export default function ImageManager({
  projectId,
  images,
  onChanged,
}: ImageManagerProps) {
  const [order, setOrder] = useState<ProjectImage[]>(images);
  const [busy, setBusy] = useState(false);
  const dragIndex = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  // sync when the parent reloads the project
  const [lastImages, setLastImages] = useState(images);
  if (images !== lastImages) {
    setLastImages(images);
    setOrder(images);
  }

  const handleDrop = (targetIndex: number): void => {
    const from = dragIndex.current;
    dragIndex.current = null;
    setDragOver(null);
    if (from === null || from === targetIndex) return;
    const next = [...order];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    setOrder(next);

    setBusy(true);
    reorderProjectImages(
      projectId,
      next.map((img) => img.id),
    )
      .then(onChanged)
      .catch(() => setOrder(images)) // revert on failure
      .finally(() => setBusy(false));
  };

  const handleDelete = async (imageId: number): Promise<void> => {
    if (!window.confirm("Delete this image?")) return;
    setBusy(true);
    try {
      await deleteProjectImage(projectId, imageId);
      onChanged();
    } catch {
      window.alert("Could not delete the image. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (order.length === 0) return null;

  return (
    <div>
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
        Photos {busy ? "(saving…)" : "(drag to reorder)"}
      </p>
      <div className="grid grid-cols-3 gap-3">
        {order.map((img, i) => (
          <div
            key={img.id}
            draggable={!busy}
            onDragStart={() => {
              dragIndex.current = i;
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(i);
            }}
            onDragLeave={() => setDragOver((v) => (v === i ? null : v))}
            onDrop={() => handleDrop(i)}
            className={`group relative aspect-[4/3] cursor-grab overflow-hidden bg-neutral-100 ${
              dragOver === i ? "ring-2 ring-green-500" : ""
            }`}
          >
            <SmartImage
              src={img.imageUrl}
              alt=""
              className="h-full w-full object-cover"
              loading="lazy"
            />
            <button
              type="button"
              onClick={() => handleDelete(img.id)}
              className="absolute top-1 right-1 rounded bg-red-600 px-1.5 py-0.5 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
              aria-label="Delete image"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
