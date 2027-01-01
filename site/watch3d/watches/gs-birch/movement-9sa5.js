// Calibre 9SA5 (Hi-Beat 36000, 80 hours) as it shows through the display back: the balance bridge that crosses the movement
// with the free-sprung balance swinging under it, the striped train and barrel bridges on their frosted lower rim, the wheels
// between them, and the rotor with its raised lettering. Worn by the SLGH031, SLGH033 and SLGH029.
//
// Everything is built as you see it with the watch face down, 12 o'clock up and the crown on the left: x right, y up, z
// towards you. The body is turned half round at the end, so z here is minus the watch's own z. Places and heights [R] were
// worked out from four of the maker's pictures whose cameras were solved together (the cased back, the bare calibre, the
// close-up of the balance side, the low side view); they agree to about 0.05 mm in the plane and 0.1 in height. What the
// rotor hides in all of them is [E].
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, polyArea, insetPoly, merge, rng, lathe } from '../../kit/geo.js';
import { makeFinishes, plate, screw, ringPts, gearOutline, crossings, centred, hairspring, rotorSwing } from '../../kit/finishes.js';
import { mmCanvas } from '../../kit/type.js';
import { D, MOVE, moveZ1 } from './dims.js';
import { GS, WORD, GS_SIZE, WORD_SIZE } from '../gs-lake-suwa/emblem.js';

// ---- heights: millimetres below the rotor's rear face. NOT IN DIMS, all of them
const at = (h) => -D.moveZ0 - h;
const ROTOR_UNDER = 0.82;   // [R] thickness of the rotor's plate
const WEIGHT_UNDER = 1.3;   // [R] the heavy rim outside it reaches lower
const BEARING = 0.44;       // [R] the bearing's fixed disc
const DECK = 1.09;          // [R] the striped tops of the bridges
const SHELF = 1.65;         // [R] the frosted lower rim they stand on
const UNDER = 2.3;          // [R] underside of the rim and of the bridges
const COCK_UNDER = 1.95;    // [E] underside of the balance bridge
const GILT = 1.8;           // [R] the gilt wheel between the bridges
const RATCHET = 2.02;       // [E] the two ratchet wheels
const BALANCE = 2.42;       // [R] top of the balance's rim
const PLATE = 3.3;          // [R] the main plate with its circular graining
const R_BODY = 15.3;        // [R] the movement's body; its flange has the published diameter
const REST = -1.4 * DEG;    // [R] how the rotor hangs in both of the maker's pictures: its arm by the crown just covers the fifth small ruby and the engraving's first figure
const AMPLITUDE = 2.4;      // [E] the balance's swing either way, radians
const BEAT = 100;           // [M] milliseconds a half-swing: 36,000 an hour
const BEV = 0.16;           // [R] width of the bridges' polished edge

// ---- places, mm from the axis [R]
const J = { j1: [-9.97, 3.22], j2: [-6.77, 3.92], j3: [-4.38, 2.6], j4: [-7.96, 1.66], j6: [-6.29, 0.08], k1: [-8.75, -3.27], k2: [-5.71, -2.45], jr: [6.37, 3.46] };
const BIG = { JR: [9.09, 1.21], K1: [-3.73, -8.66], K2: [7.23, -6.02] };
const AXIS = [-1.38, 9.29];                      // the balance
const RIM_SCREWS = [[-8.71, 10.7, 68], [-11.69, 7.31, -8], [-13.18, 4.35, 3], [5.12, 12.79, 70], [8.96, 10.32, 18], [12.23, 5.98, 0], [13.69, 0.99, -14], [-11.4, -6.58, 34]];
const GILT_SCREWS = [[-10.5, 9.83, 88], [7.07, 12.46, -30]];
const DECK_SCREW = [-9.21, 6.17, -30];
const PIVOT = [-13.34, 2.58], RIM_JEWEL = [-13.05, -2.4], PIN = [-13.43, 0.02], STUD = [-1.4, 7.22];

// ------------------------------------------------------------------------------------------------ small tools
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const KEEP = ['position', 'normal', 'uv', 'finCentre', 'color'];
const join = (list) => merge(list.map(g => { const o = loose(g); for (const k of Object.keys(o.attributes)) if (!KEEP.includes(k)) o.deleteAttribute(k); return o; }));
const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
const disc = (c, r, n = 40) => ringPts(r, n, c[0], c[1]);
const turned = (pts, a, c = [0, 0]) => { const k = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [x * k - y * s + c[0], x * s + y * k + c[1]]); };
const flip = (pts) => pts.map(p => [-p[0], ...p.slice(1)]).reverse();
const arc = (r, a, b, n, c = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
const tinted = (kit, name, color) => { const m = kit.clone(); m.name = name; m.color.set(color); return m; };
const clean = (p) => p.filter((q, i) => { const o = p[(i + p.length - 1) % p.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-4; });

/** A smooth line through points, `n` steps between each two (Catmull-Rom), ends included. */
function smooth(pts, n = 5) {
  const out = [], q = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}
/** A closed line from points: [x, y] is a corner, [x, y, 1] lies on a curve. */
function drawn(pts, step = 5) {
  const out = [], n = pts.length, s = pts.findIndex(p => !p[2]);
  if (s < 0) return smooth([...pts, ...pts, ...pts], step).slice(n * step, 2 * n * step);
  for (let k = 0; k < n;) {
    const run = [pts[(s + k) % n]];
    do { k++; run.push(pts[(s + k) % n]); } while (run[run.length - 1][2]);
    out.push(...(run.length === 2 ? [run[0].slice(0, 2)] : smooth(run, step).slice(0, -1)));
  }
  return clean(out);
}
const sheet = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;

/** A plate whose openings each have their own bevel: holes are [outline at the bore, bevel]. Returns { top, edge }.
 *  `inks` are outlines left open in the top alone, for engraving, which brings its own walls. */
function solid(outline, holes, { z0, z1, bevel, inks = [] }) {
  const o = ccw(outline), far = [[-50, -50], [50, -50], [50, 50], [-50, 50]];
  const top = plate(bevel ? insetPoly(o, bevel) : o, { holes: [...holes.map(([h, b]) => (b ? insetPoly(ccw(h), -b) : h)), ...inks], z0, z1, bevel: 0 }).top;
  const edges = [plate(o, { z0, z1, bevel }).edge];
  for (const [h, b] of holes) {
    // the kit cuts one bevel into all holes of a plate, so each hole is cut from a blank whose own four walls are dropped
    const e = plate(far, { holes: [h], z0, z1, bevel: 0, holeBevel: b, steps: 2 }).edge, g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(e.attributes[k].array.slice(24 * n), n));
    edges.push(g);
  }
  return { top, edge: join(edges) };
}

/** Letters cut into a face at z: sloping walls and a floor `deep` down. Returns { ink, tops } (tops: the islands inside letters). */
function engraved(glyphs, z, { deep = 0.06, lean = 0.02 } = {}) {
  const Q = [], N = [], U = [], parts = [], tops = [];
  for (const [outer, ...holes] of glyphs) {
    const loops = [ccw(outer), ...holes.map(h => ccw(h).slice().reverse())], low = loops.map(l => insetPoly(l, lean));
    parts.push(plate(low[0], { holes: low.slice(1), z0: z - 0.2, z1: z - deep, bevel: 0 }).top);
    for (const h of holes) tops.push(plate(h, { z0: z - 0.2, z1: z, bevel: 0 }).top);
    const k = Math.hypot(deep, lean), c = deep / k, s = lean / k;
    loops.forEach((l, li) => {
      for (let i = 0; i < l.length; i++) {
        const j = (i + 1) % l.length, p = l[i], q = l[j], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d;
        for (const [m, e] of [[i, 0], [j, 0], [j, 1], [i, 0], [j, 1], [i, 1]]) { const v = (e ? low[li] : l)[m]; Q.push(v[0], v[1], z - e * deep); N.push(nx * c, ny * c, s); U.push(v[0], v[1]); }
      }
    });
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, n] of [['position', Q, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
  return { ink: join([g, ...parts]), tops };
}

// ------------------------------------------------------------------------------------------------ lettering
const flat = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i] / 1000, l[2 * i + 1] / 1000]);
/** Brand marks on the bridge: the GS level with its place on the arc, the name letter by letter round it. */
function marks() {
  const k = 2.3 / GS_SIZE[0], gs = GS.map(g => g.map(l => turned(flat(l).map(p => [p[0] * k, p[1] * k]), 14 * DEG, [1.79, -7.36])));
  const R = 9.27, mid = -76.4, w = 8.45 / WORD_SIZE[0];
  const name = WORD.map((g) => {
    const x = flat(g[0]).map(p => p[0]), m = (Math.min(...x) + Math.max(...x)) / 2 * w, a = mid * DEG + m / R;
    return g.map(l => turned(flat(l).map(p => [p[0] * w - m, p[1] * w]), a + Math.PI / 2, [R * Math.cos(a), R * Math.sin(a)]));
  });
  return [...gs, ...name];
}

