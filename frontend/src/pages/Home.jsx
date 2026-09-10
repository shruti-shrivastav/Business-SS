import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import SectionLabel from '../components/SectionLabel'
import { getProjects } from '../services/api'

gsap.registerPlugin(ScrollTrigger)

/* =========================================
   PLACEHOLDER IMAGE URLS
   Using Unsplash for architectural photos
   ========================================= */
const HERO_IMG = 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=1920&q=80'
const ARCH_IMG = 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=1200&q=80'
const SERVICES_IMGS = [
  'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&q=80',
  'https://images.unsplash.com/photo-1590644365607-1c5e64f4d172?w=800&q=80',
  'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800&q=80',
  'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=800&q=80',
  'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=800&q=80',
  'https://images.unsplash.com/photo-1572981779307-38b8cabb2407?w=800&q=80',
  'https://images.unsplash.com/photo-1416862291207-4ca732144d83?w=800&q=80',
  'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80',
]
const PLACEHOLDER_PROJECT_IMGS = [
  'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1200&q=80',
  'https://images.unsplash.com/photo-1431576901776-e539bd916ba2?w=1200&q=80',
  'https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=1200&q=80',
]

/* =========================================
   SERVICES DATA
   ========================================= */
const SERVICES = [
  { num: '01', name: 'Civil Structure', desc: 'Complete civil structure work from scratch, including foundation and structural construction.' },
  { num: '02', name: 'Piling', desc: 'Piling and foundation-related works for projects requiring deep foundation solutions.' },
  { num: '03', name: 'PMC', desc: 'Project Management Consultancy including planning, coordination, execution monitoring and project management.' },
  { num: '04', name: 'Renovation', desc: 'Renovation and refurbishment of existing spaces and structures.' },
  { num: '05', name: 'Dismantling', desc: 'Systematic dismantling of existing structures and built elements.' },
  { num: '06', name: 'Excavation', desc: 'Excavation for foundations, basements and other construction requirements.' },
  { num: '07', name: 'Earthwork', desc: 'Site preparation, soil movement, filling, levelling and related earthwork.' },
  { num: '08', name: 'Interior Work', desc: 'Interior execution and finishing work.' },
]

/* =========================================
   APPROACH STEPS
   ========================================= */
const APPROACH_STEPS = [
  { num: '01', title: 'Understand', desc: 'Understand the project, design and requirements.' },
  { num: '02', title: 'Plan', desc: 'Plan resources, materials, execution and timelines.' },
  { num: '03', title: 'Build', desc: 'Execute with continuous site coordination.' },
  { num: '04', title: 'Refine', desc: 'Quality checks, detailing and finishing.' },
  { num: '05', title: 'Deliver', desc: 'Final inspection and handover.' },
]

/* =========================================
   ARCHITECT HIGHLIGHTS
   ========================================= */
const ARCHITECT_POINTS = [
  'Drawing coordination',
  'Site execution',
  'Material accuracy',
  'Quality control',
  'Site coordination',
  'Progress updates',
]

