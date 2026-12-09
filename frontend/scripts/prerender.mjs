// Writes a static HTML page for every route after `vite build`:
//   dist/index.html, dist/projects.html, dist/projects/<id>.html
// Each page carries its full content, its own title, description, share
// tags and (on the home page) structured data. Also writes robots.txt and,
// when SITE_URL is set (e.g. SITE_URL=https://example.com), sitemap.xml and
// canonical links.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "../dist");
const ssr = path.join(here, "../dist-ssr/entry-server.js");
const { render, metaFor, SITE_NAME, projects, HERO, SERVICES, CONTACT, FOUNDER_PROFILE } = await import(ssr);

const SITE = (process.env.SITE_URL || "").replace(/\/+$/, "");
const abs = (p) => (SITE ? SITE + p : p);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
const assets = await fs.readdir(path.join(dist, "assets"));
const font = assets.find((f) => /^dm-sans-latin-opsz-normal.*\.woff2$/.test(f));
const stageWorker = assets.find((f) => /^stage\.worker-.*\.js$/.test(f));
if (!stageWorker) throw new Error("prerender: 3D worker chunk (stage.worker-*.js) not found in dist/assets");

// Home page: starts the 3D worker while the page is still loading, so
// three.js downloads and the GPU gets ready in parallel with everything
// else. src/three/stage.ts adopts it (window.__stageBoot) and speaks the
// same messages; the canvas setup and options match makeCanvas() there.
// dist/index.html is also served for unknown URLs, hence the path check.
const stageBoot = `<script>(function(){try{
if(location.pathname!=="/"||typeof Worker==="undefined"||!("transferControlToOffscreen" in HTMLCanvasElement.prototype))return;
var w=new Worker("/assets/${stageWorker}",{type:"module"}),q=[],c=document.createElement("canvas"),
m=function(s){return matchMedia(s).matches};
c.setAttribute("aria-hidden","true");c.className="stage-canvas";c.style.opacity="0";
w.onmessage=function(e){q.push(e.data)};
w.onerror=function(e){q.push({type:"error",error:String(e&&e.message||"worker failed")})};
var o=c.transferControlToOffscreen();
w.postMessage({type:"init",canvas:o,opts:{mobile:m("(max-width: 860px)"),dpr:devicePixelRatio||1,reduced:m("(prefers-reduced-motion: reduce)")}},[o]);
window.__stageBoot={worker:w,canvas:c,queue:q};
}catch(e){}})()</script>`;

const routes = ["/", "/projects", ...projects.map((p) => `/projects/${p.id}`)];

const orgLd = {
  "@context": "https://schema.org",
  "@type": "GeneralContractor",
  name: SITE_NAME,
  description: HERO.sub,
  email: CONTACT.email,
  ...(SITE && { url: SITE + "/", logo: SITE + "/logo.jpeg", image: SITE + "/mid/jim-corbett/front.webp" }),
  founder: { "@type": "Person", name: FOUNDER_PROFILE.name, jobTitle: FOUNDER_PROFILE.role },
  knowsAbout: SERVICES.map((s) => s.name),
};

function head(route) {
  const m = metaFor(route);
  const tags = [
    route === "/" && stageBoot,
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    SITE && `<link rel="canonical" href="${esc(abs(route))}" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${esc(abs(m.image))}" />`,
    SITE && `<meta property="og:url" content="${esc(abs(route))}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    font && `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`,
    route === "/" && `<script type="application/ld+json">${JSON.stringify(orgLd).replace(/</g, "\\u003c")}</script>`,
  ];
  return tags.filter(Boolean).join("\n  ");
}

for (const route of routes) {
  const html = template
    .replace(/<!-- page tags:[\s\S]*?<!-- \/page tags -->/, head(route))
    .replace('<div id="root"></div>', `<div id="root" data-route="${route}">${render(route)}</div>`);
  // "/projects/x" -> projects/x.html: Cloudflare Pages and Vercel (cleanUrls)
  // serve it at the clean URL, with no trailing-slash redirect
  const file = route === "/" ? path.join(dist, "index.html") : path.join(dist, `${route}.html`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, html);
}

await fs.writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n${SITE ? `\nSitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) {
  const urls = routes.map((r) => `  <url><loc>${esc(abs(r))}</loc></url>`).join("\n");
  await fs.writeFile(path.join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
await fs.rm(path.join(here, "../dist-ssr"), { recursive: true, force: true });
console.log(`prerendered ${routes.length} pages${SITE ? ` for ${SITE}` : " (set SITE_URL for canonical links and sitemap.xml)"}`);