const oval = (cx, cy, rx, ry, n = 28) => Array.from({ length: n }, (_, i) => { const a = TAU * i / n, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 2.25 + Math.abs(s) ** 2.25) ** (-1 / 2.25); return [cx + rx * c * k, cy + ry * s * k]; });
const STEM = [[0, 1], [0, 0.935], [0.1, 0.915], [0.1, 0.085], [0, 0.065]];
// The rotor's Roman capitals and figures, in cap heights, after the maker's picture of the band laid out straight [R]
const ROMAN = {
  H: [[[0, 0], [0.37, 0], [0.37, 0.065], [0.275, 0.085], [0.275, 0.465], [0.725, 0.465], [0.725, 0.085], [0.63, 0.065], [0.63, 0], [1, 0], [1, 0.065], [0.9, 0.085], [0.9, 0.915], [1, 0.935], [1, 1], [0.63, 1], [0.63, 0.935], [0.725, 0.915], [0.725, 0.535], [0.275, 0.535], [0.275, 0.915], [0.37, 0.935], [0.37, 1], ...STEM]],
  I: [[[0, 0], [0.5, 0], [0.5, 0.065], [0.34, 0.085], [0.34, 0.915], [0.5, 0.935], [0.5, 1], [0, 1], [0, 0.935], [0.16, 0.915], [0.16, 0.085], [0, 0.065]]],
  '-': [[[0, 0.4], [0.36, 0.4], [0.36, 0.51], [0, 0.51]]],
  B: [[[0, 0], [0.5, 0], [0.7, 0.04, 1], [0.82, 0.15, 1], [0.84, 0.28, 1], [0.78, 0.43, 1], [0.62, 0.52], [0.74, 0.6, 1], [0.79, 0.74, 1], [0.73, 0.9, 1], [0.6, 0.98, 1], [0.45, 1], ...STEM],
    [[0.28, 0.07], [0.45, 0.07], [0.58, 0.11, 1], [0.65, 0.28, 1], [0.58, 0.44, 1], [0.45, 0.485], [0.28, 0.485]], [[0.28, 0.555], [0.42, 0.555], [0.55, 0.6, 1], [0.605, 0.74, 1], [0.55, 0.88, 1], [0.42, 0.93], [0.28, 0.93]]],
  E: [[[0, 0], [0.8, 0], [0.85, 0.28], [0.79, 0.28], [0.7, 0.1], [0.6, 0.07], [0.28, 0.07], [0.28, 0.475], [0.45, 0.475], [0.52, 0.45], [0.55, 0.36], [0.61, 0.36], [0.61, 0.65], [0.55, 0.65], [0.52, 0.56], [0.45, 0.54], [0.28, 0.54], [0.28, 0.93], [0.58, 0.93], [0.67, 0.9], [0.75, 0.74], [0.81, 0.74], [0.78, 1], ...STEM]],
  A: [[[0, 0], [0.32, 0], [0.32, 0.065], [0.22, 0.085], [0.29, 0.28], [0.62, 0.28], [0.69, 0.085], [0.59, 0.065], [0.59, 0], [1, 0], [1, 0.065], [0.9, 0.085], [0.58, 1.02], [0.47, 1.02], [0.14, 0.085], [0, 0.065]], [[0.315, 0.35], [0.595, 0.35], [0.455, 0.77]]],
  T: [[[0.24, 0], [0.62, 0], [0.62, 0.065], [0.52, 0.085], [0.52, 0.93], [0.64, 0.93], [0.74, 0.88], [0.79, 0.7], [0.86, 0.7], [0.84, 1], [0.02, 1], [0, 0.7], [0.07, 0.7], [0.12, 0.88], [0.22, 0.93], [0.34, 0.93], [0.34, 0.085], [0.24, 0.065]]],
  P: [[[0, 0], [0.4, 0], [0.4, 0.065], [0.28, 0.085], [0.28, 0.42], [0.46, 0.42], [0.66, 0.47, 1], [0.79, 0.58, 1], [0.82, 0.72, 1], [0.78, 0.87, 1], [0.66, 0.97, 1], [0.48, 1], ...STEM], [[0.28, 0.49], [0.43, 0.49], [0.57, 0.54, 1], [0.625, 0.71, 1], [0.57, 0.88, 1], [0.43, 0.93], [0.28, 0.93]]],
  O: [oval(0.46, 0.5, 0.46, 0.52), oval(0.46, 0.5, 0.27, 0.455)],
  W: [[[0, 1], [0, 0.935], [0.1, 0.915], [0.36, -0.02], [0.45, -0.02], [0.68, 0.66], [0.89, -0.02], [0.98, -0.02], [1.25, 0.915], [1.35, 0.935], [1.35, 1], [1.04, 1], [1.04, 0.935], [1.16, 0.915], [0.97, 0.25], [0.76, 0.915], [0.86, 0.935], [0.86, 1], [0.5, 1], [0.5, 0.935], [0.6, 0.915], [0.645, 0.76], [0.475, 0.25], [0.28, 0.915], [0.38, 0.935], [0.38, 1]]],
  R: [[[0, 0], [0.38, 0], [0.38, 0.065], [0.28, 0.085], [0.28, 0.47], [0.42, 0.47], [0.53, 0.4, 1], [0.6, 0.18, 1], [0.68, 0.02, 1], [0.82, -0.02, 1], [0.93, 0.05, 1], [0.97, 0.16], [0.92, 0.17], [0.86, 0.08, 1], [0.8, 0.1, 1], [0.75, 0.25, 1], [0.7, 0.42, 1], [0.58, 0.505], [0.72, 0.56, 1], [0.8, 0.74, 1], [0.74, 0.91, 1], [0.6, 0.985, 1], [0.46, 1], ...STEM], [[0.28, 0.54], [0.42, 0.54], [0.56, 0.59, 1], [0.61, 0.74, 1], [0.56, 0.88, 1], [0.42, 0.93], [0.28, 0.93]]],
  S: [[[0.6, 1], [0.54, 1], [0.5, 0.955], [0.42, 1, 1], [0.27, 1.015, 1], [0.09, 0.93, 1], [0.02, 0.74, 1], [0.1, 0.55, 1], [0.3, 0.43, 1], [0.45, 0.31, 1], [0.45, 0.14, 1], [0.32, 0.06, 1], [0.18, 0.13, 1], [0.08, 0.34], [0.01, 0.34], [0.01, 0], [0.07, 0], [0.12, 0.05], [0.2, 0, 1], [0.36, -0.015, 1], [0.57, 0.07, 1], [0.65, 0.27, 1], [0.56, 0.48, 1], [0.35, 0.6, 1], [0.21, 0.71, 1], [0.21, 0.86, 1], [0.32, 0.94, 1], [0.44, 0.88, 1], [0.53, 0.69], [0.6, 0.69]]],
  V: [[[0, 1], [0, 0.935], [0.1, 0.915], [0.46, -0.02], [0.55, -0.02], [0.88, 0.915], [1, 0.935], [1, 1], [0.68, 1], [0.68, 0.935], [0.79, 0.915], [0.565, 0.24], [0.32, 0.915], [0.43, 0.935], [0.43, 1]]],
  U: [[[0, 1], [0, 0.935], [0.1, 0.915], [0.1, 0.34], [0.14, 0.14, 1], [0.28, 0, 1], [0.52, -0.02, 1], [0.74, 0.06, 1], [0.85, 0.24, 1], [0.87, 0.4], [0.87, 0.915], [0.98, 0.935], [0.98, 1], [0.66, 1], [0.66, 0.935], [0.79, 0.915], [0.79, 0.4], [0.76, 0.22, 1], [0.66, 0.1, 1], [0.5, 0.07, 1], [0.35, 0.13, 1], [0.28, 0.35], [0.28, 0.915], [0.38, 0.935], [0.38, 1]]],
  0: [oval(0.33, 0.5, 0.33, 0.52), oval(0.33, 0.5, 0.165, 0.455)],
  3: [[[0, 0.17, 1], [0.06, 0.05, 1], [0.28, -0.02, 1], [0.5, 0.04, 1], [0.62, 0.25, 1], [0.55, 0.45, 1], [0.4, 0.53], [0.52, 0.61, 1], [0.57, 0.76, 1], [0.48, 0.95, 1], [0.28, 1.02, 1], [0.1, 0.96, 1], [0.02, 0.82, 1], [0.1, 0.74, 1], [0.19, 0.8, 1], [0.18, 0.9, 1], [0.28, 0.955, 1], [0.38, 0.9, 1], [0.4, 0.75, 1], [0.34, 0.6, 1], [0.2, 0.56], [0.2, 0.5], [0.35, 0.46, 1], [0.43, 0.27, 1], [0.38, 0.1, 1], [0.27, 0.045, 1], [0.17, 0.09, 1], [0.2, 0.2, 1], [0.11, 0.28, 1]]],
  6: [[[0.34, -0.02, 1], [0.55, 0.04, 1], [0.68, 0.29, 1], [0.6, 0.52, 1], [0.4, 0.61, 1], [0.27, 0.57, 1], [0.2, 0.5], [0.22, 0.72, 1], [0.32, 0.9, 1], [0.42, 0.95, 1], [0.46, 0.9, 1], [0.44, 0.82, 1], [0.52, 0.76, 1], [0.6, 0.83, 1], [0.55, 0.96, 1], [0.42, 1.02, 1], [0.2, 0.92, 1], [0.05, 0.7, 1], [0, 0.45, 1], [0.04, 0.18, 1], [0.15, 0.03, 1]], oval(0.345, 0.29, 0.15, 0.24, 20)],
  8: [[[0.32, -0.02, 1], [0.53, 0.04, 1], [0.64, 0.25, 1], [0.57, 0.43, 1], [0.45, 0.52, 1], [0.55, 0.62, 1], [0.59, 0.77, 1], [0.5, 0.95, 1], [0.32, 1.02, 1], [0.14, 0.95, 1], [0.05, 0.77, 1], [0.09, 0.62, 1], [0.19, 0.52, 1], [0.07, 0.43, 1], [0, 0.25, 1], [0.11, 0.04, 1]], oval(0.32, 0.245, 0.165, 0.21, 20), oval(0.32, 0.765, 0.135, 0.19, 20)],
};
// [R] where each stands on the band, degrees from its foot: [character, from, to]
const BAND_TEXT = [['H', -77.5, -72.2], ['I', -71.6, -69], ['-', -68.6, -66.9], ['B', -66, -61.6], ['E', -61.2, -56.8], ['A', -56.3, -51.2], ['T', -51, -46.9], ['3', -45, -41.8], ['6', -41, -37.6], [0, -37, -33.6], [0, -33, -29.5], [0, -28.8, -25.2],
  ['P', -21.2, -17], ['O', -16.6, -11.9], ['W', -11.6, -4.8], ['E', -4.4, 0], ['R', 0.8, 5.6], ['R', 8, 12.8], ['E', 13.1, 17.5], ['S', 18.4, 22], ['E', 22.7, 27.1], ['R', 27.6, 32.4], ['V', 32.4, 37.7], ['E', 38, 42.4], [8, 45, 48.2], [0, 49, 52.4],
  ['H', 54.2, 59.5], ['O', 60, 64.7], ['U', 65.2, 70.2], ['R', 70.9, 75.7], ['S', 76.4, 80]];
