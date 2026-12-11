import { Link } from "react-router-dom";
import DownloadButton from "./DownloadButton";
import { CONTACT, FOOTER_TEXT, NAV_ITEMS, SERVICES } from "../data/content";

export default function Footer() {
  return (
    <footer className="foot">
      <div className="foot-top">
        <div className="foot-brand">
          <img src="/images/logo.webp" alt="" width="56" height="56" loading="lazy" decoding="async" />
          <p>{FOOTER_TEXT}</p>
          <a href={`mailto:${CONTACT.email}`} className="foot-mail">
            {CONTACT.email}
          </a>
        </div>
        <div>
          <h2>Navigation</h2>
          <ul>
            {NAV_ITEMS.map((l) => (
              <li key={l.id}>
                <Link to={`/#${l.id}`}>{l.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/projects">All Projects</Link>
            </li>
            <li>
              <DownloadButton className="foot-dl">
                <span>Portfolio</span>
              </DownloadButton>
            </li>
          </ul>
        </div>
        <div>
          <h2>Services</h2>
          <ul>
            {SERVICES.map((s) => (
              <li key={s.id}>
                <Link to={`/#${s.id}`}>{s.name}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="foot-bottom">
        <span>© {new Date().getFullYear()} SS Contractors. All rights reserved.</span>
        <span>Industrial · Residential · Commercial</span>
      </div>
    </footer>
  );
}
