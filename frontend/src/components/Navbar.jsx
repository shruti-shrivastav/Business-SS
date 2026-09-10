import { useState, useEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const isHome = location.pathname === '/'

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const navBg = scrolled || !isHome
    ? 'bg-light/95 backdrop-blur-md border-b border-border'
    : 'bg-transparent'

  const textColor = scrolled || !isHome ? 'text-dark' : 'text-light'

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${navBg}`}
    >
      <div className="container-wide">
        <nav className="flex items-center justify-between h-[72px]">
          {/* Logo */}
          <Link
            to="/"
            className={`text-label tracking-[0.15em] font-medium ${textColor} transition-colors duration-300`}
          >
            SS CONTRACTORS
          </Link>

          {/* Desktop Nav */}
          <div className={`hidden lg:flex items-center gap-10 ${textColor} transition-colors duration-300`}>
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                `text-label hover:opacity-60 transition-opacity ${isActive ? 'opacity-60' : ''}`
              }
            >
              Projects
            </NavLink>
            <a
              href={isHome ? '#services' : '/#services'}
              className="text-label hover:opacity-60 transition-opacity"
            >
              Services
            </a>
            <a
              href={isHome ? '#about' : '/#about'}
              className="text-label hover:opacity-60 transition-opacity"
            >
              About
            </a>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `text-label hover:opacity-60 transition-opacity ${isActive ? 'opacity-60' : ''}`
              }
            >
              Contact
            </NavLink>
            <Link
              to="/contact"
              className={`text-label px-5 py-2.5 border transition-all duration-300 ${
                scrolled || !isHome
                  ? 'border-dark text-dark hover:bg-dark hover:text-light'
                  : 'border-light/40 text-light hover:bg-light/10'
              }`}
            >
              Start a Project →
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className={`lg:hidden ${textColor} transition-colors`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              {mobileOpen ? (
                <>
                  <line x1="4" y1="4" x2="20" y2="20" />
                  <line x1="20" y1="4" x2="4" y2="20" />
                </>
              ) : (
                <>
                  <line x1="3" y1="7" x2="21" y2="7" />
                  <line x1="3" y1="17" x2="21" y2="17" />
                </>
              )}
            </svg>
          </button>
        </nav>
      </div>

      {/* Mobile Menu */}
      <div
        className={`fixed inset-0 top-[72px] bg-light z-40 flex flex-col transition-all duration-500 lg:hidden ${
          mobileOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
      >
        <div className="flex flex-col gap-0 p-6">
          <NavLink
            to="/"
            className="text-subheading text-dark py-4 border-b border-border"
          >
            Home
          </NavLink>
          <NavLink
            to="/projects"
            className="text-subheading text-dark py-4 border-b border-border"
          >
            Projects
          </NavLink>
          <a
            href="/#services"
            className="text-subheading text-dark py-4 border-b border-border"
            onClick={() => setMobileOpen(false)}
          >
            Services
          </a>
          <a
            href="/#about"
            className="text-subheading text-dark py-4 border-b border-border"
            onClick={() => setMobileOpen(false)}
          >
            About
          </a>
          <NavLink
            to="/contact"
            className="text-subheading text-dark py-4 border-b border-border"
          >
            Contact
          </NavLink>
        </div>
        <div className="p-6 mt-auto">
          <Link
            to="/contact"
            className="btn btn-primary w-full text-center justify-center"
          >
            Start a Project →
          </Link>
        </div>
      </div>
    </header>
  )
}
