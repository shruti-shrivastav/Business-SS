/**
 * The building model: a section-cut site that goes from an old structure on
 * uneven ground to a finished, lit building. Every element is a "part" that
 * enters and/or leaves at a point on the build clock T (0 … 8).
 *
 * Stage k plays while T goes from k to k+1:
 *   0 dismantling · 1 earthwork · 2 excavation · 3 piling ·
 *   4 civil structure · 5 MS (mild steel) work · 6 renovation/envelope ·
 *   7 interiors · 8 PMC/handover
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildLoops } from "./loops";

export { STAGE_SECONDS, T_END } from "./timeline";

type Anim = "grow" | "growDown" | "drop" | "lift" | "pop" | "sink" | "sweepX" | "dismantle";
interface Key {
  k: number;
  o: number;
  w: number;
  a: Anim;
}
interface Part {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  ry: number;
  /** Tilt about x and z (rad) for inclined members; most parts have none */
  rx?: number;
  rz?: number;
  inn?: Key;
  out?: Key;
  seed: number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const outBack = (t: number) => {
  const c = 1.5;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
function local(T: number, key: Key) {
  const q = clamp(T - key.k);
  return clamp((q - key.o * (1 - key.w)) / key.w);
}

/* ---------- geometry (all origins at bottom-centre) ---------- */
const G = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1).translate(0, 0.5, 0),
  pile: new THREE.ConeGeometry(1, 1, 9, 1).translate(0, 0.5, 0),
  rock: new THREE.DodecahedronGeometry(0.6, 0).translate(0, 0.3, 0),
  tree: new THREE.CapsuleGeometry(0.5, 1, 3, 8).translate(0, 1, 0),
};

