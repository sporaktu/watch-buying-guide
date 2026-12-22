// Calibre 115, the dial side: main plate with the barrel bridge, the bridges on it, the barrel with its spring, the wheels
// under the hands, the power reserve's train, the setting parts at 5 and the balance's cover with its shock setting.
// Outlines and places: movement-front-shapes.js, traced on photographs. Heights are the watch's z, mm.
// The balance itself, its escapement and everything behind z 3.6 (but the barrel) are in movement-back.js.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { plate, crossings, ringPts, screw } from '../../kit/finishes.js';
import { tile } from './finish.js';
import { AT } from './dims.js';
import * as S from './movement-front-shapes.js';

/** Blasted faces: these bridges are finer than the dial, so their pits are drawn 2.4 times smaller than the kit's map. */
const fine = g => { tile(g); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.4, u.getY(i) * 2.4); return g; };
/** A polished flat is never quite flat: its normals lean outward a little from the middle, so it carries more than one tone.
 *  The lean stays under 0.09, so that shade.js still takes the face for a flat one. */
function belly(g) {
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), lean = 0.09 / g.boundingBox.min.distanceTo(c), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.set((P.getX(i) - c.x) * lean, (P.getY(i) - c.y) * lean, 1).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
/** A kit finish lives in the material's onBeforeCompile, which three.js leaves behind when a material is cloned (shade.js clones them all). */
const graved = m => {
  const plainClone = m.clone;
  m.clone = function () { const t = plainClone.call(this); t.onBeforeCompile = this.onBeforeCompile; t.customProgramCacheKey = this.customProgramCacheKey; t.defines = { ...this.defines }; return t; };
  return m;
};
const loose = g => (g.index ? g.toNonIndexed() : g);
const plain = g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };

