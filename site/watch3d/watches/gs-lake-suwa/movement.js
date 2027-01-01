// Calibre 9RA2 (Spring Drive, 5 days) as it shows through the display back: the sandblasted bridge with its jewels, blued
// screws and blue engraving, the power reserve fan, the rotor, and under them the wheels and barrels that give the holes
// their depth. A Spring Drive has no balance and no escapement, so the only thing that moves here is the rotor.
//
// Everything is built as you see it with the watch face down, 12 o'clock up and the crown on the left: x right, y up, z
// towards you. The group is turned half round at the end, so z here is minus the watch's own z. Places were read off the
// levelled plan pictures (45 px to the mm, axis at 750, 750); P(px, py) turns such a pixel into mm. Heights marked [R] were
// measured on the maker's low view of the bare 9RA5, the same movement without the reserve display: its camera was solved from
// the bridge's bores, and bearing to lower edge comes out at 4.98 where the maker gives 5.0. NOTES.md has the table.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, polyArea, insetPoly, roundPoly, merge, rng, lathe } from '../../kit/geo.js';
import { makeFinishes, plate, jewel, screw, ringPts, gearOutline, crossings, centred, rotorSwing } from '../../kit/finishes.js';
import { mmCanvas } from '../../kit/type.js';
import { underside, bentBar } from '../../kit/deep-wall.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { GS, WORD, GS_SIZE, WORD_SIZE } from './emblem.js';
import { arcSans } from './lettering.js';

const PX = 45;
const P = (x, y) => [(x - 750) / PX, (750 - y) / PX];
const mm = (px) => px / PX;

// ---- heights, towards the eye
const TOP = -D.moveZ0;            // [M] the movement's highest point: the toothed ring of the rotor's bearing
const DECK = TOP - 1.03;          // [R] the bridge's raised middle, which the heights below are told from
const WEIGHT = [DECK - 0.47, DECK + 0.86];   // [R] the heavy rim: 1.33 thick, its foot lower than the bridge's face beside it
const SHOULDER = 0.41;            // [R] its outer edge is cut off at 45 degrees, this deep
const ROTOR = [DECK + 0.14, DECK + 0.47];    // [R] the arms' plate
const MIDDLE = DECK + 0.87;       // [R] the bearing's still middle
const RIM = DECK - 0.25;          // [R], weak: the bridge's lower rim, and the pads two jewels and two screws stand on
const UNDER = DECK - 1.05;        // [R] its underside
const FAN = DECK - 0.5;           // [E] floor of the reserve display's recess
const WHEELS = DECK - 1.35;       // [R] the toothed drum on the crown's side
const DRUM = DECK - 2.26;         // [R] the teeth of the big one, across from it
const BASE = DECK - 2.6;          // [R] the main plate
const REAR = -D.moveZ1;

const REST = 50 * DEG;            // [R] the rotor's turn in the maker's pictures: its weight hangs towards half past four
const ROTOR_R = 13.42;            // [R] the arms' plate ends here and the heavy rim begins
const TEXT_TURN = 50;             // [R] slope of the lettering, degrees
const SPIN = 15;                  // rad/s of a press: one full turn at any tilt (13 to 17 does it), at rest again in about 10 s

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(g => { const o = loose(g); for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) o.deleteAttribute(k); return o; }));
const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
const disc = (at, r, n = 40) => ringPts(r, n, at[0], at[1]);
const turned = (pts, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]); };

/** A smooth line through points, `n` steps between each two (Catmull-Rom), ends included. */
function smooth(pts, n = 5) {
  const out = [], at = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}

/** Takes the small waves out of a dense line read off a picture; the ends stay. */
function eased(pts, rounds = 24) {
  let p = pts.map(q => q.slice(0, 2));
  for (let k = 0; k < rounds; k++) p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q));
  return p;
}

/** Breaks the sharp corners of a dense closed line with a small radius, so that a bevel can run round them. */
function broken(p, r) {
  const n = p.length, sharp = p.filter((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], ux = q[0] - a[0], uy = q[1] - a[1], vx = b[0] - q[0], vy = b[1] - q[1]; return (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy)) < 0.8; });
  return roundPoly(p.filter(q => sharp.includes(q) || sharp.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 2 * r)).map(q => [q[0], q[1], sharp.includes(q) ? r : 0]), 0, 5);
}

