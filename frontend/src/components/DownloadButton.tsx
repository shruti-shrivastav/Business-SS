import { useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { PORTFOLIO_FILE } from "../data/content";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fetches the portfolio, then hands the bytes to the browser's own save step. */
async function downloadPortfolio() {
  const url = `/${PORTFOLIO_FILE}`;
  try {
    // never flash: the spinner shows for at least a moment, even from cache
    const [res] = await Promise.all([fetch(url), wait(600)]);
    if (!res.ok) throw new Error(String(res.status));
    const href = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = href;
    a.download = PORTFOLIO_FILE;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
  } catch {
    location.assign(url); // let the browser try the plain link
  }
}

/**
 * The portfolio (portfolio PDF) download. A click disables the button and
 * swaps its icon for a spinner until the download has been handed to the
 * browser, so there is always feedback and no second click.
 */
export default function DownloadButton({
  className,
  children,
  iconSize = 16,
  onDone,
}: {
  className: string;
  /** Visible label; leave out for an icon-only button */
  children?: ReactNode;
  iconSize?: number;
  onDone?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const click = async () => {
    if (busy) return;
    setBusy(true);
    await downloadPortfolio();
    setBusy(false);
    onDone?.();
  };
  return (
    <button
      type="button"
      className={`${className}${busy ? " is-busy" : ""}`}
      disabled={busy}
      aria-busy={busy}
      aria-label={busy ? "Preparing download…" : "Download portfolio (PDF)"}
      onClick={click}
    >
      {busy ? <span className="spinner" style={{ width: iconSize, height: iconSize }} aria-hidden="true" /> : <Icon name="download" size={iconSize} />}
      {children}
    </button>
  );
}
