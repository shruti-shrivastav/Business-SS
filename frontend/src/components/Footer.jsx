import { Link } from 'react-router-dom'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-dark text-light/70">
      <div className="container section-padding">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-2">
            <h3 className="text-label text-light tracking-[0.15em] mb-4">
              SS Contractors
            </h3>
            <p className="text-body-lg text-light/50 max-w-md">
              Construction and execution for industrial, residential and commercial projects.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-label text-light/40 mb-6">Navigation</h4>
            <ul className="space-y-3">
              <li><Link to="/projects" className="hover:text-light transition-colors">Projects</Link></li>
              <li><a href="/#services" className="hover:text-light transition-colors">Services</a></li>
              <li><a href="/#about" className="hover:text-light transition-colors">About</a></li>
              <li><Link to="/contact" className="hover:text-light transition-colors">Contact</Link></li>
            </ul>
          </div>

          {/* Services */}
          <div>
            <h4 className="text-label text-light/40 mb-6">Services</h4>
            <ul className="space-y-3 text-small">
              <li>Civil Structure</li>
              <li>Piling</li>
              <li>PMC</li>
              <li>Renovation</li>
              <li>Interior Work</li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-20 pt-8 border-t border-border-dark flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-small text-light/30">
            © {currentYear} SS Contractors. All rights reserved.
          </p>
          <div className="flex gap-6 text-small text-light/30">
            <span>Industrial · Residential · Commercial</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
