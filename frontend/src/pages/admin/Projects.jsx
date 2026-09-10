import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getProjects, deleteProject } from '../../services/api'

export default function AdminProjects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchProjects = () => {
    setLoading(true)
    getProjects()
      .then(res => {
        setProjects(res.data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchProjects()
  }, [])

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete project "${title}"? This action cannot be undone.`)) return

    try {
      await deleteProject(id)
      fetchProjects()
    } catch (err) {
      alert('Failed to delete project')
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold text-dark">Projects</h1>
        <Link
          to="/admin/projects/new"
          className="px-4 py-2 bg-dark text-white text-sm rounded hover:bg-dark-light transition-colors"
        >
          + Add Project
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-muted/30 border-t-dark rounded-full animate-spin" />
        </div>
      ) : projects.length === 0 ? (
        <div className="text-center py-16 bg-white border border-[#e5e5e5] rounded-lg">
          <p className="text-muted mb-4">No projects yet</p>
          <Link
            to="/admin/projects/new"
            className="text-sm text-dark underline"
          >
            Add your first project
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-[#e5e5e5] rounded-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#e5e5e5] bg-[#fafafa]">
                <th className="text-left text-xs font-medium text-muted py-3 px-4">Title</th>
                <th className="text-left text-xs font-medium text-muted py-3 px-4 hidden md:table-cell">Category</th>
                <th className="text-left text-xs font-medium text-muted py-3 px-4 hidden lg:table-cell">Client</th>
                <th className="text-left text-xs font-medium text-muted py-3 px-4 hidden lg:table-cell">Images</th>
                <th className="text-right text-xs font-medium text-muted py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id} className="border-b border-[#f0f0f0] hover:bg-[#fafafa] transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      {project.images?.[0]?.imageUrl ? (
                        <img
                          src={project.images[0].imageUrl}
                          alt=""
                          className="w-10 h-10 object-cover rounded"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-[#f0f0f0] rounded" />
                      )}
                      <span className="text-sm font-medium text-dark">{project.title}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <span className="text-xs px-2 py-0.5 bg-[#f3f3f3] rounded text-muted">
                      {project.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted hidden lg:table-cell">
                    {project.clientName || '—'}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted hidden lg:table-cell">
                    {project.images?.length || 0}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        to={`/admin/projects/${project.id}/edit`}
                        className="text-xs px-3 py-1.5 border border-[#e5e5e5] rounded text-muted hover:text-dark hover:border-dark transition-colors"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(project.id, project.title)}
                        className="text-xs px-3 py-1.5 border border-[#e5e5e5] rounded text-muted hover:text-red-600 hover:border-red-300 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