/** A disc of radius R with round bites taken out of its edge: circles [centre, r], which may overlap each other. */
function bitten(R, bites, step = 0.13) {
  const all = [[[0, 0], R], ...bites], arcs = [];
  all.forEach(([c, r], i) => {
    const cuts = [];
    all.forEach(([c2, r2], j) => {
      const dx = c2[0] - c[0], dy = c2[1] - c[1], d = Math.hypot(dx, dy);
      if (i === j || d >= r + r2 || d <= Math.abs(r - r2)) return;
      const a = Math.atan2(dy, dx), h = Math.acos((d * d + r * r - r2 * r2) / (2 * d * r));
      cuts.push(((a - h) % TAU + TAU) % TAU, ((a + h) % TAU + TAU) % TAU);
    });
    cuts.sort((a, b) => a - b);
    cuts.forEach((a0, k) => {
      const a1 = k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + TAU, m = (a0 + a1) / 2;
      const p = [c[0] + r * Math.cos(m), c[1] + r * Math.sin(m)];
      const out = all.some(([c2, r2], j) => j !== i && (j === 0 ? Math.hypot(...p) > R : Math.hypot(p[0] - c2[0], p[1] - c2[1]) < r2));
      if (out) return;
      const n = Math.max(2, Math.ceil((a1 - a0) * r / step)), pts = [];
      for (let s = 0; s <= n; s++) { const a = a0 + (a1 - a0) * s / n; pts.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
      arcs.push(i ? pts.reverse() : pts);
    });
  });
  arcs.sort((a, b) => b.length - a.length);
  const out = arcs.shift();
  while (arcs.length) {
    const e = out[out.length - 1];
    let best = 0, near = Infinity;
    arcs.forEach((a, k) => { const d = Math.hypot(a[0][0] - e[0], a[0][1] - e[1]); if (d < near) { near = d; best = k; } });
    // back at the start: what is left are slivers cut off between two bites, which the real bridge does not have either
    if (near > 1e-6) { if (Math.hypot(out[0][0] - e[0], out[0][1] - e[1]) < 1e-6) break; throw new Error('movement: the bridge outline does not close'); }
    out.push(...arcs.splice(best, 1)[0].slice(1));
  }
  out.pop();
  return out;
}

/**
 * A plate whose openings each have their own bevel: holes are [outline at the bore, bevel]. Returns { top, edge }.
 * `inks` are outlines left open in the top alone, for engraving, which brings its own walls.
 */
function solid(outline, holes, { z0, z1, bevel, inks = [] }) {
  const o = ccw(outline), far = [[-50, -50], [50, -50], [50, 50], [-50, 50]];
  const top = plate(bevel ? insetPoly(o, bevel) : o, { holes: [...holes.map(([h, b]) => (b ? insetPoly(ccw(h), -b) : h)), ...inks], z0, z1, bevel: 0 }).top;
  const edges = [plate(o, { z0, z1, bevel }).edge];
  for (const [h, b] of holes) {
    // the kit cuts one bevel into all holes of a plate, so each hole is cut from a blank whose own four walls are dropped
    const e = plate(far, { holes: [h], z0, z1, bevel: 0, holeBevel: b, steps: b > 0.15 ? 3 : 2 }).edge;
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(e.attributes[k].array.slice(24 * n), n));
    edges.push(g);
  }
  return { top, edge: join(edges) };
}

// ------------------------------------------------------------------------------------------------ lettering

const flat = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i] / 1000, l[2 * i + 1] / 1000]);
/** Outlines of a brand mark set on the bridge: [[outer, ...holes], ...] in mm. */
const mark = (set, size, width, at) => set.map(g => g.map(l => turned(flat(l).map(p => [p[0] * width / size[0], p[1] * width / size[0]]), TEXT_TURN * DEG).map(p => [p[0] + at[0], p[1] + at[1]])));

// "5 DAYS": a heavy face with flat serifs, drawn by hand after the maker's macro, in cap heights. A third value of 1 marks
// a point on a curve; the others are corners.
const FIVE_DAYS = [
  [0, [[0.2, 0.8], [0.2, 0.6], [0.36, 0.645, 1], [0.56, 0.57, 1], [0.665, 0.34, 1], [0.58, 0.1, 1], [0.35, -0.015, 1], [0.12, 0.03, 1], [0.02, 0.17, 1], [0.07, 0.29, 1], [0.18, 0.28, 1], [0.215, 0.18, 1], [0.21, 0.1, 1], [0.32, 0.055, 1], [0.43, 0.14, 1], [0.46, 0.33, 1], [0.41, 0.51, 1], [0.29, 0.56, 1], [0.17, 0.48], [0.1, 0.48], [0.12, 1], [0.58, 1], [0.6, 0.8]]],
  [0.9, [[0, 0], [0.46, 0], [0.7, 0.05, 1], [0.88, 0.2, 1], [0.95, 0.5, 1], [0.88, 0.8, 1], [0.7, 0.95, 1], [0.46, 1], [0, 1], [0, 0.92], [0.11, 0.9], [0.11, 0.1], [0, 0.08]],
    [[0.35, 0.09], [0.46, 0.09], [0.6, 0.18, 1], [0.675, 0.5, 1], [0.6, 0.82, 1], [0.46, 0.91], [0.35, 0.91]]],
  [1.88, [[0, 0], [0.36, 0], [0.36, 0.08], [0.24, 0.1], [0.285, 0.24], [0.6, 0.24], [0.645, 0.1], [0.55, 0.08], [0.55, 0], [1.05, 0], [1.05, 0.08], [0.95, 0.1], [0.63, 1.02], [0.45, 1.02], [0.12, 0.1], [0, 0.08]],
    [[0.315, 0.335], [0.57, 0.335], [0.445, 0.72]]],
  [2.87, [[0.26, 0], [0.74, 0], [0.74, 0.08], [0.63, 0.1], [0.63, 0.42], [0.87, 0.9], [0.98, 0.92], [0.98, 1], [0.62, 1], [0.62, 0.92], [0.74, 0.9], [0.57, 0.55], [0.4, 0.9], [0.49, 0.92], [0.49, 1], [0, 1], [0, 0.92], [0.1, 0.9], [0.37, 0.42], [0.37, 0.1], [0.26, 0.08]]],
  [3.9, [[0.6, 1], [0.54, 1], [0.5, 0.955], [0.42, 1.0, 1], [0.27, 1.015, 1], [0.09, 0.93, 1], [0.02, 0.74, 1], [0.1, 0.55, 1], [0.3, 0.43, 1], [0.45, 0.31, 1], [0.45, 0.14, 1], [0.32, 0.06, 1], [0.18, 0.13, 1], [0.08, 0.34], [0.01, 0.34], [0.01, 0], [0.07, 0], [0.12, 0.05], [0.2, 0.0, 1], [0.36, -0.015, 1], [0.57, 0.07, 1], [0.65, 0.27, 1], [0.56, 0.48, 1], [0.35, 0.6, 1], [0.21, 0.71, 1], [0.21, 0.86, 1], [0.32, 0.94, 1], [0.44, 0.88, 1], [0.53, 0.69], [0.6, 0.69]]],
];
const FIVE_DAYS_W = 4.55;
function drawn(pts) {
  const out = [], n = pts.length, s = pts.findIndex(p => !p[2]);
  for (let k = 0; k < n;) {
    const run = [pts[(s + k) % n]];
    do { k++; run.push(pts[(s + k) % n]); } while (run[run.length - 1][2]);
    out.push(...(run.length === 2 ? [run[0].slice(0, 2)] : smooth(run, 5).slice(0, -1)));
  }
  return out;
}
const fiveDays = (cap, at) => FIVE_DAYS.map(([dx, ...loops]) => loops.map(l => turned(drawn(l).map(([x, y]) => [(x + dx - FIVE_DAYS_W / 2) * cap, (y - 0.5) * cap]), TEXT_TURN * DEG).map(p => [p[0] + at[0], p[1] + at[1]])));

