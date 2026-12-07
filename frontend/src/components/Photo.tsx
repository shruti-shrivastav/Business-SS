import type { ProjectImage } from "../data/projects";
import { srcSetOf } from "../data/projects";

interface Props {
  img: ProjectImage;
  /** CSS width the photo is shown at, for picking a size from the srcset */
  sizes: string;
  alt?: string;
  /** Above the fold: load at once and first */
  priority?: boolean;
  className?: string;
}

/**
 * A project photograph as responsive WebP (520 / 1024 / 1600px). Width and
 * height reserve its space before it loads; off-screen photos load lazily,
 * and the browser fetches them in parallel as they come near the viewport.
 */
export default function Photo({ img, sizes, alt, priority, className }: Props) {
  return (
    <img
      className={className}
      src={img.mid}
      srcSet={srcSetOf(img)}
      sizes={sizes}
      width={img.w}
      height={img.h}
      alt={alt ?? img.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