/* ---------- procedural textures ---------- */
function brickTexture() {
  // works on the page and in the render worker alike
  const c = typeof document !== "undefined" ? document.createElement("canvas") : new OffscreenCanvas(128, 128);
  c.width = c.height = 128;
  const g = c.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  g.fillStyle = "#d9d9d9";
  g.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 16; r++) {
    for (let i = -1; i < 5; i++) {
      const x = i * 32 + (r % 2 ? 16 : 0);
      const v = 205 + ((r * 7 + i * 13) % 5) * 9;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(x + 1, r * 8 + 1, 30, 6);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * World-space grain: speckle that stays the same size on every box, so big
 * soil blocks and thin slabs read as the same material (UV maps stretch).
 */
function grain(mat: THREE.MeshStandardMaterial, scale: number, amount: number, strata = 0) {
  // the numbers are uniforms, not baked into the source, so every grained
  // material shares one shader program (fewer shaders to compile on load)
  const uGrain = { value: new THREE.Vector4(scale, scale * 3.3, amount, strata) };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = uGrain;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 gwp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
        gwp = instanceMatrix * gwp;
        #endif
        vWP = (modelMatrix * gwp).xyz;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWP;
        uniform vec4 uGrain;
        float gh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float g1 = gh(floor(vWP * uGrain.x));
        float g2 = gh(floor(vWP * uGrain.y) + 3.1);
        float st = uGrain.w * sin(vWP.y * 7.0 + sin(vWP.x * 0.35) * 1.4);
        diffuseColor.rgb *= 1.0 + (g1 - 0.5) * uGrain.z + (g2 - 0.5) * uGrain.z * 0.7 + st;`,
      );
  };
  mat.customProgramCacheKey = () => "grain";
  return mat;
}

/* ---------- batches ---------- */
class Batch {
  parts: Part[] = [];
  mesh!: THREE.InstancedMesh;
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  shadow: boolean;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) {
    this.geo = geo;
    this.mat = mat;
    this.shadow = shadow;
  }
  build(root: THREE.Object3D) {
    this.mesh = new THREE.InstancedMesh(this.geo, this.mat, Math.max(1, this.parts.length));
    this.mesh.castShadow = this.shadow;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(this.mesh);
  }
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

function placePart(p: Part, T: number): boolean {
  let x = p.x, y = p.y, z = p.z, sx = p.sx, sy = p.sy, sz = p.sz;
  let rx = p.rx ?? 0, rz = p.rz ?? 0;
  const ry = p.ry;
  const vin = p.inn ? smooth(local(T, p.inn)) : 1;
  const pout = p.out ? smooth(local(T, p.out)) : 0;
  if (vin <= 0.001 || pout >= 0.999) return false;
  if (p.inn && vin < 1) {
    const v = vin;
    switch (p.inn.a) {
      case "grow":
        sy *= v;
        break;
      case "growDown":
        y += sy * (1 - v);
        sy *= v;
        break;
      case "drop": {
        const f = 1 - v;
        y += f * f * 7;
        const k = clamp(v * 3);
        sx *= k; sz *= k;
        break;
      }
      case "pop": {
        const k = outBack(v);
        sx *= k; sy *= k; sz *= k;
        break;
      }
      case "sink": // rises back from below
        y -= (1 - v) * (1 - v) * 30;
        break;
      case "sweepX":
        x -= (sx * (1 - v)) / 2;
        sx *= v;
        break;
      case "lift":
        y += (1 - v) * 6;
        break;
    }
  }
  if (p.out && pout > 0) {
    const f = pout;
    switch (p.out.a) {
      case "lift": {
        y += f * f * 10 + f * 2;
        const r = (p.seed - 0.5) * 2;
        rx += f * r * 0.9;
        rz += f * r * -0.7;
        x += f * r * 3;
        const k = 1 - f;
        sx *= k; sy *= k; sz *= k;
        break;
      }
      case "dismantle": {
        // taken apart, not blown up: each piece rises a little, tilts
        // slightly and shrinks away about its own centre
        const r = (p.seed - 0.5) * 2;
        const k = 1 - f;
        y += f * 2.2 + (sy * f) / 2;
        rx += f * r * 0.12;
        rz += f * r * -0.1;
        sx *= k; sy *= k; sz *= k;
        break;
      }
      case "grow": // flatten towards the base
        sy *= 1 - f;
        break;
      case "growDown":
        sy *= 1 - f;
        break;
      case "sink":
        y -= f * f * 30;
        break;
      case "pop": {
        const k = 1 - f;
        sx *= k; sy *= k; sz *= k;
        break;
      }
      default:
        sy *= 1 - f;
    }
  }
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(Math.max(sx, 1e-4), Math.max(sy, 1e-4), Math.max(sz, 1e-4));
  _m.compose(_p, _q, _s);
  return true;
}

/* ---------- dimensions ---------- */
export const FH = 3.6;
export const LEVELS = 7; // slabs at L=0 (ground) … 7 (roof)
export const XS = [-12, -6, 0, 6, 12];
export const ZS = [-8, -8 / 3, 8 / 3, 8];
export const CUT = 2; // z of the section face while the front soil is away
const SOIL_X = 30, SOIL_BACK = -24, SOIL_FRONT = 14;
const PIT = { x: 14.6, back: -10.6, front: 10.6, floor: -5.6 };
const BANDS = [0, -1.2, -3.2, -5.6, -11, -17, -22];
const EXT = [0, 1.2, 2.6, 1.2, 2.6, 1.2, 2.6, 0.6]; // front cantilever per slab level

export interface Model {
  root: THREE.Group;
  update(T: number, time: number): void;
  setLights(v: number): void;
  ghost: THREE.LineSegments;
  overlay: THREE.Group;
  setOverlay(v: number): void;
  setGhost(v: number): void;
  crane: THREE.Group;
  /** Working loop of a chapter (see loops.ts), weight 0..1 */
  setLoop(chapter: number, w: number, time: number): void;
  dispose(): void;
}

export function buildModel(): Model {
  const root = new THREE.Group();
  const brick = brickTexture();
  brick.repeat.set(4, 6);

  const std = (color: string, rough = 0.85, metal = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
  const conc = (c: string, a = 0.07) => grain(std(c, 0.86), 9, a);

  const M = {
    ms: std("#3c4349", 0.42, 0.62),
    concrete: conc("#dcd8cf"),
    slab: conc("#e6e2d9", 0.06),
    core: conc("#c9c3b7"),
    raft: conc("#aaa497"),
    blinding: conc("#7c776d", 0.1),
    pile: conc("#d2ccc0"),
    soil: ["#5f5244", "#6e5e4c", "#7a6853", "#685a4a", "#756450", "#5b4e41"].map((c) => grain(std(c, 1), 5, 0.22, 0.035)),
    soilTop: grain(std("#6a5d4d", 1), 5, 0.24),
    rubble: std("#8a8174", 1, 0, { flatShading: true }),
    brick: std("#8f5a43", 0.9, 0, { map: brick }),
    timber: std("#a77a52", 0.6),
    steel: std("#34372f", 0.45, 0.6),
    shoring: std("#4c4a43", 0.6, 0.5),
    crane: std("#c0582e", 0.5, 0.25),
    peg: std("#d0754b", 0.6),
    glass: std("#9fb1b6", 0.06, 0.3, {
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      envMapIntensity: 1.6,
      emissive: new THREE.Color("#ffb45e"),
      emissiveIntensity: 0,
    }),
    glassLit: std("#a88a68", 0.08, 0.1, {
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      envMapIntensity: 1.2,
      emissive: new THREE.Color("#ff9e4a"),
      emissiveIntensity: 0,
    }),
    lightPanel: new THREE.MeshStandardMaterial({
      color: "#2a2620",
      emissive: new THREE.Color("#ffd7a3"),
      emissiveIntensity: 0,
      roughness: 1,
    }),
    floor: std("#c9ad8a", 0.6),
    furniture: std("#ece7dd", 0.85),
    green: std("#5f6b4a", 0.95, 0, { flatShading: true }),
    tree: std("#7d8668", 0.95, 0, { flatShading: true }),
    paving: conc("#c9c2b4", 0.08),
    overlay: new THREE.MeshBasicMaterial({ color: "#e8935f", transparent: true, opacity: 0, depthTest: false, depthWrite: false }),
  };

  const batches = new Map<string, Batch>();
  const batch = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    let b = batches.get(name);
    if (!b) {
      b = new Batch(geo, mat, shadow);
      batches.set(name, b);
    }
    return b;
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

  /** Add an axis-aligned box given min/max corners */
  function box(
    name: string,
    mat: THREE.Material,
    x0: number, x1: number, y0: number, y1: number, z0: number, z1: number,
    inn?: Key, out?: Key, shadow = true,
  ) {
    batch(name, G.box, mat, shadow).parts.push({
      x: (x0 + x1) / 2, y: y0, z: (z0 + z1) / 2,
      sx: x1 - x0, sy: y1 - y0, sz: z1 - z0, ry: 0, inn, out, seed: rnd(),
    });
  }
  const K = (k: number, o: number, w: number, a: Anim): Key => ({ k, o, w, a });

  /* ===== soil, strata and the pit ===== */
  for (let b = 0; b < BANDS.length - 1; b++) {
    const y1 = BANDS[b]!, y0 = BANDS[b + 1]!;
    const mat = b === 0 ? M.soilTop : M.soil[b]!;
    const name = `soil${b}`;
    const inPit = y0 >= PIT.floor - 0.01;
    const ret = K(5, 0.02 + b * 0.04, 0.2, "sink"); // backfill returns
    const open = K(3, 0, 0.2, "sink"); // section opens for piling
    if (inPit) {
      // ring around the pit (behind the cut)
      box(name, mat, -SOIL_X, -PIT.x, y0, y1, SOIL_BACK, CUT);
      box(name, mat, PIT.x, SOIL_X, y0, y1, SOIL_BACK, CUT);
      box(name, mat, -PIT.x, PIT.x, y0, y1, SOIL_BACK, PIT.back);
      // the pit itself: dug out during excavation, top layer first
      const dig = K(2, 0.12 + b * 0.24, 0.3, "grow");
      box(name, mat, -PIT.x, PIT.x, y0, y1, PIT.back, CUT, undefined, dig);
      box(name, mat, -PIT.x, PIT.x, y0, y1, CUT, PIT.front, undefined, dig);
      // soil in front of the cut: drops away to open the section, then returns
      for (const [xa, xb, za, zb] of [
        [-SOIL_X, -PIT.x, CUT, SOIL_FRONT],
        [PIT.x, SOIL_X, CUT, SOIL_FRONT],
        [-PIT.x, PIT.x, PIT.front, SOIL_FRONT],
      ] as const) {
        box(name, mat, xa, xb, y0, y1, za, zb, undefined, open);
        box(name, mat, xa, xb, y0, y1, za, zb, ret);
      }
    } else {
      box(name, mat, -SOIL_X, SOIL_X, y0, y1, SOIL_BACK, CUT);
      box(name, mat, -SOIL_X, SOIL_X, y0, y1, CUT, SOIL_FRONT, undefined, open);
      box(name, mat, -SOIL_X, SOIL_X, y0, y1, CUT, SOIL_FRONT, ret);
    }
  }
  // backfill between basement wall and pit edge, plus the front strip
  const BW = 13.2;
  box("soil0", M.soilTop, -PIT.x, -BW, PIT.floor, 0, PIT.back, PIT.front, K(5, 0.12, 0.2, "grow"));
  box("soil0", M.soilTop, BW, PIT.x, PIT.floor, 0, PIT.back, PIT.front, K(5, 0.12, 0.2, "grow"));
  box("soil0", M.soilTop, -BW, BW, PIT.floor, 0, PIT.back, -9.2, K(5, 0.12, 0.2, "grow"));
  box("soil0", M.soilTop, -BW, BW, PIT.floor, 0, 9.2, PIT.front, K(5, 0.12, 0.2, "grow"));

  // debris appears as the structure comes down, cleared during earthwork
  const debris: [number, number, number][] = [
    [-5, 0, -2], [3, 0, -4], [-1, 0, 0.5], [7, 0, -1], [-9, 0, -5], [1, 0, -7],
  ];
  for (const [x, , z] of debris) {
    for (let i = 0; i < 5; i++) {
      const s = 0.8 + rnd() * 1.4;
      batch("rock", G.rock, M.rubble).parts.push({
        x: x + (rnd() - 0.5) * 2.4, y: -0.2, z: z + (rnd() - 0.5) * 2.4,
        sx: s * 1.4, sy: s * 0.8, sz: s * 1.2, ry: rnd() * 3,
        inn: K(0, 0.45 + rnd() * 0.4, 0.2, "pop"),
        out: K(1, 0.02 + rnd() * 0.25, 0.25, "pop"),
        seed: rnd(),
      });
    }
  }

  /* ===== stage 1: earthwork ===== */
  const mounds: [number, number, number, number][] = [
    [-20, -16, 6, 2.2], [17, -18, 7, 2.8], [21, -4, 5, 1.9], [-22, -3, 5.5, 2.1], [4, -17, 5, 1.7], [-10, 8, 5, 1.6], [12, 9, 4.5, 1.5],
  ];
  for (const [x, z, r, h] of mounds) {
    batch("mound", G.pile, M.soilTop).parts.push({
      x, y: -0.05, z, sx: r * 0.8, sy: h * 1.25, sz: r * 0.7, ry: rnd() * 3,
      inn: K(0, 0.5 + rnd() * 0.35, 0.25, "grow"),
      out: K(1, 0.05 + rnd() * 0.45, 0.3, "grow"),
      seed: rnd(),
    });
  }
  // setting-out pegs at every column
  for (const x of XS)
    for (const z of ZS) {
      const o = 0.55 + ((x + 12) / 24) * 0.25 + ((z + 8) / 16) * 0.12;
      box("peg", M.timber, x - 0.07, x + 0.07, 0, 1.0, z - 0.07, z + 0.07, K(1, o, 0.15, "growDown"), K(2, 0, 0.12, "lift"));
      box("pegcap", M.peg, x - 0.16, x + 0.16, 1.0, 1.12, z - 0.16, z + 0.16, K(1, o + 0.03, 0.15, "pop"), K(2, 0, 0.12, "lift"));
    }
  // string lines between pegs (thin)
  for (const z of ZS)
    box("peg", M.peg, -12, 12, 0.55, 0.58, z - 0.015, z + 0.015, K(1, 0.86, 0.1, "sweepX"), K(2, 0, 0.1, "lift"), false);

  /* ===== stage 2: excavation — shoring ===== */
  {
    const posts: [number, number][] = [];
    for (let x = -PIT.x; x <= PIT.x + 0.01; x += 2.2) posts.push([x, PIT.back]);
    for (let z = PIT.back + 2.2; z <= PIT.front + 0.01; z += 2.2) {
      posts.push([-PIT.x, z]);
      posts.push([PIT.x, z]);
    }
    for (let x = -PIT.x + 2.2; x <= PIT.x - 2.1; x += 2.2) posts.push([x, PIT.front]);
    posts.forEach(([x, z], i) => {
      const o = 0.42 + (i / posts.length) * 0.4;
      box("shore", M.shoring, x - 0.16, x + 0.16, -6.6, 0.5, z - 0.16, z + 0.16, K(2, o, 0.15, "growDown"), z > CUT + 0.01 ? K(3, 0, 0.15, "sink") : undefined);
    });
    // capping beam
    box("shore", M.shoring, -PIT.x - 0.3, PIT.x + 0.3, 0, 0.45, PIT.back - 0.3, PIT.back + 0.1, K(2, 0.85, 0.15, "sweepX"));
    box("shore", M.shoring, -PIT.x - 0.3, -PIT.x + 0.1, 0, 0.45, PIT.back, CUT, K(2, 0.88, 0.12, "grow"));
    box("shore", M.shoring, PIT.x - 0.1, PIT.x + 0.3, 0, 0.45, PIT.back, CUT, K(2, 0.88, 0.12, "grow"));
    box("shore", M.shoring, -PIT.x - 0.3, -PIT.x + 0.1, 0, 0.45, CUT, PIT.front, K(2, 0.88, 0.12, "grow"), K(3, 0, 0.15, "sink"));
    box("shore", M.shoring, PIT.x - 0.1, PIT.x + 0.3, 0, 0.45, CUT, PIT.front, K(2, 0.88, 0.12, "grow"), K(3, 0, 0.15, "sink"));
    box("shore", M.shoring, -PIT.x - 0.3, PIT.x + 0.3, 0, 0.45, PIT.front - 0.1, PIT.front + 0.3, K(2, 0.9, 0.1, "sweepX"), K(3, 0, 0.15, "sink"));
  }

  // lean-concrete blinding on the pit floor once digging is done
  box("blind", M.blinding, -PIT.x + 0.4, PIT.x - 0.4, PIT.floor, PIT.floor + 0.08, PIT.back + 0.4, PIT.front - 0.4, K(2, 0.9, 0.1, "sweepX"));

  /* ===== stage 3: piling ===== */
  const PILE_BOT = -19.5;
  {
    let i = 0;
    const order = [...ZS].reverse(); // front rows first: they are the ones in view
    for (const z of order)
      for (const x of XS) {
        for (const dx of [-0.75, 0.75]) {
          const o = 0.2 + (i / 40) * 0.5;
          batch("pile", G.cyl, M.pile).parts.push({
            x: x + dx, y: PILE_BOT, z, sx: 0.75, sy: PIT.floor + 0.25 - PILE_BOT, sz: 0.75, ry: 0,
            inn: K(3, o, 0.16, "growDown"), seed: rnd(),
          });
          i++;
        }
        box("cap", M.raft, x - 1.5, x + 1.5, PIT.floor, PIT.floor + 0.8, z - 0.85, z + 0.85, K(3, 0.78 + (i / 40) * 0.18, 0.1, "grow"));
      }
  }

  /* ===== stage 4: civil structure ===== */
  const levelO = (L: number) => 0.2 + (L - 1) * 0.112;
  const W = 0.6;
  box("raft", M.raft, -BW, BW, PIT.floor, -4.8, -9.2, 9.2, K(4, 0, 0.1, "grow"));
  // basement retaining walls
  box("conc", M.concrete, -BW, BW, -4.8, 0, 8.85, 9.2, K(4, 0.07, 0.1, "grow"));
  box("conc", M.concrete, -BW, BW, -4.8, 0, -9.2, -8.85, K(4, 0.07, 0.1, "grow"));
  box("conc", M.concrete, -BW, -BW + 0.35, -4.8, 0, -9.2, 9.2, K(4, 0.07, 0.1, "grow"));
  box("conc", M.concrete, BW - 0.35, BW, -4.8, 0, -9.2, 9.2, K(4, 0.07, 0.1, "grow"));
  for (const x of XS)
    for (const z of ZS) box("conc", M.concrete, x - W / 2, x + W / 2, -4.8, 0, z - W / 2, z + W / 2, K(4, 0.1, 0.08, "grow"));
  // core (lift + stair), behind centre
  const CORE = { x0: -3.2, x1: 3.2, z0: -8.6, z1: -3.8, t: 0.3 };
  const coreLevel = (y0: number, y1: number, o: number) => {
    const { x0, x1, z0, z1, t } = CORE;
    box("core", M.core, x0, x1, y0, y1, z0, z0 + t, K(4, o, 0.08, "grow"));
    box("core", M.core, x0, x1, y0, y1, z1 - t, z1, K(4, o, 0.08, "grow"));
    box("core", M.core, x0, x0 + t, y0, y1, z0, z1, K(4, o, 0.08, "grow"));
    box("core", M.core, x1 - t, x1, y0, y1, z0, z1, K(4, o, 0.08, "grow"));
    box("core", M.core, -0.12, 0.12, y0, y1, z0, z1, K(4, o, 0.08, "grow"));
  };
  coreLevel(-4.8, 0, 0.1);
  const slabZ1 = (L: number) => 8.6 + (EXT[L] ?? 0);
  for (let L = 0; L <= LEVELS; L++) {
    const ys = L * FH;
    const o = L === 0 ? 0.15 : levelO(L);
    if (L > 0) {
      // columns of the storey below this slab
      for (const x of XS)
        for (const z of ZS)
          box("conc", M.concrete, x - W / 2, x + W / 2, (L - 1) * FH + 0.3, ys, z - W / 2, z + W / 2, K(4, o, 0.06, "grow"));
      coreLevel((L - 1) * FH + 0.3, ys, o);
      // beams under this slab
      for (const z of ZS) box("beam", M.concrete, -12.3, 12.3, ys - 0.45, ys, z - 0.2, z + 0.2, K(4, o + 0.035, 0.05, "sweepX"));
      for (const x of XS) box("beam", M.concrete, x - 0.2, x + 0.2, ys - 0.45, ys, -8.3, 8.3, K(4, o + 0.035, 0.05, "grow"));
    }
    // slab with alternating cantilevers on the front
    const z1 = slabZ1(L);
    const x0 = L === 0 ? -BW : -12.6, x1 = L === 0 ? BW : 12.6;
    box("slab", M.slab, x0, x1, ys, ys + 0.3, L === 0 ? -9.2 : -8.6, z1, K(4, o + 0.06, 0.06, "drop"));
    // slab edge upstand on cantilevers, reads as a crisp line
    if (L > 0 && (EXT[L] ?? 0) > 1)
      box("slab", M.slab, x0, x1, ys + 0.3, ys + 0.55, z1 - 0.18, z1, K(4, o + 0.07, 0.05, "grow"));
  }
  coreLevel(LEVELS * FH + 0.3, LEVELS * FH + 3.4, 0.96);
  box("core", M.core, CORE.x0 - 0.2, CORE.x1 + 0.2, LEVELS * FH + 3.4, LEVELS * FH + 3.7, CORE.z0 - 0.2, CORE.z1 + 0.2, K(4, 0.98, 0.04, "drop"));

  /* ===== stage 5: MS (mild steel) work =====
   * An external escape stair up the left flank, a steel frame over the roof
   * and a gate at the forecourt. All one dark steel colour, one batch. */
  {
    const member = (
      x: number, y: number, z: number, w: number, len: number, d: number,
      tx: number, tz: number, inn: Key,
    ) =>
      batch("ms", G.box, M.ms).parts.push({
        x, y, z, sx: w, sy: len, sz: d, ry: 0, rx: tx, rz: tz, inn, seed: rnd(),
      });
    const ms = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, inn: Key) =>
      box("ms", M.ms, x0, x1, y0, y1, z0, z1, inn);
    const g = (o: number, w = 0.1, a: Anim = "grow") => K(5, o, w, a);

    // escape stair: two flights per storey, side by side, joined by a half landing
    const RUN = 4, STEPS = 10, TR = RUN / STEPS, HALF = FH / 2, RISE = HALF / STEPS;
    const LEN = Math.hypot(RUN, HALF), ANG = Math.atan2(RUN, HALF);
    const AX = [-13.7, -12.7], BX = [-14.8, -13.8]; // flight A (next to the building), flight B
    const ZN = -1.4, ZF = ZN - RUN; // near and far landings
    const TOP = LEVELS * FH + 0.3;
    for (const [x, z] of [[-14.72, 0.12], [-14.72, ZF - 1.1], [-12.78, ZF - 1.1]] as const)
      ms(x - 0.07, x + 0.07, 0, TOP + 1, z - 0.07, z + 0.07, g(0.02, 0.5));
    for (let L = 0; L < LEVELS; L++) {
      const y0 = L * FH + 0.3;
      const o = 0.04 + L * 0.075;
      const k = (d: number) => g(o + d, 0.09);
      // landings and their guard rails
      ms(BX[0]!, AX[1]!, y0 - 0.06, y0, ZN, 0.2, k(0));
      ms(BX[0]!, AX[1]!, y0 + HALF - 0.06, y0 + HALF, ZF - 1.2, ZF, k(0.03));
      ms(BX[0]!, BX[0]! + 0.05, y0 + 0.95, y0 + 1.0, ZN, 0.2, k(0.01));
      ms(BX[0]!, AX[1]!, y0 + HALF + 0.95, y0 + HALF + 1.0, ZF - 1.2, ZF - 1.15, k(0.04));
      for (const x of [BX[0]! + 0.05, AX[1]! - 0.05]) ms(x - 0.02, x + 0.02, y0 + HALF, y0 + HALF + 0.95, ZF - 1.15, ZF - 1.11, k(0.04));
      for (let i = 0; i < STEPS; i++) {
        // flight A rises away from the near landing, flight B comes back
        const ya = y0 + (i + 1) * RISE, za = ZN - (i + 0.5) * TR;
        ms(AX[0]!, AX[1]!, ya - 0.05, ya, za - TR * 0.45, za + TR * 0.45, k(0.01 + i * 0.008));
        const yb = y0 + HALF + (i + 1) * RISE, zb = ZF + (i + 0.5) * TR;
        ms(BX[0]!, BX[1]!, yb - 0.05, yb, zb - TR * 0.45, zb + TR * 0.45, k(0.04 + i * 0.008));
      }
      // stringers and handrails along each flight
      for (const x of [AX[0]! + 0.03, AX[1]! - 0.03]) {
        member(x, y0 - 0.15, ZN, 0.06, LEN, 0.26, -ANG, 0, k(0.01));
        member(x, y0 + 0.9, ZN, 0.05, LEN, 0.05, -ANG, 0, k(0.03));
      }
      for (const x of [BX[0]! + 0.03, BX[1]! - 0.03]) {
        member(x, y0 + HALF - 0.15, ZF, 0.06, LEN, 0.26, ANG, 0, k(0.04));
        member(x, y0 + HALF + 0.9, ZF, 0.05, LEN, 0.05, ANG, 0, k(0.06));
      }
      for (const [x, z, y, d] of [
        [AX[1]! - 0.03, ZN - 0.1, y0, 0.01], [AX[1]! - 0.03, ZF + 0.1, y0 + HALF, 0.03],
        [BX[0]! + 0.03, ZF + 0.1, y0 + HALF, 0.05], [BX[0]! + 0.03, ZN - 0.1, y0 + FH, 0.07],
      ] as const) ms(x - 0.02, x + 0.02, y, y + 0.98, z - 0.02, z + 0.02, k(d));
    }

    // roof frame: posts, two beams, rafters and braces over the front of the roof
    const RY = TOP, BY = RY + 3.1;
    const PX = [-11, -5.5, 0, 5.5, 11], PZ = [1.2, 7.4];
    PX.forEach((x, i) => PZ.forEach((z, j) => ms(x - 0.1, x + 0.1, RY, BY, z - 0.1, z + 0.1, g(0.56 + i * 0.02 + j * 0.01, 0.1))));
    for (const z of PZ) ms(-11.4, 11.4, BY, BY + 0.2, z - 0.11, z + 0.11, g(0.66, 0.12, "sweepX"));
    for (let x = -11; x <= 11.01; x += 2.75) ms(x - 0.07, x + 0.07, BY + 0.2, BY + 0.34, 0.6, 8.0, g(0.7 + ((x + 11) / 22) * 0.1, 0.1, "drop"));
    for (const z of PZ) {
      const dx = 5.5, dy = 3.0, b = Math.atan2(-dx, dy), len = Math.hypot(dx, dy);
      member(-11, RY + 0.1, z, 0.08, len, 0.08, 0, b, g(0.8, 0.08));
      member(11, RY + 0.1, z, 0.08, len, 0.08, 0, -b, g(0.82, 0.08));
    }

    // gate across the forecourt: two posts, a leaf of bars between rails
    const GZ = 13.2;
    for (const x of [-5.1, 5.1]) {
      ms(x - 0.18, x + 0.18, 0, 2.5, GZ - 0.18, GZ + 0.18, g(0.82, 0.1));
      ms(x - 0.24, x + 0.24, 2.5, 2.62, GZ - 0.24, GZ + 0.24, g(0.88, 0.06));
    }
    for (const [y0, y1] of [[0.25, 0.34], [1.0, 1.06], [1.9, 1.99]] as const) ms(-4.9, 4.9, y0, y1, GZ - 0.05, GZ + 0.05, g(0.86, 0.1, "sweepX"));
    for (let x = -4.5; x <= 4.51; x += 0.6) ms(x - 0.03, x + 0.03, 0.34, 1.9, GZ - 0.03, GZ + 0.03, g(0.88 + ((x + 4.5) / 9) * 0.06, 0.06));
  }

  /* ===== stage 5: envelope / renovation ===== */
  for (let L = 0; L < LEVELS; L++) {
    const y0 = L * FH + 0.3, y1 = (L + 1) * FH - 0.45;
    const o = 0.2 + L * 0.085;
    // brick side walls (set inside slab edge)
    box("brick", M.brick, -12.55, -12.15, y0, y1, -8.5, 8.4, K(6, o, 0.1, "grow"));
    box("brick", M.brick, 12.15, 12.55, y0, y1, -8.5, 8.4, K(6, o, 0.1, "grow"));
    // back wall with a band of windows
    box("brick", M.brick, -12.3, 12.3, y0, y0 + 1.0, -8.55, -8.2, K(6, o + 0.02, 0.1, "grow"));
    box("brick", M.brick, -12.3, 12.3, y1 - 0.5, y1, -8.55, -8.2, K(6, o + 0.03, 0.1, "grow"));
  }
  // parapet
  box("slab", M.slab, -12.6, 12.6, LEVELS * FH + 0.3, LEVELS * FH + 1.3, -8.6, -8.3, K(6, 0.82, 0.1, "grow"));
  box("slab", M.slab, -12.6, -12.3, LEVELS * FH + 0.3, LEVELS * FH + 1.3, -8.6, slabZ1(LEVELS), K(6, 0.82, 0.1, "grow"));
  box("slab", M.slab, 12.3, 12.6, LEVELS * FH + 0.3, LEVELS * FH + 1.3, -8.6, slabZ1(LEVELS), K(6, 0.82, 0.1, "grow"));
  box("slab", M.slab, -12.6, 12.6, LEVELS * FH + 0.3, LEVELS * FH + 1.3, slabZ1(LEVELS) - 0.3, slabZ1(LEVELS), K(6, 0.84, 0.1, "grow"));
  // timber fins on the right half of the front, levels 2–6
  for (let L = 2; L <= 6; L++) {
    const y0 = (L - 1) * FH + 0.3, y1 = L * FH;
    const zf = 8.6 + Math.min(EXT[L - 1] ?? 0, EXT[L] ?? 0) - 0.05;
    for (let x = 2.4; x <= 12.2; x += 0.7) {
      box("fin", M.timber, x - 0.07, x + 0.07, y0, y1, zf - 0.55, zf, K(6, 0.45 + (L - 2) * 0.08 + ((x - 2.4) / 10) * 0.06, 0.1, "grow"));
    }
  }
  // planters along deep cantilevers
  for (let L = 1; L <= LEVELS; L++) {
    if ((EXT[L] ?? 0) < 2) continue;
    const z1 = slabZ1(L);
    box("green", M.green, -12.3, -2.2, L * FH + 0.3, L * FH + 0.85, z1 - 0.9, z1 - 0.2, K(6, 0.8 + L * 0.02, 0.1, "grow"));
  }

  /* ===== stage 6: interiors ===== */
  for (let L = 0; L < LEVELS; L++) {
    const y0 = L * FH + 0.3, y1 = (L + 1) * FH - 0.45;
    const o = 0.08 + L * 0.06;
    // glazing on the front, bay by bay — some rooms lit, some dark
    for (let bx = -12; bx < 12; bx += 2) {
      const lit = rnd() < 0.62;
      box(lit ? "glassLit" : "glass", lit ? M.glassLit : M.glass, bx + 0.04, bx + 1.96, y0, y1, 8.3, 8.42, K(7, o + (bx + 12) * 0.004, 0.12, "grow"), undefined, false);
    }
    for (let x = -12; x <= 12.01; x += 2) box("mull", M.steel, x - 0.04, x + 0.04, y0, y1, 8.28, 8.45, K(7, o, 0.12, "grow"));
    // back windows
    for (let bx = -12; bx < 12; bx += 4) {
      const lit = rnd() < 0.5;
      box(lit ? "glassLit" : "glass", lit ? M.glassLit : M.glass, bx + 0.1, bx + 3.9, y0 + 1.0, y1 - 0.5, -8.45, -8.3, K(7, o, 0.12, "grow"), undefined, false);
    }
    // floor finish
    box("floor", M.floor, -12.1, 12.1, y0, y0 + 0.06, -8.1, 8.2, K(7, 0.02 + L * 0.05, 0.12, "sweepX"));
    // ceiling light panel
    box("light", M.lightPanel, -11.6, 11.6, y1 - 0.03, y1, -7.5, 7.8, K(7, 0.55 + L * 0.05, 0.1, "pop"), undefined, false);
    // partitions & furniture (simple, model-like)
    const fo = 0.4 + L * 0.06;
    box("furn", M.furniture, -10.5, -10.3, y0, y0 + 2.6, -3.6, 4.5, K(7, fo, 0.1, "grow"));
    box("furn", M.furniture, 4.0, 4.2, y0, y0 + 2.6, -3.6, 2.0, K(7, fo, 0.1, "grow"));
    box("furn", M.furniture, -7.5, -3.5, y0, y0 + 0.75, 3.0, 4.6, K(7, fo + 0.03, 0.1, "pop"));
    box("furn", M.furniture, 6.0, 10.5, y0, y0 + 0.45, 3.4, 6.2, K(7, fo + 0.04, 0.1, "pop"));
    box("furn", M.furniture, -1.5, 1.5, y0, y0 + 0.9, 5.4, 6.4, K(7, fo + 0.05, 0.1, "pop"));
  }
  // glass balustrades on the cantilevers
  for (let L = 1; L <= LEVELS - 1; L++) {
    if ((EXT[L] ?? 0) < 1) continue;
    const z1 = slabZ1(L);
    box("glass", M.glass, -12.6, 12.6, L * FH + 0.3, L * FH + 1.35, z1 - 0.06, z1, K(7, 0.7 + L * 0.03, 0.1, "grow"), undefined, false);
  }

  /* ===== stage 7: handover — forecourt, landscape ===== */
  box("pave", M.paving, -22, 22, 0, 0.1, 9.2, 13.6, K(8, 0.25, 0.3, "sweepX"));
  box("pave", M.paving, -26, 26, 0, 0.12, -22, -17, K(8, 0.3, 0.3, "sweepX"));
  const trees: [number, number, number][] = [
    [-20, 11.8, 1.3], [-17.6, 12.4, 1.1], [17.4, 11.8, 1.25], [20, 12.5, 1.05],
    [-22, -16, 1.2], [-15, -19.5, 1.1], [6, -19.5, 1.2], [12, -19.8, 1.0], [23.5, -19, 1.15],
  ];
  trees.forEach(([x, z, r], i) => {
    const o = 0.4 + (i / trees.length) * 0.45;
    batch("trunk", G.cyl, M.steel).parts.push({ x, y: 0, z, sx: 0.14, sy: 1.4, sz: 0.14, ry: 0, inn: K(8, o, 0.15, "grow"), seed: rnd() });
    batch("tree", G.tree, M.tree).parts.push({ x, y: 1.0, z, sx: r * 2, sy: r * 2.6, sz: r * 2, ry: rnd() * 3, inn: K(8, o + 0.05, 0.15, "grow"), seed: rnd() });
  });

  /* ===== stage 0: dismantling =====
   * The building being dismantled is the finished building itself, so the
   * scene at T=0 is identical to T=8 and the hero can turn into the
   * dismantling chapter without a cut: a copy of every above-ground part of
   * the finished building stands at T=0 and comes down top floor first. */
  {
    const TOP = LEVELS * FH + 3.7;
    const interior = new Set(["glass", "glassLit", "mull", "floor", "light", "furn", "fin", "green"]);
    for (const [name, b] of batches) {
      for (const p of [...b.parts]) {
        if (!p.inn || p.inn.k < 4 || p.out || p.y + p.sy <= 0.05) continue;
        const h = p.y + p.sy;
        const o = clamp(0.04 + (1 - h / TOP) * 0.78 + rnd() * 0.05 - (interior.has(name) ? 0.04 : 0), 0, 0.86);
        b.parts.push({ ...p, inn: undefined, out: K(0, o, 0.12, "dismantle"), seed: rnd() });
      }
    }
  }

  for (const b of batches.values()) b.build(root);

  /* ===== tower crane (single merged mesh) ===== */
  const crane = new THREE.Group();
  {
    const parts: THREE.BufferGeometry[] = [];
    const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, t = 0.14) => {
      const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
      const len = a.distanceTo(b);
      const g = new THREE.BoxGeometry(t, len, t);
      const m = new THREE.Matrix4();
      const dir = b.clone().sub(a).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
      g.applyMatrix4(m);
      parts.push(g);
    };
    const H = 36, s = 0.9;
    for (const [cx, cz] of [[-s, -s], [s, -s], [s, s], [-s, s]] as const) bar(cx, 0, cz, cx, H, cz, 0.2);
    for (let y = 0; y < H; y += 2.4) {
      bar(-s, y, -s, s, y + 2.4, -s);
      bar(s, y, -s, s, y + 2.4, s);
      bar(s, y, s, -s, y + 2.4, s);
      bar(-s, y, s, -s, y + 2.4, -s);
      bar(-s, y, -s, s, y, -s, 0.1); bar(s, y, -s, s, y, s, 0.1); bar(s, y, s, -s, y, s, 0.1); bar(-s, y, s, -s, y, -s, 0.1);
    }
    // slewing unit + cab
    const cab = new THREE.BoxGeometry(2.4, 1.6, 2.4).translate(0, H + 0.8, 0);
    parts.push(cab);
    // jib (towards -x) and counter-jib
    const J = 30, CJ = 10, jy = H + 1.6;
    bar(-J, jy, -0.6, CJ, jy, -0.6, 0.18);
    bar(-J, jy, 0.6, CJ, jy, 0.6, 0.18);
    bar(-J, jy + 1.6, 0, 2, jy + 1.6, 0, 0.16);
    for (let x = -J; x < 0; x += 2) {
      bar(x, jy, -0.6, x + 1, jy + 1.6, 0, 0.09);
      bar(x, jy, 0.6, x + 1, jy + 1.6, 0, 0.09);
      bar(x + 1, jy + 1.6, 0, x + 2, jy, -0.6, 0.09);
      bar(x + 1, jy + 1.6, 0, x + 2, jy, 0.6, 0.09);
    }
    // apex + ties
    bar(0, jy, 0, 0, jy + 6, 0, 0.3);
    bar(0, jy + 6, 0, -18, jy + 1.6, 0, 0.07);
    bar(0, jy + 6, 0, CJ - 1, jy, 0, 0.07);
    const cw = new THREE.BoxGeometry(3, 2, 2).translate(CJ - 2, jy - 0.6, 0);
    parts.push(cw);
    // trolley (cable, hook and load are animated: see loops.ts)
    parts.push(new THREE.BoxGeometry(1.2, 0.5, 1.4).translate(-17, jy - 0.3, 0));
    const geo = mergeGeometries(parts)!;
    parts.forEach((g) => g.dispose());
    const mast = new THREE.Mesh(geo, M.crane);
    mast.castShadow = true;
    crane.add(mast);
    crane.position.set(19.5, 0, -14);
    root.add(crane);
  }

  /* ===== design ghost: the finished building drawn as lines ===== */
  const ghostMat = new THREE.LineBasicMaterial({ color: "#e8a27c", transparent: true, opacity: 0, depthTest: false });
  const ghost = (() => {
    const geos: THREE.BufferGeometry[] = [];
    const add = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
      g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      geos.push(g);
    };
    for (let L = 0; L <= LEVELS; L++) add(-12.6, 12.6, L * FH, L * FH + 0.3, -8.6, slabZ1(L));
    for (const x of XS) for (const z of ZS) add(x - 0.3, x + 0.3, 0.3, LEVELS * FH, z - 0.3, z + 0.3);
    add(CORE.x0, CORE.x1, 0, LEVELS * FH + 3.7, CORE.z0, CORE.z1);
    add(-BW, BW, PIT.floor, 0, -9.2, 9.2);
    const merged = mergeGeometries(geos)!;
    geos.forEach((g) => g.dispose());
    const l = new THREE.LineSegments(merged, ghostMat);
    l.renderOrder = 10;
    l.visible = false;
    root.add(l);
    return l;
  })();

  /* ===== PMC overlay: grid lines and level datums ===== */
  const overlay = new THREE.Group();
  const overlayMats: THREE.MeshBasicMaterial[] = [M.overlay];
  {
    const bar = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const m = new THREE.Mesh(G.box, M.overlay);
      m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
      m.scale.set(x1 - x0, y1 - y0, z1 - z0);
      m.renderOrder = 11;
      overlay.add(m);
    };
    const yg = 0.16, t = 0.09;
    for (const x of XS) bar(x - t, x + t, yg, yg + 0.02, -16, 15);
    for (const z of ZS) bar(-18.5, 18.5, yg, yg + 0.02, z - t, z + t);
    // level datums on the right-hand side
    for (let L = 0; L <= LEVELS; L++) bar(13.4, 21.5, L * FH + 0.3, L * FH + 0.36, -t, t);
    bar(20.9, 21.05, 0.3, LEVELS * FH + 0.36, -t, t);
    overlay.visible = false;
    root.add(overlay);
  }

  /* ===== update ===== */
  let lastT = -1;
  const update = (T: number, _time: number) => {
    if (T !== lastT) {
      for (const b of batches.values()) {
        const mesh = b.mesh;
        let n = 0;
        for (const p of b.parts) {
          if (placePart(p, T)) mesh.setMatrixAt(n++, _m);
        }
        mesh.count = n;
        // nothing placed: not drawn at all (an empty batch would still get
        // its shaders built on the first frame, slowing it down)
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
      // crane: rises during piling, leaves during handover
      const cin = smooth(local(T, K(3, 0.55, 0.35, "grow")));
      const cout = smooth(local(T, K(8, 0.05, 0.3, "lift")));
      crane.visible = cin > 0.001 && cout < 0.999;
      crane.scale.set(1, Math.max(0.001, cin * (1 - cout)), 1);
      crane.position.y = cout * 12;
      lastT = T;
    }
  };

  const setLights = (v: number) => {
    M.lightPanel.emissiveIntensity = v * 1.6;
    M.glass.emissiveIntensity = v * 0.05;
    M.glassLit.emissiveIntensity = v * 0.42;
    M.glassLit.opacity = 0.5 + Math.min(0.4, v * 0.14);
  };
  const setOverlay = (v: number) => {
    overlay.visible = v > 0.01;
    for (const m of overlayMats) m.opacity = v * (m === M.overlay ? 0.85 : 1);
  };
  const setGhost = (v: number) => {
    ghost.visible = v > 0.01;
    ghostMat.opacity = v * 0.75;
  };

  const loops = buildLoops({
    root,
    craneJib: crane.children[0]!,
    jibY: 36 + 1.6,
    hookX: -17,
    mats: { steel: M.steel, slab: M.slab, rubble: M.rubble, pile: M.pile },
    lit: [M.glass, M.glassLit, M.lightPanel],
    overlayColor: "#e8935f",
    top: LEVELS * FH + 1.3,
    edgeY: 2 * FH + 0.35,
    pitFloor: PIT.floor,
    pileBottom: PILE_BOT,
  });
  const setLoop = (ch: number, w: number, time: number) => loops.set(ch, w, time);

  const dispose = () => {
    loops.dispose();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
    Object.values(M).forEach((m) => (Array.isArray(m) ? m.forEach((x) => x.dispose()) : m.dispose()));
    brick.dispose();
  };

  return { root, update, setLights, ghost, overlay, setOverlay, setGhost, crane, setLoop, dispose };
}
