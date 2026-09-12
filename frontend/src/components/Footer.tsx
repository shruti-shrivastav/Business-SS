import { Link } from "react-router-dom";
import { useSectionNav } from "../hooks/useSectionNav";
import type { SectionId } from "../hooks/sectionIds";
import Logo from "./Logo";

const FOOTER_LINKS: ReadonlyArray<{ label: string; id: SectionId }> = [
  { label: "About", id: "about" },
  { label: "Projects", id: "projects" },
  { label: "Services", id: "services" },
  { label: "Contact", id: "contact" },
];

const SERVICE_LIST = [
  "Civil Structure",
  "Piling",
  "PMC",
  "Renovation",
  "Interior Work",
] as const;

export default function Footer() {
  const scrollToSection = useSectionNav();

  const handleSectionNav = (id: SectionId) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToSection(id);
  };

  return (
    <footer data-snap-end className="bg-dark text-light/70">
      <div className="container section-padding">
        <div className="grid grid-cols-2 gap-12 lg:grid-cols-4">
          <div className="col-span-2 lg:col-span-2">
            <div className="mb-5 text-light">
              <Logo onDark />
            </div>
            <p className="text-body-lg max-w-md text-light/50">
              Construction and execution for industrial, residential and
              commercial projects.
            </p>
          </div>

          <div>
            <h4 className="text-label mb-6 text-light/40">Navigation</h4>
            <ul className="space-y-3">
              {FOOTER_LINKS.map((l) => (
                <li key={l.id}>
                  <a
                    href={`#${l.id}`}
                    onClick={handleSectionNav(l.id)}
                    className="transition-colors hover:text-light"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <Link
                  to="/projects"
                  className="transition-colors hover:text-light"
                >
                  All Projects
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-label mb-6 text-light/40">Services</h4>
            <ul className="text-small space-y-3">
              {SERVICE_LIST.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-border-dark pt-8 text-small text-light/40 md:flex-row">
          <span>
            © {new Date().getFullYear()} SS Contractors. All rights reserved.
          </span>
          <span>Industrial · Residential · Commercial</span>
        </div>
      </div>
    </footer>
  );
}
