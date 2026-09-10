import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProject, getProjects } from '../services/api'

export default function ProjectDetail() {
  const { id } = useParams()
  const [project, setProject] = useState(null)
  const [nextProject, setNextProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    setLoading(true)
    setActiveImage(0)

    Promise.all([
      getProject(id),
      getProjects()
    ]).then(([projectRes, projectsRes]) => {
      setProject(projectRes.data)
      // Find next project
      const allProjects = projectsRes.data
      const currentIdx = allProjects.findIndex(p => p.id === parseInt(id))
      if (currentIdx !== -1 && currentIdx < allProjects.length - 1) {
        setNextProject(allProjects[currentIdx + 1])
      } else if (allProjects.length > 1) {
        setNextProject(allProjects[0])
      }
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-muted/30 border-t-earth rounded-full animate-spin" />
      </div>
    )
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h2 className="text-subheading text-dark mb-4">Project not found</h2>
          <Link to="/projects" className="btn btn-outline">← Back to Projects</Link>
        </div>
      </div>
    )
  }

  const images = project.images || []
  const heroImage = images[activeImage]?.imageUrl || images[0]?.imageUrl || 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1920&q=80'

  return (
    <>
      {/* Hero Image */}
      <section className="pt-20">
        <div className="w-full aspect-[21/9] md:aspect-[21/8] overflow-hidden bg-muted/10">
          <img
            src={heroImage}
            alt={project.title}
            className="img-cover"
            loading="eager"
          />
        </div>
      </section>

      {/* Project Info */}
      <section className="section-padding bg-background">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
            {/* Main content */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 mb-6">
                <span className="text-label px-3 py-1 border border-border text-muted">
                  {project.category}
                </span>
              </div>
              <h1 className="text-heading text-dark mb-8">{project.title}</h1>
              {project.description && (
                <p className="text-body-lg text-muted leading-relaxed">
                  {project.description}
                </p>
              )}
            </div>

            {/* Metadata sidebar */}
            <div className="lg:col-span-5">
              <div className="space-y-6 lg:pt-4">
                {project.clientName && (
                  <div className="border-b border-border pb-4">
                    <p className="text-label text-muted mb-1">Client</p>
                    <p className="text-body text-dark">{project.clientName}</p>
                  </div>
                )}
                {project.siteAddress && (
                  <div className="border-b border-border pb-4">
                    <p className="text-label text-muted mb-1">Site</p>
                    <p className="text-body text-dark">{project.siteAddress}</p>
                  </div>
                )}
                {project.area && (
                  <div className="border-b border-border pb-4">
                    <p className="text-label text-muted mb-1">Area</p>
                    <p className="text-body text-dark">{project.area} {project.areaUnit}</p>
                  </div>
                )}
                {project.costing && (
                  <div className="border-b border-border pb-4">
                    <p className="text-label text-muted mb-1">Costing</p>
                    <p className="text-body text-dark">{project.costing}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Image Gallery */}
      {images.length > 1 && (
        <section className="pb-20 bg-background">
          <div className="container">
            <div className="space-y-4">
              {images.map((img, i) => (
                <div
                  key={img.id}
                  className="w-full aspect-[16/9] overflow-hidden bg-muted/10 cursor-pointer img-reveal"
                  onClick={() => setActiveImage(i)}
                >
                  <img
                    src={img.imageUrl}
                    alt={`${project.title} — Image ${i + 1}`}
                    className="img-cover"
                    loading="lazy"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Next Project */}
      {nextProject && (
        <section className="bg-dark">
          <Link
            to={`/projects/${nextProject.id}`}
            className="group block section-padding"
          >
            <div className="container text-center">
              <p className="text-label text-light/40 mb-4">Next Project</p>
              <h2 className="text-heading text-light group-hover:text-earth-light transition-colors duration-300">
                {nextProject.title}
              </h2>
              <span className="inline-block mt-6 text-label text-light/50 group-hover:text-light transition-colors">
                View Project →
              </span>
            </div>
          </Link>
        </section>
      )}
    </>
  )
}