const CAP = 1.08, TEXT_FOOT = 12.55;   // [R] letter height, and the radius their feet stand on
/** The rotor's letters as closed lines in place, weight at the foot, read by someone looking at the back. */
function bandGlyphs() {
  return BAND_TEXT.map(([ch, a0, a1]) => {
    const loops = ROMAN[ch].map(l => drawn(l, 4)), xs = loops[0].map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), mid = (a0 + a1) / 2 * DEG - Math.PI / 2 - REST;
    const k = (a1 - a0) * DEG * (TEXT_FOOT - CAP / 2) / (hi - lo), c = [TEXT_FOOT * Math.cos(mid), TEXT_FOOT * Math.sin(mid)];
    return loops.map(l => turned(l.map(([x, y]) => [(x - (lo + hi) / 2) * k, y * CAP]), mid + Math.PI / 2, c));
  });
}

/** Plain capitals and figures for the small engravings: each a stroke `w` wide along a line, or a closed shape. */
const strokeOf = (pts, w) => {
  const side = (s) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - s * (b[1] - a[1]) / d * w / 2, p[1] + s * (b[0] - a[0]) / d * w / 2]; });
  return [...side(1), ...side(-1).reverse()];
};
const T = 0.13, PLAIN = {
  0: [0.62, [oval(0.31, 0.5, 0.31, 0.5, 24), oval(0.31, 0.5, 0.31 - T, 0.5 - T, 24)]],
  1: [0.3, [[[0.2, 0], [0.2 + T, 0], [0.2 + T, 1], [0.2, 1], [0.02, 0.84], [0.08, 0.76], [0.2, 0.85]]]],
  S: [0.6, [strokeOf(smooth([[0.53, 0.76], [0.44, 0.9], [0.29, 0.935], [0.13, 0.87], [0.08, 0.73], [0.16, 0.59], [0.32, 0.51], [0.48, 0.42], [0.54, 0.26], [0.45, 0.11], [0.3, 0.065], [0.14, 0.11], [0.06, 0.25]], 3), T)]],
  E: [0.56, [[[0, 0], [0.56, 0], [0.56, T], [T, T], [T, 0.45], [0.5, 0.45], [0.5, 0.45 + T], [T, 0.45 + T], [T, 1 - T], [0.55, 1 - T], [0.55, 1], [0, 1]]]],
  I: [T, [[[0, 0], [T, 0], [T, 1], [0, 1]]]],
  K: [0.64, [[[0, 0], [T, 0], [T, 0.34], [0.23, 0.46], [0.49, 0], [0.64, 0], [0.32, 0.56], [0.63, 1], [0.47, 1], [T, 0.52], [T, 1], [0, 1]]]],
  O: [0.8, [oval(0.4, 0.5, 0.4, 0.5, 24), oval(0.4, 0.5, 0.4 - T, 0.5 - T, 24)]],
  F: [0.54, [[[0, 0], [T, 0], [T, 0.43], [0.46, 0.43], [0.46, 0.43 + T], [T, 0.43 + T], [T, 1 - T], [0.54, 1 - T], [0.54, 1], [0, 1]]]],
  R: [0.61, [[[0, 0], [T, 0], [T, 0.42], [0.27, 0.42], [0.46, 0], [0.61, 0], [0.405, 0.44], [0.53, 0.52], [0.585, 0.62], [0.6, 0.71], [0.585, 0.8], [0.53, 0.9], [0.44, 0.97], [0.33, 1], [0, 1]], [[T, 0.55], [0.32, 0.55], [0.41, 0.58], [0.465, 0.64], [0.475, 0.71], [0.465, 0.78], [0.41, 0.84], [0.32, 0.87], [T, 0.87]]]],
  P: [0.6, [[[0, 0], [T, 0], [T, 0.4], [0.33, 0.4], [0.46, 0.43], [0.55, 0.51], [0.59, 0.6], [0.6, 0.7], [0.585, 0.8], [0.53, 0.9], [0.44, 0.97], [0.33, 1], [0, 1]], [[T, 0.53], [0.32, 0.53], [0.41, 0.56], [0.465, 0.62], [0.475, 0.7], [0.465, 0.78], [0.41, 0.84], [0.32, 0.87], [T, 0.87]]]],
  T: [0.66, [[[0.265, 0], [0.395, 0], [0.395, 1 - T], [0.66, 1 - T], [0.66, 1], [0, 1], [0, 1 - T], [0.265, 1 - T]]]],
  Y: [0.7, [[[0.285, 0], [0.415, 0], [0.415, 0.42], [0.7, 1], [0.55, 1], [0.35, 0.56], [0.15, 1], [0, 1], [0.285, 0.42]]]],
  V: [0.7, [[[0.28, 0], [0.42, 0], [0.7, 1], [0.56, 1], [0.35, 0.2], [0.14, 1], [0, 1]]]],
  N: [0.64, [[[0, 0], [T, 0], [T, 0.76], [0.49, 0], [0.64, 0], [0.64, 1], [0.51, 1], [0.51, 0.24], [0.15, 1], [0, 1]]]],
  M: [0.74, [[[0, 0], [T, 0], [T, 0.7], [0.32, 0.2], [0.42, 0.2], [0.61, 0.7], [0.61, 0], [0.74, 0], [0.74, 1], [0.6, 1], [0.37, 0.4], [0.14, 1], [0, 1]]]],
  W: [0.84, [[[0.16, 0], [0.29, 0], [0.42, 0.62], [0.55, 0], [0.68, 0], [0.84, 1], [0.71, 1], [0.61, 0.3], [0.48, 0.92], [0.36, 0.92], [0.23, 0.3], [0.13, 1], [0, 1]]]],
  L: [0.52, [[[0, 0], [0.52, 0], [0.52, T], [T, T], [T, 1], [0, 1]]]],
  J: [0.53, [strokeOf([[0.46, 1], [0.46, 0.28], [0.43, 0.16], [0.34, 0.085], [0.25, 0.07], [0.14, 0.12], [0.075, 0.24]], T)]],
  C: [0.62, [strokeOf([[0.57, 0.77], [0.49, 0.885], [0.35, 0.935], [0.2, 0.88], [0.1, 0.74], [0.065, 0.5], [0.1, 0.26], [0.2, 0.12], [0.35, 0.065], [0.49, 0.115], [0.57, 0.23]], T)]],
  '-': [0.46, [[[0, 0.42], [0.46, 0.42], [0.46, 0.42 + T], [0, 0.42 + T]]]],
  A: [0.7, [[[0, 0], [0.135, 0], [0.205, 0.25], [0.495, 0.25], [0.565, 0], [0.7, 0], [0.455, 0.87], [0.42, 0.96], [0.35, 1], [0.28, 0.96], [0.245, 0.87]], [[0.24, 0.37], [0.46, 0.37], [0.375, 0.8], [0.35, 0.84], [0.325, 0.8]]]],   // [R] round at the top
  5: [0.61, [[[0.53, 1], [0.07, 1], [0.03, 0.46], [0.16, 0.46], [0.2, 0.5], [0.3, 0.53], [0.41, 0.49], [0.47, 0.4], [0.475, 0.3], [0.43, 0.19], [0.34, 0.13], [0.23, 0.13], [0.14, 0.18], [0.12, 0.24], [0, 0.2], [0.05, 0.1], [0.15, 0.02], [0.29, 0], [0.43, 0.03], [0.54, 0.12], [0.6, 0.26], [0.605, 0.38], [0.56, 0.52], [0.46, 0.62], [0.33, 0.655], [0.22, 0.635], [0.175, 0.61], [0.19, 0.87], [0.53, 0.87]]]],
  9: [0.6, [[[0.08, 0.07], [0.2, 0], [0.33, 0.01], [0.47, 0.08], [0.56, 0.22], [0.6, 0.42], [0.6, 0.68], [0.57, 0.83], [0.47, 0.95], [0.31, 1], [0.15, 0.96], [0.04, 0.85], [0, 0.69], [0.04, 0.53], [0.14, 0.41], [0.28, 0.365], [0.4, 0.39], [0.465, 0.44], [0.44, 0.27], [0.38, 0.17], [0.29, 0.125], [0.2, 0.135], [0.14, 0.18]], oval(0.3, 0.685, 0.17, 0.19, 16)]],
};
/** A line round the axis at radius r, tops towards the axis, from angle a0 (degrees, anticlockwise from 3 o'clock) onwards. */
function plainArc(str, r, a0, cap, gap) {
  let s = 0;
  return [...str].map((ch) => {
    const [w, loops] = PLAIN[ch], a = a0 * DEG + (s + w / 2) * cap / r; s += w + gap;
    return loops.map(l => turned(l.map(([x, y]) => [(x - w / 2) * cap, (y - 0.5) * cap]), a + Math.PI / 2, [r * Math.cos(a), r * Math.sin(a)]));
  });
}

/** The same with every letter on an even step of `step` degrees, the first one's middle at a0, as a machine engraves them. */
function evenArc(str, r, a0, step, cap) {
  return [...str].flatMap((ch, i) => {
    if (ch === ' ') return [];
    const [w, loops] = PLAIN[ch], a = (a0 + i * step) * DEG;
    return [loops.map(l => turned(l.map(([x, y]) => [(x - w / 2) * cap, (y - 0.5) * cap]), a + Math.PI / 2, [r * Math.cos(a), r * Math.sin(a)]))];
  });
}

// ------------------------------------------------------------------------------------------------ outlines
// the striped tops, at the inner side of their polished edge [R]; a third value of 1 marks a point on a curve
const COCK = [[-9.0, 8.5], [-6.15, 7.02], [-5.65, 7.48, 1], [-5.0, 7.98, 1], [-4.2, 8.3, 1], [-3.4, 8.47, 1], [-2.75, 8.47, 1], [-2.25, 8.25, 1], [-1.8, 8.09, 1], [-1.35, 8.05, 1], [-0.9, 8.16, 1], [-0.6, 8.42, 1], [-0.3, 8.7, 1], [0.1, 8.9, 1], [0.6, 9.03, 1], [1.2, 9.12, 1], [1.9, 9.14, 1], [2.6, 9.03, 1], [3.3, 8.8, 1], [3.86, 8.5],
  [4.9, 9.63], [6.05, 10.83], [4.8, 11.32, 1], [3.2, 11.9], [2.9, 11.62, 1], [2.45, 11.32, 1], [1.8, 11.0, 1], [1.0, 10.74, 1], [0.2, 10.64, 1], [-0.35, 10.7, 1], [-0.85, 10.87, 1], [-1.4, 10.98, 1], [-1.95, 10.92, 1], [-2.45, 10.68, 1], [-3.0, 10.32, 1], [-3.9, 10.03, 1], [-4.9, 9.96, 1], [-5.8, 10.12, 1], [-6.6, 10.42], [-7.9, 9.5, 1]];
