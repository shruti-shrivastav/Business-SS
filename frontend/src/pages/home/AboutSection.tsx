import { Link } from "react-router-dom";
import SectionLabel from "../../components/SectionLabel";
import { PROJECT_TYPES } from "../../data/content";

/** About — intro copy + the three build-type links. */
export default function AboutSection() {
  return (
    <section
      id="about"
      data-snap
      className="bg-background relative min-h-dvh flex flex-col pt-18 pb-6 md:pb-10"
    >
      <div className="container pt-4 sm:pt-6">
        <SectionLabel number="01" label="About" />
      </div>

      <div className="flex-1 flex flex-col justify-center">
        <div className="container py-12 sm:py-16 lg:py-16">
          <div className="grid grid-cols-1 gap-12 md:gap-16 lg:grid-cols-12 lg:gap-20 items-center">
            <div className="lg:col-span-7">
              <h2 className="text-heading text-dark mb-6 md:mb-8">
                We turn architectural ideas into built spaces.
              </h2>
              <p className="text-body-lg text-muted max-w-2xl mb-8 lg:mb-0">
                SS Contractors provides construction and execution services
                across industrial, residential and commercial projects, from
                structural work through finishing.
              </p>
            </div>
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="grid w-full grid-cols-3 gap-4 md:gap-8">
                {PROJECT_TYPES.map((type) => (
                  <Link
                    key={type}
                    to={`/projects?category=${type.toUpperCase()}`}
                    className="group border-border border-b py-6 sm:py-8 text-center transition-colors md:border-0 md:py-0"
                  >
                    <div className="text-label text-muted transition-colors group-hover:text-earth">
                      {type}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
