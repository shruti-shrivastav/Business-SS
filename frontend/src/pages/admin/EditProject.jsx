import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getProject, updateProject, uploadProjectImage, deleteProjectImage } from '../../services/api'

export default function AdminEditProject() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    clientName: '',
    category: 'INDUSTRIAL',
    siteAddress: '',
    description: '',
    area: '',
    areaUnit: 'sq ft',
    costing: '',
  })
  const [existingImages, setExistingImages] = useState([])
  const [newImages, setNewImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getProject(id)
      .then(res => {
        const p = res.data
        setForm({
          title: p.title || '',
          clientName: p.clientName || '',
          category: p.category || 'INDUSTRIAL',
          siteAddress: p.siteAddress || '',
          description: p.description || '',
          area: p.area || '',
          areaUnit: p.areaUnit || 'sq ft',
          costing: p.costing || '',
        })
        setExistingImages(p.images || [])
        setLoading(false)
      })
      .catch(() => {
        setError('Failed to load project')
        setLoading(false)
      })
  }, [id])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files)
    setNewImages(prev => [...prev, ...files])
  }

  const handleDeleteExistingImage = async (imageId) => {
    if (!window.confirm('Delete this image?')) return
    try {
      await deleteProjectImage(id, imageId)
      setExistingImages(prev => prev.filter(img => img.id !== imageId))
    } catch {
      alert('Failed to delete image')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    try {
      await updateProject(id, form)

      // Upload new images
      for (const file of newImages) {
        await uploadProjectImage(id, file)
      }

      navigate('/admin/projects')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update project')
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-6 h-6 border-2 border-muted/30 border-t-dark rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-semibold text-dark mb-8">Edit Project</h1>

      {error && (
        <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white border border-[#e5e5e5] rounded-lg p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Project Title *</label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              required
              className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Client Name</label>
              <input
                type="text"
                name="clientName"
                value={form.clientName}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Category *</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark bg-white"
              >
                <option value="INDUSTRIAL">Industrial</option>
                <option value="RESIDENTIAL">Residential</option>
                <option value="COMMERCIAL">Commercial</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Site Address</label>
            <input
              type="text"
              name="siteAddress"
              value={form.siteAddress}
              onChange={handleChange}
              className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-muted mb-1.5">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark resize-vertical"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Area</label>
              <input
                type="text"
                name="area"
                value={form.area}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Area Unit</label>
              <select
                name="areaUnit"
                value={form.areaUnit}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark bg-white"
              >
                <option value="sq ft">sq ft</option>
                <option value="sq m">sq m</option>
                <option value="acres">acres</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-muted mb-1.5">Costing</label>
              <input
                type="text"
                name="costing"
                value={form.costing}
                onChange={handleChange}
                className="w-full px-3 py-2.5 border border-[#e5e5e5] rounded text-sm focus:outline-none focus:border-dark"
              />
            </div>
          </div>
        </div>

        {/* Existing Images */}
        <div className="bg-white border border-[#e5e5e5] rounded-lg p-6">
          <h3 className="text-sm font-medium text-dark mb-4">Photos</h3>

          {existingImages.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-4">
              {existingImages.map((img) => (
                <div key={img.id} className="relative aspect-[4/3] bg-[#f3f3f3] rounded overflow-hidden group">
                  <img
                    src={img.imageUrl}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteExistingImage(img.id)}
                    className="absolute top-2 right-2 w-6 h-6 bg-red-600 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* New images */}
          {newImages.length > 0 && (
            <div className="grid grid-cols-3 gap-3 mb-4">
              {newImages.map((file, i) => (
                <div key={i} className="relative aspect-[4/3] bg-[#f3f3f3] rounded overflow-hidden group border-2 border-dashed border-green-300">
                  <img
                    src={URL.createObjectURL(file)}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 px-1.5 py-0.5 bg-green-600 text-white text-[10px] rounded">
                    New
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewImages(prev => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-2 right-2 w-6 h-6 bg-black/60 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <label className="flex items-center justify-center py-6 border-2 border-dashed border-[#e5e5e5] rounded-lg cursor-pointer hover:border-muted transition-colors">
            <div className="text-center">
              <p className="text-sm text-muted">Click to add more images</p>
            </div>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageSelect}
              className="hidden"
            />
          </label>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-dark text-white text-sm rounded hover:bg-dark-light transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Update Project'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/projects')}
            className="px-6 py-2.5 border border-[#e5e5e5] text-sm rounded text-muted hover:text-dark hover:border-dark transition-colors"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
