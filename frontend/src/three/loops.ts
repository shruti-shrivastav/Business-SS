/**
 * Small working loops, one per chapter, so a resting chapter never looks
 * frozen. They use the model's own language (pieces dropping in, spreading,
 * sinking, lifting off) instead of toy machines:
 *
 *   1 dismantling   chunks break off the remaining edge, fall, raise dust
 *   2 earthwork     strips of fresh fill drop in, spread, settle flush
 *   3 excavation    the pit floor is lifted out lane by lane
 *   4 piling        a pile is driven into the open section, blow by blow
 *   5-7 structure,  the tower crane slews and hoists a load of bars (steel
 *       MS work,    sections for the MS work)
 *       envelope
 *   8 interiors     rooms light up floor by floor, then go dark again
 *   9 PMC           a survey plane rises through every level
 *
 * `set(chapter, weight, time)` runs every frame. Weight (0..1) fades a loop
 * in when the scroll rests on its chapter and out as it moves on. Every
 * loop ends where it began, so nothing snaps back.
 */
import * as THREE from "three";

export interface LoopContext {
  root: THREE.Group;
  /** The crane's rotating part, the jib height and the trolley's x */
  craneJib: THREE.Object3D;
  jibY: number;
  hookX: number;
  mats: {
    steel: THREE.MeshStandardMaterial;
    slab: THREE.Material;
    rubble: THREE.Material;
    pile: THREE.MeshStandardMaterial;
  };
  /** Materials whose glow follows the interior floor-by-floor sweep */
  lit: THREE.MeshStandardMaterial[];
  overlayColor: string;
  /** Building top, the dismantling edge, pit floor and pile toe (model units) */
  top: number;
  edgeY: number;
  pitFloor: number;
  pileBottom: number;
}