/** Letters cut into a face at z: sloping walls and a floor `deep` down. Returns { ink, tops } (tops: the islands inside letters). */
function engraved(glyphs, z, { deep = 0.07, lean = 0.03 } = {}) {
  const Q = [], N = [], U = [], parts = [], tops = [];
  for (const [outer, ...holes] of glyphs) {
    const loops = [ccw(outer), ...holes.map(h => ccw(h).slice().reverse())], low = loops.map(l => insetPoly(l, lean));
    parts.push(plate(low[0], { holes: low.slice(1), z0: z - 0.2, z1: z - deep, bevel: 0 }).top);
    for (const h of holes) tops.push(plate(h, { z0: z - 0.2, z1: z, bevel: 0 }).top);
    loops.forEach((l, li) => {
      const n = l.length, nor = l.map((p, i) => { const q = l[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]; });
      const at = (a, b) => { const x = nor[(a + n) % n], y = nor[(b + n) % n]; if (x[0] * y[0] + x[1] * y[1] < 0.75) return x; const d = Math.hypot(x[0] + y[0], x[1] + y[1]); return [(x[0] + y[0]) / d, (x[1] + y[1]) / d]; };
      const k = Math.hypot(deep, lean), c = deep / k, s = lean / k;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = at(i, i - 1), b = at(i, i + 1);
        for (const [m, d, o] of [[i, 0, a], [j, 0, b], [j, 1, b], [i, 0, a], [j, 1, b], [i, 1, a]]) {
          const p = (d ? low[li] : l)[m];
          Q.push(p[0], p[1], z - d * deep); N.push(o[0] * c, o[1] * c, s); U.push(p[0], p[1]);
        }
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return { ink: join([g, ...parts]), tops };
}

// ------------------------------------------------------------------------------------------------ surfaces

/** The fine even grain of sandblasting: a normal map without direction, `tile` mm to a repeat. */
function grainMap(aniso, size = 512, tile = 5.5) {
  const r = rng(90), raw = Float32Array.from({ length: size * size }, () => r() - 0.5), d = new Uint8Array(size * size * 4);
  const R = (x, y) => raw[((y + size) % size) * size + ((x + size) % size)];
  const h = raw.map((v, i) => { const x = i % size, y = (i / size) | 0; return v + 0.2 * (R(x + 1, y) + R(x, y + 1) + R(x + 1, y + 1)); });
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.32, dy = (H(x, y + 1) - H(x, y - 1)) * 0.32, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}
/** Sandblasted steel for this watch's movement and case back. Coordinates in mm. */
export function blastedSteel(M) {
  return new THREE.MeshPhysicalMaterial({ name: 'sandblasted', color: 0xcfd0d2, metalness: 1, roughness: 0.46, normalMap: grainMap(M.maxAniso), normalScale: new THREE.Vector2(0.45, 0.45) });
}

const sheet = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;

// ------------------------------------------------------------------------------------------------ outlines

// the rotor is alike on both sides of its weight, so one half is read off the picture and the other mirrored
const own = (pts) => turned(pts.map(p => P(p[0], p[1])), -REST);
const flip = (pts) => pts.map(p => [-p[0], p[1]]).reverse();
function rotorOutline() {
  // [R] its long upper edge, from the hub out to the tip
  const half = own([[664, 613], [700, 597], [750, 584], [800, 568], [850, 550], [900, 530], [950, 502], [1000, 468], [1050, 430], [1100, 382], [1130, 347], [1158, 311]]);
  const run = eased(smooth([...flip(half), [0, 3.58], ...half], 6), 40);
  const a = Math.asin(half[half.length - 1][1] / ROTOR_R), rim = [];
  for (let i = 0; i <= 150; i++) { const t = Math.PI - a + (Math.PI + 2 * a) * i / 150; rim.push([ROTOR_R * Math.cos(t), ROTOR_R * Math.sin(t)]); }
  return { outline: ccw([...rim, ...run.slice(1, -1).reverse()]), end: a };
}
/** Closes a line and the edge that follows it at rounded corners: points nearer a corner than `clear` give way to it. */
function cornered(parts, corners, clear) {
  const out = [];
  parts.forEach((pts, i) => {
    out.push(...pts.filter(p => corners.every(c => Math.hypot(p[0] - c[0], p[1] - c[1]) > clear)).map(p => [p[0], p[1], 0]));
    out.push(corners[i]);
  });
  return ccw(roundPoly(out, 0, 7));
}
/** [R] The window over the reserve fan, at its outer lip: a flowing inner edge and an arc about the axis. */
function rotorWindow() {
  const s = eased(smooth(own([[1128, 424], [1080, 455], [1040, 487], [1000, 522], [960, 570], [935, 612], [916, 660], [910, 715], [912, 770], [924, 820], [946, 867], [980, 910], [1020, 950], [1060, 985], [1100, 1015], [1150, 1047]]), 3));
  const R = 11.45, n = s.length;
  // where the inner edge, run on straight, meets the arc
  const meet = (p, q) => { const ux = p[0] - q[0], uy = p[1] - q[1], l = Math.hypot(ux, uy), b = (p[0] * ux + p[1] * uy) / l, t = -b + Math.sqrt(b * b - p[0] ** 2 - p[1] ** 2 + R * R); return [p[0] + ux / l * t, p[1] + uy / l * t]; };
  const A = meet(s[0], s[2]), B = meet(s[n - 1], s[n - 3]);
  const a = Math.atan2(A[1], A[0]), b = Math.atan2(B[1], B[0]), rim = [];
  for (let i = 1; i < 60; i++) { const t = b + (a - b) * i / 60; rim.push([R * Math.cos(t), R * Math.sin(t)]); }
  return cornered([s, rim], [[...B, 0.4], [...A, 0.4]], 0.62);
}
/** [R] The sunk field of the reserve display, at its lip; the corner under the rotor is [E]. */
function fanField() {
  const s = eased(smooth([[1138, 506], [1098, 522], [1060, 555], [1020, 600], [990, 650], [975, 700], [972, 760], [985, 820], [1010, 870], [1045, 915], [1085, 955], [1143, 992]].map(p => P(p[0], p[1])), 3), 10);
  return cornered([s.slice(1, -1), [], []], [[...s[s.length - 1], 0.26], [...P(1298, 748), 0.9], [...s[0], 0.26]], 0.45);
}

// ------------------------------------------------------------------------------------------------ the movement

export async function buildMovement({ M, F, frozen, report }) {
  const K = makeFinishes(M), group = new THREE.Group(), body = new THREE.Group();
  body.name = 'calibre 9RA2';
  group.add(body);

  const gilt = F.gilt.clone(), ruby = F.ruby.clone();
  gilt.color.set(0xd9b36c); ruby.color.set(0x9a0f62);   // [R] a paler gilt and a deeper stone than on average, by the macros
  const mats = {
    blast: blastedSteel(M),
    edge: F.edge, blued: F.blued, gilt, ruby, dark: K.shadow,
    ink: new THREE.MeshPhysicalMaterial({ name: 'blue engraving', color: '#16205c', metalness: 0.3, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
    grain: K.grain({ ownCentre: true, color: 0xc4c6c9, roughness: 0.3 }),
    ray: K.sunburst({ ownCentre: true, rays: 260, color: 0xcfd1d4, roughness: 0.22, tone: 0.2 }),
    perlage: K.perlage({ pitch: 0.95, spot: 1.25, dish: 0.03, stagger: 0.37, anisotropy: 0.45, color: 0xb9bbbf, roughness: 0.44, relief: 0.03, tone: 0.07 }),
    side: new THREE.MeshPhysicalMaterial({ name: 'the weight\'s sides', color: 0xb4b6ba, metalness: 1, roughness: 0.38 }),
    copper: new THREE.MeshPhysicalMaterial({ name: 'coil', color: 0x71382a, metalness: 1, roughness: 0.35 }),
  };
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (p, top, edge = 'edge') => { still[top].push(p.top); still[edge].push(p.edge); return p; };
  const about = (g, at) => centred(loose(g), at);
  /** A wheel lying at `at`, its face grained round its own middle. */
  const gear = (at, r, teeth, z1, { depth = 0.13, thick = 0.18, rim = 0, hub = 0.5, arms = 4, mat = 'grain', phase = 0 } = {}) => {
    const holes = rim ? crossings(hub, r - depth - rim, arms, 0.3, { phase }) : [];
    const p = plate(gearOutline(r, teeth, depth, { phase }), { holes, z0: z1 - thick, z1, bevel: 0, holeBevel: 0.02 });
    for (const g of [p.top, p.edge]) g.translate(at[0], at[1], 0);
    still[mat].push(['grain', 'ray'].includes(mat) ? about(p.top, at) : p.top);
    still[mat === 'grain' ? 'edge' : mat].push(p.edge);
  };
  const stone = (at, r, z) => { const j = jewel(at, r, z, { segs: 32 }); still.ruby.push(j.stone); const pin = new THREE.SphereGeometry(r * 0.3, 14, 7, 0, TAU, 0, Math.PI / 2); pin.rotateX(Math.PI / 2); pin.translate(at[0], at[1], z - r * 0.24); still.edge.push(pin); };
  const bolt = (at, r, z1, deg, head = 'blued', slot = 'edge') => {
    const s = screw(at, r, z1 - 0.45, z1, deg, { slot: head === 'blued' ? 0.1 : 0.12 });
    if (head === 'grain') about(s.head, at);
    still[head].push(s.head); still[slot].push(slot === 'grain' ? about(s.slot, at) : s.slot);
  };

  // ---- the bridge: a lower rim with a raised middle standing on it
  const at = {
    ruby1: P(357, 437), day: P(467, 424), blueL: P(282, 674), rubyL: P(250, 769), blueTop: P(507, 239),
    blue2: P(632, 316), tooth: P(750, 324), silver: P(923, 380), hub: P(711, 523), rubyS: P(552, 542), rubyLow: P(516, 831),
    holeS: P(508, 914), blackS: P(419, 1049), big: P(516, 1063), shock1: P(645, 1038), shock2: P(620, 1181),
    hole1: P(750, 984), blueLow: P(860, 948), red: P(875, 1087), hole2: P(725, 1209),
  };
  // [E] beside the reserve display the raised middle must reach further out than its 11.5 to hold the hand's axis; the rotor
  // covers that side in every picture
  const deckLine = broken(bitten(11.5, [[at.ruby1, mm(73)], [at.blueL, mm(51)], [at.rubyL, mm(52)]]).map((p) => {
    const t = Math.max(0, 1 - Math.abs(Math.atan2(p[1], p[0])) / (38 * DEG)), k = 1 + 0.13 * t * t * (3 - 2 * t);
    return [p[0] * k, p[1] * k];
  }), 0.14);
  const rimLine = broken(bitten(13.24, [[at.blueTop, mm(40)], [P(108, 740), mm(101)], [P(216, 691), mm(22)], [P(118, 900), mm(56)]]), 0.1);

  const field = fanField(), FIELD_LIP = 0.2;
  // [centre, bore, width of the polished countersink], all [R] to about 0.05
  const bores = [[at.blue2, 38, 14], [at.tooth, 37, 10], [at.silver, 54, 13], [at.hub, 43, 12], [at.rubyS, 26, 9], [at.rubyLow, 26, 9], [at.holeS, 18, 10],
    [at.blackS, 17, 9], [at.big, 43, 9], [at.shock1, 45, 9], [at.shock2, 46, 10], [at.hole1, 37, 11], [at.blueLow, 38, 11], [at.red, 27, 9], [at.hole2, 41, 9],
    [P(944, 648), 30, 5], [P(1086, 503), 10, 2], [P(1238, 590), 16, 3], [P(1098, 1000), 9, 2]];
  const words = [...mark(GS, GS_SIZE, 2.24, P(396, 706)), ...mark(WORD, WORD_SIZE, 9.5, P(473, 769)), ...fiveDays(1.0, P(955, 1128))];
  const cut = engraved(words, DECK);
  still.ink.push(cut.ink); still.blast.push(...cut.tops);
  // the opening over the little sunray wheel is cut straight beside the big jewel's pad
  const dayHole = [], [dx, dy] = at.day, chord = mm(-24), dr = mm(82);
  { const a = Math.acos(chord / dr); for (let i = 0; i <= 80; i++) { const t = -a + 2 * a * i / 80; dayHole.push([dx + dr * Math.cos(t), dy + dr * Math.sin(t)]); } }
  put(solid(deckLine, [[insetPoly(field, FIELD_LIP), FIELD_LIP], [dayHole, 0.06], ...bores.map(([c, r, w]) => [disc(c, mm(r), r > 30 ? 96 : 64), mm(w)])],
    { z0: UNDER, z1: DECK, bevel: 0.2, inks: words.map(g => g[0]) }), 'blast');

  put(solid(rimLine, [[insetPoly(deckLine, 0.16), 0], [disc(at.ruby1, mm(46), 96), 0.03], [disc(at.blueL, mm(36), 80), 0.03], [disc(at.rubyL, mm(26), 64), 0.04]],
    { z0: UNDER, z1: RIM, bevel: 0.14 }), 'blast');

  // jewels, and the blued screws with the slots the maker's picture shows
  stone(at.ruby1, mm(46), RIM - 0.03); stone(at.rubyL, mm(26), RIM - 0.05);
  stone(at.rubyS, mm(26), DECK - 0.2); stone(at.rubyLow, mm(26), DECK - 0.2);
  bolt(at.blueTop, mm(36), RIM - 0.02, 104); bolt(at.blueL, mm(35), RIM - 0.02, 134);
  bolt(at.blue2, mm(35), DECK - 0.24, 70); bolt(at.blueLow, mm(36), DECK - 0.2, 0);
  bolt(at.silver, mm(46), DECK - 0.3, 34, 'grain', 'dark');
  still.edge.push(lathe([[[mm(54), DECK - 0.34], [mm(48), DECK - 0.34]]], { segs: 48 }).translate(...at.silver, 0));
  // the two shock settings: a gilt seat, the jewel in it and the lyre spring that holds it
  for (const [c, deg] of [[at.shock1, 20], [at.shock2, -150]]) {
    const z = DECK - 0.24, r = mm(44);
    still.gilt.push(lathe([[[r, z - 0.4], [r, z - 0.03], [r - 0.03, z]], [[r - 0.03, z], [r - 0.2, z]], [[r - 0.2, z], [r - 0.27, z - 0.12], [0.36, z - 0.14]]], { segs: 48 }).translate(...c, 0));
    const j = jewel(c, 0.47, z - 0.04, { pivot: false, segs: 28 }); still.ruby.push(j.stone);
    const cap = new THREE.SphereGeometry(0.27, 16, 6, 0, TAU, 0, Math.PI / 2); cap.scale(1, 0.4, 1); cap.rotateX(Math.PI / 2); cap.translate(c[0], c[1], z - 0.12); still.ruby.push(cap);
    const line = [];
    for (let i = 0; i <= 40; i++) { const t = (35 + 290 * i / 40) * DEG, q = 0.66 - 0.12 * Math.cos(3 * t) ** 4; line.push([q, t]); }
    const spring = [...line.map(([q, t]) => [(q + 0.035) * Math.cos(t), (q + 0.035) * Math.sin(t)]), ...line.slice().reverse().map(([q, t]) => [(q - 0.035) * Math.cos(t), (q - 0.035) * Math.sin(t)])];
    const s = plate(turned(spring, deg * DEG).map(p => [p[0] + c[0], p[1] + c[1]]), { z0: z - 0.06, z1: z + 0.02, bevel: 0.015, steps: 1 });
    still.gilt.push(s.top, s.edge);
  }
  // the pivot that shows in the hole above the hub: a slotted head with its hole
  { const p = plate(disc(at.hub, mm(27), 32), { holes: [disc([at.hub[0] + 0.16, at.hub[1] - 0.14], 0.17, 16)], z0: DECK - 0.7, z1: DECK - 0.42, bevel: 0.03 }); still.ray.push(about(p.top, at.hub)); still.edge.push(p.edge); }
  // the sunray wheel beside the big jewel
  { const p = plate(disc(at.day, mm(76), 72), { holes: [disc(at.day, 0.2, 16), [[dx + 0.3, dy + 0.02], [dx + 1.6, dy + 0.02], [dx + 1.6, dy - 0.03], [dx + 0.3, dy - 0.03]]], z0: DECK - 0.75, z1: DECK - 0.52, bevel: 0.05, holeBevel: 0.012 }); still.ray.push(about(p.top, at.day)); still.edge.push(p.edge); }
  still.edge.push(lathe([[[0.13, DECK - 0.62], [0.09, DECK - 0.56], [0, DECK - 0.55]]], { segs: 16 }).translate(...at.day, 0));

  // ---- the reserve display: ribs that fan out from the hand's axis, the blue hand and its boss
  const axis = P(1238, 751);
  still.blast.push(sheet(insetPoly(field, 0.02), FAN));
  {
    const n = 28, a0 = 117 * DEG, a1 = 243 * DEG, inner = P(1322, 737), IR = mm(228), OR = mm(227), Q = [], U = [];
    const tri = (...v) => { for (const p of v) { Q.push(...p); U.push(p[0], p[1]); } };
    // the ribs' inner ends lie on a circle about another point, so they shorten towards both ends of the fan
    const ray = (t) => {
      const c = Math.cos(t), s = Math.sin(t), ex = axis[0] - inner[0], ey = axis[1] - inner[1], b = c * ex + s * ey, q = Math.sqrt(Math.max(0, b * b - ex * ex - ey * ey + IR * IR));
      const r0 = Math.max(0.8, -b + q), r1 = OR;
      return (z, far) => { const r = far ? r1 : Math.min(r0, r1 - 0.2); return [axis[0] + r * c, axis[1] + r * s, z]; };
    };
    const lo = FAN + 0.015, hi = FAN + 0.13;
    for (let i = 0; i < n; i++) {
      const w = (a1 - a0) / n, r = ray(a0 + w * i), m = ray(a0 + w * (i + 0.62)), e = ray(a0 + w * (i + 1));
      tri(r(lo, 0), r(lo, 1), m(hi, 1)); tri(r(lo, 0), m(hi, 1), m(hi, 0));
      tri(m(hi, 0), m(hi, 1), e(lo, 1)); tri(m(hi, 0), e(lo, 1), e(lo, 0));
      tri(r(lo, 1), e(lo, 1), m(hi, 1)); tri(r(lo, 0), m(hi, 0), e(lo, 0));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    still.edge.push(g);
    const tip = P(1133, 957), dir = Math.atan2(tip[1] - axis[1], tip[0] - axis[0]), L = Math.hypot(tip[0] - axis[0], tip[1] - axis[1]), boss = 0.56, foot = Math.asin(0.26 / boss);
    const hand = [];
    for (let i = 0; i <= 36; i++) { const t = foot + (TAU - 2 * foot) * i / 36; hand.push([boss * Math.cos(t), boss * Math.sin(t)]); }
    hand.push([L, -0.035], [L, 0.035]);
    const p = plate(turned(hand, dir).map(q => [q[0] + axis[0], q[1] + axis[1]]), { holes: [disc(axis, 0.2, 20)], z0: DECK - 0.2, z1: DECK - 0.1, bevel: 0.025 });
    still.blued.push(p.top, p.edge);
    still.copper.push(lathe([[[0.21, FAN], [0.21, DECK - 0.12], [0.15, DECK - 0.07]], [[0.15, DECK - 0.07], [0.07, DECK - 0.07]], [[0.07, DECK - 0.07], [0, DECK - 0.12]]], { segs: 24 }).translate(...axis, 0));
  }

  // ---- what shows through the holes and past the bridge
  still.dark.push(sheet(disc([0, 0], 13.3, 72), BASE + 0.05));
  still.perlage.push(sheet(disc([0, 0], D.moveR - 0.02, 120), BASE));
  still.edge.push(lathe([[[D.moveR, REAR], [D.moveR, BASE - 0.12], [D.moveR - 0.1, BASE + 0.01]]], { segs: 120 }));
  gear(at.silver, 7.75, 150, DRUM, { depth: 0.2, thick: 0.33 });                // [R] the big barrel's teeth, low down...
  { const p = plate(disc(at.silver, 7.3, 120), { z0: DRUM - 0.01, z1: UNDER - 0.2, bevel: 0.3 }); still.grain.push(about(p.top, at.silver)); still.edge.push(p.edge); }   // ...and its lid, close under the bridge [E]
  gear(at.silver, 4.0, 60, UNDER + 0.12, { depth: 0.2, thick: 0.25 });            // [R] its ratchet wheel, whose teeth show in the hole beside the blued screw
  gear(at.ruby1, 4.72, 96, WHEELS, { depth: 0.2, thick: 0.95 });                  // [R] the second wheel, at the big jewel
  gear(at.shock1, 3.27, 80, UNDER - 0.12, { rim: 0.55, thick: 0.14, mat: 'gilt', phase: 0.4 });   // [R] its teeth show in two holes
  gear(at.shock2, 3.6, 90, UNDER - 0.45, { rim: 0.6, thick: 0.14, mat: 'gilt', phase: 0.9 });
  // dark behind the ratchet's teeth, the pivot above the hub and the hole beside the reserve field
  still.dark.push(sheet(disc(at.tooth, 1.05, 32), UNDER - 0.16), sheet(disc(P(944, 648), 0.85, 28), UNDER - 0.1), sheet(disc(at.hub, 1.12, 32), DECK - 0.74));
  // steel under the small open hole, and the coil behind the lower right one
  { const p = plate(disc([at.holeS[0] + 0.1, at.holeS[1] - 0.05], 0.75, 28), { z0: UNDER - 0.3, z1: UNDER + 0.1, bevel: 0.04 }); still.grain.push(about(p.top, at.holeS)); still.edge.push(p.edge); }
  { const coil = [], c = [at.red[0] + 0.2, at.red[1] - 0.75]; for (let i = 0; i <= 26; i++) coil.push([0.72 + 0.03 * (i % 2), -2 + 4 * i / 26]); const g = lathe([coil], { segs: 24 }); g.rotateY(Math.PI / 2); g.rotateZ(12 * DEG); g.translate(c[0], c[1], UNDER - 0.75); still.copper.push(g); }
  // the keyless works at the crown, and the plate below them, mostly under the case ring
  gear(P(105, 660), 1.4, 16, WHEELS - 0.05, { depth: 0.34, thick: 0.4 }); bolt(P(105, 660), 0.9, WHEELS + 0.08, 32, 'edge', 'dark');
  gear(P(133, 765), 1.3, 14, WHEELS - 0.25, { depth: 0.34, thick: 0.35 }); { const p = plate(disc(P(133, 765), 0.8, 32), { z0: WHEELS - 0.4, z1: WHEELS + 0.02, bevel: 0.05 }); still.grain.push(about(p.top, P(133, 765))); still.edge.push(p.edge); }
  stone(P(150, 572), 0.42, WHEELS - 0.2);
  {
    const ring = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (90 - a - (b - a) * i / n) * DEG; return [r * Math.cos(t), r * Math.sin(t)]; });
    const low = plate([...ring(16.8, 194, 262, 40), ...ring(12.9, 262, 194, 40)], { z0: BASE - 0.05, z1: WHEELS - 0.02, bevel: 0.08 });
    // [R] "SEIKO TIME CORP." along it, filled with the bridge's blue; seen past the back's ring from the side
    const clock = 241.8, R = 16.15, half = 5.4, t = (90 - clock) * DEG, mid = [(R - 0.9) * Math.cos(t), (R - 0.9) * Math.sin(t)], { c, x } = mmCanvas(1024, half);
    x.translate(-mid[0], -mid[1]); x.strokeStyle = x.fillStyle = '#ffffff'; x.lineCap = 'round';
    arcSans(x, 'SEIKO TIME CORP.', R, clock, 0.78, { weight: 0.15, inward: true, fit: 9.75 });
    const map = new THREE.CanvasTexture(c); map.anisotropy = M.maxAniso; map.repeat.set(0.5 / half, 0.5 / half); map.offset.set(0.5 - 0.5 * mid[0] / half, 0.5 - 0.5 * mid[1] / half);
    const ink = mats.ink.clone(); ink.map = map; ink.transparent = true; ink.depthWrite = false; ink.polygonOffset = true; ink.polygonOffsetFactor = -2;
    body.add(mesh(sheet([...ring(16.7, 222, 262, 30), ...ring(15.3, 262, 222, 30)], WHEELS - 0.015), ink, 'movement-outer-words'));
    put(low, 'perlage'); bolt(P(119, 890), 0.72, WHEELS + 0.1, 132, 'edge', 'dark');
    const high = plate([...ring(16.8, 290, 318, 20), ...ring(14.6, 318, 290, 20)], { z0: BASE - 0.05, z1: WHEELS - 0.35, bevel: 0.08 });
    put(high, 'perlage');
    const post = plate(disc(P(528, 143), 0.5, 28), { z0: BASE, z1: WHEELS - 0.1, bevel: 0.06 }); still.grain.push(about(post.top, P(528, 143))); still.edge.push(post.edge);
  }

  // ---- the bearing's fixed middle: a disc with three pin holes round a hollow screw. Its middle is where the hand axis is. It stands on
  // the bridge, whose face runs on under it; the turned shoulder round its foot is [E], as no picture shows the calibre without its rotor
  {
    const pins = [30, 150, 270].map(a => [1.24 * Math.cos(a * DEG), 1.24 * Math.sin(a * DEG)]);   // [R]
    const p = solid(ringPts(1.84, 72), [[ringPts(0.67, 48), 0.08], ...pins.map(c => [disc(c, 0.29, 32), 0.05])], { z0: DECK, z1: MIDDLE, bevel: 0.05 });
    still.grain.push(about(p.top, [0, 0])); still.edge.push(p.edge);
    still.dark.push(...pins.map(c => sheet(disc(c, 0.3, 24), MIDDLE - 0.5)), sheet(ringPts(0.33, 24), MIDDLE - 0.6));
    // the hollow screw: its collar stands a hair proud, its bore's lip a little sunk
    const collar = plate(ringPts(0.6, 48), { holes: [ringPts(0.34, 32)], z0: MIDDLE - 0.3, z1: MIDDLE + 0.01, bevel: 0.04, holeBevel: 0.1 });
    still.grain.push(about(collar.top, [0, 0])); still.edge.push(collar.edge);
    still.dark.push(sheet(ringPts(0.67, 32), MIDDLE - 0.28, [ringPts(0.5, 32)]));
    const foot = plate(ringPts(2.9, 72), { holes: [ringPts(1.84, 72)], z0: DECK - 0.02, z1: DECK + 0.05, bevel: 0.03, holeBevel: 0 });
    still.grain.push(about(foot.top, [0, 0])); still.edge.push(foot.edge);
  }
  for (const [k, list] of Object.entries(still)) if (list.length) body.add(mesh(join(list), mats[k], `movement-${k}`));

  // ---- the rotor
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  const { outline, end } = rotorOutline(), win = rotorWindow(), LIP = 0.29;
  {
    const lips = [win, ccw(flip(win))];
    const arms = solid(outline, [...lips.map(w => [insetPoly(w, LIP), LIP]), [ringPts(2.75, 72), 0.03]], { z0: ROTOR[0], z1: ROTOR[1], bevel: 0.13 });
    const polished = [arms.edge], blast = [arms.top];
    // the bearing's outer race, pressed into the hub, with its knurled edge
    const race = solid(gearOutline(2.75, 62, 0.05), [[ringPts(2.18, 72), 0.05]], { z0: ROTOR[0], z1: TOP, bevel: 0 });
    polished.push(race.edge);
    // [R] the balls glint in the dark gap between the race and the still middle; how many is [E]
    for (let i = 0; i < 15; i++) { const b = new THREE.SphereGeometry(0.15, 10, 5, 0, TAU, 0, Math.PI / 2), t = TAU * i / 15; b.rotateX(Math.PI / 2); b.translate(2.01 * Math.cos(t), 2.01 * Math.sin(t), TOP - 0.55); polished.push(b); }
    rotor.add(mesh(centred(race.top, [0, 0]), mats.grain, 'rotor-race'));
    // [R] three rivets, 80 degrees apart, hold the arms to the weight
    for (const a of [-170, -90, -10]) {
      const c = [12.72 * Math.cos(a * DEG), 12.72 * Math.sin(a * DEG)], p = plate(disc(c, 0.5, 36), { z0: ROTOR[0], z1: ROTOR[1] + 0.07, bevel: 0.05 });
      polished.push(p.edge); blast.push(p.top);                  // flat and matt, as the photographs show them
    }
    // the heavy rim, brushed round, its two ends cut square and polished; most of it lies under the case ring
    const R0 = ROTOR_R + 0.07, R1 = 16.25, a0 = Math.PI - end + 0.012, a1 = TAU + end - 0.012;
    const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [r * Math.cos(t), r * Math.sin(t)]; });
    const [lo, hi] = WEIGHT, heavy = bentBar([[14.1, lo], [R1, lo], [R1, hi - SHOULDER], [R1 - SHOULDER, hi], [R0 + 0.08, hi], [R0, hi - 0.08], [R0, ROTOR[0]], [14.1, ROTOR[0]]], a0, a1, 150);
    rotor.add(mesh(heavy.faces[3], K.grain({ color: 0xa9abaf, roughness: 0.32 }), 'rotor-weight'));
    rotor.add(mesh(join([heavy.faces[1], heavy.ends]), mats.side, 'rotor-weight-sides'), mesh(join([heavy.faces[0], heavy.faces[6], heavy.faces[7], underside(outline, ROTOR[0], [...lips.map(w => insetPoly(w, LIP)), ringPts(2.75, 72)])]), mats.side, 'rotor-under'));
    polished.push(heavy.faces[2], heavy.faces[4], heavy.faces[5]);
    // closes the fine groove between the arms' plate and the weight
    const groove = plate([...arc(R0 + 0.1, a0 + 0.01, a1 - 0.01, 100), ...arc(ROTOR_R - 0.15, a1 - 0.01, a0 + 0.01, 100)], { z0: ROTOR[0] + 0.02, z1: ROTOR[0] + 0.08, bevel: 0 });
    rotor.add(mesh(join(polished), mats.edge, 'rotor-polished'), mesh(join(blast), mats.blast, 'rotor-arms'), mesh(join([groove.top, groove.edge]), mats.dark, 'rotor-groove'));
  }
  rotor.rotation.z = REST;
  body.add(rotor);

  // ---- checks, and the turn to face the back
  const T = (o) => { let n = 0; o.traverse(m => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return n; };
  if (report) {
    report.movement = { triangles: Math.round(T(body)) };
    if (ROTOR[0] - DECK < 0.1) report.warnings.push('movement: the rotor runs too close to the bridge');
    if (WEIGHT[0] < WHEELS + 0.1) report.warnings.push('movement: the rotor\'s weight runs into the barrels');
  }
  body.rotation.y = Math.PI;
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 26, drag: 1.1, rotor, clear: 100, bare: [] });
  const fixed = body.children.filter(o => o !== rotor);
  const shade = movementShade({ frame: body, still: fixed, rotor, wall: { r: D.backWinR, h: -D.backGlassIn }, floor: BASE });
  body.traverse(o => { if (o.isMesh && o.material !== mats.dark) o.material = shade.on(o.material, { as: o.name === 'rotor-weight-sides' ? 'side' : '' }); });
  // a push from the reader's finger: about one full turn, then it swings to rest
  const spin = (v = SPIN) => { if (!frozen) hang.kick(v); };
  return { group, spin, tick(date, dt, camera) { rotor.rotation.z = hang.step(dt, camera, body, frozen); shade.update(); }, dispose: shade.dispose };
}