export default function Home() {
  const [projects, setProjects] = useState([])
  const [activeService, setActiveService] = useState(0)
  const [activeStep, setActiveStep] = useState(0)
  const heroRef = useRef(null)
  const aboutRef = useRef(null)
  const servicesRef = useRef(null)
  const approachRef = useRef(null)

  useEffect(() => {
    getProjects()
      .then(res => setProjects(res.data.slice(0, 3)))
      .catch(() => {})
  }, [])

  /* GSAP Animations */
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const ctx = gsap.context(() => {
      // Hero animation
      gsap.fromTo('.hero-title span',
        { y: 80, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: 'power3.out', stagger: 0.1, delay: 0.3 }
      )
      gsap.fromTo('.hero-subtitle',
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: 'power3.out', delay: 0.8 }
      )
      gsap.fromTo('.hero-cta',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', delay: 1 }
      )
      gsap.fromTo('.hero-image',
        { scale: 1.15, opacity: 0 },
        { scale: 1, opacity: 1, duration: 1.8, ease: 'power2.out', delay: 0.1 }
      )

      // About section
      gsap.fromTo('.about-heading',
        { y: 60, opacity: 0 },
        {
          y: 0, opacity: 1, duration: 1, ease: 'power3.out',
          scrollTrigger: { trigger: '.about-heading', start: 'top 80%' }
        }
      )

      // Service items
      gsap.utils.toArray('.service-item').forEach((item, i) => {
        gsap.fromTo(item,
          { y: 30, opacity: 0 },
          {
            y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', delay: i * 0.05,
            scrollTrigger: { trigger: item, start: 'top 85%' }
          }
        )
      })

      // Approach scroll
      APPROACH_STEPS.forEach((_, i) => {
        ScrollTrigger.create({
          trigger: `.approach-step-${i}`,
          start: 'top 60%',
          onEnter: () => setActiveStep(i),
          onEnterBack: () => setActiveStep(i),
        })
      })
    })

    return () => ctx.revert()
  }, [])

  return (
    <>
      {/* ==========================================
          HERO SECTION
          ========================================== */}
      <section ref={heroRef} className="relative h-screen min-h-[700px] flex items-end overflow-hidden">
        <div className="absolute inset-0 hero-image">
          <img
            src={HERO_IMG}
            alt="Architectural construction site"
            className="img-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-dark/80 via-dark/30 to-dark/10" />
        </div>

        <div className="container relative z-10 pb-16 md:pb-24">
          <h1 className="hero-title text-display text-light max-w-5xl mb-6">
            <span className="inline-block overflow-hidden"><span className="inline-block">We Build</span></span>{' '}
            <span className="inline-block overflow-hidden"><span className="inline-block">What You</span></span>{' '}
            <span className="inline-block overflow-hidden"><span className="inline-block text-earth-light">Design.</span></span>
          </h1>
          <p className="hero-subtitle text-body-lg text-light/70 max-w-xl mb-10">
            Construction and execution for industrial, residential and commercial projects.
          </p>
          <div className="hero-cta flex flex-wrap gap-4">
            <Link to="/projects" className="btn-primary btn">
              View Projects →
            </Link>
            <Link to="/contact" className="btn px-5 py-2.5 border border-light/30 text-light hover:bg-light/10 transition-all">
              Start a Project →
            </Link>
          </div>
        </div>
      </section>

      {/* ==========================================
          ABOUT SECTION
          ========================================== */}
      <section id="about" ref={aboutRef} className="section-padding bg-background">
        <div className="container">
          <SectionLabel number="01" label="About" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
            <div className="lg:col-span-7">
              <h2 className="about-heading text-heading text-dark mb-8">
                We turn architectural ideas into built spaces.
              </h2>
              <p className="text-body-lg text-muted max-w-2xl">
                SS Contractors provides construction and execution services across industrial,
                residential and commercial projects, from structural work through finishing.
              </p>
            </div>
            <div className="lg:col-span-5 flex items-end">
              <div className="grid grid-cols-3 gap-8 w-full">
                {['Industrial', 'Residential', 'Commercial'].map((type) => (
                  <Link
                    key={type}
                    to={`/projects?category=${type.toUpperCase()}`}
                    className="group text-center"
                  >
                    <div className="text-label text-muted group-hover:text-earth transition-colors">
                      {type}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          FEATURED PROJECTS
          ========================================== */}
      <section className="section-padding bg-light">
        <div className="container">
          <SectionLabel number="02" label="Selected Projects" />
          <h2 className="text-heading text-dark mb-16">
            Our Work
          </h2>

          {projects.length > 0 ? (
            <div className="space-y-24">
              {projects.map((project, i) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className={`group grid grid-cols-1 lg:grid-cols-12 gap-8 items-start ${
                    i % 2 === 1 ? 'lg:direction-rtl' : ''
                  }`}
                >
                  <div className={`${i % 2 === 0 ? 'lg:col-span-7' : 'lg:col-span-7 lg:col-start-6'} img-reveal`}>
                    <div className="aspect-[4/3] overflow-hidden bg-muted/10">
                      <img
                        src={project.images?.[0]?.imageUrl || PLACEHOLDER_PROJECT_IMGS[i % 3]}
                        alt={project.title}
                        className="img-cover group-hover:scale-[1.03] transition-transform duration-700"
                        loading="lazy"
                      />
                    </div>
                  </div>
                  <div className={`${i % 2 === 0 ? 'lg:col-span-5' : 'lg:col-span-5 lg:col-start-1 lg:row-start-1'} flex flex-col justify-center`}>
                    <span className="text-label text-muted mb-4">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-subheading text-dark mb-2 group-hover:text-earth transition-colors duration-300">
                      {project.title}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-small text-muted mb-4">
                      <span>{project.category}</span>
                      {project.siteAddress && <span>· {project.siteAddress}</span>}
                      {project.area && <span>· {project.area} {project.areaUnit}</span>}
                    </div>
                    <span className="btn-text text-label text-dark">
                      View Project →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            /* Placeholder when no projects exist */
            <div className="space-y-24">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-8 items-start`}
                >
                  <div className={`${i % 2 === 0 ? 'lg:col-span-7' : 'lg:col-span-7 lg:col-start-6'} img-reveal`}>
                    <div className="aspect-[4/3] overflow-hidden bg-muted/10">
                      <img
                        src={PLACEHOLDER_PROJECT_IMGS[i]}
                        alt="Project placeholder"
                        className="img-cover"
                        loading="lazy"
                      />
                    </div>
                  </div>
                  <div className={`${i % 2 === 0 ? 'lg:col-span-5' : 'lg:col-span-5 lg:col-start-1 lg:row-start-1'} flex flex-col justify-center`}>
                    <span className="text-label text-muted mb-4">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-subheading text-muted/40 mb-2">
                      Project Title
                    </h3>
                    <div className="text-small text-muted/30 mb-4">
                      Category · Location · Area
                    </div>
                    <span className="text-label text-muted/30">
                      View Project →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-20 text-center">
            <Link to="/projects" className="btn btn-outline">
              View All Projects →
            </Link>
          </div>
        </div>
      </section>

      {/* ==========================================
          SERVICES SECTION
          ========================================== */}
      <section id="services" ref={servicesRef} className="section-padding bg-dark">
        <div className="container">
          <SectionLabel number="03" label="What We Do" light />
          <h2 className="text-heading text-light mb-16">
            Services
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Service List */}
            <div className="lg:col-span-7">
              {SERVICES.map((service, i) => (
                <div
                  key={i}
                  className="service-item group border-t border-border-dark py-6 cursor-pointer"
                  onMouseEnter={() => setActiveService(i)}
                >
                  <div className="flex items-start gap-6">
                    <span className="text-label text-light/30 mt-1 shrink-0">
                      {service.num}
                    </span>
                    <div className="flex-1">
                      <h3 className={`text-subheading transition-colors duration-300 ${
                        activeService === i ? 'text-earth-light' : 'text-light/80 group-hover:text-light'
                      }`}>
                        {service.name}
                      </h3>
                      <p className={`text-body text-light/40 mt-2 max-w-lg transition-all duration-500 overflow-hidden ${
                        activeService === i ? 'max-h-24 opacity-100' : 'max-h-0 opacity-0'
                      }`}>
                        {service.desc}
                      </p>
                    </div>
                    <span className={`text-label transition-all duration-300 ${
                      activeService === i ? 'text-earth-light opacity-100' : 'text-light/20 opacity-0 group-hover:opacity-100'
                    }`}>
                      →
                    </span>
                  </div>
                </div>
              ))}
              <div className="border-t border-border-dark" />
            </div>

            {/* Service Image */}
            <div className="hidden lg:block lg:col-span-5">
              <div className="sticky top-28 aspect-[3/4] overflow-hidden">
                <img
                  src={SERVICES_IMGS[activeService]}
                  alt={SERVICES[activeService].name}
                  className="img-cover transition-all duration-700 ease-out"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          FOR ARCHITECTS
          ========================================== */}
      <section className="section-padding bg-background">
        <div className="container">
          <SectionLabel number="04" label="For Architects" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
            <div className="lg:col-span-6">
              <h2 className="text-heading text-dark mb-8">
                Your Design.<br />
                <span className="text-earth">Our Execution.</span>
              </h2>
              <p className="text-body-lg text-muted mb-10 max-w-lg">
                We work with architects and design teams to translate drawings,
                specifications and design intent into accurately executed spaces.
              </p>
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                {ARCHITECT_POINTS.map((point) => (
                  <div key={point} className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-earth shrink-0" />
                    <span className="text-small text-dark">{point}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-6">
              <div className="aspect-[4/5] overflow-hidden img-reveal">
                <img
                  src={ARCH_IMG}
                  alt="Architectural construction detail"
                  className="img-cover"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          PROJECT TYPES
          ========================================== */}
      <section className="py-20 bg-light border-y border-border">
        <div className="container">
          <SectionLabel number="05" label="What We Build" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-4">
            {['Industrial', 'Residential', 'Commercial'].map((type) => (
              <Link
                key={type}
                to={`/projects?category=${type.toUpperCase()}`}
                className="group py-12 text-center border-b md:border-b-0 md:border-r last:border-0 border-border hover:bg-background/50 transition-all duration-300"
              >
                <h3 className="text-heading text-dark group-hover:text-earth transition-colors duration-300">
                  {type}
                </h3>
                <span className="btn-text text-label text-muted mt-4 inline-block">
                  View Projects →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ==========================================
          APPROACH
          ========================================== */}
      <section ref={approachRef} className="section-padding bg-background">
        <div className="container">
          <SectionLabel number="06" label="Our Approach" />
          <h2 className="text-heading text-dark mb-16">
            How We Work
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Steps indicator */}
            <div className="hidden lg:flex lg:col-span-1 flex-col items-center py-4">
              <div className="w-px h-full bg-border relative">
                <div
                  className="absolute top-0 left-0 w-full bg-earth transition-all duration-700 ease-out"
                  style={{ height: `${((activeStep + 1) / APPROACH_STEPS.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Steps content */}
            <div className="lg:col-span-11 space-y-0">
              {APPROACH_STEPS.map((step, i) => (
                <div
                  key={i}
                  className={`approach-step-${i} py-12 border-b border-border transition-all duration-500 ${
                    activeStep === i ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <div className="flex items-start gap-8">
                    <span className={`text-label shrink-0 transition-colors duration-300 ${
                      activeStep === i ? 'text-earth' : 'text-muted'
                    }`}>
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-subheading text-dark mb-3">{step.title}</h3>
                      <p className="text-body-lg text-muted max-w-xl">{step.desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==========================================
          CTA
          ========================================== */}
      <section className="section-padding bg-dark">
        <div className="container text-center">
          <h2 className="text-heading text-light mb-6">
            Have a Project in Mind?
          </h2>
          <p className="text-body-lg text-light/50 mb-10 max-w-lg mx-auto">
            Tell us about your project and let&apos;s start building together.
          </p>
          <Link
            to="/contact"
            className="btn px-8 py-4 bg-earth text-light border border-earth hover:bg-earth-light transition-all text-label"
          >
            Start a Project →
          </Link>
        </div>
      </section>
    </>
  )
}