const TRAIN = [[-9.55, 7.7], [-10.9, 5.7], [-10.72, 5.35, 1], [-10.57, 4.85, 1], [-10.58, 4.35, 1], [-10.72, 3.85, 1], [-10.95, 3.3, 1], [-11.13, 2.7], [-10.4, 2.4, 1], [-9.75, 2.02, 1], [-9.2, 1.52, 1], [-8.7, 1.02, 1], [-8.15, 0.45, 1], [-7.65, -0.2, 1], [-7.3, -0.9, 1], [-7.05, -1.7, 1], [-6.8, -2.45, 1], [-6.5, -3.05, 1], [-6.05, -3.5, 1], [-5.5, -3.7, 1], [-4.95, -3.58, 1], [-4.4, -3.22, 1], [-3.8, -2.98, 1], [-3.2, -2.75, 1],
  [-2.5, -2.3], [-2.05, -1.2, 1], [-1.9, 0, 1], [-1.95, 1.6, 1], [-2.18, 3.7], [-3.3, 4.02, 1], [-4.2, 4.42, 1], [-5.0, 4.96, 1], [-6.0, 5.75, 1], [-7.0, 6.47, 1], [-8.0, 7.05, 1], [-8.9, 7.47, 1]];
const UPPER = [[6.7, 10.22], [5.5, 9.0], [4.0, 7.3, 1], [3.45, 6.55, 1], [2.95, 5.85, 1], [2.35, 5.22, 1], [1.6, 4.72, 1], [0.7, 4.33, 1], [-0.2, 4.12, 1], [-1.2, 4.0, 1], [-1.75, 3.95], [-1.7, 2.6], [0.6, 2.55, 1], [2.3, 1.8, 1], [2.9, 1.9], [3.45, 2.62], [4.22, 3.4], [4.28, 3.85, 1], [4.5, 4.4, 1], [4.9, 4.92, 1], [5.4, 5.3, 1], [6.0, 5.5, 1], [6.6, 5.56, 1], [7.02, 5.55], [7.9, 6.17], [8.9, 6.8], [9.75, 7.25], [9.1, 7.95, 1], [8.4, 8.72, 1], [7.6, 9.53, 1]];
const RIGHT = [[10.45, 6.33], [9.0, 5.58], [8.0, 5.04, 1], [7.45, 4.76, 1], [6.9, 4.66, 1], [6.35, 4.54, 1], [5.86, 4.22, 1], [5.52, 3.72, 1], [5.35, 3.15, 1], [5.08, 2.7], [4.15, 1.9], [4.42, 1.2, 1], [4.5, 0.2, 1], [4.4, -0.72], [5.3, -0.35, 1], [6.2, -0.1, 1], [6.95, 0.03, 1], [7.5, -0.06, 1], [8.1, -0.3, 1], [8.8, -0.47, 1], [9.5, -0.48, 1], [10.3, -0.3, 1], [11.2, 0.05, 1], [12.27, 0.3], [12.24, 1.1, 1], [12.12, 2.1, 1], [11.87, 3.1, 1], [11.48, 4.25, 1], [11.0, 5.3, 1]];
const BARREL = [[-12.2, 1.5], [-12.36, 0.8, 1], [-12.41, 0, 1], [-12.33, -1.0, 1], [-12.13, -2.0, 1], [-11.85, -3.2, 1], [-11.6, -4.3, 1], [-11.33, -4.98], [-10.85, -5.02, 1], [-10.35, -5.3, 1], [-10.02, -5.75, 1], [-9.88, -6.3, 1], [-9.95, -6.95],   // below here the weight hides it [E]
  ...arc(12.15, 218.5, 350, 44).map(p => [...p, 1]), [12.08, -1.33], [11.2, -1.42, 1], [10.0, -1.68, 1], [9.2, -1.74, 1], [8.5, -1.65, 1], [7.85, -1.4, 1], [7.4, -1.12], [6.6, -1.2, 1], [5.92, -1.47],
  ...arc(6.1, -14.5, -133, 40).slice(1, -1).map(p => [...p, 1]), [-4.3, -4.41], ...arc(2.36, -60, -164, 12, [-5.71, -2.45]).slice(1, -1).map(p => [...p, 1]), [-8.0, -3.05], [-8.1, -2.0, 1], [-8.28, -1.2, 1], [-8.6, -0.55, 1], [-9.05, 0.05, 1], [-9.6, 0.51, 1], [-10.2, 0.94, 1], [-10.9, 1.26, 1], [-11.6, 1.45, 1]];
// the frosted lower rim; it runs on a little under the bridge that stands on it
const RIMS = [
  [[-8.75, 12.6], [-11.95, 9.45], [-9.05, 8.28], [-6.0, 9.0], [-6.45, 10.75]],
  [[3.35, 11.7], [3.3, 10.6], [5.6, 10.0], [6.3, 10.62], [8.55, 12.95], [8.2, 13.6], [4.62, 14.72]],
  [[-11.95, 8.93], [-13.55, 7.0], [-13.7, 6.62], [-12.2, 6.18, 1], [-11.55, 5.9, 1], [-11.05, 5.55], [-10.2, 5.7], [-9.0, 7.2], [-9.55, 7.95]],
  [[9.0, 12.4], [6.92, 10.45], [6.4, 9.5], [9.2, 6.7], [9.95, 7.1], [12.7, 8.72], [11.84, 9.86], [11.6, 9.62], ...arc(0.8, 22, -291, 34, [10.85, 9.32]), [11.12, 10.18], [11.3, 10.42], [10.4, 11.35]],   // [R] a round opening that breaks through the edge, the case screw deep in it
];
/** The rest of the lower rim: from under the crown screw round the foot to 3 o'clock. The foot of it is [E]. */
const RIM_ROUND = [[-13.85, 6.02], ...arc(15.05, 158, 391, 92).map(p => [...p, 1]), [10.72, 6.42], [11.45, 5.1, 1], [12.0, 3.75, 1], [12.35, 2.4, 1], [12.5, 1.1, 1], ...arc(12.5, 0, -135, 40).map(p => [...p, 1]), [-9.6, -6.6], [-10.6, -4.6], [-11.4, -3, 1], [-12.0, -1, 1], [-12.0, 1.0, 1], [-11.85, 1.95], [-12.12, 2.4, 1], [-12.2, 3.0, 1], [-12.0, 3.85, 1], [-11.78, 4.6, 1], [-11.88, 5.08, 1], [-12.35, 5.5, 1]];

// the rotor is alike on both sides of its weight, so half of it is written down [R]
const ARM = [[1.2, 3.62], [2.2, 3.13], [3.05, 2.4], [3.65, 1.67], [4.25, 1.02], [4.95, 0.57], [5.85, 0.26], [6.85, 0.12], [8, 0.16], [9.5, 0.2], [11, 0.1], [12.5, -0.1], [13.93, -0.38]];
const ROTOR_R = 13.94, WIN_R = 10.16, HUB_R = 3.24;
function rotorOutline() {
  const run = smooth([...ARM.slice().reverse(), [0, 3.8], ...flip(ARM).reverse()], 6), a = Math.asin(0.38 / ROTOR_R) / DEG;
  return ccw([...run, ...arc(ROTOR_R, 180 + a, 360 - a, 130).slice(1, -1)]);
}
function rotorWindow() {
  const top = [[3.88, -0.98], [3.98, -0.86], [4.14, -0.82], [4.5, -0.92], [5.5, -1.08], [7, -1.17], [8.5, -1.12], [9.55, -1.04]], hub = 3.98;
  const right = smooth(top, 5), a0 = -Math.asin(1.5 / WIN_R) / DEG, corner = arc(0.36, 80, -8, 6, [9.7, -1.41]);
  const side = [...right, ...corner, ...arc(WIN_R, a0, -90, 50)];
  const h0 = Math.asin(1.15 / hub) / DEG, inner = arc(hub, -90, -h0, 34);
  return clean(ccw([...side, ...flip(side), ...flip(inner).slice(0), ...[]].concat(inner.slice(1))));
}

