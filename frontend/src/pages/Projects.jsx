import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getProjects } from '../services/api'

const CATEGORIES = ['ALL', 'INDUSTRIAL', 'RESIDENTIAL', 'COMMERCIAL']

const PLACEHOLDER_IMGS = [
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&q=80',
  'https://images.unsplash.com/photo-1431576901776-e539bd916ba2?w=1200&q=80',
  'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=1200&q=80',
  'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&q=80',
]

export default function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchParams, setSearchParams] = useSearchParams()
  const activeCategory = searchParams.get('category') || 'ALL'

  useEffect(() => {
    setLoading(true)
    const category = activeCategory === 'ALL' ? null : activeCategory
    getProjects(category)
      .then(res => {
        setProjects(res.data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [activeCategory])

  const handleCategoryChange = (cat) => {
    if (cat === 'ALL') {
      setSearchParams({})
    } else {
      setSearchParams({ category: cat })
    }
  }

  return (
    <>
      {/* Header */}
      <section className="pt-32 pb-16 bg-background">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
            <div>
              <p className="text-label text-muted mb-4">Projects</p>
              <h1 className="text-heading text-dark">Our Work</h1>
            </div>
          </div>

          {/* Category Filters */}
          <div className="flex flex-wrap gap-3 mt-10">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => handleCategoryChange(cat)}
                className={`text-label px-5 py-2.5 border transition-all duration-300 ${
                  activeCategory === cat
                    ? 'bg-dark text-light border-dark'
                    : 'bg-transparent text-dark border-border hover:border-dark'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <section className="pb-20 bg-background">
        <div className="container">
          {loading ? (
            <div className="flex justify-center py-20">
              <div className="w-8 h-8 border-2 border-muted/30 border-t-earth rounded-full animate-spin" />
            </div>
          ) : projects.length > 0 ? (
            <div className="space-y-20">
              {projects.map((project, i) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className={`group grid grid-cols-1 lg:grid-cols-12 gap-8 items-start`}
                >
                  <div className={`${i % 2 === 0 ? 'lg:col-span-7' : 'lg:col-span-7 lg:col-start-6'} img-reveal`}>
                    <div className="aspect-[16/10] overflow-hidden bg-muted/10">
                      <img
                        src={project.images?.[0]?.imageUrl || PLACEHOLDER_IMGS[i % 4]}
                        alt={project.title}
                        className="img-cover group-hover:scale-[1.03] transition-transform duration-700"
                        loading="lazy"
                      />
                    </div>
                  </div>
                  <div className={`${i % 2 === 0 ? 'lg:col-span-5' : 'lg:col-span-5 lg:col-start-1 lg:row-start-1'} flex flex-col justify-center`}>
                    <span className="text-label text-muted mb-3">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h2 className="text-subheading text-dark mb-2 group-hover:text-earth transition-colors duration-300">
                      {project.title}
                    </h2>
                    <div className="flex flex-wrap gap-3 text-small text-muted mb-3">
                      <span className="px-2 py-0.5 border border-border text-xs">
                        {project.category}
                      </span>
                      {project.siteAddress && <span>{project.siteAddress}</span>}
                    </div>
                    {project.area && (
                      <p className="text-small text-muted mb-4">
                        {project.area} {project.areaUnit}
                      </p>
                    )}
                    <span className="btn-text text-label text-dark">
                      View Project →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-muted text-body-lg">No projects available yet.</p>
              <p className="text-muted text-small mt-2">Projects added through the admin panel will appear here.</p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
