/* eslint-disable react/only-export-components -- build-time module, never hot-reloaded */
/**
 * Build-time renderer (scripts/prerender.mjs): turns each route into static
 * HTML, so pages show at once and search engines read the full content.
 * The browser then hydrates the same markup (main.tsx).
 */
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";

export { metaFor, SITE_NAME } from "./lib/meta";
export { projects, coverOf } from "./data/projects";
export { HERO, SERVICES, CONTACT, FOUNDER_PROFILE } from "./data/content";

export function render(url: string) {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
}
