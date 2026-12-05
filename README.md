# SS Contractors

Premium construction and execution website — static React + Vite frontend.

---

## Architecture

```
React + Vite (static)
        |
        +── Project data: src/data/projects.ts
        |
        +── Local images: public/projects/
        |       └── <slug>/front.jpeg (primary cover image)
        |       └── <slug>/02.jpeg, 03.jpeg...
        |
        +── Project slideshow: src/components/ProjectSlideshow.tsx
        |       └── 2.5s cycle, 500ms smooth crossfade, hover/focus pause
        |
        +── Contact form: Formz (useformz.com)
        |
        +── Deployment: Vercel / Cloudflare Pages
```

No backend. No database. No admin panel.

---

## Local development

```bash
cd frontend
npm install      # or: pnpm install
npm run dev      # starts Vite dev server at http://localhost:5173
```

For the contact form to work in development, create a `.env` file:

```bash
cp .env.example .env
# Edit .env and paste your actual Formz endpoint
```

---

## Production build

```bash
cd frontend
npm run build    # outputs to frontend/dist/
```

**Build command (deployment dashboard):** `npm run build`  
**Output directory:** `dist`

---

## Project Cover Images, Slideshow & Lightbox Preview

- **Primary cover image (`front`):** Look for an image named `front.*` (e.g. `front.jpeg`) in each project folder. This is placed first in `images[]`, used as the initial card display, and shown in Homepage featured projects.
- **Projects without `front`:** Folders without a `front` file fall back to `01.jpeg` as the cover image.
- **Automatic slideshow with manual arrows:**
  - In both the Projects listing and Project Detail hero, only **one** photograph is displayed at a time (no vertical stacking or scroll lists).
  - Automatically advances every ~2.5 seconds with a smooth 500ms crossfade.
  - **Manual navigation:** Left and Right chevron buttons allow immediate circular browsing across that project's photographs.
  - Manual navigation immediately restarts the 2.5-second timer.
  - **Hover/focus pause:** Moving the cursor over the project image or focusing via keyboard immediately pauses cycling on that card. Moving away resumes cycling from the current image.
  - **Accessibility:** Respects `prefers-reduced-motion` (displays static cover image).
  - Pauses when the browser tab is hidden to save CPU/battery.
  - Projects with only 1 image remain static with navigation arrows hidden.
- **Full photograph lightbox preview:**
  - Clicking any photograph opens the complete, uncropped photograph in a full-screen lightbox (`object-fit: contain`).
  - **Circular lightbox navigation:** Left and Right arrows inside the lightbox allow continuous browsing through all full-size photographs of that project.
  - **Keyboard support:** <kbd>ArrowLeft</kbd> (previous), <kbd>ArrowRight</kbd> (next), and <kbd>Escape</kbd> (close).
  - **Full synchronization:** The lightbox and card slideshow share the exact same active image index; closing the lightbox resumes the card slideshow from that exact photograph.
  - Background scrolling is locked while the lightbox is active.

---

## Adding new projects

1. Create a folder under `frontend/public/projects/<project-slug>/`.
2. Add your project photographs:
   - Name your primary cover photograph `front.jpeg` (or `front.jpg`).
   - Name additional photographs `02.jpeg`, `03.jpeg`, etc.
   - If no `front` image is available, name them `01.jpeg`, `02.jpeg`, etc.
3. Open `frontend/src/data/projects.ts` and add a new project entry:

```ts
{
  id: "your-project-slug",
  title: "Project Title",
  clientName: "Client Name",          // or null
  category: "INDUSTRIAL",             // INDUSTRIAL | RESIDENTIAL | COMMERCIAL
  siteAddress: "Location, State",     // or null
  description: "Short description.",  // or null
  area: null,
  areaUnit: null,
  costing: null,
  images: makeImages("your-project-slug", TOTAL_IMAGES, HAS_FRONT, "Project Title"),
}
```

4. Run `npm run build` and redeploy. No backend or database needed.

---

## Updating the logo

| Asset | Location |
|-------|----------|
| Main logo (navbar) | `frontend/public/logo.jpeg` |
| Browser favicon | `frontend/public/favicon.jpeg` |
| Favicon HTML reference | `frontend/index.html` |

Replace `logo.jpeg` / `favicon.jpeg` with an updated file, then rebuild and redeploy.

---

## Configuring Formz (contact form)

1. Go to [useformz.com](https://useformz.com) and create an account.
2. Create a new form and configure your notification email in the Formz dashboard.
3. Copy your form endpoint URL — format: `https://api.useformz.com/f/YOUR_FORM_ID`.
4. **Local development:** Add it to `frontend/.env`:
   ```
   VITE_FORMZ_ENDPOINT=https://api.useformz.com/f/YOUR_FORM_ID
   ```
5. **Production deployment:** Add `VITE_FORMZ_ENDPOINT` as an environment variable in your Vercel or Cloudflare Pages dashboard.

> **Note:** The notification email address is configured inside the Formz dashboard — it is never stored in the React code.

> **Important:** `VITE_FORMZ_ENDPOINT` is a public URL (it goes into your browser bundle). Do not store private API keys in `VITE_` environment variables.

---

## Deployment

### Vercel

- Connect your GitHub/Git repository.
- Set **Root Directory** to `frontend`.
- **Build command:** `npm run build`
- **Output directory:** `dist`
- Add `VITE_FORMZ_ENDPOINT` in the Vercel Environment Variables dashboard.
- SPA routing is handled by `vercel.json`.

### Cloudflare Pages

- Connect your repository.
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Root directory:** `frontend`
- Add `VITE_FORMZ_ENDPOINT` in the Pages environment variables settings.
- SPA routing is handled by `public/_redirects`.

---

## Services

01. Civil Structure Construction  
02. Piling  
03. PMC  
04. Renovation  
05. Dismantling  
06. Excavation  
07. Earthwork  
08. Interior Work  

Project types: **Industrial · Residential · Commercial**
