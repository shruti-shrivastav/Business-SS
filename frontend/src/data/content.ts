export interface Service {
  num: string;
  name: string;
  desc: string;
  image: string;
}

/** The eight services — order matters; index = flashcard position. */
export const SERVICES: readonly Service[] = [
  {
    num: "01",
    name: "Civil Structure",
    desc: "Complete civil structure work from scratch, including foundation and structural construction.",
    image: "/images/svc-01-civil.jpg",
  },
  {
    num: "02",
    name: "Piling",
    desc: "Piling and foundation-related works for projects requiring deep foundation solutions.",
    image: "/images/svc-02-piling.jpg",
  },
  {
    num: "03",
    name: "PMC",
    desc: "Project Management Consultancy including planning, coordination, execution monitoring and project management.",
    image: "/images/svc-03-pmc.jpg",
  },
  {
    num: "04",
    name: "Renovation",
    desc: "Renovation and refurbishment of existing spaces and structures.",
    image: "/images/svc-04-renovation.jpg",
  },
  {
    num: "05",
    name: "Dismantling",
    desc: "Systematic dismantling of existing structures and built elements.",
    image: "/images/svc-05-dismantling.jpg",
  },
  {
    num: "06",
    name: "Excavation",
    desc: "Excavation for foundations, basements and other construction requirements.",
    image: "/images/svc-06-excavation.jpg",
  },
  {
    num: "07",
    name: "Earthwork",
    desc: "Site preparation, soil movement, filling, levelling and related earthwork.",
    image: "/images/svc-07-earthwork.jpg",
  },
  {
    num: "08",
    name: "Interior Work",
    desc: "Interior execution and finishing work.",
    image: "/images/svc-08-interior.jpg",
  },
] as const;

export const APPROACH_STEPS = [
  {
    num: "01",
    title: "Understand",
    desc: "Understand the project, design and requirements.",
  },
  {
    num: "02",
    title: "Plan",
    desc: "Plan resources, materials, execution and timelines.",
  },
  {
    num: "03",
    title: "Build",
    desc: "Execute with continuous site coordination.",
  },
  {
    num: "04",
    title: "Refine",
    desc: "Quality checks, detailing and finishing.",
  },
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

export const PROJECT_TYPES = [
  "Industrial",
  "Residential",
  "Commercial",
] as const;

export const HOME_IMAGES = {
  hero: "/images/hero.jpg",
  arch: "/images/arch.jpg",
  founder: "/images/founder.jpeg",
} as const;

export const FOUNDER_PROFILE = {
  name: "Yogender Shrivastav",
  role: "Founder & Managing Director",
  image: HOME_IMAGES.founder,
  quote:
    "Carrying forward a years-long legacy of turning complex visions into lasting structures—driven by relentless innovation and steady execution even in the most challenging situations.",
} as const;
