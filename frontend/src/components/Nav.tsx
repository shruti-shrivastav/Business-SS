import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icon";
import { NAV_ITEMS } from "../data/content";
import DownloadButton from "./DownloadButton";
import { scrollToY } from "../lib/pager";
import { setBrowserColor, setTheme, useTheme } from "../lib/theme";


export default function Nav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [onHero, setOnHero] = useState(true);
  const theme = useTheme();
  const home = pathname === "/";

  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 8);
      setOnHero(window.scrollY < window.innerHeight * 0.5);
    };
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

  // light mode: the nav is dark only over the (dark) hero, on the home page
  const dark = theme === "dark" || (home && onHero && !open);
  useEffect(() => {
    setBrowserColor(theme === "dark" || (home && onHero) ? "#0d1a2d" : "#eef2f7");
  }, [theme, home, onHero]);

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
    <header className={`nav${dark ? " dark" : ""}${scrolled ? " scrolled" : ""}${open ? " open" : ""}`}>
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
      <DownloadButton className="btn btn-line btn-sm nav-dl">
        <span>Portfolio</span>
      </DownloadButton>
      <a href="/#contact" className="btn btn-earth btn-sm nav-cta" onClick={go("contact")}>
        Start a Project <Icon name="arrow" size={16} />
      </a>
      <DownloadButton className="nav-dl-m" iconSize={22} />
      <button
        type="button"
        className="theme-toggle"
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      </button>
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
        <DownloadButton className="menu-dl" iconSize={24} onDone={() => setOpen(false)}>
          <span>Portfolio</span>
        </DownloadButton>
        <a href="/#contact" className="btn btn-earth" onClick={go("contact")}>
          Start a Project <Icon name="arrow" size={18} />
        </a>
      </div>
    </header>
  );
}
