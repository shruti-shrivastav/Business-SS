/** "01 — About" section eyebrow with a trailing rule */
export default function Label({ num, text }: { num: string; text: string }) {
  return (
    <p className="label">
      <span>
        {num} — {text}
      </span>
    </p>
  );
}
