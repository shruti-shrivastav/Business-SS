export default function SectionLabel({ number, label, light = false }) {
  return (
    <div className={`section-label ${light ? 'text-light/40' : ''}`}>
      <span>{number} — {label}</span>
    </div>
  )
}
