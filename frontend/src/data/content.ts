/**
 * Site copy — taken word for word from the client's original site.
 * Do not reword; add new copy only with the client's approval.
 */

import { SHOW_PMC } from "../config";

export interface Service {
  id: string;
  name: string;
  desc: string;
  /** "<slug>/<name>" photo ids for the background photo wall */
  photos: readonly string[];
}

/**
 * The services, in the order they happen on a site — the 3D model builds
 * one stage per service in this order. PMC, the last, is shown only when
 * SHOW_PMC is on (config.ts).
 */
const ALL_SERVICES: readonly Service[] = [
  {
    id: "dismantling",
    name: "Dismantling",
    desc: "Systematic dismantling of existing structures and built elements.",
    photos: [
      "punjabi-bagh-east/01", "goa-pilern/03", "sirca-paint-nathupur-1/15", "preet-vihar/22",
      "goa-pilern/04", "sirca-paint-nathupur-1/16", "vasant-vihar/05", "sirca-paint-badli/02",
      "preet-vihar/10", "goa-pilern/03", "punjabi-bagh-east/01", "sirca-paint-nathupur-1/15",
    ],
  },
  {
    id: "earthwork",
    name: "Earthwork",
    desc: "Site preparation, soil movement, filling, levelling and related earthwork.",
    photos: [
      "sirca-paint-nathupur-2/02", "sirca-paint-nathupur-2/06", "sirca-paint-nathupur-1/13", "vasant-vihar/08",
      "sirca-paint-nathupur-2/07", "goa-pilern/07", "sirca-paint-nathupur-2/03", "sirca-paint-nathupur-1/08",
      "preet-vihar/11", "sirca-paint-nathupur-2/16", "sirca-paint-nathupur-1/04", "sirca-paint-nathupur-2/17",
    ],
  },
  {
    id: "excavation",
    name: "Excavation",
    desc: "Excavation for foundations, basements and other construction requirements.",
    photos: [
      "vasant-vihar/13", "vasant-vihar/16", "sirca-paint-badli/front", "vasant-vihar/17",
      "sirca-paint-nathupur-2/13", "vasant-vihar/15", "sirca-paint-nathupur-1/06", "preet-vihar/39",
      "sirca-paint-badli/04", "vasant-vihar/24", "sirca-paint-nathupur-2/14", "preet-vihar/36",
    ],
  },
  {
    id: "piling",
    name: "Piling",
    desc: "Piling and foundation-related works for projects requiring deep foundation solutions.",
    photos: [
      "sirca-paint-nathupur-1/07", "sirca-paint-nathupur-1/09", "preet-vihar/28", "sirca-paint-badli/05",
      "preet-vihar/29", "services/piling-2", "vasant-vihar/02", "sirca-paint-nathupur-1/front",
      "preet-vihar/03", "sirca-paint-badli/06", "vasant-vihar/03", "vasant-vihar/27",
    ],
  },
  {
    id: "civil-structure",
    name: "Civil Structure",
    desc: "Complete civil structure work from scratch, including foundation and structural construction.",
    photos: [
      "jim-corbett/06", "preet-vihar/front", "vasant-vihar/07", "jim-corbett/09",
      "preet-vihar/25", "sirca-paint-badli/08", "jim-corbett/17", "vijay-vihar/front",
      "preet-vihar/35", "jim-corbett/03", "vasant-vihar/18", "punjabi-bagh-west/01",
    ],
  },
  {
    // Not on the client's original site: the wording was written to match the
    // other services, at the owner's request.
    id: "ms-work",
    name: "MS Work",
    desc: "Mild steel fabrication and installation, including structural steel, staircases, railings, gates and related steel works.",
    photos: [
      "sirca-paint-nathupur-2/08", "sirca-paint-nathupur-1/10", "sirca-paint-nathupur-2/20", "sirca-paint-nathupur-1/14",
      "sirca-paint-nathupur-2/09", "sirca-paint-nathupur-1/11", "sirca-paint-nathupur-2/11", "sirca-paint-nathupur-1/12",
      "sirca-paint-nathupur-2/10", "sirca-paint-nathupur-2/21", "sirca-paint-nathupur-2/19", "sirca-paint-nathupur-1/13",
    ],
  },
  {
    id: "renovation",
    name: "Renovation",
    desc: "Renovation and refurbishment of existing spaces and structures.",
    photos: [
      "vasant-vihar/20", "sirca-paint-nathupur-2/22", "vasant-vihar/22", "sirca-paint-nathupur-2/front",
      "vasant-vihar/26", "sirca-paint-nathupur-2/21", "vasant-vihar/21", "sirca-paint-nathupur-2/12",
      "vasant-vihar/23", "sirca-paint-nathupur-1/02", "vasant-vihar/11", "sirca-paint-nathupur-2/04",
    ],
  },
  {
    id: "interior-work",
    name: "Interior Work",
    desc: "Interior execution and finishing work.",
    photos: [
      "sirca-paint-nathupur-1/17", "vasant-vihar/25", "sirca-paint-nathupur-2/18", "sirca-paint-nathupur-1/12",
      "sirca-paint-nathupur-2/19", "vasant-vihar/21", "sirca-paint-nathupur-1/14", "sirca-paint-nathupur-2/10",
      "vasant-vihar/20", "sirca-paint-nathupur-2/09", "sirca-paint-nathupur-2/11", "sirca-paint-nathupur-1/10",
    ],
  },
  {
    id: "pmc",
    name: "PMC",
    desc: "Project Management Consultancy including planning, coordination, execution monitoring and project management.",
    photos: [
      "preet-vihar/12", "sirca-paint-nathupur-1/08", "goa-pilern/06", "preet-vihar/16",
      "sirca-paint-badli/03", "goa-pilern/02", "preet-vihar/15", "goa-pilern/01",
      "jim-corbett/13", "preet-vihar/18", "goa-pilern/05", "preet-vihar/17",
    ],
  },
];

