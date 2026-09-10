import { useEffect, useState } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { checkAuth } from '../services/api'

export default function AdminLayout() {
  const [loading, setLoading] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const token = localStorage.getItem('ss_token')
    if (!token) {
      navigate('/admin/login')
      return
    }
    checkAuth()
      .then(() => {
        setAuthenticated(true)
        setLoading(false)
      })
      .catch(() => {
        localStorage.removeItem('ss_token')
        navigate('/admin/login')
      })
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem('ss_token')
    navigate('/admin/login')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <div className="w-8 h-8 border-2 border-muted/30 border-t-dark rounded-full animate-spin" />
      </div>
    )
  }

  if (!authenticated) return null

  const isActive = (path) => location.pathname === path

  return (
    <div className="min-h-screen bg-[#fafafa]">
      {/* Admin Header */}
      <header className="bg-white border-b border-[#e5e5e5] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/admin/projects" className="text-sm font-semibold tracking-wider text-dark">
              SS CONTRACTORS
            </Link>
            <span className="text-xs text-muted bg-[#f3f3f3] px-2 py-0.5 rounded">Admin</span>
          </div>
          <nav className="flex items-center gap-6">
            <Link
              to="/admin/projects"
              className={`text-sm ${isActive('/admin/projects') ? 'text-dark font-medium' : 'text-muted hover:text-dark'} transition-colors`}
            >
              Projects
            </Link>
            <Link
              to="/admin/enquiries"
              className={`text-sm ${isActive('/admin/enquiries') ? 'text-dark font-medium' : 'text-muted hover:text-dark'} transition-colors`}
            >
              Enquiries
            </Link>
            <div className="w-px h-4 bg-[#e5e5e5]" />
            <Link to="/" className="text-sm text-muted hover:text-dark transition-colors" target="_blank">
              View Site ↗
            </Link>
            <button onClick={handleLogout} className="text-sm text-muted hover:text-red-600 transition-colors">
              Logout
            </button>
          </nav>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </main>
    </div>
  )
}
