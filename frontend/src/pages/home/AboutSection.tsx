import SectionLabel from "../../components/SectionLabel";
import SmartImage from "../../components/SmartImage";
import { FOUNDER_PROFILE } from "../../data/content";

/** About — intro copy + framed founder portrait and legacy note. */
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
        <div className="container py-6 sm:py-10 lg:py-8">
          <div className="grid grid-cols-1 gap-10 md:gap-14 lg:grid-cols-12 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <h2 className="text-heading text-dark mb-6 md:mb-8">
                We turn architectural ideas into built spaces.
              </h2>
              <p className="text-body-lg text-muted max-w-2xl mb-2 lg:mb-0">
                SS Contractors provides construction and execution services
                across industrial, residential and commercial projects, from
                structural work through finishing.
              </p>
            </div>

            <div className="lg:col-span-5 flex items-center justify-center">
              <figure className="group relative w-full max-w-[340px]">
                {/* Clean offset architectural backing frame */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-sm border border-earth/30 transition-transform duration-500 group-hover:translate-x-2 group-hover:translate-y-2"
                />

                {/* Main themed portrait card */}
                <div className="relative rounded-sm border border-border bg-light p-4 sm:p-5 shadow-[0_18px_42px_-24px_rgba(35,40,29,0.28)]">
                  {/* Corner drafting accents */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 border-t border-l border-earth/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 border-t border-r border-earth/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-earth/70"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-earth/70"
                  />

                  {/* Full-width double-matted portrait frame */}
                  <div className="rounded-xs border border-earth/45 bg-background p-1.5">
                    <div className="img-reveal aspect-[6/5] w-full overflow-hidden rounded-xs border border-border bg-muted/10">
                      <SmartImage
                        src={FOUNDER_PROFILE.image}
                        alt={`${FOUNDER_PROFILE.name}, ${FOUNDER_PROFILE.role} of SS Contractors`}
                        className="img-cover object-top"
                        loading="lazy"
                      />
                    </div>
                  </div>

                  {/* Legacy note & attribution */}
                  <figcaption className="mt-4 text-center">
                    <div className="mx-auto mb-3 h-px w-10 bg-earth/65" />
                    <p className="text-small text-muted leading-relaxed">
                      “{FOUNDER_PROFILE.quote}”
                    </p>
                    <div className="mt-3.5 border-t border-border/70 pt-3">
                      <p className="text-small font-semibold tracking-wide text-dark">
                        {FOUNDER_PROFILE.name}
                      </p>
                      <p className="text-label text-earth mt-0.5">
                        {FOUNDER_PROFILE.role}
                      </p>
                    </div>
                  </figcaption>
                </div>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
