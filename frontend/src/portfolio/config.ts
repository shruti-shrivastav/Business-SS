/** Switches for the portfolio (src/portfolio/Portfolio.tsx). Everything else comes from src/data/*. */
import { PORTFOLIO_FILE } from "../data/content";
import { getFeaturedProjectsData, type Project } from "../data/projects";

export const PORTFOLIO = {
  /** Output file name */
  file: PORTFOLIO_FILE,
  /**
   * The photo grid on a project page. Per project, the column count that
   * shows the most photographs in whole rows while filling the space is
   * picked from `cols`. mm: `gap` between tiles, `height` of the grid area,
   * `aspect` = tile height / width; tiles then grow, up to square, to fill `height`.
   */
  grid: { cols: [3, 4, 5, 6], gap: 2, height: 132, aspect: 0.7, minPhotos: 6 },
  /** Photos in the mosaic on the cover */
  coverPhotos: 6,
  /** Which projects, in which order: the same as "Our Work" on the site */
  projects: (): Project[] => getFeaturedProjectsData(999),
};