export const SERVICES: readonly Service[] = SHOW_PMC ? ALL_SERVICES : ALL_SERVICES.filter((s) => s.id !== "pmc");

export const HERO = {
  title: ["We Build", "What You", "Design."],
  sub: "Construction and execution for industrial, residential and commercial projects.",
  photos: [
    "jim-corbett/front", "sirca-paint-nathupur-2/front", "vasant-vihar/12", "preet-vihar/front",
    "vijay-vihar/front", "sirca-paint-nathupur-2/08", "jim-corbett/06", "preet-vihar/36",
    "vasant-vihar/17", "sirca-paint-nathupur-1/front", "jim-corbett/22", "sirca-paint-nathupur-2/22",
  ],
} as const;

export const ABOUT = {
  title: "We turn architectural ideas into built spaces.",
  text: "SS Contractors provides construction and execution services across industrial, residential and commercial projects, from structural work through finishing.",
} as const;

/** The portfolio PDF, built from this data by scripts/portfolio.mjs and served from the site root */
export const PORTFOLIO_FILE = "SS-Contractors-Portfolio.pdf";

/** Experience and reach, supplied by the owner (2026-12-11) */
export const REACH = {
  years: "25+",
  yearsLabel: "Years of Experience",
  placesLabel: "Cities & States Served",
  places: ["Delhi NCR", "Goa", "Uttarakhand", "Haryana"],
} as const;

export const ARCHITECTS = {
  title: ["Your Design.", "Our Execution."],
  text: "We work with architects and design teams to translate drawings, specifications and design intent into accurately executed spaces.",
} as const;

export const APPROACH_STEPS = [
  { num: "01", title: "Understand", desc: "Understand the project, design and requirements." },
  { num: "02", title: "Plan", desc: "Plan resources, materials, execution and timelines." },
  { num: "03", title: "Build", desc: "Execute with continuous site coordination." },
  { num: "04", title: "Refine", desc: "Quality checks, detailing and finishing." },
  { num: "05", title: "Deliver", desc: "Final inspection and handover." },
] as const;

export const ARCHITECT_POINTS = [
  "Drawing coordination",
  "Site execution",
  "Material accuracy",
  "Quality control",
  "Site coordination",
  "Progress updates",
] as const;

export const PROJECT_TYPES = ["Industrial", "Residential", "Commercial"] as const;

/** Project whose cover photo shows each project type */
export const TYPE_PROJECTS: Record<(typeof PROJECT_TYPES)[number], string> = {
  Industrial: "sirca-paint-nathupur-2",
  Residential: "vasant-vihar",
  Commercial: "jim-corbett",
};

export const FOUNDER_PROFILE = {
  name: "Yogender Shrivastav",
  role: "Founder & Managing Director",
  image: "/images/founder.webp",
  quote:
    "Carrying forward a years-long legacy of turning complex visions into lasting structures—driven by relentless innovation and steady execution even in the most challenging situations.",
} as const;

export const CONTACT = {
  title: "Start a Project.",
  text: "Have a project in mind? Tell us a little about it.",
  sent: "Enquiry Sent",
  sentText: "Thank you for your enquiry. We will get back to you shortly.",
  again: "Send Another Enquiry",
  email: "sscontractors.business@gmail.com",
} as const;

export const FOOTER_TEXT = "Construction and execution for industrial, residential and commercial projects.";

/** Main navigation — same items as the original site */
export const NAV_ITEMS = [
  { label: "Services", id: "services" },
  { label: "Projects", id: "projects" },
  { label: "About", id: "about" },
  { label: "Contact", id: "contact" },
] as const;
