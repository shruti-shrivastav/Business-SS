import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/dm-sans/opsz.css";
import "./styles/global.css";
import App from "./App";

const root = document.getElementById("root")!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
// pages are prerendered at build time (scripts/prerender.mjs): pick up that
// markup instead of rendering again. A page served for another URL (filters,
// redirects, the SPA fallback) renders fresh; the dev server sends none.
if (root.firstElementChild && root.dataset.route === location.pathname + location.search) hydrateRoot(root, app);
else createRoot(root).render(app);
