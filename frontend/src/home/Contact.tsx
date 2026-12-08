import { useEffect, useRef, useState } from "react";
import { CONTACT, PROJECT_TYPES } from "../data/content";
import { Icon } from "../components/Icon";
import Label from "../components/Label";
import { hostVisible, loadStage, relayout, type HostEntry } from "../lib/stageHost";
import type { ChapterState } from "../three/stage";
import { useIsMobile } from "../lib/hooks";
import { createTurnstile, type TurnstileHandle } from "../lib/turnstile";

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

// FormZero backend (see .env.example). Placeholders from .env.example count as unset.
const env = (name: string) => {
  const v = (import.meta.env[name] as string | undefined)?.trim();
  return v && !v.includes("YOUR_") ? v : undefined;
};
const FORMZERO_URL = env("VITE_FORMZERO_URL")?.replace(/\/+$/, "");
const FORMZERO_KEY = env("VITE_FORMZERO_KEY");
const FORMZERO_FORM = env("VITE_FORMZERO_FORM") ?? "contact";
const ENDPOINT = FORMZERO_URL && FORMZERO_KEY ? `${FORMZERO_URL}/api/forms/${encodeURIComponent(FORMZERO_FORM)}/submissions` : undefined;
// Hidden bot check; FormZero must have the matching TURNSTILE_SECRET_KEY
const TURNSTILE_SITE_KEY = ENDPOINT ? env("VITE_TURNSTILE_SITE_KEY") : undefined;

// Field names as they appear in the FormZero dashboard and notification email
// ("project_type" reads as "Project Type")
const toPayload = (f: FormState) => ({
  name: f.name,
  company: f.company,
  email: f.email,
  phone: f.phone,
  project_type: f.projectType,
  location: f.location,
  area: f.area,
  message: f.message,
});

const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let contactState: ChapterState | null = null;

export default function Contact() {
  const stageRef = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();
  const [form, setForm] = useState<FormState>(EMPTY);
  // "done" is the short beat where the button shows a check before the thank-you panel
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "sent" | "mailto" | "error">("idle");
  const [shake, setShake] = useState(0);
  const [err, setErr] = useState("");
  const [has3d, setHas3d] = useState(false);
  const tsBoxRef = useRef<HTMLDivElement>(null);
  const turnstileRef = useRef<TurnstileHandle | null>(null);

  // Start the bot check as the contact section comes near, so a token is
  // usually ready by the time someone presses Send
  useEffect(() => {
    const el = tsBoxRef.current;
    const section = el?.closest("section");
    if (!TURNSTILE_SITE_KEY || !el || !section) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting || turnstileRef.current) return;
        io.disconnect();
        turnstileRef.current = createTurnstile(el, TURNSTILE_SITE_KEY, "contact");
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(section);
    return () => {
      io.disconnect();
      turnstileRef.current?.destroy();
      turnstileRef.current = null;
    };
  }, []);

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
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    try {
      let turnstileToken: string | null = null;
      if (TURNSTILE_SITE_KEY) {
        if (!turnstileRef.current && tsBoxRef.current) {
          turnstileRef.current = createTurnstile(tsBoxRef.current, TURNSTILE_SITE_KEY, "contact");
        }
        turnstileToken = (await turnstileRef.current?.token()) ?? null;
        if (!turnstileToken) throw new Error();
      }
      const r = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-API-Key": FORMZERO_KEY! },
        body: JSON.stringify({ ...toPayload(form), ...(turnstileToken ? { "cf-turnstile-response": turnstileToken } : {}) }),
        signal: abort.signal,
      });
      if (!r.ok) throw new Error();
      setStatus("done");
      await new Promise((res) => setTimeout(res, reducedMotion() ? 150 : 900));
      setStatus("sent");
      setForm(EMPTY);
    } catch {
      setStatus("error");
      setErr("Submission failed. Please try again.");
      setShake((n) => n + 1);
    } finally {
      clearTimeout(timer);
      // Tokens are single-use: get a fresh one for the next send
      turnstileRef.current?.renew();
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
              <button
                key={shake}
                className={`btn btn-earth btn-submit is-${status}${shake ? " shook" : ""}`}
                type="submit"
                disabled={status === "sending" || status === "done"}
                aria-busy={status === "sending"}
              >
                <span className="bs-text">
                  <span aria-hidden={status === "sending" || status === "done"}>Send Enquiry</span>
                  <span aria-hidden={status !== "sending" && status !== "done"}>Sending...</span>
                </span>
                <Icon name="arrow" size={18} />
                <span className="bs-check" aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12.5l5 5L20 6.5" pathLength={1} />
                  </svg>
                </span>
                <span className="bs-bar" aria-hidden="true" />
              </button>
              <a href={`mailto:${CONTACT.email}`} className="mail">
                <Icon name="mail" size={18} />
                {CONTACT.email}
              </a>
            </div>
          </form>
        )}
        {/* Turnstile lives here; it stays empty unless Cloudflare needs a click */}
        <div className="ts-box" ref={tsBoxRef} />
      </div>
    </section>
  );
}
