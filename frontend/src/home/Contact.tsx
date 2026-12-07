import { useEffect, useRef, useState } from "react";
import { CONTACT, PROJECT_TYPES } from "../data/content";
import { Icon } from "../components/Icon";
import Label from "../components/Label";
import { hostVisible, loadStage, relayout, type HostEntry } from "../lib/stageHost";
import type { ChapterState } from "../three/stage";
import { useIsMobile } from "../lib/hooks";

interface FormState {
  name: string;
  company: string;
  email: string;
  phone: string;
  projectType: string;
  location: string;
  area: string;
  message: string;
}
const EMPTY: FormState = { name: "", company: "", email: "", phone: "", projectType: "", location: "", area: "", message: "" };

const RAW_ENDPOINT = import.meta.env.VITE_FORMZ_ENDPOINT as string | undefined;
// ignore the placeholder from .env.example
const ENDPOINT = RAW_ENDPOINT && !RAW_ENDPOINT.includes("YOUR_FORM_ID") ? RAW_ENDPOINT : undefined;

let contactState: ChapterState | null = null;

export default function Contact() {
  const stageRef = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "mailto" | "error">("idle");
  const [err, setErr] = useState("");
  const [has3d, setHas3d] = useState(false);

  // the finished building, shown beside the form
  const mobileRef = useRef(mobile);
  const entryRef = useRef<HostEntry | null>(null);
  useEffect(() => {
    mobileRef.current = mobile;
    if (entryRef.current) void relayout(entryRef.current);
  }, [mobile]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const entry: HostEntry = {
      el,
      layout: () => ({ shiftX: 0, shiftY: 0, zoom: mobileRef.current ? 1.05 : 0.95 }),
      state: () => contactState!,
    };
    entryRef.current = entry;
    let io: IntersectionObserver | null = null;
    let alive = true;
    loadStage().then(async (s) => {
      if (!s || !alive) return;
      const m = await import("../three/stage");
      if (!alive) return;
      contactState = m.CONTACT_STATE;
      setHas3d(true);
      io = new IntersectionObserver(([e]) => hostVisible(entry, !!e?.isIntersecting));
      io.observe(el);
    });
    return () => {
      alive = false;
      io?.disconnect();
      hostVisible(entry, false);
    };
  }, []);

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (fd.get("_gotcha")) return;
    if (!ENDPOINT) {
      // no form backend configured: hand the enquiry to the visitor's mail app
      const body = Object.entries(form)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n");
      window.location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Project enquiry — " + (form.name || "website"))}&body=${encodeURIComponent(body)}`;
      setStatus("mailto");
      return;
    }
    setStatus("sending");
    setErr("");
    try {
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });
      if (!r.ok) throw new Error("Submission failed. Please try again.");
      setStatus("sent");
      setForm(EMPTY);
    } catch (x) {
      setStatus("error");
      setErr(x instanceof Error ? x.message : "Submission failed. Please try again.");
    }
  }

  return (
    <section className={`sec sec-contact snap-pt${has3d ? " has-3d" : ""}`} id="contact">
      <div className="contact-stage" ref={stageRef} aria-hidden="true" />
      <div className="contact-body">
        <Label num="07" text="Contact" />
        <h2 className="h2">
          Start a <span className="ac">Project.</span>
        </h2>
        <p className="lead">{CONTACT.text}</p>

        {status === "sent" || status === "mailto" ? (
          <div className="sent" role="status">
            <span className="sent-ic">
              <Icon name="check" size={26} />
            </span>
            <h3>{CONTACT.sent}</h3>
            <p>
              {status === "sent" ? CONTACT.sentText : `Your email app should open with your enquiry. If it doesn't, write to ${CONTACT.email}.`}
            </p>
            <button type="button" className="btn btn-line" onClick={() => setStatus("idle")}>
              {CONTACT.again}
            </button>
          </div>
        ) : (
          <form className="form" onSubmit={submit}>
            <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
            {status === "error" && (
              <p className="form-err" role="alert">
                {err}
              </p>
            )}
            <label>
              <span>Name *</span>
              <input required name="name" autoComplete="name" value={form.name} onChange={set("name")} placeholder="Your name" />
            </label>
            <label>
              <span>Company / Firm</span>
              <input name="company" autoComplete="organization" value={form.company} onChange={set("company")} placeholder="Company name" />
            </label>
            <label>
              <span>Email *</span>
              <input required type="email" name="email" autoComplete="email" value={form.email} onChange={set("email")} placeholder="your@email.com" />
            </label>
            <label>
              <span>Phone</span>
              <input type="tel" name="phone" autoComplete="tel" value={form.phone} onChange={set("phone")} placeholder="+91 XXXXX XXXXX" />
            </label>
            <label>
              <span>Project Type</span>
              <select name="projectType" value={form.projectType} onChange={set("projectType")} className={form.projectType ? "" : "empty"}>
                <option value="">Select type</option>
                {PROJECT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Approximate Area</span>
              <input name="area" value={form.area} onChange={set("area")} placeholder="e.g. 5,000 sq ft" />
            </label>
            <label className="w">
              <span>Site Location</span>
              <input name="location" value={form.location} onChange={set("location")} placeholder="City, State" />
            </label>
            <label className="w">
              <span>Message</span>
              <textarea name="message" rows={2} value={form.message} onChange={set("message")} placeholder="Tell us about your project..." />
            </label>
            <div className="w form-row">
              <button className="btn btn-earth" type="submit" disabled={status === "sending"}>
                {status === "sending" ? "Sending..." : "Send Enquiry"} <Icon name="arrow" size={18} />
              </button>
              <a href={`mailto:${CONTACT.email}`} className="mail">
                <Icon name="mail" size={18} />
                {CONTACT.email}
              </a>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
