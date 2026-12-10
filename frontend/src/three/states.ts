/**
 * Chapter states for the 3D stage: camera pose, build clock, light and idle
 * motion per chapter, and the blend between them. No three.js here, so the
 * page can use it without loading the 3D code.
 */
import { T_END } from "./timeline";
import { SHOW_PMC } from "../config";

export interface Pose {
  /** azimuth (rad, 0 = looking from +z), elevation (rad), distance, target */
  az: number;
  el: number;
  dist: number;
  tx: number;
  ty: number;
  tz: number;
}
export interface ChapterState {
  T: number;
  pose: Pose;
  /** 0 = daylight, 1 = dusk with lit interiors */
  dusk: number;
  ghost: number;
  overlay: number;
  /** Working loop to play (chapter index, see loops.ts) and how strongly:
   *  full when the scroll rests on the chapter, none halfway between */
  loop: number;
  loopW: number;
  /** Idle orbit speed (rad/s) while the scroll rests here */
  spin: number;
  /** 0 = turn all the way round; otherwise sway this far (rad) either side
   *  and back, for views that only read from the front (section cuts) */
  sway: number;
}

const P = (az: number, el: number, dist: number, tx: number, ty: number, tz: number): Pose => ({ az, el, dist, tx, ty, tz });
type Base = Omit<ChapterState, "loop" | "loopW" | "spin" | "sway">;

/** Hero, then one state per service in build order (data/content.ts) */
const ALL_STATES: Base[] = [
  { T: T_END, pose: P(-0.62, 0.15, 124, 0, 11, 0), dusk: 1, ghost: 0, overlay: 0 }, // hero
  { T: 0.55, pose: P(-0.6, 0.42, 112, 0, 3, -3), dusk: 0, ghost: 0, overlay: 0 }, // dismantling (mid-way: the building half down)
  { T: 2, pose: P(-0.42, 0.6, 138, 0, -3, -2), dusk: 0, ghost: 0.12, overlay: 0 }, // earthwork
  { T: 3, pose: P(-0.38, 0.66, 128, 0, -5, 1), dusk: 0, ghost: 0, overlay: 0 }, // excavation
  { T: 4, pose: P(-0.32, 0.16, 118, 0, -8, 2), dusk: 0, ghost: 0, overlay: 0 }, // piling
  { T: 5, pose: P(-0.62, 0.2, 150, 0, 6, 0), dusk: 0, ghost: 0, overlay: 0 }, // civil structure
  { T: 6, pose: P(-1.12, 0.2, 128, -3, 12, 0), dusk: 0, ghost: 0, overlay: 0 }, // ms work: stair on the left flank, frame over the roof
  { T: 7, pose: P(-0.95, 0.16, 120, 1, 11, 0), dusk: 0.08, ghost: 0, overlay: 0 }, // renovation
  { T: 8, pose: P(-0.24, 0.1, 106, 0, 11, 4), dusk: 0.6, ghost: 0, overlay: 0 }, // interior work
  { T: 9, pose: P(-0.72, 0.78, 150, 0, 2, 0), dusk: 0.2, ghost: 0, overlay: 1 }, // pmc
];
const PMC = 9;
// Indexes into ALL_STATES (and SPIN / SWAY / the loops in loops.ts) of the
// chapters shown: PMC is skipped when it is off.
const SHOWN = ALL_STATES.map((_, i) => i).filter((i) => SHOW_PMC || i !== PMC);
/** Idle orbit: a slow turn everywhere, a little quicker on the finished
 *  building. Piling and structure show a section cut, so they only sway. */
const SPIN = [0.07, 0.045, 0.045, 0.045, 0.04, 0.04, 0.05, 0.05, 0.05, 0.045];
const SWAY = [0, 0, 0, 0, 0.32, 0.32, 0, 0, 0, 0];
export const CHAPTER_STATES: ChapterState[] = SHOWN.map((i) => ({ ...ALL_STATES[i]!, loop: i, loopW: 1, spin: SPIN[i]!, sway: SWAY[i]! }));
export const CONTACT_STATE: ChapterState = { T: T_END, pose: P(0.62, 0.15, 140, 0, 9, 0), dusk: 1, ghost: 0, overlay: 0, loop: 0, loopW: 1, spin: 0.16, sway: 0 };

/** State between chapters: p = 2.5 is halfway from chapter 2 to 3 */
export function stateAt(p: number, out: ChapterState): ChapterState {
  const n = CHAPTER_STATES.length - 1;
  const c = Math.min(n, Math.max(0, p));
  const i = Math.min(n - 1, Math.floor(c));
  const f = c - i;
  const a = CHAPTER_STATES[i]!, b = CHAPTER_STATES[i + 1]!;
  const l = (x: number, y: number) => x + (y - x) * f;
  // neighbouring stages build continuously. The finished building (T_END)
  // is also where dismantling starts (T=0 looks the same), so hero ->
  // dismantling takes the building down instead of jumping.
  const aT = a.T === T_END && b.T < 1 ? 0 : a.T;
  out.T = f < 1e-4 ? a.T : f > 1 - 1e-4 ? b.T : l(aT, b.T);
  out.pose.az = l(a.pose.az, b.pose.az);
  out.pose.el = l(a.pose.el, b.pose.el);
  out.pose.dist = l(a.pose.dist, b.pose.dist);
  out.pose.tx = l(a.pose.tx, b.pose.tx);
  out.pose.ty = l(a.pose.ty, b.pose.ty);
  out.pose.tz = l(a.pose.tz, b.pose.tz);
  out.dusk = l(a.dusk, b.dusk);
  out.ghost = l(a.ghost, b.ghost);
  out.overlay = l(a.overlay, b.overlay);
  const near = Math.round(c);
  out.loop = near;
  out.loopW = Math.max(0, 1 - Math.abs(c - near) * 3);
  out.spin = CHAPTER_STATES[near]!.spin;
  out.sway = CHAPTER_STATES[near]!.sway;
  return out;
}

/** Where the model should sit inside the canvas */
export interface Layout {
  /** Shift of the model centre as a fraction of width (+ = right) */
  shiftX: number;
  /** Shift as a fraction of height (+ = up) */
  shiftY: number;
  /** Multiplier on camera distance */
  zoom: number;
  /** Framing used on the hero (progress 0); blends to the above by progress 1 */
  heroShiftY?: number;
  heroZoom?: number;
  /** Fit the model into this part of the canvas (fractions: 0 = top/left,
   *  1 = bottom/right) instead of using shift/zoom. Used on phones, where
   *  the space for the model depends on the screen and the text. */
  fit?: Rect;
  /** Same, for the hero; blends to `fit` by progress 1 */
  heroFit?: Rect;
}

export interface Rect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}
