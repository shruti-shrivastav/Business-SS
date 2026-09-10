import { useState, useEffect } from 'react'
import { getEnquiries, updateEnquiryStatus } from '../../services/api'

const STATUS_COLORS = {
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONTACTED: 'bg-amber-50 text-amber-700 border-amber-200',
  CLOSED: 'bg-green-50 text-green-700 border-green-200',
}

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedEnquiry, setSelectedEnquiry] = useState(null)

  const fetchEnquiries = () => {
    setLoading(true)
    getEnquiries()
      .then(res => {
        setEnquiries(res.data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchEnquiries()
  }, [])

  const handleStatusChange = async (id, status) => {
    try {
      await updateEnquiryStatus(id, status)
      fetchEnquiries()
    } catch {
      alert('Failed to update status')
    }
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-dark mb-8">Enquiries</h1>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-6 h-6 border-2 border-muted/30 border-t-dark rounded-full animate-spin" />
        </div>
      ) : enquiries.length === 0 ? (
        <div className="text-center py-16 bg-white border border-[#e5e5e5] rounded-lg">
          <p className="text-muted">No enquiries yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((enquiry) => (
            <div
              key={enquiry.id}
              className="bg-white border border-[#e5e5e5] rounded-lg overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-4 cursor-pointer hover:bg-[#fafafa] transition-colors"
                onClick={() => setSelectedEnquiry(selectedEnquiry === enquiry.id ? null : enquiry.id)}
              >
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <span className={`text-xs px-2 py-0.5 border rounded shrink-0 ${STATUS_COLORS[enquiry.status]}`}>
                    {enquiry.status}
                  </span>
                  <span className="text-sm font-medium text-dark truncate">{enquiry.name}</span>
                  <span className="text-xs text-muted truncate hidden md:block">{enquiry.email}</span>
                  {enquiry.projectType && (
                    <span className="text-xs text-muted hidden lg:block">{enquiry.projectType}</span>
                  )}
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-xs text-muted hidden md:block">{formatDate(enquiry.createdAt)}</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className={`text-muted transition-transform ${selectedEnquiry === enquiry.id ? 'rotate-180' : ''}`}
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>

              {selectedEnquiry === enquiry.id && (
                <div className="border-t border-[#f0f0f0] p-4 bg-[#fafafa]">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-muted mb-0.5">Name</p>
                      <p className="text-sm text-dark">{enquiry.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Company</p>
                      <p className="text-sm text-dark">{enquiry.company || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Email</p>
                      <p className="text-sm text-dark">
                        <a href={`mailto:${enquiry.email}`} className="underline">{enquiry.email}</a>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Phone</p>
                      <p className="text-sm text-dark">
                        {enquiry.phone ? (
                          <a href={`tel:${enquiry.phone}`} className="underline">{enquiry.phone}</a>
                        ) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Project Type</p>
                      <p className="text-sm text-dark">{enquiry.projectType || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Location</p>
                      <p className="text-sm text-dark">{enquiry.location || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Area</p>
                      <p className="text-sm text-dark">{enquiry.area || '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted mb-0.5">Date</p>
                      <p className="text-sm text-dark">{formatDate(enquiry.createdAt)}</p>
                    </div>
                  </div>

                  {enquiry.message && (
                    <div className="mb-4">
                      <p className="text-xs text-muted mb-0.5">Message</p>
                      <p className="text-sm text-dark whitespace-pre-wrap">{enquiry.message}</p>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2 border-t border-[#e5e5e5]">
                    <span className="text-xs text-muted mr-2">Update status:</span>
                    {['NEW', 'CONTACTED', 'CLOSED'].map((status) => (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(enquiry.id, status)}
                        className={`text-xs px-3 py-1.5 border rounded transition-colors ${
                          enquiry.status === status
                            ? STATUS_COLORS[status]
                            : 'border-[#e5e5e5] text-muted hover:border-dark hover:text-dark'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
