import { useState } from 'react'
import { submitContact } from '../services/api'

const PROJECT_TYPES = [
  'Industrial',
  'Residential',
  'Commercial',
  'Renovation',
  'Interior Work',
  'Other',
]

export default function Contact() {
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    projectType: '',
    location: '',
    area: '',
    message: '',
  })
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')

    try {
      await submitContact(form)
      setStatus('success')
      setForm({
        name: '', company: '', email: '', phone: '',
        projectType: '', location: '', area: '', message: '',
      })
    } catch (err) {
      setStatus('error')
      if (err.response?.data?.errors) {
        const errors = Object.values(err.response.data.errors)
        setErrorMsg(errors.join('. '))
      } else {
        setErrorMsg('Something went wrong. Please try again.')
      }
    }
  }

  return (
    <>
      <section className="pt-32 pb-8 bg-background">
        <div className="container">
          <h1 className="text-heading text-dark mb-4">
            Start a Project.
          </h1>
          <p className="text-body-lg text-muted max-w-xl">
            Have a project in mind? Tell us a little about it.
          </p>
        </div>
      </section>

      <section className="pb-20 bg-background">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            {/* Form */}
            <div className="lg:col-span-7">
              {status === 'success' ? (
                <div className="py-16 text-center">
                  <div className="w-16 h-16 mx-auto mb-6 border-2 border-earth rounded-full flex items-center justify-center">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9C4827" strokeWidth="2">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h2 className="text-subheading text-dark mb-4">
                    Enquiry Sent
                  </h2>
                  <p className="text-body text-muted mb-8">
                    Thank you for your enquiry. We will get back to you shortly.
                  </p>
                  <button
                    onClick={() => setStatus('idle')}
                    className="btn btn-outline"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-0">
                  {status === 'error' && (
                    <div className="mb-8 p-4 border border-earth/30 bg-earth/5 text-earth text-small">
                      {errorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <div className="form-field">
                      <label htmlFor="name" className="form-label">Name *</label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={form.name}
                        onChange={handleChange}
                        required
                        className="form-input"
                        placeholder="Your name"
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="company" className="form-label">Company / Firm</label>
                      <input
                        type="text"
                        id="company"
                        name="company"
                        value={form.company}
                        onChange={handleChange}
                        className="form-input"
                        placeholder="Company name"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <div className="form-field">
                      <label htmlFor="email" className="form-label">Email *</label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={form.email}
                        onChange={handleChange}
                        required
                        className="form-input"
                        placeholder="your@email.com"
                      />
                    </div>
                    <div className="form-field">
                      <label htmlFor="phone" className="form-label">Phone</label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        value={form.phone}
                        onChange={handleChange}
                        className="form-input"
                        placeholder="+91 XXXXX XXXXX"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                    <div className="form-field">
                      <label htmlFor="projectType" className="form-label">Project Type</label>
                      <select
                        id="projectType"
                        name="projectType"
                        value={form.projectType}
                        onChange={handleChange}
                        className="form-select"
                      >
                        <option value="">Select type</option>
                        {PROJECT_TYPES.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label htmlFor="area" className="form-label">Approximate Area</label>
                      <input
                        type="text"
                        id="area"
                        name="area"
                        value={form.area}
                        onChange={handleChange}
                        className="form-input"
                        placeholder="e.g. 5,000 sq ft"
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="location" className="form-label">Site Location</label>
                    <input
                      type="text"
                      id="location"
                      name="location"
                      value={form.location}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="City, State"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="message" className="form-label">Message</label>
                    <textarea
                      id="message"
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      className="form-input"
                      placeholder="Tell us about your project..."
                      rows={5}
                    />
                  </div>

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      className="btn btn-primary"
                    >
                      {status === 'loading' ? (
                        <span className="flex items-center gap-3">
                          <span className="w-4 h-4 border-2 border-light/30 border-t-light rounded-full animate-spin" />
                          Sending...
                        </span>
                      ) : (
                        'Send Enquiry →'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Contact info sidebar */}
            <div className="lg:col-span-5 lg:pt-8">
              <div className="space-y-8 lg:sticky lg:top-28">
                <div>
                  <p className="text-label text-muted mb-2">Email</p>
                  <p className="text-body text-dark">info@sscontractors.com</p>
                </div>
                <div>
                  <p className="text-label text-muted mb-2">Project Types</p>
                  <p className="text-body text-dark">Industrial · Residential · Commercial</p>
                </div>
                <div>
                  <p className="text-label text-muted mb-2">Services</p>
                  <div className="space-y-1 text-small text-muted">
                    <p>Civil Structure · Piling · PMC</p>
                    <p>Renovation · Dismantling</p>
                    <p>Excavation · Earthwork · Interior Work</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
