import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icon";
import { BROCHURE_FILE, NAV_ITEMS } from "../data/content";
import { scrollToY } from "../lib/pager";


export default function Nav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const home = pathname === "/";

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, [pathname]);

  // close the menu on navigation
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    if (home) {
      history.replaceState(null, "", `#${id}`);
      const el = document.getElementById(id);
      if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY, matchMedia("(prefers-reduced-motion: reduce)").matches);
    } else navigate(`/#${id}`);
  };

  return (
    <header className={`nav dark${scrolled ? " scrolled" : ""}${open ? " open" : ""}`}>
      <Link
        to="/"
        className="brand"
        aria-label="SS Contractors — home"
        onClick={(e) => {
          setOpen(false);
          if (home) {
            e.preventDefault();
            history.replaceState(null, "", "/");
            scrollToY(0, matchMedia("(prefers-reduced-motion: reduce)").matches);
          }
        }}
      >
        <img src="/images/logo.webp" alt="SS Contractors logo" width="40" height="40" />
        <span>SS Contractors</span>
      </Link>
      <nav className="nav-links" aria-label="Main">
        {NAV_ITEMS.map((l) => (
          <a key={l.id} href={`/#${l.id}`} onClick={go(l.id)}>
            {l.label}
          </a>
        ))}
      </nav>
      <a href={`/${BROCHURE_FILE}`} download className="btn btn-line btn-sm nav-dl" aria-label="Download brochure (PDF)">
        <Icon name="download" size={16} />
        <span>
          <span className="dl-long">Download </span>Brochure
        </span>
      </a>
      <a href="/#contact" className="btn btn-earth btn-sm nav-cta" onClick={go("contact")}>
        Start a Project <Icon name="arrow" size={16} />
      </a>
      <a href={`/${BROCHURE_FILE}`} download className="nav-dl-m" aria-label="Download brochure (PDF)">
        <Icon name="download" size={22} />
      </a>
      <button type="button" className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <i />
        <i />
      </button>
      <div className="menu" hidden={!open}>
        {NAV_ITEMS.map((l) => (
          <a key={l.id} href={`/#${l.id}`} onClick={go(l.id)}>
            {l.label}
          </a>
        ))}
        <Link to="/projects" onClick={() => setOpen(false)}>
          All Projects
        </Link>
        <a href={`/${BROCHURE_FILE}`} download className="menu-dl" onClick={() => setOpen(false)}>
          Download Brochure <Icon name="download" size={24} />
        </a>
        <a href="/#contact" className="btn btn-earth" onClick={go("contact")}>
          Start a Project <Icon name="arrow" size={18} />
        </a>
      </div>
    </header>
  );
}
