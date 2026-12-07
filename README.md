# SS Contractors

Website for SS Contractors: civil and structural construction, foundations and execution for residential, commercial and industrial projects.

The site is a static React + Vite app with no backend. A live 3D model builds a project stage by stage while visitors scroll through the services.

---

## Quick start

```bash
cd frontend
pnpm install          # or npm install
pnpm dev              # http://localhost:5173
pnpm build            # type-check, build, prerender every page → frontend/dist
pnpm preview          # serve the production build
pnpm lint             # oxlint
```

---

## Architecture

```
frontend/
├── index.html                 page template (per-page tags are filled in at build)
├── public/
│   ├── projects/<slug>/*.jpeg client photographs (originals, source for the WebP sizes)
│   ├── sm|thumbs|mid|large/   WebP at 320 / 520 / 1024 / 1600px (srcset; lightbox uses large)
│   ├── images/                founder photo, logo
│   ├── logo.jpeg, favicon.jpeg
│   └── _headers               cache rules on Cloudflare Pages (vercel.json for Vercel)
├── scripts/
│   ├── thumbs.sh              `pnpm images`: WebP sizes + src/data/photo-sizes.json (libvips)
│   └── prerender.mjs          static HTML per route, robots.txt, sitemap.xml
└── src/
    ├── data/
    │   ├── projects.ts        all projects (client data, word for word), cover photo choice
    │   ├── photo-sizes.json   photo dimensions (generated)
    │   └── content.ts         site copy (client wording), services in build order
    ├── home/
    │   ├── BuildStory.tsx     pinned 3D story: hero → design → 8 services → handover
    │   ├── Sections.tsx       our work, for architects, what we build, approach, about + founder
    │   ├── Contact.tsx        enquiry form + finished building in 3D
    │   └── Home.tsx
    ├── pages/
    │   ├── Projects.tsx       filterable project list (?category=INDUSTRIAL …)
    │   └── ProjectDetail.tsx  key facts beside the photos (sticky), photo wall, lightbox
    ├── three/
    │   ├── model.ts           procedural building + site, animated by a build clock
    │   ├── loops.ts           small working loop per chapter while the scroll rests
    │   ├── states.ts          camera pose, light and idle motion per chapter (no three.js)
    │   ├── core.ts            renderer, lighting, camera, build clock (no page access)
    │   ├── stage.worker.ts    runs core.ts off the main thread on an OffscreenCanvas
    │   └── stage.ts           the page's handle: canvas, resizing, worker or on-page fallback
    ├── lib/
    │   ├── pager.ts           one gesture = one screen (mouse, trackpad, keys)
    │   ├── stageHost.ts       shares one lazily-loaded WebGL canvas between sections
    │   ├── meta.ts            page titles, descriptions, share images
    │   └── hooks.ts           reduced motion, mobile, reveal, in-view
    ├── entry-server.tsx       renders a route to HTML at build time
    ├── components/            Nav, Footer, Photo, PhotoGrid, Lightbox, Icon, Label
    └── styles/global.css      all styles (design tokens at the top)
```

### Home page

Every screen on the home page is a resting point, and **one gesture moves exactly one screen**.

- **Mouse, trackpad and keyboard** (`lib/pager.ts`).
  - The first wheel event of a gesture glides to the next screen. The rest of that gesture is ignored, including trackpad momentum.
  - A pause, a change of direction, or a fresh swipe starts a new gesture.
  - Keyboard: ↑/↓, PgUp/PgDn, Space, Home and End.
  - Sections taller than the window are paged through.
- **Touch:** native CSS scroll-snap with `scroll-snap-stop: always`.
- Browsers' CSS snap is not used for wheels. It snaps small mouse notches back and fights trackpad momentum.

The opening section is pinned: the hero, then the eight services in the order they happen on site.

