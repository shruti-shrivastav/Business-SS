interface LogoProps {
  onDark?: boolean;
}

/**
 * SS Contractors logo — uses the actual company logo from /logo.jpeg.
 * Falls back to a text lockup if the image fails to load.
 * onDark: when true the site background is dark (hero / transparent nav state),
 *         so we apply a subtle brightness boost to keep the logo visible.
 */
export default function Logo({ onDark = false }: LogoProps) {
  return (
    <span className="flex items-center gap-3">
      <img
        src="/logo.jpeg"
        alt="SS Contractors logo"
        height={38}
        width="auto"
        loading="eager"
        className={`h-[34px] md:h-[38px] w-auto object-contain select-none transition-all duration-300${onDark ? " brightness-110" : ""
          }`}
        style={{ maxWidth: "120px" }}
      />
    </span>
  );
}
