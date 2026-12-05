import { useEffect, useState } from "react";
import { getFeaturedProjects } from "../services";
import { useSnapScroll } from "../hooks/useSnapScroll";
import { useScrollToTargetOnArrive } from "../hooks/useSectionNav";
import HeroSection from "./home/HeroSection";
import AboutSection from "./home/AboutSection";
import FeaturedProjects from "./home/FeaturedProjects";
import ServicesSection from "./home/ServicesSection";
import ClosingSections from "./home/ClosingSections";
import ContactSection from "../components/ContactSection";
import type { Project } from "../types/project";

type LoadState = "loading" | "ready" | "failed";

/** Home — snap section per screen; services is a global-scroll flashcard strip. */
export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [state, setState] = useState<LoadState>("loading");

  useScrollToTargetOnArrive();
  useSnapScroll();

  useEffect(() => {
    getFeaturedProjects()
      .then((res) => {
        setProjects(res.data);
        setState("ready");
      })
      .catch(() => {
        setState("failed");
      });
  }, []);

  return (
    <>
      <HeroSection />
      <AboutSection />
      <FeaturedProjects projects={projects} state={state} />
      <ServicesSection />
      <ClosingSections />
      <ContactSection />
    </>
  );
}