- **3D model** (`three/`): one building drawn in code, with no model files.
  - The model, camera and text follow the scroll position continuously, so nothing jumps.
  - Each service screen shows that stage of the build.
  - A jump of more than two stages, such as from the finished building to the empty site, uses a short dissolve instead of fast-forwarding.
  - While a chapter rests, the camera orbits slowly and the chapter plays a small loop (`loops.ts`). Chapters with a section cut (piling, structure) sway instead of turning all the way. Contact turns faster. Reduced motion turns both off.
  - All 3D work (setup, shader compiling, every frame) runs in a worker on an OffscreenCanvas, so it never blocks scrolling or the page. Browsers without OffscreenCanvas run the same code on the page. Shaders are built in small steps before the model fades in, so no chapter stutters the first time it appears. Grained materials share one shader. Without WebGL the page still works, showing photos and text.
- **Photo wall** (`components/PhotoGrid.tsx`): faded rows of the client's site photos drift behind the model, one set per service. The sets are the `photos` lists in `content.ts`. A set fades in once its photos are decoded; neighbouring sets load after the page settles.

### Wording

All copy is the client's original wording: `data/content.ts` and `data/projects.ts`. Change it only with the client's approval.

---

## Adding a project

1. Put photos in `frontend/public/projects/<slug>/`.
   - Use `front.jpeg` for the cover, then `02.jpeg`, `03.jpeg`, and so on.
   - Without a front image, start at `01.jpeg`.
2. Generate the WebP sizes and dimensions: `pnpm images` (needs [libvips](https://www.libvips.org/), e.g. `pacman -S libvips` / `brew install vips`).
3. Add an entry to `projects` in `frontend/src/data/projects.ts`, using an existing one as the template. Pass the photo count and whether a `front` image exists to `makeImages(...)`. To use another photo as the cover, set `cover` to its index.
4. Optional: add `"<slug>/<name>"` photo ids to a service's `photos` list in `content.ts` so they appear on the home-page photo wall.

---

## Contact form

- **With Formz:** set `VITE_FORMZ_ENDPOINT` to post enquiries to [Formz](https://useformz.com).
  1. Create a form at useformz.com and set the notification email in the Formz dashboard.
  2. Copy the endpoint: `https://api.useformz.com/f/YOUR_FORM_ID`.
  3. Add it to `frontend/.env` for local use, and to your Vercel or Cloudflare Pages environment variables.
- **Without a configured endpoint**, including the placeholder from `.env.example`: the form opens the visitor's mail app with the enquiry addressed to `info@sscontractors.com`, prefilled.

`VITE_` variables are public and end up in the browser bundle. Never put secrets in them.

---

## Deployment

| | Vercel | Cloudflare Pages |
|---|---|---|
| Root directory | `frontend` | `frontend` |
| Build command | `npm run build` | `npm run build` |
| Output | `dist` | `dist` |
| Pages, routing, caching | `vercel.json` (`cleanUrls`) | built in; caching in `public/_headers` |
| Env | `VITE_FORMZ_ENDPOINT`, `SITE_URL` | `VITE_FORMZ_ENDPOINT`, `SITE_URL` |

### Loading and SEO

- `pnpm build` prerenders every page (`/`, `/projects`, `/projects/<id>`) to static HTML with its own title, description and share tags. Pages show before any script runs, and search engines read the full content. The browser then hydrates that HTML.
- Set **`SITE_URL`** (e.g. `https://www.example.com`, no trailing slash) in the build environment to add canonical links, absolute share-image URLs and `sitemap.xml`. `robots.txt` is always written.
- The font (DM Sans) is self-hosted and preloaded. Photos are responsive WebP with reserved space. Off-screen photos load lazily, in parallel, as they near the viewport.
- Cloudflare Pages serves `index.html` for unknown paths on its own (there is no `404.html`), so there is no `_redirects` file. A redirect-all rule there would hide the prerendered pages.

---

## Services (build order on the site)

01 Dismantling · 02 Earthwork · 03 Excavation · 04 Piling · 05 Civil Structure · 06 Renovation · 07 Interior Work · 08 PMC

Project types: **Residential · Commercial · Industrial**
