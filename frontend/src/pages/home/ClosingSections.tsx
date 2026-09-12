import SectionLabel from "../../components/SectionLabel";
import SmartImage from "../../components/SmartImage";
import {
  ARCHITECT_POINTS,
  HOME_IMAGES,
  APPROACH_STEPS,
  PROJECT_TYPES,
} from "../../data/content";
import { Link } from "react-router-dom";

/** For Architects + What We Build + Approach — the closing home sections. */
export default function ClosingSections() {
  return (
    <>
      {/* For Architects */}
      <section
        data-snap
        className="bg-background relative min-h-dvh flex flex-col pt-18 pb-6 md:pb-8"
      >
        <div className="container pt-4 sm:pt-6">
          <SectionLabel number="04" label="For Architects" />
        </div>
        <div className="flex-1 flex flex-col justify-center">
          <div className="container py-10 sm:py-16">
            <div className="grid grid-cols-1 items-center gap-10 md:gap-16 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-7">
                <h2 className="text-heading text-dark mb-6 md:mb-8 leading-tight">
                  Your Design.
                  <br />
                  <span className="text-earth">Our Execution.</span>
                </h2>
                <p className="text-body-lg text-muted mb-8 max-w-lg md:mb-12 leading-relaxed">
                  We work with architects and design teams to translate
                  drawings, specifications and design intent into accurately
                  executed spaces.
                </p>
                <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 md:gap-y-6">
                  {ARCHITECT_POINTS.map((point) => (
                    <div key={point} className="flex items-center gap-3">
                      <div className="bg-earth h-1.5 w-1.5 shrink-0 rounded-full" />
                      <span className="text-small text-dark font-medium">
                        {point}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="hidden lg:col-span-5 lg:flex justify-start">
                <div className="aspect-[4/5] w-full max-w-[400px] max-h-[55vh] overflow-hidden rounded-sm shadow-md">
                  <SmartImage
                    src={HOME_IMAGES.arch}
                    alt="Architectural construction detail"
                    className="img-cover"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Build */}
      <section
        data-snap
        className="bg-light border-border relative min-h-dvh flex flex-col pt-18 pb-6 md:pb-10 border-y"
      >
        <div className="container pt-4 sm:pt-6">
          <SectionLabel number="05" label="What We Build" />
        </div>
        <div className="flex-1 flex flex-col justify-center">
          <div className="container py-12 md:py-16">
            <div className="grid grid-cols-1 gap-0 md:grid-cols-3 md:gap-0">
              {PROJECT_TYPES.map((type) => (
                <Link
                  key={type}
                  to={`/projects?category=${type.toUpperCase()}`}
                  className="group border-border hover:bg-background/50 py-12 text-center transition-all duration-300 sm:py-16 md:py-20 md:border-r md:border-b-0 border-b last:border-0"
                >
                  <h3 className="text-heading text-dark transition-colors duration-300 group-hover:text-earth">
                    {type}
                  </h3>
                  <span className="btn-text text-label text-muted mt-3 inline-block md:mt-4">
                    View Projects →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Approach */}
      <section
        id="approach"
        data-snap
        className="bg-background relative min-h-dvh flex flex-col pt-18 pb-6 md:pb-10"
      >
        <div className="container pt-4 sm:pt-6">
          <SectionLabel number="06" label="Our Approach" />
        </div>
        <div className="flex-1 flex flex-col justify-center">
          <div className="container py-12 md:py-16">
            <h2 className="text-heading text-dark mb-8 md:mb-12">
              How We Work
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-y-10 md:grid-cols-5 md:gap-6">
              {APPROACH_STEPS.map((step) => (
                <div
                  key={step.num}
                  className="border-earth pt-3 border-t-2 md:pt-6"
                >
                  <span className="text-label text-earth">{step.num}</span>
                  <h3 className="text-subheading text-dark mt-2 mb-2 md:mb-3">
                    {step.title}
                  </h3>
                  <p className="text-small text-muted">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
