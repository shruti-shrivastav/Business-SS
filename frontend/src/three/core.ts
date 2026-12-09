/**
 * The 3D stage itself: renderer, lighting, camera, build clock and idle
 * motion. It never touches the page, so it can run in a worker on an
 * OffscreenCanvas (see stage.ts) and keep the page free while it sets up and
 * draws. Chapters drive a build clock, a camera pose and lighting;
 * everything eases on its own clock so the motion never depends on how fast
 * someone scrolls.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildModel, STAGE_SECONDS, T_END } from "./model";
import { CHAPTER_STATES, stateAt, type ChapterState, type Layout, type Rect } from "./states";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** The build clock on load: the site starts cleared and builds up */
const T_START = 1;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Hands the main thread back to the browser between setup steps */
const breathe = () =>
  new Promise<void>((r) => {
    const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (s?.yield) void s.yield().then(r);
    else setTimeout(r, 0);
  });

// requestAnimationFrame exists in workers in current browsers; fall back to a timer
const frame: (cb: (t: number) => void) => number =
  typeof requestAnimationFrame === "function" ? (cb) => requestAnimationFrame(cb) : (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
const cancelFrame = (id: number) => (typeof cancelAnimationFrame === "function" ? cancelAnimationFrame(id) : clearTimeout(id));

export interface CoreOptions {
  mobile: boolean;
  dpr: number;
  reduced: boolean;
}
export interface Stats {
  fps: number;
  T: number;
  settled: boolean;
  calls: number;
  programs: number;
  /** Framing on phones: the model's measured extent now, and the fit */
  box?: number[];
  fit?: number[];
}
/** The 3D stage without any page (DOM) access: runs in a worker or on the page */
export interface Core {
  resize(w: number, h: number): void;
  /** The screen's pixel density changed (zoom, another monitor) */
  setDpr(dpr: number): void;
  setLayout(l: Layout): void;
  setState(s: ChapterState, instant?: boolean): void;
  setProgress(p: number, instant?: boolean): void;
  setActive(on: boolean): void;
  setReduced(on: boolean): void;
  stats(): Stats;
  dispose(): void;
}

/** Builds the stage in a few short steps */
export async function createCore(canvas: HTMLCanvasElement | OffscreenCanvas, opts: CoreOptions, onFade: (opacity: number) => void): Promise<Core> {
  const mobile = opts.mobile;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const dprCap = mobile ? 1.6 : 1.75;
  renderer.setPixelRatio(Math.min(opts.dpr, dprCap));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  await breathe();
  const scene = new THREE.Scene();
  // Small environment: it only feeds soft reflections on glass and metal.
  // It is made while the first frame's shaders compile (see the end); until
  // then a stand-in of the same kind and size lets them compile already:
  // three.js keys shaders on the map's kind and height, not its content.
  const ENV_SIZE = 64;
  const envStub = new THREE.Texture();
  envStub.mapping = THREE.CubeUVReflectionMapping;
  envStub.image = { width: 3 * Math.max(ENV_SIZE, 16 * 7), height: 4 * ENV_SIZE };
  scene.environment = envStub;
  scene.environmentIntensity = 0.5;
  let envRT: THREE.WebGLRenderTarget | null = null;
  const makeEnv = () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envRT = pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: ENV_SIZE });
    pmrem.dispose();
    if (envRT.texture.image.height !== envStub.image.height) console.warn("3D: environment size changed; shaders compile twice");
    scene.environment = envRT.texture;
  };

  const hemi = new THREE.HemisphereLight("#f3efe6", "#3d3528", 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight("#fff3e2", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = -40; sc.right = 40; sc.top = 40; sc.bottom = -40; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  // warm rim light for dusk
  const rim = new THREE.DirectionalLight("#e9b083", 0);
  rim.position.set(-40, 18, -30);
  scene.add(rim);

  await breathe();
  const model = buildModel();
  scene.add(model.root);

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 600);

  // Every shader is built before it is needed, so no chapter stutters the
  // first time something new appears. With parallel compiling, only the
  // opening scene's few shaders are built before the model shows; the rest
  // compile side by side in the background while it fades in, and the
  // building starts going up once they are ready (allReady).
  const parallel = renderer.extensions.has("KHR_parallel_shader_compile");
  let allReady = !parallel;
  /** Draws the scene once: builds its shadow shaders and uploads its
   *  geometry. On the canvas itself, not off screen: three.js builds other
   *  shader variants for off-screen targets. Before the first frame the
   *  canvas is still hidden; after it, the real frame is drawn over this one
   *  before anything is shown (see tick). */
  const warmUp = (all: boolean) => {
    const saved = new Map<THREE.Object3D, [boolean, boolean]>();
    scene.traverse((o) => {
      saved.set(o, [o.visible, o.frustumCulled]);
      o.frustumCulled = false;
      if (all) o.visible = true;
    });
    renderer.render(scene, camera);
    saved.forEach(([v, f], o) => {
      o.visible = v;
      o.frustumCulled = f;
    });
  };
  camera.position.set(0, 40, 140);
  camera.lookAt(0, 0, 0);
  // Started once the first frame is on screen: until then the GPU works on
  // nothing else, so that frame comes as early as it can
  let background = !parallel, compiled = false;
  const startBackground = () => {
    if (background) return;
    background = true;
    void renderer.compileAsync(scene, camera).then(() => {
      compiled = true;
      wake();
    });
  };
  // Without parallel compiling, the browser compiles shaders one after
  // another and the page freezes until they are all done (about a second),
  // so the scene is drawn in small pieces instead: each step draws only the
  // objects that bring a new material, compiling its shaders and its shadow
  // shaders, then yields (to the page, when not in a worker).
  if (!parallel) {
    makeEnv();
    const saved = new Map<THREE.Object3D, [boolean, boolean]>();
    const drawables: THREE.Object3D[] = [];
    scene.traverse((o) => {
      saved.set(o, [o.visible, o.frustumCulled]);
      o.frustumCulled = false;
      const d = o as THREE.Mesh;
      if (d.isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) drawables.push(o);
      else o.visible = true;
    });
    const seen = new Set<string>();
    const steps: THREE.Object3D[][] = [];
    for (const o of drawables) {
      const mats = ([] as THREE.Material[]).concat((o as THREE.Mesh).material);
      const kind = `${(o as THREE.InstancedMesh).isInstancedMesh ? "i" : ""}${(o as THREE.Line).isLine ? "l" : ""}${o.castShadow ? "s" : ""}`;
      const keys = mats.map((m) => m.uuid + kind).filter((k) => !seen.has(k));
      if (!keys.length) continue;
      keys.forEach((k) => seen.add(k));
      const last = steps[steps.length - 1];
      // two new materials per step keeps each step short
      if (last && last.length < 2) last.push(o);
      else steps.push([o]);
    }
    camera.position.set(0, 40, 140);
    camera.lookAt(0, 0, 0);
    renderer.setSize(16, 16, false);
    for (const step of steps) {
      drawables.forEach((o) => (o.visible = step.includes(o)));
      renderer.render(scene, camera);
      await breathe();
    }
    saved.forEach(([v, f], o) => {
      o.visible = v;
      o.frustumCulled = f;
    });
    renderer.setSize(1, 1, false);
  }

  // The model's real extent at each point of the build (every 1/8 of T),
  // for fitting it to the screen (Layout.fit). Hints (ghost frame, overlay)
  // don't count.
  // Measured when first needed (the hero needs one), not all up front.
  const BOX_STEP = 0.125;
  const BOX_LAST = Math.round(T_END / BOX_STEP);
  const boxes: THREE.Box3[] = [];
  const part = new THREE.Box3();
  function boxIndex(i: number) {
    let box = boxes[i];
    if (box) return box;
    // poses the model at that point of the build; the next frame poses it
    // back (model.update only skips an unchanged T)
    model.update(i * BOX_STEP, 0);
    model.root.updateMatrixWorld(true);
    box = boxes[i] = new THREE.Box3();
    model.root.traverseVisible((o) => {
      if (o === model.ghost || o === model.overlay || o.parent === model.overlay) return;
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh) {
        if (im.count === 0) return;
        im.computeBoundingBox();
        box!.union(part.copy(im.boundingBox!).applyMatrix4(im.matrixWorld));
      } else if ((o as THREE.Mesh).isMesh) {
        const g = (o as THREE.Mesh).geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        box!.union(part.copy(g.boundingBox!).applyMatrix4(o.matrixWorld));
      }
    });
    return box;
  }
  const boxNow = new THREE.Box3();
  function boxAt(t: number) {
    const f = Math.max(0, Math.min(BOX_LAST, t / BOX_STEP));
    const i = Math.floor(f), j = Math.min(BOX_LAST, i + 1), k = f - i;
    const a = boxIndex(i), b = k > 0 ? boxIndex(j) : a;
    boxNow.min.lerpVectors(a.min, b.min, k);
    boxNow.max.lerpVectors(a.max, b.max, k);
    return boxNow;
  }
  // What the camera frames: the extent of the chapter being shown (its
  // resting build stage), eased like the camera. Never the model's size
  // as it builds, so the framing holds still while things go up.
  const fitBox = new THREE.Box3();
  let fitReady = false;
  function easeFitBox(k: number) {
    const g = boxAt(target.T);
    if (!fitReady || k >= 1) {
      fitBox.copy(g);
      fitReady = true;
      return true;
    }
    fitBox.min.lerp(g.min, k);
    fitBox.max.lerp(g.max, k);
    return fitBox.min.distanceTo(g.min) < 0.01 && fitBox.max.distanceTo(g.max) < 0.01;
  }
  let fitSettled = false;
  // --- state ---
  let target = CHAPTER_STATES[0]!;
  // reused target object while following the scroll
  const scrolled: ChapterState = { ...CHAPTER_STATES[0]!, pose: { ...CHAPTER_STATES[0]!.pose } };
  // working loops: which one plays, its eased weight, and its own clock
  let loopCh = 0, loopW = 0, loopClock = 0;
  // idle orbit angle: grows while a chapter rests, unwinds when it is left
  let spin = 0, swayPhase = 0;
  let reduced = opts.reduced;
  let lastDraw = 0;
  let T = T_START;
  let intro = true; // the first build plays faster
  // dissolve for far jumps. The canvas starts hidden; the first frame tells
  // the page to fade it in (shownFade -1: nothing sent yet, see stage.ts)
  let cutting = false, fade = 1, shownFade = -1;
  const pose = { ...target.pose };
  let dusk = target.dusk, ghost = 0, overlay = 0;
  let layout: Layout = { shiftX: 0, shiftY: 0, zoom: 1 };
  // how much of the hero framing applies (1 on the hero, 0 from the first service)
  let heroGoal = 1, heroW = 1;
  let W = 1, H = 1;
  let active = false, raf = 0, last = performance.now(), clock = 0;
  // render on demand: the loop sleeps once nothing is moving, so a settled
  // model costs nothing while the page scrolls
  let dirty = true, sleeping = false;
  const wake = () => {
    dirty = true;
    if (active && sleeping) {
      sleeping = false;
      last = performance.now();
      raf = frame(tick);
    }
  };
  const frameTimes: number[] = [];

  // Fits the model into a part of the canvas: the camera distance and view
  // offset are solved so the model's outline (taken as a vertical cylinder
  // round the shown chapter's footprint, see fitBox) fills it. The distance
  // comes from the chapter's resting angle, so it holds still through the
  // idle turn; only the centring follows the live angle.
  const fitCam = new THREE.PerspectiveCamera(30, 1, 1, 600);
  const fitPts = Array.from({ length: 32 }, () => new THREE.Vector3());
  const fitOut = { d: 0, sx: 0, sy: 0 };
  const ol = { x0: 0, x1: 0, y0: 0, y1: 0 };
  // the outline's bounds in clip coordinates from a camera at (d, az, el);
  // false if part of it is behind the camera
  function outline(d: number, az: number, el: number) {
    const ce = Math.cos(el);
    fitCam.position.set(pose.tx + Math.sin(az) * ce * d, pose.ty + Math.sin(el) * d, pose.tz + Math.cos(az) * ce * d);
    fitCam.lookAt(pose.tx, pose.ty, pose.tz);
    fitCam.updateMatrixWorld();
    ol.x0 = ol.y0 = Infinity;
    ol.x1 = ol.y1 = -Infinity;
    for (const p of fitPts) {
      const v = _v.copy(p).applyMatrix4(fitCam.matrixWorldInverse);
      if (v.z > -fitCam.near) return false;
      v.applyMatrix4(fitCam.projectionMatrix);
      ol.x0 = Math.min(ol.x0, v.x); ol.x1 = Math.max(ol.x1, v.x);
      ol.y0 = Math.min(ol.y0, v.y); ol.y1 = Math.max(ol.y1, v.y);
    }
    return true;
  }
  function fitTo(r: Rect, startD: number, az: number, el: number) {
    if (!fitReady) easeFitBox(1);
    const b = fitBox;
    if (b.isEmpty()) return null;
    const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
    const rad = Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      fitPts[k]!.set(cx + Math.cos(a) * rad, b.min.y, cz + Math.sin(a) * rad);
      fitPts[k + 16]!.set(cx + Math.cos(a) * rad, b.max.y, cz + Math.sin(a) * rad);
    }
    fitCam.aspect = W / H;
    fitCam.updateProjectionMatrix();
    // the space to fill, in clip coordinates (y up)
    const rx0 = r.left * 2 - 1, rx1 = r.right * 2 - 1;
    const ry0 = 1 - r.bottom * 2, ry1 = 1 - r.top * 2;
    let d = startD;
    for (let it = 0; it < 6; it++) {
      if (!outline(d, pose.az, pose.el)) { d *= 1.6; continue; }
      const s = Math.max((ol.x1 - ol.x0) / (rx1 - rx0), (ol.y1 - ol.y0) / (ry1 - ry0));
      if (Math.abs(s - 1) < 0.002) break;
      d *= s;
    }
    fitOut.d = d;
    // move the outline's centre, as seen now, to the centre of the space
    if (!outline(d, az, el)) outline(d, pose.az, pose.el);
    fitOut.sx = ((rx0 + rx1) / 2 - (ol.x0 + ol.x1) / 2) / 2;
    fitOut.sy = ((ry0 + ry1) / 2 - (ol.y0 + ol.y1) / 2) / 2;
    return fitOut;
  }
  const _v = new THREE.Vector3();
  const _rect: Rect = { top: 0, bottom: 0, left: 0, right: 0 };


  function applyCamera() {
    // keep the model filling the frame on tall screens
    const aspect = W / H;
    const fit = aspect < 1.3 ? Math.pow(1.3 / aspect, 0.72) : 1;
    const zoom = lerp(layout.zoom, layout.heroZoom ?? layout.zoom, heroW);
    let shiftY = lerp(layout.shiftY, layout.heroShiftY ?? layout.shiftY, heroW);
    let shiftX = layout.shiftX;
    let d = pose.dist * fit * zoom;
    // a slow drift around the model while a chapter rests
    const az = pose.az + spin;
    const elv = pose.el + Math.sin(loopClock * 0.17 + 1) * 0.015 * loopW;
    if (layout.fit) {
      const a = layout.fit, b = layout.heroFit ?? a;
      _rect.top = lerp(a.top, b.top, heroW);
      _rect.bottom = lerp(a.bottom, b.bottom, heroW);
      _rect.left = lerp(a.left, b.left, heroW);
      _rect.right = lerp(a.right, b.right, heroW);
      // fitted at the live angle, so the model stays centred as it turns
      const f = fitTo(_rect, d, az, elv);
      if (f) {
        d = f.d;
        shiftX = f.sx;
        shiftY = f.sy;
      }
    }
    const ce = Math.cos(elv);
    camera.position.set(
      pose.tx + Math.sin(az) * ce * d,
      pose.ty + Math.sin(elv) * d,
      pose.tz + Math.cos(az) * ce * d,
    );
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    camera.setViewOffset(W, H, -shiftX * W, shiftY * H, W, H);
  }

  const C_DAY_SKY = new THREE.Color("#f3efe6"), C_DUSK_SKY = new THREE.Color("#6f83a8");
  const C_DAY_SUN = new THREE.Color("#fff3e2"), C_DUSK_SUN = new THREE.Color("#b9c6e8");
  function applyLighting() {
    const day = 1 - dusk;
    // daylight: warm sun, soft sky. dusk ("blue hour"): cool, dim sky and
    // a low warm rim so the lit interiors carry the image
    hemi.intensity = lerp(0.42, 1.25, day);
    hemi.color.copy(C_DUSK_SKY).lerp(C_DAY_SKY, day);
    sun.intensity = lerp(0.55, 2.7, day);
    sun.color.copy(C_DUSK_SUN).lerp(C_DAY_SUN, day);
    const sa = lerp(0.62, 0.95, day);
    sun.position.set(Math.cos(sa) * 34 + 10, Math.sin(sa) * 60, 38);
    rim.intensity = dusk * 1.25;
    scene.environmentIntensity = lerp(0.2, 0.55, day);
    renderer.toneMappingExposure = lerp(1.15, 1.05, day);
    // lit while finished; the lights go out as dismantling starts
    const builtLights = T < 1 ? clamp(1 - T / 0.25) : clamp((T - 6.4) / 0.6);
    model.setLights(builtLights * lerp(0.35, 3.0, dusk));
  }

  const near = (a: number, b: number, e: number) => Math.abs(a - b) < e;
  function tick(now: number) {
    const tp = target.pose;
    const moving =
      cutting || fade < 1 || T !== target.T ||
      !near(pose.az, tp.az, 1e-4) || !near(pose.el, tp.el, 1e-4) || !near(pose.dist, tp.dist, 0.01) ||
      !near(pose.tx, tp.tx, 0.005) || !near(pose.ty, tp.ty, 0.005) || !near(pose.tz, tp.tz, 0.005) ||
      !near(dusk, target.dusk, 1e-3) || !near(ghost, target.ghost, 1e-3) || !near(overlay, target.overlay, 1e-3) ||
      !near(heroW, heroGoal, 1e-3) || !fitSettled;
    const loopGoal = reduced || intro ? 0 : target.loopW;
    const looping = loopW > 0.002 || loopGoal > 0 || spin !== 0;
    if (!moving && !dirty && !looping) {
      sleeping = true;
      return;
    }
    raf = frame(tick);
    // only a loop and a slow orbit running: 30 fps is plenty and halves
    // the cost (the quicker contact orbit keeps full rate)
    if (!moving && !dirty && target.spin < 0.1 && now - lastDraw < 30) return;
    lastDraw = now;
    dirty = false;
    // the first frame stamp can be a little before the wake time
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    clock += dt;
    // loops fade in on a resting chapter; switching chapter fades the old
    // loop out completely before the new one starts
    {
      const goal = target.loop === loopCh ? loopGoal : 0;
      const kl = 1 - Math.exp(-dt * (goal > loopW ? 1.6 : 5));
      loopW += (goal - loopW) * kl;
      if (Math.abs(goal - loopW) < 0.002) loopW = goal;
      if (target.loop !== loopCh && loopW < 0.01) {
        loopCh = target.loop;
        loopW = 0;
      }
      if (loopW > 0) loopClock += dt;
      // orbit while resting; once the chapter is left, turn back the short way
      const resting = target.loop === loopCh && loopGoal > 0;
      if (resting && target.sway > 0) {
        swayPhase += (dt * target.spin * loopW) / target.sway;
        const want = target.sway * Math.sin(swayPhase);
        spin += (want - spin) * (1 - Math.exp(-dt * 2));
      } else if (resting) {
        spin += dt * target.spin * loopW;
        if (spin > Math.PI) spin -= Math.PI * 2;
      } else {
        swayPhase = 0;
        if (spin > Math.PI) spin -= Math.PI * 2;
        spin += (0 - spin) * (1 - Math.exp(-dt * 2.6));
        if (Math.abs(spin) < 1e-4) spin = 0;
      }
    }
    frameTimes.push(dt);
    if (frameTimes.length > 60) frameTimes.shift();

    // build clock: one stage at its own pace; faster when far from target.
    // Far jumps (not the intro) dissolve instead of fast-forwarding.
    // T_END and 0 show the same scene: leaving the finished building for
    // dismantling jumps across, coming back rebuilds down to 0 and jumps back
    if (target.T < 1 && T === T_END && !intro) T = 0;
    let goal = target.T;
    if (goal === T_END && T <= 1 && !intro) {
      if (T === 0) T = T_END;
      else goal = 0;
    }
    if (allReady && !cutting && !intro && Math.abs(goal - T) > 2.2) cutting = true;
    if (cutting) {
      fade = Math.max(0, fade - dt / 0.22);
      if (fade === 0) {
        T = goal;
        cutting = false;
      }
    } else if (fade < 1) fade = Math.min(1, fade + dt / 0.5);
    if (fade !== shownFade) {
      shownFade = fade;
      onFade(fade);
    }
    // the build waits for its shaders (see allReady)
    if (allReady && !cutting && T !== goal) {
      const dir = Math.sign(goal - T);
      const stage = Math.min(STAGE_SECONDS.length - 1, Math.max(0, Math.floor(dir > 0 ? T : T - 1e-6)));
      const boost = Math.max(1, Math.abs(goal - T) / 1.6) * (dir < 0 ? 1.8 : 1) * (intro ? 2.6 : 1);
      const step = (dt / STAGE_SECONDS[stage]!) * boost;
      T = Math.abs(goal - T) <= step ? goal : T + dir * step;
      if (T === goal) intro = false;
    }
    // camera + lighting ease (critically damped feel, ~1.1s)
    const k = 1 - Math.exp(-dt * 3.2);
    heroW = near(heroW, heroGoal, 1e-3) ? heroGoal : lerp(heroW, heroGoal, k);
    fitSettled = easeFitBox(k);
    pose.az = lerp(pose.az, target.pose.az, k);
    pose.el = lerp(pose.el, target.pose.el, k);
    pose.dist = lerp(pose.dist, target.pose.dist, k);
    pose.tx = lerp(pose.tx, target.pose.tx, k);
    pose.ty = lerp(pose.ty, target.pose.ty, k);
    pose.tz = lerp(pose.tz, target.pose.tz, k);
    const k2 = 1 - Math.exp(-dt * 2.4);
    dusk = lerp(dusk, target.dusk, k2);
    ghost = lerp(ghost, target.ghost, k2);
    overlay = lerp(overlay, target.overlay, k2);

    applyCamera();

    model.update(T, clock);
    model.setLoop(loopCh, loopW, loopClock);
    model.setGhost(ghost);
    model.setOverlay(overlay);
    applyLighting();
    // everything compiled in the background: draw it all once (shadow
    // shaders, geometry), then the real frame over it
    if (compiled && !allReady) {
      warmUp(true);
      allReady = true;
    }
    renderer.render(scene, camera);
    // the first frame is drawn: build everything else from the next one on
    if (!background) frame(startBackground);
  }

  // The opening frame's shaders, built before the model is shown. That
  // frame is set up exactly as tick() sets it up; its shaders are handed to
  // the driver all at once, the environment is made while they compile, and
  // the frame is drawn once while the canvas is still hidden.
  if (parallel) {
    model.update(T, 0);
    model.setLoop(loopCh, loopW, loopClock);
    model.setGhost(ghost);
    model.setOverlay(overlay);
    applyLighting();
    scene.updateMatrixWorld();
    const drawn: THREE.Object3D[] = [];
    scene.traverseVisible((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh ? im.count > 0 : (o as THREE.Mesh).isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints) drawn.push(o);
    });
    // compileAsync takes a scene to compile; this stands in for one holding
    // just those objects (the lights come from the real scene)
    const opening = { traverse: (f: (o: THREE.Object3D) => void) => drawn.forEach(f), traverseVisible: () => {} } as unknown as THREE.Object3D;
    const compiling = renderer.compileAsync(opening, camera, scene);
    makeEnv();
    await compiling;
    warmUp(false);
  }

  const core: Core = {
    setDpr(d) {
      renderer.setPixelRatio(Math.min(d, dprCap));
      if (W && H) renderer.setSize(W, H, false);
      wake();
    },
    resize(w, h) {
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      if (w === W && h === H) return;
      W = w; H = h;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      wake();
    },
    setLayout(l) {
      layout = l;
      applyCamera();
      wake();
    },
    setReduced(on) {
      reduced = on;
      wake();
    },
    setState(s, instant) {
      // a jump (a section showing its own state at once) ends the intro.
      // Not object identity: from the worker every state arrives as a copy
      if (instant) intro = false;
      target = s;
      if (instant) {
        T = s.T;
        // stop a dissolve; it fades in from where it is
        cutting = false;
        if (shownFade >= 0) fade = shownFade;
        Object.assign(pose, s.pose);
        easeFitBox(1);
        dusk = s.dusk; ghost = s.ghost; overlay = s.overlay;
      }
      wake();
    },
    setActive(on) {
      if (on === active) return;
      active = on;
      cancelFrame(raf);
      sleeping = true;
      if (on) wake();
    },
    setProgress(p, instant) {
      // leaving the hero ends the fast intro build
      if (p > 0.05) intro = false;
      heroGoal = Math.max(0, Math.min(1, 1 - p));
      if (instant) heroW = heroGoal;
      stateAt(p, scrolled);
      core.setState(scrolled, instant);
    },
    stats() {
      const avg = frameTimes.reduce((a, b) => a + b, 0) / Math.max(1, frameTimes.length);
      const settled = T === target.T && Math.abs(pose.az - target.pose.az) < 0.01 && Math.abs(pose.dist - target.pose.dist) < 0.5;
      const bx = fitBox;
      return {
        fps: Math.round(1 / Math.max(avg, 1e-3)), T, settled: settled && sleeping, calls: renderer.info.render.calls, programs: renderer.info.programs?.length ?? 0,
        box: [...bx.min.toArray(), ...bx.max.toArray()].map((v) => Math.round(v * 10) / 10),
        fit: [fitOut.d, fitOut.sx, fitOut.sy, heroW, pose.az, spin, pose.tx, pose.ty, pose.tz].map((v) => Math.round(v * 1000) / 1000),
      };
    },
    dispose() {
      cancelFrame(raf);
      model.dispose();
      envRT?.dispose();
      renderer.dispose();
    },
  };
  return core;
}

/** Messages from the page to the stage (worker or not) */
export type StageMsg =
  | { type: "resize"; w: number; h: number }
  | { type: "dpr"; dpr: number }
  | { type: "layout"; l: Layout }
  | { type: "state"; s: ChapterState; instant?: boolean }
  | { type: "progress"; p: number; instant?: boolean }
  | { type: "active"; on: boolean }
  | { type: "reduced"; on: boolean }
  | { type: "dispose" };

export function handle(core: Core, m: StageMsg) {
  switch (m.type) {
    case "resize": return core.resize(m.w, m.h);
    case "dpr": return core.setDpr(m.dpr);
    case "layout": return core.setLayout(m.l);
    case "state": return core.setState(m.s, m.instant);
    case "progress": return core.setProgress(m.p, m.instant);
    case "active": return core.setActive(m.on);
    case "reduced": return core.setReduced(m.on);
    case "dispose": return core.dispose();
  }
}