// ------------------------------------------------------------------------------------------------ surfaces
/** The fine even grain of a blasted face: a normal map without direction, `tile` mm to a repeat. */
function grainMap(aniso, size = 512, tile = 5.5) {
  const r = rng(95), raw = Float32Array.from({ length: size * size }, () => r() - 0.5), d = new Uint8Array(size * size * 4);
  const R = (x, y) => raw[((y + size) % size) * size + ((x + size) % size)];
  const h = raw.map((v, i) => { const x = i % size, y = (i / size) | 0; return v + 0.4 * (R(x + 1, y) + R(x, y + 1) + R(x + 1, y + 1)); });
  const H = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 0.32, dy = (H(x, y + 1) - H(x, y - 1)) * 0.32, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (-dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso || 1; t.needsUpdate = true;
  return t;
}
/** Soft shadow painted on a clear canvas (the lamps throw none in here): paint(x, blur) with blur in mm. */
function dusk(paint, half = 15.4, size = 1024) {
  const { c, x, k } = mmCanvas(size, half);
  paint(x, (b) => { x.filter = `blur(${(b * k).toFixed(1)}px)`; });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return new THREE.MeshBasicMaterial({ name: 'soft shadow', map: t, transparent: true, depthWrite: false, toneMapped: false });
}
// These faces look straight at the back, and in both of the site's lights the part of the room they mirror is mostly dark, where
// every photograph shows pale metal. So they keep a least light of their own, added as sqrt(a2 + b2), as the case's metals do
// (finish.js). It follows the room's strength, so it goes out at night, and it is off on the wrist, where the room is light all round.
// The colour of the lamps is mostly taken out of what they mirror: rhodium plate looks neutral silver in every one of the maker's pictures.
const PALE = `
uniform float leastLight;
float paleRoom( vec3 d ) { return 0.55 + 0.25 * sin( 2.0 * atan( d.y, d.z ) + 1.5 * d.x + 0.6 ); }`;
// the same for the narrow polished edges, which show bright and dark folds along their length
const FOLDS = PALE.replace('0.55 + 0.25 * sin( 2.0 * atan( d.y, d.z ) + 1.5 * d.x + 0.6 )', '0.22 + 0.95 * pow( 0.5 + 0.5 * sin( 2.0 * atan( d.y, d.z ) + 2.4 * d.x + 0.6 ), 2.0 )');
/** A light of strength k that follows the room's, for a material's shader. */
function follow(m, k) {
  const least = { value: 0 };
  m.onBeforeRender = (_, scene) => {
    const day = m.envMap ? m.envMapIntensity * 8 : scene.environmentIntensity;
    least.value = scene.children.some(o => o.name === 'wrist') ? 0 : k * Math.min(1, day);
  };
  return least;
}
/** [R] The stones show one soft light on the shoulder of the dome, at the upper left, not each small lamp of the room. */
function oneLight(m) {
  const least = follow(m, 1.25);
  m.onBeforeCompile = (s) => {
    s.uniforms.leastLight = least;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 finCentre;\nvarying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOut = normalMatrix * vec3( position.xy - finCentre, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float leastLight;\nvarying vec3 vOut;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float shoulder = smoothstep( 0.0, 0.12, dot( geometryNormal, normalize( vOut + vec3( 1e-5 ) ) ) );
        reflectedLight.directSpecular += vec3( 1.0, 0.84, 0.93 ) * leastLight * shoulder * pow( max( 0.0, dot( geometryNormal, normalize( vec3( -0.27, 0.33, 0.905 ) ) ) ), 70.0 );`);
  };
  m.customProgramCacheKey = () => 'movement jewels';
  return m;
}
/** [R] Metal turned round its own middle shines where the turning lies across the light and is dark a quarter turn on. The light
 *  stands still while the wheel swings. */
function turnedLight(m) {
  const kit = m.onBeforeCompile, was = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    kit.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOut = normalMatrix * vec3( position.xy, 0.0 );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOut;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float across = dot( normalize( cross( geometryNormal, normalize( vOut ) ) ), normalize( vec3( -0.62, 0.78, 0.0 ) ) );
        float sweep = mix( 0.34, 1.45, pow( 1.0 - across * across, 2.0 ) );
        reflectedLight.indirectSpecular *= sweep; reflectedLight.directSpecular *= sweep;`);
  };
  m.customProgramCacheKey = () => `${was.call(m)} turned`;
  return m;
}
/** Give a material that least light, `k` strong; `face` rewrites the lines of its shader that lay out the finish. */
function pale(m, k, key, face = (t) => t, room = PALE) {
  const kit = m.onBeforeCompile, was = m.customProgramCacheKey, least = follow(m, k);
  m.onBeforeCompile = (s, r) => {
    kit.call(m, s, r);
    s.uniforms.leastLight = least;
    s.fragmentShader = face(s.fragmentShader).replace('#include <common>', () => `#include <common>\n${room}`)
      .replace('#include <lights_fragment_end>', () => `#include <lights_fragment_end>
        vec3 metal = max( diffuseColor.rgb, vec3( 0.02 ) ), lit = reflectedLight.indirectSpecular / metal, lamp = reflectedLight.directSpecular / metal;
        const vec3 grey = vec3( 0.2126, 0.7152, 0.0722 );
        reflectedLight.indirectSpecular = mix( vec3( dot( lit, grey ) ), lit, 0.25 ) * metal;
        reflectedLight.directSpecular = mix( vec3( dot( lamp, grey ) ), lamp, 0.25 ) * metal;
        vec3 leastSeen = leastLight * paleRoom( transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix ) ) * diffuseColor.rgb;
        reflectedLight.indirectSpecular = sqrt( reflectedLight.indirectSpecular * reflectedLight.indirectSpecular + leastSeen * leastSeen );`);
  };
  m.customProgramCacheKey = () => `${was.call(m)} pale ${key}`;
  return m;
}
// [R] The maker's stripes: each is a slope that starts white at its lower left edge and falls to dark grey at the next one, in
// both of the maker's lights, and the fine brushing runs straight across them all at one slant.
const slope = (slant, per) => (t) => t.replace('finBand( dot( d, b ) / uFinP.x, dot( d, a ), 0.0, a, b, uFinP.x, px, dir, ani, grad, tone );', (kit) => `${kit}
    float sf = fract( dot( d, b ) / uFinP.x ), sfar = 1.0 - smoothstep( 0.22, 0.6, px / uFinP.x );
    vec2 cut = vec2( ${Math.cos(slant).toFixed(5)}, ${Math.sin(slant).toFixed(5)} ), over = vec2( - cut.y, cut.x );
    vec2 sg = finGrooves( dot( d, over ), ${per.toFixed(4)}, px );
    dir = cut;
    grad = ( b * ( ( 2.0 * sf - 1.0 ) * uFinP.z ) + over * sg.y * uFinG.x ) * sfar;
    tone = ( 1.0 + sg.x * uFinG.y ) * mix( 0.8, mix( 1.2, 0.2, smoothstep( 0.2, 1.0, sf ) ), sfar );`);

const trace = (x, ...loops) => { x.beginPath(); for (const pts of loops) { pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } };

// ------------------------------------------------------------------------------------------------ the movement
export async function build9SA5({ M, F, S, frozen, report }) {
  const K = makeFinishes(M), group = new THREE.Group(), body = new THREE.Group();
  body.name = 'calibre 9SA5';
  group.add(body);

  const STRIPE = 2.27, LEAN = -46 * DEG, n0 = 0.97;   // [R] width, direction and phase; they run on from bridge to bridge
  const mats = {
    deck: pale(K.stripes({ width: STRIPE, angle: LEAN, dish: -0.05, centre: [n0 * Math.sin(-LEAN), n0 * Math.cos(LEAN)], color: 0xe4e5e8, roughness: 0.27, anisotropy: 0.7, relief: 0.07, tone: 0.3 }), 1, 'stripes', slope(-13 * DEG, 0.011)),
    rim: pale(K.grain({ centre: [11.9, 20.7], fine: 0.017, color: 0xcccdd0, roughness: 0.38, anisotropy: 0.7, tone: 0.3 }), 0.7, 'rim'),
    edge: pale(M.polished.clone(), 1, 'bevels', undefined, FOLDS), dark: K.shadow,   // [R] the cut edges are the brightest lines in every picture
    gilt: pale(tinted(F.gilt, 'gilt parts', 0xe4b04a), 0.45, 'gilt'),
    shade: new THREE.MeshPhysicalMaterial({ name: 'wheels in the shade', color: 0x40331f, metalness: 1, roughness: 0.42 }),
    ruby: oneLight(Object.assign(tinted(F.ruby, 'movement jewels', 0xffffff), { vertexColors: true, roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.5 })),   // the stones carry their own shades
    slot: new THREE.MeshPhysicalMaterial({ name: 'screw slots', color: 0x5d5a56, metalness: 0.8, roughness: 0.5 }),
    wheel: pale(K.brushed({ angle: 88 * DEG, fine: 0.014, color: 0xd6d7da, roughness: 0.3, tone: 0.34 }), 0.7, 'wheel'),
    head: pale(K.brushed({ angle: 20 * DEG, fine: 0.03, color: 0xc4c5c8, roughness: 0.2, anisotropy: 0.4, tone: 0.05, relief: 0.02 }), 0.35, 'heads'),
    grain: pale(K.grain({ ownCentre: true, color: 0xd6d7da, roughness: 0.27 }), 0.6, 'grain'),
    perlage: pale(K.perlage({ pitch: 2.1, spot: 1.95, dish: 0.015, color: 0xc4c5c8, roughness: 0.34, tone: 0.5, relief: 0.06 }), 0.3, 'perlage'),
    ink: pale(new THREE.MeshPhysicalMaterial({ name: 'gold engraving', color: 0xd8a63a, metalness: 0.75, roughness: 0.36 }), 0.75, 'ink'),   // [R] a little lighter than the shared gold
    cut: new THREE.MeshPhysicalMaterial({ name: 'plain engraving', color: 0x4a4c50, metalness: 0.8, roughness: 0.45 }),
  };
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (p, top, edge = 'edge') => { still[top].push(p.top); still[edge].push(p.edge); return p; };
  const about = (g, c) => centred(loose(g), c);
  const move = (g, c) => g.translate(c[0], c[1], 0);

  /** A toothed wheel lying at c with its top at depth h. */
  const gear = (c, r, teeth, h, { depth = 0.2, thick = 0.2, rim = 0, hub = 0.5, arms = 4, mat = 'grain', phase = 0 } = {}) => {
    const p = plate(gearOutline(r, teeth, depth, { phase }), { holes: rim ? crossings(hub, r - depth - rim, arms, 0.32, { phase }) : [], z0: at(h + thick), z1: at(h), bevel: 0, holeBevel: 0.03 });
    move(p.top, c); move(p.edge, c);
    still[mat].push(mat === 'grain' ? about(p.top, c) : p.top); still[mat === 'gilt' || mat === 'shade' || mat === 'slot' ? mat : 'edge'].push(p.edge);
  };
  /** [R] a stone in section: a dome, dark towards its edge, with a fine dark ring round a brighter middle and a small oil cup at the pivot. */
  const cup = (r, z, segs) => {
    const dome = [[1, -0.7], [1, -0.24], [0.97, -0.15], [0.9, -0.06], [0.8, 0.01], [0.68, 0.055], [0.56, 0.07], [0.46, 0.05], [0.38, 0], [0.3, -0.1], [0.22, -0.2], [0, -0.24]].map(([q, d]) => [q * r, z + d * r]);
    const g = loose(lathe([dome.slice(0, 2), dome.slice(1)], { segs })), p = g.attributes.position, tone = new Float32Array(p.count * 3), col = new THREE.Color();
    const shades = [[0, 0x140109], [0.24, 0x3a0422], [0.34, 0xa81a6c], [0.5, 0xcc3a8c], [0.6, 0xa81a6c], [0.65, 0x4a062c], [0.71, 0xa01463], [0.84, 0x9a1260], [0.94, 0x3a0422], [1.01, 0x18010d]].map(([q, c]) => [q, new THREE.Color(c)]);
    for (let i = 0; i < p.count; i++) {
      const q = Math.hypot(p.getX(i), p.getY(i)) / r; let k = 0; while (k < shades.length - 2 && q > shades[k + 1][0]) k++;
      col.lerpColors(shades[k][1], shades[k + 1][1], Math.min(1, Math.max(0, (q - shades[k][0]) / (shades[k + 1][0] - shades[k][0])))).toArray(tone, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    return g;
  };
  /** A jewel with its top at depth h: the stone's flat ring and cup, and the rounded steel pivot in the middle. */
  const stone = (c, r, h) => {
    still.ruby.push(about(move(cup(r, at(h), r > 0.6 ? 56 : 36), c), c)); still.dark.push(sheet(disc(c, r * 1.12, 32), at(h + 0.3)));
    const g = new THREE.SphereGeometry(r * 0.21, 16, 5, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(c[0], c[1], at(h) - r * 0.2); still.grain.push(about(g, c));
  };
  const bolt = ([x, y, deg], r, h, mat = 'head', slot = 0.11) => {
    const s = screw([x, y], r, at(h + 0.4), at(h), deg, { slot, bevel: 0.05 });
    still[mat].push(s.head); still[mat === 'gilt' ? 'gilt' : 'slot'].push(s.slot);
  };

  // ---- the lower rim: frosted, its outer edges cut broad and polished
  const inRim = [
    [RIMS[0], [RIM_SCREWS[0]], [GILT_SCREWS[0]]], [RIMS[1], [RIM_SCREWS[3]], [GILT_SCREWS[1]]], [RIMS[2], [RIM_SCREWS[1]], []], [RIMS[3], [RIM_SCREWS[4]], []],
  ];
  const KEY = [10.85, 9.32];   // [R] the opening by 1 o'clock
  for (const [line, big, small] of inRim) put(solid(drawn(line), [...big.map(c => [disc(c, 0.84, 56), 0.07]), ...small.map(c => [disc(c, 0.5, 40), 0.05])], { z0: at(UNDER), z1: at(SHELF), bevel: line === RIMS[3] ? 0.08 : 0.2 }), 'rim');
  const seiko = evenArc('SEIKO TIME CORP', 14.45, 173.2, 1.87, 0.5), seikoCut = engraved(seiko, at(SHELF), { deep: 0.05 });   // [R] stamped, no colour
  put(solid(drawn(RIM_ROUND), [...[RIM_SCREWS[2], RIM_SCREWS[5], RIM_SCREWS[6], RIM_SCREWS[7]].map(c => [disc(c, 0.84, 56), 0.07]), [disc(PIVOT, 0.62, 48), 0.07], [disc(RIM_JEWEL, 0.52, 44), 0.06], [disc(PIN, 0.5, 40), 0.03]],
    { z0: at(UNDER), z1: at(SHELF), bevel: 0.12, inks: seiko.map(g => g[0]) }), 'rim');
  still.slot.push(seikoCut.ink); still.rim.push(...seikoCut.tops);
  bolt([10.92, 9.5, 24], 0.46, 2.3); still.dark.push(sheet(disc(KEY, 0.85, 40), at(2.35)));
  for (const s of RIM_SCREWS) bolt(s, 0.78, SHELF + 0.05);
  for (const s of GILT_SCREWS) bolt(s, 0.44, SHELF + 0.06, 'gilt', 0.13);
  stone(RIM_JEWEL, 0.48, SHELF + 0.06);
  { const p = plate(disc(PIN, 0.47, 36), { z0: at(UNDER), z1: at(SHELF - 0.01), bevel: 0.04 }); still.grain.push(about(p.top, PIN)); still.edge.push(p.edge); }
  // the crown wheel's pivot: a polished cone with its hole
  still.edge.push(move(lathe([[[0.55, at(SHELF + 0.4)], [0.54, at(SHELF + 0.2)], [0.42, at(SHELF + 0.14)]], [[0.42, at(SHELF + 0.14)], [0.36, at(SHELF + 0.03)], [0.33, at(SHELF)]], [[0.33, at(SHELF)], [0.2, at(SHELF)]], [[0.2, at(SHELF)], [0.14, at(SHELF + 0.16)], [0, at(SHELF + 0.2)]]], { segs: 40 }), PIVOT));

  // ---- the striped bridges
  const top = (line) => insetPoly(ccw(drawn(line)), -BEV);
  const decks = { cock: top(COCK), train: top(TRAIN), upper: top(UPPER), right: top(RIGHT), barrel: top(BARREL) };
  const small = (c) => [disc(c, 0.53, 44), 0.08], large = (c) => [disc(c, 1.05, 64), 0.14];
  // [R] two lines round the axis at the crown's end of the barrel bridge; the rotor hides the end of the longer one in every picture
  const gold = [...marks(), ...evenArc('FORTY-SEVEN JEWELS', 10.47, 184.0, 3.256, 0.6), ...evenArc('9SA5A', 11.46, 180.95, 3.03, 0.6)], goldCut = engraved(gold, at(DECK)), serial = plainArc('10000001', 11.42, 4.6, 0.62, 0.42), serialCut = engraved(serial, at(DECK), { deep: 0.05 });
  const deck = (line, holes, h, inks = []) => put(solid(line, holes, { z0: at(h), z1: at(DECK), bevel: BEV, inks: inks.map(g => g[0]) }), 'deck');
  deck(decks.cock, [[disc(AXIS, 1.02, 64), 0.08]], COCK_UNDER);
  deck(decks.train, [...['j1', 'j2', 'j3', 'j4', 'j6', 'k2'].map(k => small(J[k])), [disc(DECK_SCREW, 0.75, 52), 0.06]], UNDER);
  deck(decks.upper, [], UNDER);
  deck(decks.right, [small(J.jr), large(BIG.JR)], UNDER, serial);
  // [R] the slot at the edge of the barrel bridge by the crown, with the post in it
  const slot = clean([...arc(0.42, -21, 159, 14, [-11.08, -3.55]), ...arc(0.42, 159, 339, 14, [-11.22, -3.95])]);
  deck(decks.barrel, [small(J.k1), large(BIG.K1), large(BIG.K2), [insetPoly(ccw(slot), 0.05), 0.05]], UNDER, gold);
  still.ink.push(goldCut.ink); still.cut.push(serialCut.ink); still.deck.push(...goldCut.tops, ...serialCut.tops);
  for (const k of Object.keys(J)) stone(J[k], 0.46, DECK + 0.07);
  for (const k of Object.keys(BIG)) stone(BIG[k], 0.93, DECK + 0.05);
  bolt(DECK_SCREW, 0.69, DECK + 0.06);
  { const p = plate(disc([-11.22, -3.95], 0.3, 28), { z0: at(UNDER), z1: at(DECK + 0.25), bevel: 0.08 }); still.edge.push(p.top, p.edge); }

  // the balance's upper setting: gilt seat, the stone, and the gilt spring that holds it
  {
    const z = at(DECK + 0.04);
    still.gilt.push(move(lathe([[[0.96, z - 0.5], [0.96, z - 0.03], [0.93, z]], [[0.93, z], [0.75, z]], [[0.75, z], [0.69, z - 0.14]]], { segs: 64 }), AXIS)); still.shade.push(sheet(disc(AXIS, 0.72, 40), z - 0.15));
    const s = new THREE.SphereGeometry(0.5, 28, 8, 0, TAU, 0, Math.PI / 2); s.scale(1, 0.3, 1); s.rotateX(Math.PI / 2); s.translate(...AXIS, z - 0.2);
    s.setAttribute('color', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count * 3).map((_, i) => [0.52, 0.03, 0.24][i % 3]), 3)); still.ruby.push(about(s, AXIS));
    // [R] three round bays between three broad feet
    const line = Array.from({ length: 73 }, (_, i) => { const t = TAU * i / 72; return [0.52 - 0.17 * Math.max(0, Math.cos(3 * t)) ** 1.5 + 0.09 * Math.max(0, -Math.cos(3 * t)), t]; });
    const ring = (d) => line.slice(0, -1).map(([q, t]) => [(q + d) * Math.cos(t + 0.5), (q + d) * Math.sin(t + 0.5)]);
    const p = plate(ring(0.05), { holes: [ring(-0.05)], z0: z - 0.12, z1: z - 0.03, bevel: 0.02, steps: 1 }); still.gilt.push(move(p.top, AXIS), move(p.edge, AXIS));
  }
  // the stud that holds the outer end of the spring, and the steel arm that carries it
  {
    const p = solid(ringPts(0.62, 56), [[ringPts(0.29, 36), 0.05]], { z0: at(DECK + 0.45), z1: at(DECK - 0.02), bevel: 0.07 });
    still.head.push(move(p.top, STUD)); still.edge.push(move(p.edge, STUD));
    for (const a of [108, 288]) still.dark.push(sheet(turned([[0.31, -0.05], [0.6, -0.05], [0.6, 0.05], [0.31, 0.05]], a * DEG, STUD), at(DECK - 0.04)));
    const holder = drawn([[-2.5, 8.9], [-2.3, 8.1, 1], [-2.2, 7.3, 1], [-1.95, 6.65, 1], [-1.4, 6.42, 1], [-0.7, 6.42, 1], [0, 6.62, 1], [0.5, 7.05, 1], [0.62, 7.5, 1], [0.35, 7.72, 1], [-0.1, 7.55, 1], [-0.5, 7.5, 1], [-0.78, 7.75, 1], [-0.85, 8.3, 1], [-0.75, 8.9]]);
    put(solid(holder, [[ringPts(0.16, 20, 0.2, 7.2), 0.03]], { z0: at(DECK + 0.62), z1: at(DECK + 0.34), bevel: 0.06 }), 'wheel');
  }

  // ---- what shows between the bridges: the going train, the ratchet wheels and the winding wheels
  gear(J.k2, 2.05, 44, GILT, { mat: 'gilt', depth: 0.2, rim: 0.42, phase: 0.03 });
  gear(BIG.JR, 2.74, 58, GILT + 0.45, { mat: 'shade', depth: 0.22 });
  gear(J.jr, 1.85, 40, GILT + 0.35, { mat: 'shade', depth: 0.18, rim: 0.4 });
  gear(J.j4, 1.35, 30, GILT + 0.3, { mat: 'shade', depth: 0.17 });
  gear([2.9, -2.75], 1.9, 34, 2.35, { mat: 'slot', depth: 0.3 });   // [R] the dark wheel between the two ratchet wheels
  gear(J.j3, 2.65, 60, GILT + 0.75, { mat: 'shade', depth: 0.18, rim: 0.4 });
  gear(BIG.K1, 5.58, 78, RATCHET + 0.03, { mat: 'wheel', depth: 0.3 });
  gear(BIG.K2, 4.62, 64, RATCHET, { mat: 'wheel', depth: 0.3 });
  gear(J.j1, 1.82, 34, GILT + 0.02, { depth: 0.24, thick: 0.16 }); gear(J.j1, 1.7, 34, GILT + 0.28, { depth: 0.24, phase: 0.09 });
  // the click: a small lever on its screw between the two ratchet wheels
  { const p = plate(drawn([[0.45, -4.55], [1.75, -4.75], [2.2, -4.2, 1], [1.95, -3.2, 1], [1.3, -2.7, 1], [0.6, -3.0, 1], [0.35, -3.8, 1]]), { z0: at(2.1), z1: at(1.9), bevel: 0.05 }); still.head.push(p.top); still.edge.push(p.edge); bolt([1.15, -3.95, 0], 0.58, 1.78); }

  // ---- the main plate, its wall and flange, and the darkness under the bridges
  still.perlage.push(sheet(disc([0, 0], R_BODY - 0.04, 144), at(PLATE)));
  still.dark.push(sheet(disc([-0.85, 12.21], 0.5, 36), at(PLATE - 0.02)));
  // [R] round the balance the plate is cut down; outside that ring it stands in ledges of slightly different height
  const onRing = (a) => { const c = Math.cos(a * DEG), q = Math.sin(a * DEG), m = AXIS[0] * c + AXIS[1] * q; return [c, q].map(v => v * (m + Math.sqrt(m * m - AXIS[0] ** 2 - AXIS[1] ** 2 + 5.2 ** 2))); };
  for (const [a0, a1, up] of [[125, 102.5, 0.3], [102.5, 94, 0.2], [94, 87.6, 0.34], [87.6, 77, 0.24], [77, 71, 0.32]]) {
    const n = Math.ceil((a0 - a1) / 1.5), p = plate([...arc(R_BODY - 0.05, a1, a0, n), ...Array.from({ length: n + 1 }, (_, i) => onRing(a0 + (a1 - a0) * i / n))], { z0: at(PLATE), z1: at(PLATE - up), bevel: 0.05 });
    still.perlage.push(p.top); still.edge.push(p.edge);
  }
  const FL = MOVE['9SA5'].d / 2;
  still.edge.push(lathe([[[FL, -moveZ1('9SA5')], [FL, at(3.95)]], [[FL, at(3.95)], [FL - 0.06, at(3.88)], [R_BODY, at(3.86)]], [[R_BODY, at(3.86)], [R_BODY, at(PLATE - 0.32)], [R_BODY - 0.04, at(PLATE - 0.36)]], [[R_BODY - 0.04, at(PLATE - 0.36)], [R_BODY - 0.4, at(PLATE - 0.36)], [R_BODY - 0.4, at(PLATE)]]], { segs: 144 }));
  for (const line of [decks.train, decks.upper, decks.right, decks.barrel, drawn(RIM_ROUND)]) still.dark.push(sheet(line, at(2.75)));
  still.dark.push(sheet(ringPts(6.6, 72), at(2.7)).translate(0.4, -2.9, 0));
  // [R] the lug by 11 o'clock with the case screw in it
  const LUG = [-7.2, 13.0];
  put(solid(drawn([[-8.3, 12.75], [-7.85, 12.1, 1], [-7.2, 11.95, 1], [-6.5, 12.2, 1], [-6.15, 12.85, 1], [-6.2, 13.75], [-7.45, 13.2], [-8.0, 13.0]]), [[disc(LUG, 0.62, 40), 0.06]], { z0: at(PLATE), z1: at(2.35), bevel: 0.06 }), 'rim');
  bolt([...LUG, 25], 0.58, 2.32);
  // under the balance: the bridge of the escapement with its jewels, and two screws
  put(solid(drawn([[-5.1, 9.3], [-4.9, 7.6, 1], [-3.9, 6.4, 1], [-2.9, 5.2], [-1.4, 4.9], [-0.7, 5.6, 1], [-1.0, 7.2, 1], [-1.6, 8.8]]), [[-2.63, 6.57], [-3.95, 6.78], [-2.2, 5.5]].map(c => [disc(c, 0.33, 30), 0.04]), { z0: at(PLATE), z1: at(3.02), bevel: 0.06 }), 'head');
  for (const c of [[-2.63, 6.57], [-3.95, 6.78], [-2.2, 5.5]]) stone(c, 0.3, 3.05);
  bolt([-3.66, 10.85, 80], 0.62, 3.05); bolt([2.8, 6.65, 40], 0.62, 3.05); bolt([0.6, 11.9, 15], 0.55, 3.05);

  // ---- the bearing's fixed middle: a disc with three screws round a hollow post, and the race that turns about it
  {
    const pins = [90, 210, 330].map(a => [1.05 * Math.cos(a * DEG), 1.05 * Math.sin(a * DEG)]), z = at(BEARING);
    const p = solid(ringPts(1.6, 80), [[ringPts(0.52, 44), 0.05], ...pins.map(c => [disc(c, 0.23, 28), 0.04])], { z0: z - 0.5, z1: z, bevel: 0.05 });
    still.grain.push(about(p.top, [0, 0])); still.edge.push(p.edge);
    for (const c of pins) { const s = screw(c, 0.22, z - 0.4, z - 0.09, 25, { slot: 0.16 }); still.edge.push(s.head); still.slot.push(s.slot); }
    const q = solid(ringPts(0.47, 40), [[ringPts(0.2, 28), 0.05]], { z0: z - 0.4, z1: z + 0.02, bevel: 0.05 }); still.edge.push(q.top, q.edge);
    still.dark.push(sheet(ringPts(2.4, 60), z - 0.42));
  }
  // the holder ring round the movement, out to the case
  body.add(mesh(lathe([[[D.holderR, at(5.0)], [D.holderR, at(0.42)]], [[D.holderR, at(0.42)], [16.1, at(0.42)]], [[16.1, at(0.42)], [15.88, at(0.62)]], [[15.88, at(0.62)], [15.88, at(5.0)]]], { segs: 160 }), S.satin, 'movement-holder'));
  for (const [k, list] of Object.entries(still)) if (list.length) body.add(mesh(join(list), mats[k], `movement-${k}`));

  // ---- soft shadow at the foot of the bridges and down in the balance's well
  const lay = (parent, g, m, name, order) => { const o = mesh(g, m, name); o.renderOrder = order; parent.add(o); };
  const overhang = (x, blur) => { x.fillStyle = 'rgba(5,6,8,0.5)'; blur(0.7); trace(x, ringPts(17, 120), ringPts(14.35, 120, 0.75, -1.0).reverse()); x.fill('evenodd'); };
  const foot = dusk((x, blur) => {
    x.save(); trace(x, ringPts(4.6, 72, ...AXIS)); x.clip(); overhang(x, blur); x.restore();   // under the balance that shade falls on the plate
    x.fillStyle = 'rgba(8,9,12,0.8)'; blur(0.22); for (const l of Object.values(decks)) { trace(x, l); x.fill(); }
    x.fillStyle = 'rgba(6,6,8,0.7)'; blur(0.8); trace(x, [[1.5, 7], [5, 9], [9, 12], [13, 9], [13, 5], [5, 1], [-3, 3], [-6, 4.6], [-3, 6.2]]); x.fill();   // the train's side of the plate lies in the dark
    x.fillStyle = 'rgba(6,6,8,0.3)'; blur(0.5); trace(x, ringPts(4.6, 64, ...AXIS)); x.fill(); x.fillStyle = 'rgba(6,6,8,0.8)'; trace(x, ringPts(2.7, 48, ...AXIS)); x.fill();
    x.strokeStyle = 'rgba(5,6,8,0.75)'; x.lineWidth = 0.5; blur(0.2); trace(x, drawn(RIMS[0]), drawn(RIMS[1])); x.stroke();
  });
  lay(body, sheet(ringPts(R_BODY - 0.05, 96), at(PLATE - 0.06)), foot, 'shadow on the plate', 0);
  const close = dusk((x, blur) => { x.strokeStyle = 'rgba(4,4,6,0.88)'; x.lineWidth = 0.5; blur(0.13); for (const l of Object.values(decks)) { trace(x, l); x.stroke(); }
    x.strokeStyle = 'rgba(6,6,8,0.4)'; x.lineWidth = 1.4; blur(0.6); trace(x, ringPts(15.3, 96)); x.stroke(); });   // the case back shades the rim
  lay(body, sheet(ringPts(15, 96), at(SHELF - 0.02)), close, 'shadow at the bridges', 1);

  // [R] the back's ring stands well above the movement and shades its outer part, most at the upper left and along the top
  const shade = dusk((x, blur) => { overhang(x, blur); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; blur(0.3); trace(x, ringPts(4.8, 72, ...AXIS)); x.fill(); });   // the balance stays in the light
  lay(body, sheet(ringPts(15.36, 120), at(DECK - 0.015)), shade, 'shadow of the case back', 2);

  // ---- the balance: a gilt rim with four arms, its weights set into cuts, and the spring above it
  const STILL = -19 * DEG;   // [R] how the balance stands in the maker's picture
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(AXIS[0], AXIS[1], 0); balance.rotation.z = STILL;
  {
    const g = [], blocks = [], add = (p, to = g) => to.push(p.top, p.edge), sector = (r0, r1, a, half, h, thick, bevel = 0.04, to = g) => add(plate([...arc(r1, a - half, a + half, 16), ...arc(r0, a + half, a - half, 16)], { z0: at(h + thick), z1: at(h), bevel, steps: 1 }), to);
    add(plate(ringPts(4.42, 120), { holes: [ringPts(4.05, 96)], z0: at(BALANCE + 0.42), z1: at(BALANCE + 0.16), bevel: 0.04, steps: 1 }));
    for (let i = 0; i < 4; i++) add(plate(turned([[0.3, -0.14], [2.4, -0.15], [3.4, -0.2], [4.1, -0.3], [4.1, 0.3], [3.4, 0.2], [2.4, 0.15], [0.3, 0.14]], i * 90 * DEG), { z0: at(BALANCE + 0.4), z1: at(BALANCE + 0.18), bevel: 0.03, steps: 1 }));   // [R] the arms widen to the rim
    for (let i = 0; i < 4; i++) {
      sector(4.16, 4.46, 90 * i, 33, BALANCE, 0.3);                    // [R] the rim proper stands proud between the cuts
      sector(3.84, 4.2, 90 * i + 45, 17, BALANCE - 0.14, 0.44, 0.07, blocks);        // [R] the weights inside it
      const t = (90 * i + 45) * DEG, pin = (r0, r1, w, h0, h1) => add(plate(turned([[r0, -w], [r1, -w], [r1, w], [r0, w]], t), { z0: at(h1), z1: at(h0), bevel: 0.02, steps: 1 }), blocks);
      pin(4.1, 4.62, 0.07, BALANCE + 0.08, BALANCE + 0.22); pin(4.6, 4.82, 0.18, BALANCE + 0.02, BALANCE + 0.28);   // [R] their screws, head outwards
    }
    // [R] turned all round, so the light runs along the rim in bright and dark stretches; the weights are plain polished blocks
    balance.add(mesh(join(g), turnedLight(pale(K.grain({ centre: [0, 0], fine: 0.03, color: 0xeac06a, roughness: 0.26, anisotropy: 0.85, tone: 0.2 }), 0.75, 'balance')), 'balance-rim'), mesh(join(blocks), pale(tinted(F.gilt, 'balance weights', 0xf0d28c), 0.75, 'gilt'), 'balance-weights'));
    balance.add(mesh(join([lathe([[[0.5, at(BALANCE + 0.6)], [0.5, at(BALANCE - 0.06)], [0.44, at(BALANCE - 0.1)]], [[0.44, at(BALANCE - 0.1)], [0.16, at(BALANCE - 0.1)]], [[0.16, at(BALANCE - 0.1)], [0.1, at(DECK + 0.35)], [0, at(DECK + 0.33)]]], { segs: 36 })]), F.edge, 'balance-staff'));
  }
  body.add(balance);
  // [R] thirteen turns, pushed over to the lower right, where about seven of them show beside the stud
  const TURNS = 12.95, R1 = 2.5, OFF = [0.45, -0.35], spring = hairspring({ r0: 0.5, r1: R1, turns: TURNS, width: 0.075, height: 0.12, z: at(2.2), color: 0xe4e5e8, segs: 40 });
  { const p = spring.geometry.attributes.position, t = spring.geometry.attributes.finTurn; for (let i = 0; i < p.count; i++) { const k = t.getX(i) ** 1.5; p.setXY(i, p.getX(i) + OFF[0] * k, p.getY(i) + OFF[1] * k); } }
  pale(spring.material, 1.2, 'spring');
  spring.position.set(AXIS[0], AXIS[1], 0); body.add(spring);
  // its raised outer coil, which leaves the flat spiral and climbs to the stud
  {
    const a1 = Math.atan2(STUD[1] - AXIS[1], STUD[0] - AXIS[0]), far = Math.hypot(STUD[0] - AXIS[0], STUD[1] - AXIS[1]);
    const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = a1 - (1 - t) * 1.6 * Math.PI, r = R1 - 0.75 * Math.sin(Math.PI * t) + (far - R1) * t * t, k = (1 - t) ** 2; return new THREE.Vector3(AXIS[0] + r * Math.cos(a) + OFF[0] * k, AXIS[1] + r * Math.sin(a) + OFF[1] * k, at(2.12 - 0.3 * Math.min(1, t * 3))); });
    body.add(mesh(loose(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.035, 6)), F.edge, 'spring-overcoil'));
  }
  // the escape wheel, one tooth for every two beats
  const ESC = 20, escape = new THREE.Group(); escape.position.set(-4.05, 5.65, 0);   // [R] escape.name = 'escape wheel';
  { const p = plate(gearOutline(1.28, ESC, 0.24, { club: true }), { holes: crossings(0.3, 0.86, 4, 0.16), z0: at(2.96), z1: at(2.84), bevel: 0, holeBevel: 0.015 }); escape.add(mesh(join([p.top, p.edge]), mats.slot, 'escape-wheel')); }
  body.add(escape);

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor';
  {
    const outline = rotorOutline(), win = rotorWindow(), Z = at(0), Z0 = at(ROTOR_UNDER), SUNK = 0.14, HALF = 83;
    const band = ccw([...arc(13.0, -90 - HALF + 1, -90 + HALF - 1, 110), ...arc(10.76, -90 + HALF, -90 - HALF, 100)]);   // [R] the sunk band
    const arms = solid(outline, [[win, 0.13], [ringPts(HUB_R, 90), 0.06], [band, 0.015]], { z0: Z0, z1: Z, bevel: 0.1 });
    const bright = [arms.edge], brushed = [arms.top], lines = [];
    const frost = [sheet(insetPoly(band, -0.02), Z - SUNK)];
    for (const [outer, ...holes] of bandGlyphs()) { const p = plate(outer, { holes, z0: Z - SUNK, z1: Z - 0.01, bevel: 0.035, steps: 1 }); brushed.push(p.top); lines.push(p.edge); }
    // the race in the hub, with six notches cut in its edge
    const race = [];
    for (let i = 0; i < 6; i++) { const a = 2 + 60 * i; race.push(...arc(HUB_R - 0.02, a + 11, a + 49, 9), ...arc(HUB_R - 0.36, a + 50, a + 70, 6)); }
    const hub = solid(race, [[ringPts(2.32, 80), 0.05]], { z0: Z0, z1: Z - 0.18, bevel: 0.04 }), inner = solid(ringPts(2.28, 80), [[ringPts(1.78, 72), 0.06]], { z0: Z0, z1: Z - 0.3, bevel: 0.06 });
    bright.push(hub.edge, inner.edge); brushed.push(sheet(ringPts(HUB_R + 0.02, 80), Z - 0.42, [ringPts(2.6, 60)]));
    rotor.add(mesh(join([centred(hub.top, [0, 0]), centred(inner.top, [0, 0])]), mats.grain, 'rotor-race'));
    // the heavy rim round the plate, a fine groove between them and a step in its face
    const a = 1.55, half = (r0, r1, h0, h1, bevel) => plate([...arc(r1, 180 + a, 360 - a, 150), ...arc(r0, 360 - a, 180 + a, 150)], { z0: at(h1), z1: at(h0), bevel });
    const heavy = half(ROTOR_R + 0.07, 14.86, 0.03, WEIGHT_UNDER, 0.05), step = half(14.8, 15.42, 0.17, WEIGHT_UNDER, 0.09), groove = half(ROTOR_R - 0.1, ROTOR_R + 0.12, 0.45, 0.6, 0);
    brushed.push(heavy.top, step.top); bright.push(heavy.edge, step.edge);
    const steel = pale(K.brushed({ angle: -28 * DEG, fine: 0.014, color: 0xdbdcdf, roughness: 0.3, anisotropy: 0.75, tone: 0.2 }), 0.95, 'rotor');
    const blast = pale(new THREE.MeshPhysicalMaterial({ name: 'frosted band', color: 0xb0b1b4, metalness: 1, roughness: 0.52, normalMap: grainMap(M.maxAniso), normalScale: new THREE.Vector2(0.6, 0.6) }), 0.85, 'band');
    rotor.add(mesh(join(brushed), steel, 'rotor-steel'), mesh(join(bright), mats.edge, 'rotor-polished'), mesh(join(frost), blast, 'rotor-band'), mesh(join([groove.top, groove.edge, ...lines]), mats.slot, 'rotor-lines'));
    const under = dusk((x, blur) => { x.fillStyle = x.strokeStyle = 'rgba(6,6,8,0.8)'; x.lineWidth = 0.3; blur(0.24); trace(x, outline, win.slice().reverse()); x.fill('evenodd'); x.stroke(); });
    lay(rotor, sheet(ringPts(13.9, 96), at(DECK - 0.03)), under, 'shadow of the rotor', 3);
  }
  rotor.rotation.z = REST;
  body.add(rotor);
  body.rotation.y = Math.PI;

  // ---- checks
  let n = 0, calls = 0; body.traverse(m => { if (m.isMesh) { calls++; n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
  if (report) {
    report.movement = { triangles: Math.round(n), drawCalls: calls };
    if (DECK - ROTOR_UNDER < 0.15) report.warnings.push('movement: the rotor runs too close to the bridges');
    if (SHELF - WEIGHT_UNDER < 0.15) report.warnings.push('movement: the rotor\'s weight runs too close to the lower rim');
    if (BALANCE - 0.14 - COCK_UNDER < 0.15) report.warnings.push('movement: the balance runs too close to its bridge');
  }

  const hang = rotorSwing({ heavy: -Math.PI / 2 - REST, rest: REST, pull: 26, drag: 2.2, rotor, clear: 14 });
  const tick = (date, dt, camera) => {
    rotor.rotation.z = hang.step(dt, camera, body, frozen);
    if (frozen) return;
    const ms = date.getTime(), swing = AMPLITUDE * Math.sin(Math.PI * (ms % (2 * BEAT)) / BEAT);
    balance.rotation.z = STILL + swing; spring.userData.wind(swing);
    // the wheel is let go as the balance passes the middle, and is caught again a few milliseconds later
    const beats = Math.floor(ms / BEAT) % (2 * ESC), s = Math.min(1, (ms % BEAT) / BEAT / 0.18);
    escape.rotation.z = -(beats + s * s * (3 - 2 * s)) * Math.PI / ESC;
  };
  return { group, spin(speed) { if (!frozen) hang.kick(speed); }, tick };
}
