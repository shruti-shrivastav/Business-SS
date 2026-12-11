/** Build-time entry for scripts/portfolio.mjs: renders the portfolio to PDF bytes. */
import { Font, renderToBuffer } from "@react-pdf/renderer";
import Portfolio, { type PhotoLoader } from "./Portfolio";
import { PORTFOLIO } from "./config";

export const file = PORTFOLIO.file;
/** Cover, About, Services, Working, one page per project, closing */
export const pageCount = () => PORTFOLIO.projects().length + 5;

export function build(opts: { fonts: Record<400 | 500 | 600, string>; fontsExt: Record<400 | 500 | 600, string>; photo: PhotoLoader }) {
  Font.register({
    family: "DM Sans",
    fonts: ([400, 500, 600] as const).map((w) => ({ src: opts.fonts[w], fontWeight: w })),
  });
  // Latin-extended file of the same font: only for the rupee sign
  Font.register({
    family: "DM Sans Ext",
    fonts: ([400, 500, 600] as const).map((w) => ({ src: opts.fontsExt[w], fontWeight: w })),
  });
  Font.registerHyphenationCallback((w) => [w]); // never break words with hyphens
  return renderToBuffer(<Portfolio photo={opts.photo} />);
}
