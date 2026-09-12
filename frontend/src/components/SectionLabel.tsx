interface SectionLabelProps {
  number: string;
  label: string;
  light?: boolean;
}

/** "01 — About" eyebrow with trailing rule line. */
export default function SectionLabel({
  number,
  label,
  light = false,
}: SectionLabelProps) {
  return (
    <div className={`section-label ${light ? "text-light/40" : ""}`}>
      <span>
        {number} — {label}
      </span>
    </div>
  );
}
