import { useEffect, useRef, useState, useCallback } from "react";

export interface PendingImage {
  file: File;
  url: string;
}

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_SIZE = 10 * 1024 * 1024; // 10MB

/**
 * Stages images before upload: validates type/size, previews via object URLs,
 * revokes URLs on remove and on unmount. Used by the admin add/edit forms.
 */
export function usePendingImages() {
  const [items, setItems] = useState<PendingImage[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const urlRef = useRef<string[]>([]);

  const add = useCallback((fileList: FileList | null): void => {
    if (!fileList) return;
    const accepted: PendingImage[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(fileList)) {
      if (!ACCEPTED_TYPES.has(file.type)) {
        rejected.push(
          `${file.name}: unsupported format (use JPG, PNG, WebP or GIF)`,
        );
        continue;
      }
      if (file.size > MAX_SIZE) {
        rejected.push(`${file.name}: larger than 10MB`);
        continue;
      }
      const url = URL.createObjectURL(file);
      urlRef.current.push(url);
      accepted.push({ file, url });
    }

    setErrors(rejected);
    if (accepted.length > 0) setItems((prev) => [...prev, ...accepted]);
  }, []);

  const remove = useCallback((idx: number): void => {
    setItems((prev) => {
      const item = prev[idx];
      if (item) {
        URL.revokeObjectURL(item.url);
        urlRef.current = urlRef.current.filter((u) => u !== item.url);
      }
      return prev.filter((_, i) => i !== idx);
    });
  }, []);

  // revoke anything left on unmount
  useEffect(
    () => () => {
      for (const url of urlRef.current) URL.revokeObjectURL(url);
      urlRef.current = [];
    },
    [],
  );

  const clear = useCallback((): void => {
    for (const item of items) URL.revokeObjectURL(item.url);
    urlRef.current = [];
    setItems([]);
    setErrors([]);
  }, [items]);

  return { items, errors, add, remove, clear };
}
