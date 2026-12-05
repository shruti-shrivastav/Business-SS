import { useState } from "react";
import { submitContact } from "../services/enquiries";
import type { EnquiryRequest } from "../types/enquiry";
import { CONTACT_PROJECT_TYPES } from "../types/enquiry";
import SectionLabel from "./SectionLabel";

type SubmitStatus = "idle" | "loading" | "success" | "error";

const EMPTY_FORM: EnquiryRequest = {
  name: "",
  company: "",
  email: "",
  phone: "",
  projectType: "",
  location: "",
  area: "",
  message: "",
};

const FIELD_ROWS: ReadonlyArray<
  ReadonlyArray<{
    key: keyof EnquiryRequest;
    label: string;
    type: string;
    placeholder: string;
    required?: boolean;
  }>
> = [
  [
    {
      key: "name",
      label: "Name",
      type: "text",
      placeholder: "Your name",
      required: true,
    },
    {
      key: "company",
      label: "Company / Firm",
      type: "text",
      placeholder: "Company name",
    },
  ],
  [
    {
      key: "email",
      label: "Email",
      type: "email",
      placeholder: "your@email.com",
      required: true,
    },
    {
      key: "phone",
      label: "Phone",
      type: "tel",
      placeholder: "+91 XXXXX XXXXX",
    },
  ],
];

/**
 * Contact form — Home's final snap section (id="contact").
 * Submits to Formz via VITE_FORMZ_ENDPOINT.
 */
export default function ContactSection() {
  const [form, setForm] = useState<EnquiryRequest>(EMPTY_FORM);
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange =
    (key: keyof EnquiryRequest) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }));
    };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");
    try {
      await submitContact(form);
      setStatus("success");
      setForm(EMPTY_FORM);
    } catch (err) {
      setStatus("error");
      setErrorMsg(
        err instanceof Error ? err.message : "Submission failed. Please try again.",
      );
    }
  };

  const inputCls = (key: keyof EnquiryRequest): string => {
    if (key === "projectType") {
      return form.projectType === ""
        ? "form-select placeholder"
        : "form-select";
    }
    return "form-input";
  };

  return (
    <section
      id="contact"
      data-snap
      className="bg-background relative min-h-dvh flex flex-col pt-18 pb-6 lg:pb-2"
    >
      <div className="container pt-3 sm:pt-5 pb-1">
        <SectionLabel number="07" label="Contact" />
      </div>

      <div className="flex-1 flex flex-col">
        <div className="container w-full my-auto pt-1 pb-4 lg:py-0">
          <div className="mb-6 lg:mb-2">
            <h2 className="text-heading text-dark mb-2 lg:mb-0 leading-none">
              Start a Project.
            </h2>
            <p className="text-body text-muted">
              Have a project in mind? Tell us a little about it.
            </p>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-16">
            {/* Form */}
            <div className="lg:col-span-7">
              {status === "success" ? (
                <div className="py-12 text-center">
                  <div className="border-earth mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border-2">
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#9C4827"
                      strokeWidth="2"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3 className="text-subheading text-dark mb-4">
                    Enquiry Sent
                  </h3>
                  <p className="text-body text-muted mb-8">
                    Thank you for your enquiry. We will get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatus("idle")}
                    className="btn btn-outline"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-0">
                  {/* Honeypot — spam protection */}
                  <input
                    type="text"
                    name="_gotcha"
                    tabIndex={-1}
                    aria-hidden="true"
                    style={{ display: "none" }}
                  />

                  {status === "error" && (
                    <div className="border-earth/30 bg-earth/5 text-earth text-small mb-8 border p-4">
                      {errorMsg}
                    </div>
                  )}

                  {FIELD_ROWS.map((row, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-2 gap-x-4 md:gap-x-8"
                    >
                      {row.map((f) => (
                        <div key={f.key} className="form-field">
                          <label
                            htmlFor={`contact-${f.key}`}
                            className="form-label"
                          >
                            {f.label}
                            {f.required ? " *" : ""}
                          </label>
                          <input
                            type={f.type}
                            id={`contact-${f.key}`}
                            name={f.key}
                            value={form[f.key]}
                            onChange={handleChange(f.key)}
                            required={f.required}
                            className="form-input"
                            placeholder={f.placeholder}
                          />
                        </div>
                      ))}
                    </div>
                  ))}

                  <div className="grid grid-cols-2 gap-x-4 md:gap-x-8">
                    <div className="form-field">
                      <label
                        htmlFor="contact-projectType"
                        className="form-label"
                      >
                        Project Type
                      </label>
                      <select
                        id="contact-projectType"
                        name="projectType"
                        value={form.projectType}
                        onChange={handleChange("projectType")}
                        className={inputCls("projectType")}
                      >
                        <option value="">Select type</option>
                        {CONTACT_PROJECT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label htmlFor="contact-area" className="form-label">
                        Approximate Area
                      </label>
                      <input
                        type="text"
                        id="contact-area"
                        name="area"
                        value={form.area}
                        onChange={handleChange("area")}
                        className="form-input"
                        placeholder="e.g. 5,000 sq ft"
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label htmlFor="contact-location" className="form-label">
                      Site Location
                    </label>
                    <input
                      type="text"
                      id="contact-location"
                      name="location"
                      value={form.location}
                      onChange={handleChange("location")}
                      className="form-input"
                      placeholder="City, State"
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="contact-message" className="form-label">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      value={form.message}
                      onChange={handleChange("message")}
                      className="form-input"
                      placeholder="Tell us about your project..."
                      rows={2}
                    />
                  </div>

                  <div className="pt-2 lg:pt-4">
                    <button
                      type="submit"
                      disabled={status === "loading"}
                      className="btn btn-primary"
                    >
                      {status === "loading" ? (
                        <span className="flex items-center gap-3">
                          <span className="border-light/30 border-t-light h-4 w-4 animate-spin rounded-full border-2" />
                          Sending...
                        </span>
                      ) : (
                        "Send Enquiry →"
                      )}
                    </button>

                    {/* Mobile-only Email info below submit */}
                    <div className="mt-4 pt-4 border-t border-border lg:hidden">
                      <p className="text-label text-muted mb-1">Email</p>
                      <a
                        href="mailto:info@sscontractors.com"
                        className="text-body text-dark hover:text-earth transition-colors"
                      >
                        info@sscontractors.com
                      </a>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Sidebar */}
            <div className="hidden lg:col-span-4 lg:col-start-9 lg:block">
              <div className="space-y-8">
                <div>
                  <p className="text-label text-muted mb-2">Email</p>
                  <p className="text-body text-dark">info@sscontractors.com</p>
                </div>
                <div>
                  <p className="text-label text-muted mb-2">Project Types</p>
                  <p className="text-body text-dark">
                    Industrial · Residential · Commercial
                  </p>
                </div>
                <div>
                  <p className="text-label text-muted mb-2">Services</p>
                  <div className="text-small text-muted space-y-1">
                    <p>Civil Structure · Piling · PMC</p>
                    <p>Renovation · Dismantling</p>
                    <p>Excavation · Earthwork · Interior Work</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
