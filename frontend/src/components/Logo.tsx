interface LogoProps {
  onDark?: boolean;
}

/** "SS CONTRACTORS" mark — square badge + wordmark; colors adapt to context. */
export default function Logo({ onDark = false }: LogoProps) {
  return (
    <span className="flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center text-small font-bold tracking-tight ${
          onDark ? "bg-light text-dark" : "bg-dark text-light"
        }`}
      >
        SS
      </span>
      <span className="text-base font-semibold uppercase tracking-[0.14em]">
        Contractors
      </span>
    </span>
  );
}
