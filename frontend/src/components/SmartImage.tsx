import { useState } from "react";
import type { ImgHTMLAttributes } from "react";

const PLACEHOLDER = "/images/placeholder.svg";

type SmartImageProps = ImgHTMLAttributes<HTMLImageElement>;

/**
 * Image with a graceful fallback: on load error it swaps to the local
 * placeholder once (no retry loop). Use for every remote/user image.
 */
export default function SmartImage({
  src,
  alt = "",
  ...rest
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);

  if (currentSrc !== src) {
    setCurrentSrc(src);
    setFailed(false);
  }

  return (
    <img
      src={failed ? PLACEHOLDER : src}
      alt={alt}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