export interface Loops {
  set(chapter: number, w: number, time: number): void;
  dispose(): void;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
const seg = (u: number, a: number, b: number) => clamp((u - a) / (b - a));

export function buildLoops(ctx: LoopContext): Loops {
  const owned: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  geos.push(unitBox);
  const make = (mat: THREE.Material) => {
    const m = new THREE.Mesh(unitBox, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.visible = false;
    ctx.root.add(m);
    return m;
  };

  /* ---------- 1 dismantling: chunks off the edge, dust where they land ---------- */
  const dustGeo = new THREE.IcosahedronGeometry(1, 1);
  geos.push(dustGeo);
  interface Chunk {
    m: THREE.Mesh;
    dust: THREE.Mesh[];
    dustMat: THREE.MeshBasicMaterial;
    x: number;
    z: number;
    dx: number;
    dz: number;
    size: [number, number, number];
    off: number;
    spin: number;
  }
  const chunks: Chunk[] = [];
  // along the front edge and the left side of what is still standing
  const spots: [number, number, number, number][] = [
    [-9, 8.6, 0, 1], [-3.5, 8.6, 0, 1], [2.5, 8.6, 0, 1], [8.5, 8.6, 0, 1],
    [-12.2, 4.5, -1, 0], [-12.2, -1.5, -1, 0], [-12.2, -6, -1, 0], [5.5, 8.6, 0, 1],
  ];
  spots.forEach(([x, z, dx, dz], i) => {
    const m = make(i % 3 === 1 ? ctx.mats.rubble : ctx.mats.slab);
    const dust: THREE.Mesh[] = [];
    const dustMat = new THREE.MeshBasicMaterial({ color: "#cfc4b3", transparent: true, opacity: 0, depthWrite: false });
    owned.push(dustMat);
    for (let k = 0; k < 3; k++) {
      const d = new THREE.Mesh(dustGeo, dustMat);
      d.visible = false;
      d.renderOrder = 5;
      ctx.root.add(d);
      dust.push(d);
    }
    chunks.push({
      m, dust, dustMat, x, z, dx, dz,
      size: [0.9 + (i % 3) * 0.45, 0.32 + (i % 2) * 0.2, 0.7 + ((i + 1) % 3) * 0.3],
      off: (i * 0.37) % 1,
      spin: (i % 2 ? 1 : -1) * (1.6 + (i % 3) * 0.5),
    });
  });
  function dismantling(t: number, w: number) {
    for (const c of chunks) {
      const u = (t / 3.4 + c.off) % 1;
      const [sx, sy, sz] = c.size;
      const y0 = ctx.edgeY + sy / 2;
      // break off (0-0.1), fall (0.1-0.42), settle into the rubble (0.42-0.55)
      const brk = seg(u, 0, 0.1), fall = seg(u, 0.1, 0.42), gone = seg(u, 0.42, 0.55);
      const k = smooth(brk) * (1 - smooth(gone)) * w;
      c.m.visible = k > 0.01;
      if (c.m.visible) {
        const out = 0.4 * smooth(brk) + 1.3 * fall;
        c.m.position.set(c.x + c.dx * out, y0 + 0.15 * smooth(brk) - (y0 - sy / 2) * fall * fall, c.z + c.dz * out);
        c.m.rotation.set(fall * c.spin, 0.3, fall * c.spin * 0.6);
        c.m.scale.set(sx * k, sy * k, sz * k);
      }
      // low dust cloud on impact: spreads along the ground and thins out
      const puff = seg(u, 0.4, 0.85);
      const e = 1 - (1 - puff) * (1 - puff);
      c.dustMat.opacity = 0.16 * w * Math.sin(Math.PI * Math.min(1, puff * 1.6 + 0.0001)) ** 0.6 * (1 - puff);
      c.dust.forEach((d, i) => {
        d.visible = puff > 0 && puff < 1 && w > 0.01;
        if (!d.visible) return;
        const r = (0.4 + e * (1.3 + i * 0.35)) * (0.85 + i * 0.1);
        const side = (i - 1) * (0.5 + e * 0.9);
        d.position.set(c.x + c.dx * 1.7 + side * Math.abs(c.dz), 0.1 + e * 0.35, c.z + c.dz * 1.7 + side * Math.abs(c.dx));
        d.scale.set(r, r * 0.38, r);
      });
    }
  }
  function hideDismantling() {
    for (const c of chunks) {
      c.m.visible = false;
      c.dust.forEach((d) => (d.visible = false));
    }
  }

  /* ---------- 2 earthwork: fill dropped in, spread, compacted flush ---------- */
  const fillMat = new THREE.MeshStandardMaterial({ color: "#8a785f", roughness: 1 });
  owned.push(fillMat);
  const lanes = [-6, -2, 2, 6];
  const fills = lanes.map(() => make(fillMat));
  function earthwork(t: number, w: number) {
    fills.forEach((m, i) => {
      const u = (t / 6 + i * 0.25) % 1;
      const th = 0.4;
      const drop = seg(u, 0, 0.12), spread = seg(u, 0.12, 0.45), sink = seg(u, 0.6, 0.92);
      const vis = drop > 0 && sink < 1 && w > 0.01;
      m.visible = vis;
      if (!vis) return;
      const fromLeft = i % 2 === 0;
      const len = 4 + 20 * smooth(spread);
      const x0 = fromLeft ? -12 : 12 - len;
      const y = (1 - smooth(drop)) * 3 - th * smooth(sink);
      const k = Math.max(0.05, Math.min(1, smooth(drop) * 1.4) * w);
      m.position.set(x0 + len / 2, y + th / 2, lanes[i]!);
      m.scale.set(len, th * k, 3.6 * k);
    });
  }

  /* ---------- 3 excavation: the pit floor lifted out, lane by lane ---------- */
  const digMat = new THREE.MeshStandardMaterial({ color: "#6e5e4c", roughness: 1 });
  owned.push(digMat);
  const digs = [-7.5, -2.5, 2.5, 7.5].flatMap((z) => [-10.5, -3.5, 3.5, 10.5].map((x) => ({ m: make(digMat), x, z })));
  function excavation(t: number, w: number) {
    digs.forEach((d, i) => {
      const lane = Math.floor(i / 4), col = i % 4;
      const u = (t / 8 + lane * 0.25 + col * 0.045) % 1;
      const th = 0.6;
      const loosen = seg(u, 0, 0.18), lift = seg(u, 0.22, 0.5);
      const vis = loosen > 0 && lift < 1 && w > 0.01;
      d.m.visible = vis;
      if (!vis) return;
      // rises out of the floor, then is lifted away and shrinks
      const y = ctx.pitFloor - th + th * smooth(loosen) * 1.15 + lift * lift * 9;
      const k = (1 - smooth(lift)) * w;
      d.m.position.set(d.x, y + th / 2, d.z);
      d.m.rotation.set(lift * 0.3 * (col % 2 ? 1 : -1), 0, lift * 0.25);
      d.m.scale.set(6.4 * k, th * Math.max(0.05, k), 4.6 * k);
    });
  }

  /* ---------- 4 piling: one pile driven into the open section ---------- */
  const pileMat = ctx.mats.pile.clone();
  pileMat.transparent = true;
  const hammerMat = ctx.mats.steel.clone();
  hammerMat.transparent = true;
  owned.push(pileMat, hammerMat);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 18, 1).translate(0, 0.5, 0);
  geos.push(cylGeo);
  const pile = new THREE.Mesh(cylGeo, pileMat);
  pile.castShadow = true;
  pile.visible = false;
  ctx.root.add(pile);
  const hammer = make(hammerMat);
  const PILE_X = 3, PILE_Z = 5.3, BLOWS = 12;
  function piling(t: number, w: number) {
    const len = ctx.pitFloor + 0.25 - ctx.pileBottom;
    const start = ctx.pitFloor - 1.5; // toe just into the ground
    const travel = start - ctx.pileBottom;
    const u = (t / 9) % 1;
    // appear (0-0.08), driven (0.08-0.8), rest, fade (0.9-1)
    const drive = seg(u, 0.08, 0.8);
    const blow = drive * BLOWS;
    const n = Math.floor(blow), f = blow - n;
    // each blow: hammer rises, falls, and the pile steps down on impact
    const stepped = drive >= 1 ? 1 : (n + smooth(seg(f, 0.72, 0.8))) / BLOWS;
    const toe = start - travel * stepped;
    const fade = smooth(seg(u, 0, 0.08)) * (1 - smooth(seg(u, 0.9, 1))) * w;
    pile.visible = hammer.visible = fade > 0.01;
    if (!pile.visible) return;
    pileMat.opacity = hammerMat.opacity = fade;
    pile.position.set(PILE_X, toe, PILE_Z);
    pile.scale.set(0.75, len, 0.75);
    const lift = drive >= 1 ? 0 : f < 0.72 ? Math.sin((f / 0.72) * Math.PI * 0.5) * 1.6 : 1.6 * (1 - seg(f, 0.72, 0.8));
    hammer.position.set(PILE_X, toe + len + 0.9 + lift, PILE_Z);
    hammer.scale.set(1.2, 1.8, 1.2);
  }

  /* ---------- 5-7 crane hoist: cable, hook block and a load of bars ---------- */
  const hoist = new THREE.Group();
  hoist.position.set(ctx.hookX, ctx.jibY - 0.3, 0);
  const cableGeo = new THREE.BoxGeometry(0.05, 1, 0.05).translate(0, -0.5, 0);
  geos.push(cableGeo);
  const cable = new THREE.Mesh(cableGeo, ctx.mats.steel);
  const hookBlock = new THREE.Group();
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) => {
    const m = new THREE.Mesh(unitBox, ctx.mats.steel);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    m.castShadow = true;
    hookBlock.add(m);
  };
  part(0.8, 0.9, 0.6, 0, -0.45, 0);
  part(0.04, 1.8, 0.04, 0.75, -1.7, 0, 0.55);
  part(0.04, 1.8, 0.04, -0.75, -1.7, 0, -0.55);
  for (let i = 0; i < 5; i++) part(4.2, 0.16, 0.16, 0, -2.6 - (i % 2) * 0.16, -0.32 + i * 0.16);
  hoist.add(cable, hookBlock);
  ctx.craneJib.add(hoist);
  const setHook = (len: number) => {
    cable.scale.y = len;
    hookBlock.position.y = -len;
  };
  setHook(12);