/** plate() gives wall and bevel in one piece; here they take different metals, so they are parted by the lean of the normal. */
function parted(g) {
  const n = g.attributes.normal, take = { wall: [], bevel: [] };
  for (let i = 0; i < n.count; i += 3) (Math.max(n.getZ(i), n.getZ(i + 1), n.getZ(i + 2)) < 0.01 ? take.wall : take.bevel).push(i, i + 1, i + 2);
  const cut = list => {
    const out = new THREE.BufferGeometry();
    for (const [k, a] of Object.entries(g.attributes)) {
      const v = new Float32Array(list.length * a.itemSize);
      list.forEach((q, i) => { for (let c = 0; c < a.itemSize; c++) v[i * a.itemSize + c] = a.array[q * a.itemSize + c]; });
      out.setAttribute(k, new THREE.BufferAttribute(v, a.itemSize));
    }
    return out;
  };
  return { wall: cut(take.wall), bevel: cut(take.bevel) };
}
/** The same flat face looking down, at height z: undersides are seen through the back glass. */
function under(top, z) {
  const g = top.clone(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) { P.setZ(i, z); N.setXYZ(i, 0, 0, -1); }
  for (let i = 0; i < P.count; i += 3) for (const a of [P, U]) for (let c = 0; c < a.itemSize; c++) {
    const q = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = q;
  }
  return g;
}
/** A band w wide along a line of points; closed: the two edges come back as outline and hole. */
function band(line, w, closed = false) {
  const n = line.length, L = [], Q = [];
  line.forEach((p, i) => {
    const a = line[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = line[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2;
    L.push([p[0] + x, p[1] + y]); Q.push([p[0] - x, p[1] - y]);
  });
  return closed ? { outline: Q, hole: L } : { outline: L.concat(Q.reverse()) };
}
/** A smooth line through the points (Catmull-Rom). */
function smooth(p, steps = 6) {
  const out = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let s = 0; s < steps; s++) { const t = s / steps; out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  }
  out.push(p[p.length - 1]); return out;
}
/** Teeth with rounded tips, as cut for a watch's wheels. */
function toothed(r, n, depth) {
  const out = [], p = TAU / n;
  for (let i = 0; i < n; i++) for (const [q, a] of [[r - depth, -0.27], [r - depth * 0.45, -0.21], [r - depth * 0.1, -0.1], [r, 0], [r - depth * 0.1, 0.1], [r - depth * 0.45, 0.21], [r - depth, 0.27]]) out.push([q * Math.cos((i + a) * p), q * Math.sin((i + a) * p)]);
  return out;
}

// How much of shade.js's darkening each metal takes (1 when not named). Polished and grained parts mirror the light that falls past them,
// so on the photographs they stay bright in the depth where a blasted face goes dark. Judged beside ww_HighRes_10019.jpg.
const SHADE = { spring: 0.3, wheel: 0.45, drum: 0.5, steel: 0.2, gold: 0.5, ruby: 0.5, dish: 0.4 };

// The spring. q is (length / 2 pi) of the ribbon in mm squared, so that a zone from r0 to r1 with n turns a mm holds n (r1^2 - r0^2) / 2 of it.
const COIL = { in: 1.72, out: 8.8, z0: 1.35, z1: 4.32, thick: 0.12, pack: 0.135, q: 140, steps: 1700 };
/** Turns counted inward from the wall, against radius, with `days` left: packed at the wall when run down, round the arbor when wound,
 *  evenly spread at 6.25 days. There g10034.jpg shows 22 coils from r 2.7 to 8.8, 0.30 apart inside and 0.25 outside; here they are 0.29. */
function coilZones(days) {
  const f = Math.min(1, Math.max(0, days / 10)), k = COIL, lo = Math.min(1, f / 0.625), hi = Math.max(0, (f - 0.625) / 0.375);
  const wall = 0.93 - 0.78 * lo - 0.12 * hi, core = 0.82 * hi, dense = 1 / k.pack;
  const b = Math.sqrt(k.out ** 2 - 2 * wall * k.q / dense), a = Math.sqrt(k.in ** 2 + 2 * core * k.q / dense), mid = (1 - wall - core) * k.q * 2 / (b * b - a * a);
  return [[k.out, b, dense], [b, a, mid], [a, k.in, dense]];
}
function makeSpring() {
  const n = COIL.steps, h = COIL.thick / 2, s = 0.028;
  // across the ribbon, from the outer foot over the top to the inner foot and back under: [side, height, normal outward, normal up]
  const prof = [[h, COIL.z0, 1, 0], [h, COIL.z1 - s, 1, 0], [h, COIL.z1 - s, 0.8, 0.6], [0, COIL.z1, 0, 1], [-h, COIL.z1 - s, -0.8, 0.6], [-h, COIL.z1 - s, -1, 0], [-h, COIL.z0, -1, 0], [-h, COIL.z0, 0, -1], [h, COIL.z0, 0, -1]];
  // the ribbon's sides stand in each other's shade: only the rolled edges catch the light, as thin lines with dark between
  const shade = [0.12, 1, 1, 1, 1, 1, 0.12, 0.8, 0.8];
  const m = prof.length, P = new Float32Array((n + 1) * m * 3), N = new Float32Array(P.length), U = new Float32Array((n + 1) * m * 2), C = new Float32Array(P.length), idx = [];
  for (let i = 0; i < C.length; i++) C[i] = shade[Math.floor(i / 3) % m];
  for (const list of [[0, 5], [2, 3, 7]]) for (let i = 0; i < n; i++) for (const j of list) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(idx);
  g.addGroup(0, n * 12, 0); g.addGroup(n * 12, n * 18, 1);   // the sides, then the edges: two metals
  const set = days => {
    const zones = coilZones(days), turns = zones.map(([a, b, d]) => (a - b) * d), all = turns[0] + turns[1] + turns[2];
    for (let i = 0; i <= n; i++) {
      let t = all * i / n, r = COIL.in;
      for (let k = 0; k < 3; k++) { if (t <= turns[k] || k === 2) { r = zones[k][0] - t / zones[k][2]; break; } t -= turns[k]; }
      const a = 2.2 + TAU * all * i / n, c = Math.cos(a), e = Math.sin(a);
      for (let j = 0; j < m; j++) {
        const [d, z, nr, nz] = prof[j], v = (i * m + j) * 3;
        P[v] = (r + d) * c; P[v + 1] = (r + d) * e; P[v + 2] = z; N[v] = nr * c; N[v + 1] = nr * e; N[v + 2] = nz;
        const w = (i * m + j) * 2; U[w] = i / 40; U[w + 1] = z / 9;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 2.8), 9.4);
  return { geometry: g, set };
}

export function buildFront({ F, frozen, state }) {
  const group = new THREE.Group(); group.name = 'calibre front';
  const own = [], keep = m => { own.push(m); return m; };
  // these stones are pink-violet, not the kit's red: a clear stone gives its own colour back and mirrors the room only weakly
  const ruby = keep(new THREE.MeshPhysicalMaterial({ color: 0x561a4c, metalness: 0, roughness: 0.1, ior: 1.77, clearcoat: 0.35, clearcoatRoughness: 0.05, emissive: 0x38112f, emissiveIntensity: 0.5, specularIntensity: 0.6, envMapIntensity: 0.45 }));
  const dish = keep(ruby.clone()); dish.color.set(0x8a3a80); dish.emissive.set(0x5a1f52);   // the oil sink round the pivot is lighter
  ruby.name = 'ruby'; dish.name = 'ruby dish';
  const mats = {
    top: F.bridge, bevel: F.edge, wall: F.bridgeWall, steel: F.steel, dark: F.steelDark, gold: F.giltEdge, ruby, dish,
    slot: keep(new THREE.MeshStandardMaterial({ color: 0x6e6e71, metalness: 0.8, roughness: 0.5 })),   // cut steel: a middle grey on the maker's picture, not a black line
  };
  const wheelFace = { gilt: keep(graved(F.fin.grain({ color: 0xe8bf68, roughness: 0.3, glare: 0.6, envMapIntensity: 1.25 }))), steel: keep(graved(F.fin.grain({ color: 0xe4e4e4, roughness: 0.3, glare: 0.8, envMapIntensity: 1.35 }))), drum: keep(graved(F.fin.grain({ color: 0x9b9893, roughness: 0.38 }))) };
  wheelFace.gilt.name = 'gold grain'; wheelFace.steel.name = 'steel grain'; wheelFace.drum.name = 'drum grain';
  const ribbon = keep(new THREE.MeshPhysicalMaterial({ color: 0xcfd0d1, metalness: 1, roughness: 0.3, vertexColors: true }));
  // seen at a flat angle a metal mirrors all it meets, whatever its colour; in the shade between two coils there is nothing to mirror
  const ribbonSide = keep(new THREE.MeshPhysicalMaterial({ color: 0x58585b, metalness: 0, roughness: 0.5, specularIntensity: 0.35, vertexColors: true }));
  ribbon.name = 'coil edge'; ribbonSide.name = 'dark coil side'; mats.slot.name = 'dark slot';
  const heap = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (k, g) => heap[k].push(plain(loose(g)));

  /** A plate or bridge: blasted face, bright bevel, darker walls, and its underside. */
  const slab = (outline, holes, z0, z1, { bevel = 0.09, holeBevel = bevel, face = 'top', edge = 'bevel', wall = 'wall', below = true } = {}) => {
    const p = plate(outline, { holes, z0, z1, bevel, holeBevel }), e = parted(p.edge);
    if (below) put(face, face === 'top' ? fine(under(plate(outline, { holes, z0, z1: z0 + 0.01, bevel: 0 }).top, z0)) : under(plate(outline, { holes, z0, z1: z0 + 0.01, bevel: 0 }).top, z0));
    put(face, face === 'top' ? fine(p.top) : belly(p.top)); put(edge, e.bevel); if (e.wall.attributes.position.count) put(wall, e.wall);
  };
  const turned = (k, at, runs, segs = 36) => { const g = lathe(runs, { segs }); g.translate(at[0], at[1], 0); put(k, g); };
  /** A pin with a polished, slightly domed end at z. */
  const pin = (at, r, z, foot, k = 'steel') => turned(k, at, [[[0.001, foot], [r, foot]], [[r, foot], [r, z - 0.05]], [[r, z - 0.05], [r - 0.04, z - 0.01]], [[r - 0.04, z - 0.01], [r * 0.6, z], [0.001, z + 0.012]]], 28);
  /** The blind end of a hole: its inside, floor, and the outside of the boss it is bored in. */
  const cup = (at, r, z1, z0) => turned('dark', at, [[[0.001, z0 - 0.06], [r + 0.12, z0 - 0.06]], [[r + 0.12, z0 - 0.06], [r + 0.12, z1]], [[r, z1], [r, z0]], [[r, z0], [0.001, z0]]], 28);
  /** A slotted screw in a turned, sunk ring. */
  const sunk = (at, R, r, z, deg) => {
    turned('bevel', at, [[[R + 0.01, z - 0.02], [R - 0.05, z + 0.004], [R - 0.09, z - 0.03]], [[R - 0.09, z - 0.03], [r + 0.03, z - 0.2]]], 48);
    turned('wall', at, [[[r + 0.05, z - 0.19], [r + 0.03, z - 0.5]], [[0.001, z - 0.5], [R + 0.05, z - 0.5]]], 40);
    turned('dark', at, [[[r + 0.08, z - 0.46], [r - 0.05, z - 0.46]]], 32);   // the dark line round the screw's head
    const s = screw(at, r, z - 0.45, z - 0.05, deg, { slot: 0.14, bevel: 0.05 }); put('steel', s.head); put('slot', s.slot);
  };
  /** A clear stone in a plate at z: its bright ring, the stone and the polished pivot in it. */
  const stone = (at, r, z, pivot) => {
    turned('bevel', at, [[[r + 0.06, z - 0.02], [r + 0.03, z + 0.012], [r, z - 0.02]], [[r, z - 0.02], [r - 0.02, z - 0.12]]], 44);
    turned('ruby', at, [[[r, z - 0.12], [r * 0.93, z - 0.045], [r * 0.8, z - 0.03], [r * 0.7, z - 0.035]], [[0.001, z - 0.42], [r + 0.1, z - 0.42]]], 44);
    turned('dish', at, [[[r * 0.7, z - 0.035], [pivot + 0.1, z - 0.16], [pivot * 0.9, z - 0.24]]], 44);
    pin(at, pivot, z - 0.1, z - 0.6);
  };

  // --- the main plate with its barrel bridge, its skirt, and the lower ledges ---
  const mainHoles = [...S.MAIN.plate.holes, S.ring(AT.barrel, 0.92, 44), ...Object.values(S.MAIN_HOLES).map(h => S.ring(h.at, h.r, 28))];
  slab(S.MAIN.plate.outline, mainHoles, 5.22, 5.8);
  { // the skirt under the rim stops where the barrel comes out to it, from 66 to 131 degrees
    const g = lathe([[[15.55, 5.24], [15.55, 3.45]], [[15.55, 3.45], [16.85, 3.45]], [[16.85, 3.45], [16.85, 5.3]]], { segs: 110, phi0: 131 * DEG, phiLen: 295 * DEG }); put('wall', g);
    for (const [a, s] of [[131, 1], [66, -1]]) {   // its two cut ends
      const c = Math.cos(a * DEG), e = Math.sin(a * DEG), q = new THREE.BufferGeometry(), P = [], N = [];
      for (const [x, z] of s > 0 ? [[15.55, 3.45], [16.85, 5.3], [15.55, 5.3], [15.55, 3.45], [16.85, 3.45], [16.85, 5.3]] : [[15.55, 3.45], [15.55, 5.3], [16.85, 5.3], [15.55, 3.45], [16.85, 5.3], [16.85, 3.45]]) { P.push(x * c, x * e, z); N.push(e * s, -c * s, 0); }
      q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); put('wall', q);
    }
  }
  for (const h of Object.values(S.MAIN_HOLES)) { if (h.pin) pin(h.at, h.pin, 5.8 - h.sink, 3.5); if (h.pin || h.blind) cup(h.at, h.r, h.blind ? 5.4 : 5.25, h.blind ? 5.32 : 4.6); }
  slab(S.LOW.left.outline, [], 3.5, 4.1); slab(S.LOW.right.outline, S.LOW.right.holes, 3.5, 4.1); slab(S.LOW.step.outline, [], 3.5, 4.75);
  stone(AT.barrel, 0.9, 5.8, 0.4);

  // --- the bridge over train and balance, with the shock setting ---
  const M = S.MIDDLE, six = 6.5;
  slab(M.bridge.outline, [...M.bridge.holes, ...['rubySix', 'rubyFive', 'bore', 'holeL', 'holeR'].map(k => S.ring(M[k].at, M[k].r, 40))], 6.15, six);
  slab(S.round([[2.55, -14.9, 0.1], [3.35, -14.9, 0.1], [3.05, -15.6, 0.1], [2.5, -15.7, 0.1]]), [], 5.7, 6.2, { bevel: 0, below: false });
  slab(S.round([[-5.5, -14.2, 0.1], [-4.4, -14.75, 0.1], [-4.4, -15.2, 0.1], [-5.6, -14.9, 0.1]]), [], 5.7, 6.2, { bevel: 0, below: false });
  stone(M.rubySix.at, M.rubySix.r - 0.05, six, 0.2); stone(M.rubyFive.at, M.rubyFive.r - 0.05, six, 0.14);
  for (const k of ['holeL', 'holeR']) { cup(M[k].at, M[k].r, 6.2, 5.75); pin(M[k].at, 0.17, 5.95, 5.7); }
  {
    const at = M.bore.at, r = M.bore.r;
    turned('wall', at, [[[r, 6.2], [r, 5.5]], [[0.001, 5.49], [r + 0.4, 5.49]], [[r + 0.4, 5.5], [r + 0.4, 6.2]]], 56);
    turned('steel', at, [[[1.12, 5.5], [1.12, 5.72]], [[1.12, 5.72], [1.07, 5.77], [0.95, 5.77], [0.9, 5.72]], [[0.9, 5.72], [0.88, 5.55]]], 56);
    turned('dark', at, [[[r, 5.52], [0.6, 5.52]]], 40);
    turned('ruby', at, [[[0.68, 5.55], [0.66, 5.64], [0.58, 5.68], [0.46, 5.685]], [[0.46, 5.685], [0.3, 5.62], [0.02, 5.6]]], 44);
    // the lyre spring: a gilt wire round the stone, drawn in at top and bottom, held by two ears
    const dip = (a, c) => Math.exp(-((((a - c + 540) % 360 - 180) / 24) ** 2)), wire = [];
    for (let a = 0; a < 360; a += 5) wire.push(S.pt(at, 0.78 - 0.24 * (dip(a, 90) + dip(a, 270)), a - 8));
    const w = band(wire, 0.1, true), p = plate(w.outline, { holes: [w.hole], z0: 5.66, z1: 5.8, bevel: 0.03 }); put('gold', p.top); put('gold', p.edge);
    for (const a of [-8, 172]) { const e = plate(S.round([S.pt(at, 0.76, a - 14), S.pt(at, 1.0, a - 9), S.pt(at, 1.0, a + 9), S.pt(at, 0.76, a + 14)]), { z0: 5.68, z1: 5.795, bevel: 0.03 }); put('gold', e.top); put('gold', e.edge); }
  }

  // --- the highest bridges ---
  const T = S.TOP, high = 7.24;
  slab(T.sector.outline, [...T.sector.holes, S.ring(T.sectorHole.at, 0.15, 18)], 7.02, high, { bevel: 0.06 });
  turned('steel', T.sectorHole.at, [[[0.16, 7.2], [0.1, 7.15]], [[0.1, 7.15], [0.001, 7.16]]], 18);
  pin([1.3, -5.15], 0.42, 7.1, 6.4, 'wall');
  slab(T.power.outline, [S.ring(T.screwUp.at, T.screwUp.r, 48), S.ring(T.screwLow.at, T.screwLow.r, 48), S.ring(T.pinUp.at, T.pinUp.r, 24), S.ring(T.pinLow.at, T.pinLow.r, 24)], 6.2, high, { holeBevel: 0.03 });
  sunk(T.screwUp.at, T.screwUp.r, 0.57, high, -43); sunk(T.screwLow.at, T.screwLow.r, 0.57, high, -80);
  pin(T.pinUp.at, 0.25, 7.2, 6.2); pin(T.pinLow.at, 0.23, 7.1, 6.2);
  for (const [at, r, foot] of [[T.screwUp.at, 0.72, 5.7], [T.screwLow.at, 0.72, 3.4]]) turned('wall', at, [[[0.001, foot], [r, foot]], [[r, foot], [r, 6.3]]], 40);
  slab(T.point.outline, [S.ring(T.pointPin.at, T.pointPin.r, 36)], 5.7, high); pin(T.pointPin.at, 0.34, 7.2, 6.0);
  slab(T.strip.outline, [S.ring(T.screwPoint.at, 0.68, 40)], 6.72, 7.05, { bevel: 0.05 }); sunk(T.screwPoint.at, 0.68, 0.5, 7.05, -75);

  // a bearing deep in the shade between the levers and the reserve's wheels: a dark boss with its stone
  {
    const { at, r } = S.DEEP_RUBY.stone, R = S.DEEP_RUBY.boss.r, z = 4.9;
    turned('dark', at, [[[0.001, 3.4], [R, 3.4]], [[R, 3.4], [R, z - 0.05]], [[R, z - 0.05], [R - 0.06, z]], [[R - 0.06, z], [r + 0.06, z - 0.02]]], 40); stone(at, r, z, 0.12);
  }

  // --- the setting parts at 5: polished steel over a ground plate ---
  slab(S.GROUND.plate.outline, S.GROUND.plate.holes, 4.45, 4.9);
  const bright = { face: 'steel', edge: 'bevel', wall: 'dark', bevel: 0.05 };
  slab(S.LEVERS.lever.outline, [], 5.3, 5.55, bright); slab(S.LEVERS.hook.outline, [], 4.9, 5.2, bright); slab(S.LEVERS.rack.outline, [], 4.2, 4.6, bright);
  { const b = S.LEVERS.bigScrew, s = screw(b.at, b.r, 5.5, 5.78, -28, { slot: 0.12, bevel: 0.05 }); put('steel', s.head); put('slot', s.slot); }
  pin(S.LEVERS.post.at, S.LEVERS.post.r, 5.66, 4.4); pin(S.LEVERS.pin.at, S.LEVERS.pin.r, 5.08, 4.4);
  const L = S.SPRING_LINES, spring = { ...bright, wall: 'steel', bevel: 0.03 };
  slab(band(smooth(L.upper), 0.2).outline, [], 5.08, 5.27, spring); slab(band(smooth(L.lower), 0.2).outline, [], 5.08, 5.27, spring);
  {
    // the eye: a slot with round ends round the post
    const d = Math.atan2(L.eyeB[1] - L.eyeA[1], L.eyeB[0] - L.eyeA[0]) / DEG, eye = r => [...S.arc(L.eyeB, r, d - 90, d + 90, 16), ...S.arc(L.eyeA, r, d + 90, d + 270, 16)];
    slab(eye(0.68), [eye(0.47)], 5.08, 5.27, spring);
  }

  // the wheels' arbors: round, so their turning does not show and they stand with the still parts
  const W = S.WHEELS, shaft = (w, r, up, down) => pin(w.at, r, w.z + up, down);
  shaft(W.centre, 1.0, 0.5, 3.4);
  shaft(W.minute, 0.75, 0.5, 6.2);
  shaft(W.reserveA, 0.12, 0.24, 6.2);
  shaft(W.reserveB, 0.35, 0.12, 4.6);
  shaft(W.reserveC, 0.25, 0.1, 3.4);
  shaft(W.seconds, 0.16, 2.4, 3.4);
  shaft(W.pinion, 0.5, 0.08, 3.4);

  // one mesh for each metal
  for (const [k, list] of Object.entries(heap)) if (list.length) {
    const mesh = new THREE.Mesh(merge(list), mats[k]); mesh.name = `front ${k}`; mesh.receiveShadow = true; mesh.castShadow = k === 'top' || k === 'wall'; if (SHADE[k]) mesh.userData.shade = SHADE[k]; group.add(mesh);
  }

  // --- wheels: each turns about its own origin, so one grained metal serves them all ---
  const moving = (at, parts, lit = SHADE.wheel) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); for (const [m, list] of parts) { const mesh = new THREE.Mesh(merge(list.map(q => plain(loose(q)))), m); mesh.receiveShadow = true; mesh.userData.shade = lit; g.add(mesh); } group.add(g); return g; };
  const wheelOf = (w, { thick = 0.15, depth = 0.3, rim = 0.5, hub = 0.8, spokes = 5, spokeW = 0.45, metal = 'gilt', phase = 0 } = {}) => {
    const outline = toothed(w.r, w.teeth, depth), holes = spokes ? crossings(hub, w.r - depth - rim, spokes, spokeW, { phase: phase * DEG, steps: 14 }) : [];
    const p = plate(outline, { holes, z0: w.z - thick, z1: w.z, bevel: 0.02 }), low = under(plate(outline, { holes, z0: 0, z1: 0.01, bevel: 0 }).top, w.z - thick);
    return moving(w.at, [[wheelFace[metal], [p.top, low]], [metal === 'gilt' ? F.giltEdge : F.steel, [p.edge]]]);
  };
  const wheels = {
    centre: wheelOf(W.centre, { metal: 'steel', thick: 0.17, depth: 0.27, rim: 0.7, hub: 1.3, spokeW: 0.6 }),
    minute: wheelOf(W.minute, { thick: 0.2, depth: 0.34, rim: 0.5, hub: 1.1 }),
    reserveA: wheelOf(W.reserveA, { thick: 0.17, depth: 0.33, rim: 0.42, hub: 0.7, spokeW: 0.42, phase: 52 }),
    reserveB: wheelOf(W.reserveB, { thick: 0.17, depth: 0.42, rim: 0.62, hub: 0.9, spokes: 4, spokeW: 0.6, phase: 25 }),
    reserveC: wheelOf(W.reserveC, { thick: 0.17, depth: 0.32, rim: 0.4, hub: 0.6, spokeW: 0.4 }),
    seconds: wheelOf(W.seconds, { thick: 0.12, depth: 0.17, rim: 0.3, hub: 0.5, spokeW: 0.32 }),
    pinion: wheelOf(W.pinion, { metal: 'steel', thick: 0.4, depth: 0.26, spokes: 0 }),
  };

  // --- the barrel: a drum open in front and behind, each side crossed by five arms ---
  const B = S.BARREL, drum = new THREE.Group(); drum.position.set(B.at[0], B.at[1], 0); group.add(drum);
  {
    const open = () => crossings(2.35, B.ringIn, B.arms, B.armW, { phase: B.armAt * DEG, steps: 26 });
    const disc = S.ring([0, 0], B.ringOut, 150), front = plate(disc, { holes: [...open(), S.ring([0, 0], 1.65, 40)], z0: B.face - 0.12, z1: B.face, bevel: 0.05 });
    const rear = plate(disc, { holes: [...open(), S.ring([0, 0], 1.65, 40)], z0: B.back, z1: B.back + 0.12, bevel: 0.03 });
    const flat = z => under(plate(disc, { holes: [...open(), S.ring([0, 0], 1.65, 40)], z0: 0, z1: 0.01, bevel: 0 }).top, z);
    const teeth = plate(toothed(B.tip, B.teeth, 0.46), { holes: [S.ring([0, 0], 10.0, 100)], z0: 3.35, z1: B.gearZ, bevel: 0.03 });
    const wall = lathe([[[B.ringOut, B.back], [B.ringOut, B.face - 0.04]], [[B.ringIn, B.face - 0.1], [B.ringIn, B.back]]], { segs: 150 });
    const add = (m, list, name) => { const mesh = new THREE.Mesh(merge(list.map(q => plain(loose(q)))), m); mesh.name = name; mesh.receiveShadow = true; mesh.castShadow = name === 'barrel wall'; mesh.userData.shade = name === 'barrel face' ? SHADE.drum : 1; drum.add(mesh); };
    add(wheelFace.drum, [front.top, flat(B.face - 0.12), rear.top, flat(B.back)], 'barrel face');
    add(F.steelDark, [wall, front.edge, rear.edge, teeth.top, teeth.edge, under(plate(toothed(B.tip, B.teeth, 0.46), { holes: [S.ring([0, 0], 10.0, 100)], z0: 0, z1: 0.01, bevel: 0 }).top, 3.35)], 'barrel wall');
  }
  const coil = makeSpring(); coil.set(state.days);
  { const m = new THREE.Mesh(coil.geometry, [ribbonSide, ribbon]); m.name = 'mainspring'; m.receiveShadow = true; m.userData.shade = SHADE.spring; drum.add(m); }
  // the arbor turns with the crown while winding; the drum turns with the hours
  const arbor = moving(B.at, [[F.steelDark, [lathe([[[0.001, 0.9], [1.62, 0.9]], [[1.62, 0.9], [1.62, 4.62]], [[1.62, 4.62], [1.56, 4.68], [0.7, 4.68]], [[0.7, 4.68], [0.7, 5.2]]], { segs: 48 }), plate(S.round([[1.5, -0.3, 0.1], [1.75, 0, 0.1], [1.5, 0.3, 0.1]]), { z0: 1.3, z1: 4.3 }).edge]]]);
  // the sliding pinion on the stem, seen end on in the window at 3
  const stem = new THREE.Group(); stem.position.set(12.62, 0, 3.8); stem.rotation.y = 90 * DEG; group.add(stem);
  const slide = new THREE.Group(); stem.add(slide);
  {
    const p = plate(toothed(1.25, 22, 0.26), { z0: -0.22, z1: 0.22, bevel: 0.02 });
    slide.add(new THREE.Mesh(merge([p.top, p.edge, under(plate(toothed(1.25, 22, 0.26), { z0: 0, z1: 0.01, bevel: 0 }).top, -0.22), lathe([[[0.001, -2.4], [0.45, -2.4]], [[0.45, -2.4], [0.45, 3.2]]], { segs: 24 })].map(q => plain(loose(q)))), F.steelDark));
  }

  // --- motion: everything is set from the date and the state, so a stopped clock always gives the same picture ---
  const ZERO = new Date(2026, 10, 26, 10, 8, 30).getTime();   // the drum stands as pictured at this moment
  let shown = state.days;
  const pose = date => {
    const h = (date.getTime() - ZERO) / 3600000, min = date.getMinutes() + date.getSeconds() / 60 + date.getMilliseconds() / 60000, sec = date.getSeconds() + date.getMilliseconds() / 1000;
    wheels.minute.rotation.z = -TAU * min / 60;                                  // the centre wheel, once an hour
    wheels.centre.rotation.z = -TAU * ((date.getHours() % 12) + min / 60) / 12;  // the steel one under it goes with the hours [E]
    wheels.seconds.rotation.z = -TAU * Math.floor(sec * 6 + 1e-6) / 360;         // six steps a second
    drum.rotation.z = TAU * ((h / 15) % 1);                                      // about sixteen turns in ten days
    // the reserve's train follows the spring: its second wheel makes three quarters of a turn over the ten days [E]
    const a = -0.75 * TAU * (state.days - 6.25) / 10;
    wheels.reserveB.rotation.z = a; wheels.reserveA.rotation.z = -a * W.reserveB.teeth / W.reserveA.teeth; wheels.reserveC.rotation.z = -a * W.reserveB.teeth / 10;   // geared up through a pinion taken as ten leaves, which no picture shows [E]
    slide.rotation.z = state.turn; wheels.pinion.rotation.z = state.turn * 22 / W.pinion.teeth; arbor.rotation.z = -state.turn / 6;
    if (Math.abs(state.days - shown) >= 0.02) { coil.set(state.days); shown = state.days; }
  };
  pose(new Date(ZERO));
  return {
    group,
    tick(date) { pose(date); },
    dispose() { group.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); for (const m of own) m.dispose(); },
  };
}
