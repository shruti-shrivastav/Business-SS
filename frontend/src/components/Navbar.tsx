import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { useSectionNav } from "../hooks/useSectionNav";
import type { SectionId } from "../hooks/sectionIds";
import Logo from "./Logo";

const NAV_ITEMS: ReadonlyArray<{ label: string; id: SectionId }> = [
  { label: "About", id: "about" },
  { label: "Projects", id: "projects" },
  { label: "Services", id: "services" },
  { label: "Contact", id: "contact" },
];

/** Fixed top nav: transparent over the hero, solid after scroll or off-home. */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";
  const scrollToSection = useSectionNav();

  useEffect(() => {
    const onScroll = (): void => setScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  if (prevLocationKey !== location.key) {
    setPrevLocationKey(location.key);
    setMobileOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const solid = scrolled || !isHome;
  const navBg = solid
    ? "bg-light/95 backdrop-blur-md border-b border-border"
    : "bg-transparent";
  const textColor = solid ? "text-dark" : "text-light";

  const handleSectionNav = (id: SectionId) => (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToSection(id);
  };

  const handleLogo = (e: React.MouseEvent): void => {
    e.preventDefault();
    setMobileOpen(false);
    if (isHome) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.location.href = "/";
    }
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${navBg}`}
    >
      <div className="container-wide">
        <nav className="flex h-[72px] items-center justify-between">
          <a
            href="/"
            onClick={handleLogo}
            className={`shrink-0 transition-opacity duration-300 hover:opacity-70 ${textColor}`}
          >
            <Logo onDark={solid} />
          </a>

          {/* Desktop */}
          <div className="hidden items-center gap-8 md:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={handleSectionNav(item.id)}
                className={`text-small transition-colors hover:text-earth ${textColor}`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              onClick={handleSectionNav("contact")}
              className={`border px-5 py-2.5 text-small transition-colors ${
                solid
                  ? "border-border text-dark hover:border-dark"
                  : "border-light/30 text-light hover:bg-light/10"
              }`}
            >
              Start a Project →
            </a>
          </div>

          {/* Mobile burger */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className={`p-2 md:hidden ${textColor}`}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              {mobileOpen ? (
                <>
                  <line x1="5" y1="5" x2="19" y2="19" />
                  <line x1="19" y1="5" x2="5" y2="19" />
                </>
              ) : (
                <>
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </>
              )}
            </svg>
          </button>
        </nav>
      </div>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-x-0 top-[72px] bottom-0 z-40 bg-light transition-opacity duration-300 md:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="container flex flex-col gap-2 pt-10">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={handleSectionNav(item.id)}
              className="text-subheading text-dark py-3"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/projects"
            onClick={() => setMobileOpen(false)}
            className="text-subheading text-dark py-3"
          >
            All Projects
          </Link>
        </div>
      </div>
    </header>
  );
}
