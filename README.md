# SS Contractors

Website for SS Contractors: civil and structural construction, foundations and execution for residential, commercial and industrial projects.

The site is a static React + Vite app. A live 3D model builds a project stage by stage while visitors scroll through the services. Enquiries from the contact form go to [FormZero](#contact-form), a small form backend that runs separately on Cloudflare.

---

## Quick start

```bash
cd frontend
pnpm install          # pnpm 10 (pinned in package.json; Corepack or pnpm picks it up)
pnpm dev              # http://localhost:5173
pnpm build            # type-check, build, prerender every page → frontend/dist
pnpm preview          # serve the production build
pnpm lint             # oxlint
```

Copy `frontend/.env.example` to `frontend/.env` to send enquiries to a FormZero instance while developing (see [Contact form](#contact-form)). `.env` is gitignored.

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
│   └── _headers               cache rules on Cloudflare (vercel.json for Vercel)
├── wrangler.jsonc             Cloudflare Workers config: serves dist/ as static files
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
    │   ├── turnstile.ts       hidden Cloudflare Turnstile bot check for the contact form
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

Enquiries are posted to **FormZero**, a self-hosted form backend on Cloudflare (separate repository: [shruti-shrivastav/formzero](https://github.com/shruti-shrivastav/formzero)). FormZero stores each enquiry, shows it in a dashboard and emails a notification (Gmail, any SMTP server or Resend). Set it up first, then point the site at it. Its README covers deployment.

These variables are read **at build time** and end up in the public JavaScript. None of them is a secret.

| Variable | Required | Value |
|---|---|---|
| `VITE_FORMZERO_URL` | yes | FormZero's address, e.g. `https://formzero.<your-subdomain>.workers.dev` (no trailing slash) |
| `VITE_FORMZERO_KEY` | yes | An API key from FormZero → Settings → API Keys |
| `VITE_FORMZERO_FORM` | no | The form's ID in FormZero. Default `contact` (a form named "Contact") |
| `VITE_TURNSTILE_SITE_KEY` | no | Cloudflare Turnstile site key for the hidden bot check (see below) |

- **Without `VITE_FORMZERO_URL` and `VITE_FORMZERO_KEY`**, including the placeholders from `.env.example`, the form opens the visitor's email app with the enquiry addressed to `sscontractors.business@gmail.com`, prefilled.
- **Spam protection** is done by FormZero: only the website in its `ALLOWED_ORIGINS` may submit, plus rate limits, a honeypot field and, optionally, Turnstile.
- **Turnstile (optional, recommended).** It's invisible, and it loads only when the contact section comes near.
  1. In the Cloudflare dashboard, open **Turnstile → Add widget**.
  2. Add the site's hostnames (your domain and `ss-contractors.<your-subdomain>.workers.dev`) and choose **Invisible** mode.
  3. Put the **site key** in `VITE_TURNSTILE_SITE_KEY` here, and the **secret key** in FormZero's `TURNSTILE_SECRET_KEY`.
  4. Invisible mode requires the site's privacy policy to mention Cloudflare's [Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/).

---

## Deployment

### Cloudflare (recommended): deploy on every push

The site is served as static files by a Cloudflare Worker (`frontend/wrangler.jsonc`). Connect the repository once, and every push to the production branch builds and deploys the site.

1. Push this repository to GitHub or GitLab.
2. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages → Create application → Import a repository**. Connect your Git account and pick this repository.
3. Configure the project:

   | Setting | Value |
   |---|---|
   | Project name | `ss-contractors` (must match `name` in `frontend/wrangler.jsonc`) |
   | Production branch | the branch you deploy from, e.g. `main` |
   | Root directory (Advanced settings) | `frontend` |
   | Build command | `pnpm run build` |
   | Deploy command | `npx wrangler deploy` (the default) |

4. Under **Build variables**, add the [contact form variables](#contact-form) and `SITE_URL` (your live address, e.g. `https://www.example.com`, no trailing slash).
5. Click **Deploy**. The site goes live at `https://ss-contractors.<your-subdomain>.workers.dev`.
6. Optional: add your domain under the Worker's **Settings → Domains & Routes → Add → Custom domain**. Then update `SITE_URL`, FormZero's `ALLOWED_ORIGINS` and the Turnstile hostnames to match.

Every push to the production branch now rebuilds and redeploys. If preview builds are turned on, other branches get preview URLs.

- **Build variables vs. runtime variables.** All of this site's variables are build variables: **Settings → Build → Variables and secrets**. The Worker's runtime **Variables and Secrets** page isn't used.
- **After changing a build variable,** rebuild: push a commit, or open **Deployments** and retry the latest build.

### Other hosts

| | Cloudflare Pages | Vercel |
|---|---|---|
| Root directory | `frontend` | `frontend` |
| Build command | `pnpm run build` | `pnpm run build` |
| Output | `dist` | `dist` |
| Pages, routing, caching | built in; caching in `public/_headers` | `vercel.json` (`cleanUrls`) |
| Env (build time) | the [contact form variables](#contact-form), `SITE_URL` | the same |

### Loading and SEO

- `pnpm build` prerenders every page (`/`, `/projects`, `/projects/<id>`) to static HTML with its own title, description and share tags. Pages show before any script runs, and search engines read the full content. The browser then hydrates that HTML.
- Set **`SITE_URL`** (e.g. `https://www.example.com`, no trailing slash) in the build environment to add canonical links, absolute share-image URLs and `sitemap.xml`. `robots.txt` is always written.
- The font (DM Sans) is self-hosted and preloaded. Photos are responsive WebP with reserved space. Off-screen photos load lazily, in parallel, as they near the viewport.
- Unknown paths get the home page: `not_found_handling` in `wrangler.jsonc` on Workers, and the default on Cloudflare Pages (there is no `404.html`). There is no `_redirects` file; a redirect-all rule would hide the prerendered pages.

---

## Services (build order on the site)

01 Dismantling · 02 Earthwork · 03 Excavation · 04 Piling · 05 Civil Structure · 06 Renovation · 07 Interior Work · 08 PMC

PMC is hidden by default. Set `SHOW_PMC` in `frontend/src/config.ts` to `true` and rebuild to show it.

Project types: **Residential · Commercial · Industrial**