  /* ---------- 8 interiors: rooms light up floor by floor ---------- */
  const sweep = { uSweep: { value: 1000 }, uSweepAmt: { value: 0 } };
  for (const m of ctx.lit) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uSweep = sweep.uSweep;
      sh.uniforms.uSweepAmt = sweep.uSweepAmt;
      sh.vertexShader = "varying float vSweepY;\n" + sh.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
#ifdef USE_INSTANCING
  vSweepY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;
#else
  vSweepY = (modelMatrix * vec4(transformed, 1.0)).y;
#endif`,
      );
      sh.fragmentShader = "varying float vSweepY;\nuniform float uSweep;\nuniform float uSweepAmt;\n" + sh.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
  totalEmissiveRadiance *= mix(1.0, clamp((uSweep - vSweepY) / 2.5 + 0.5, 0.0, 1.0), uSweepAmt);`,
      );
    };
    m.needsUpdate = true;
  }

  /* ---------- 9 PMC: survey plane ---------- */
  const scanMat = new THREE.MeshBasicMaterial({ color: ctx.overlayColor, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const edgeMat = new THREE.LineBasicMaterial({ color: ctx.overlayColor, transparent: true, opacity: 0 });
  owned.push(scanMat, edgeMat);
  const scanGeo = new THREE.BoxGeometry(27, 0.05, 19.5);
  const edgeGeo = new THREE.EdgesGeometry(scanGeo);
  geos.push(scanGeo, edgeGeo);
  const scan = new THREE.Mesh(scanGeo, scanMat);
  scan.add(new THREE.LineSegments(edgeGeo, edgeMat));
  scan.position.set(0, 0, 0.3);
  scan.renderOrder = 11;
  scan.visible = false;
  ctx.root.add(scan);

  return {
    set(ch, w, t) {
      if (ch === 1 && w > 0.01) dismantling(t, w);
      else hideDismantling();

      if (ch === 2) earthwork(t, w);
      else fills.forEach((m) => (m.visible = false));

      if (ch === 3) excavation(t, w);
      else digs.forEach((d) => (d.m.visible = false));

      if (ch === 4) piling(t, w);
      else pile.visible = hammer.visible = false;

      // crane: hoisting through structure, MS work and envelope, slow slew otherwise
      const hw = ch >= 5 && ch <= 7 ? w : 0;
      setHook(12 - hw * (4.5 - 4.5 * Math.cos(t * 0.55)));
      ctx.craneJib.rotation.y = -0.15 + Math.sin(t * 0.16) * 0.55 * (0.4 + hw * 0.6);

      // interiors: lights come on floor by floor, hold, go off top-down
      if (ch === 8 && w > 0.01) {
        const u = (t / 9) % 1;
        const lo = -3, hi = ctx.top + 3;
        sweep.uSweep.value = u < 0.5 ? lo + (hi - lo) * smooth(u / 0.5) : u < 0.7 ? hi : hi - (hi - lo) * smooth((u - 0.7) / 0.3);
        sweep.uSweepAmt.value = w;
      } else sweep.uSweepAmt.value = 0;

      const showScan = ch === 9 && w > 0.01;
      scan.visible = showScan;
      if (showScan) {
        const u = (t / 5.5) % 1;
        scan.position.y = 0.3 + (ctx.top - 0.3) * smooth(u);
        const fade = Math.min(1, u * 8, (1 - u) * 8);
        scanMat.opacity = 0.16 * w * fade;
        edgeMat.opacity = 0.9 * w * fade;
      }
    },
    dispose() {
      owned.forEach((m) => m.dispose());
      geos.forEach((g) => g.dispose());
    },
  };
}
