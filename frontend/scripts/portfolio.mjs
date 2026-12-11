// Builds the portfolio PDF.
//   node scripts/portfolio.mjs [outDir]      (default: public; `pnpm build` passes dist)
//   pnpm portfolio                           (writes public/SS-Contractors-Portfolio.pdf for the dev server)
// The pages are src/portfolio/Portfolio.tsx, drawn to PDF by @react-pdf/renderer
// from the same data the site uses (src/data/*). No browser needed. sharp turns
// the WebP photos into right-sized JPEGs, since PDF can't embed WebP.
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = path.join(root, "public");
const outDir = path.resolve(root, process.argv[2] ?? "public");
const work = path.join(root, "dist-portfolio"); // inside the project so react etc. resolve; gitignored
const DPI = 240; // sharpness of the printed photos
const QUALITY = 82;

try {
  // the TypeScript page + data -> one node module
  execFileSync("npx", ["vite", "build", "--ssr", "src/portfolio/entry.tsx", "--outDir", work, "--emptyOutDir", "--logLevel", "error"], { cwd: root, stdio: "inherit" });
  const { build, file, pageCount } = await import(pathToFileURL(path.join(work, "entry.js")).href);

  // photo -> JPEG at the size it prints at; each (photo, width) done once
  const cache = new Map();
  // The photo fills a w x h mm box (cropped to it by the PDF), so it must be
  // scaled to cover BOTH dimensions: sizing by width alone leaves tall boxes
  // upscaled, which looks blurry.
  const photo = (src, w, h) => {
    const key = `${src}@${w}x${h}`;
    if (!cache.has(key)) {
      const file = path.join(pub, src);
      cache.set(
        key,
        sharp(file)
          .metadata()
          .then(({ width, height }) => {
            const k = Math.max((w / 25.4) * DPI / width, (h / 25.4) * DPI / height);
            return sharp(file)
              .resize({ width: Math.max(1, Math.round(width * Math.min(1, k))) })
              .flatten({ background: "#ffffff" })
              .jpeg({ quality: QUALITY, mozjpeg: true })
              .toBuffer();
          })
          .then((data) => ({ data, format: "jpg" })),
      );
    }
    return cache.get(key);
  };

  const font = (set) => (w) => path.join(root, `node_modules/@fontsource/dm-sans/files/dm-sans-${set}-${w}-normal.woff`);
  const fonts = (set) => Object.fromEntries([400, 500, 600].map((w) => [w, font(set)(w)]));
  const pdf = await build({ fonts: fonts("latin"), fontsExt: fonts("latin-ext"), photo });

  await fs.mkdir(outDir, { recursive: true });
  const out = path.join(outDir, file);
  await fs.writeFile(out, pdf);
  console.log(`portfolio: ${path.relative(root, out)} (${Math.round(pdf.length / 1024)} KB, ${cache.size} photos)`);
  // a page whose content is too long spills onto an extra page: refuse that
  const pages = (pdf.toString("latin1").match(/\/Type \/Page(?!s)/g) ?? []).length;
  if (pages !== pageCount()) throw new Error(`portfolio: ${pages} pages, expected ${pageCount()}: some page's content is too long`);
} finally {
  await fs.rm(work, { recursive: true, force: true });
}
