import { useLocation, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import type { SectionId } from "./sectionIds";

/**
 * Returns `scrollToSection(id)`. On the home route it scrolls smoothly
 * (landing on the snap boundary); from any other route it navigates home
 * with route state telling Home to scroll after mount.
 */
export function useSectionNav() {
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToSection = (id: SectionId) => {
    if (location.pathname === "/") {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      navigate("/", { state: { scrollTo: id } });
    }
  };

  return scrollToSection;
}

/**
 * Runs on Home: if route state carries a scrollTo target (arrived from
 * another page), scrolls to it once layout settles and clears the state.
 */
export function useScrollToTargetOnArrive(): void {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const target = location.state?.scrollTo;
    if (typeof target !== "string") return;
    // wait a tick so snap sections are laid out
    const timer = setTimeout(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth" });
      navigate(location.pathname, { replace: true, state: null });
    }, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);
}
