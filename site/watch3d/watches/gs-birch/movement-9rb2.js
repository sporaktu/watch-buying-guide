// Calibre 9RB2 (Spring Drive U.F.A.) as it shows through the back: the frosted bridge with its polished rims, jewels, dark
// countersinks and blue engraving, the reserve display, the regulation switch, what shows past the bridge's edge (plate, coil
// block, glide wheel, barrel, setting works), the rotor, and the steel holder ring round it all.
//
// Built as you see it from behind with 12 up and the crown on the left: x right, y up, z towards you. The group is turned half
// round at the end, so x and z here are minus the watch's own. Places were read off five pictures laid over each other in
// millimetres (the maker's two, Monochrome's, Revolution's and a macro): at() takes such a reading on the bridge to the
// watch's own millimetres, low() one off the maker's drawing of the bare calibre, for a thing `d` under the bridge's face.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, polyArea, insetPoly, roundPoly, merge, rng, lathe } from '../../kit/geo.js';
import { makeFinishes, plate, jewel, screw, ringPts, gearOutline, crossings, centred, rotorSwing } from '../../kit/finishes.js';
import { mmCanvas } from '../../kit/type.js';
import { D, MOVE, moveZ1, BACKS } from './dims.js';
import { GS, WORD, GS_SIZE, WORD_SIZE } from '../gs-lake-suwa/emblem.js';
import { sans } from '../gs-lake-suwa/lettering.js';

const at = (x, y) => [x + 0.13, y - 0.15];
const low = (x, y, d) => [x + 0.13 + 0.3 * d, y - 0.15];

// ---- heights, towards the eye. NOT IN DIMS, all [R] to about 0.15 from how far things shift between the pictures
const TOP = -D.moveZ0;       // the rotor's rear face
const ARMS = TOP - 0.52;     // its underside over the bridge
const FLANGE = TOP - 0.42;   // the lower brushed rim outside the lettering
const DECK = TOP - 0.8;      // the bridge
const UNDER = DECK - 0.85;   // [E] its underside
const RIM = DECK - 0.8;      // its lower rim, with the three screws
const PLATE = DECK - 1.7;    // the main plate beside it
const REAR = -moveZ1('9RB2');
const R = MOVE['9RB2'].d / 2;

// ---- the bridge and the rotor in plan. NOT IN DIMS, all [R]
const DECK_R = 11.2, DECK_CUT = 0.26;      // foot of the bridge's round polished edge, and its width
const FIELD_R = 10.12;                     // the fine step that runs round the bridge
const RIM_R = [12.9, 12.45];               // the lower rim on the crown side and on the other
const PLATE_R = 14.55;
const ENGRAVED = 0x1f4f9e;                 // NOT IN DIMS: [R] the blue in the bridge's letters, greener than finish.js has it
const HUB = 3.65, WIN_R = 9.8, BAND = [10.27, 12.1], TOP_R = 12.65, ROTOR_R = 14.15, END = 0.4, BAND_END = 1.05;
const REST = Math.PI / 2;                  // the weight points to 9 o'clock in the maker's picture
const TURN = 90;                           // the lettering's tops point to the crown

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(g => { const o = loose(g); for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'finCentre'].includes(k)) o.deleteAttribute(k); return o; }));
const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
const disc = (c, r, n = 48) => ringPts(r, n, c[0], c[1]);
const spun = (pts, a, c = [0, 0]) => { const s = Math.sin(a), k = Math.cos(a); return pts.map(([x, y]) => [x * k - y * s + c[0], x * s + y * k + c[1]]); };
const arc = (r, a, b, n, c = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * DEG; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]; });
const sheet = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;

/** A smooth line through points, n steps between each two, ends included. */
function smooth(pts, n = 6) {
  const out = [], p = (i) => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], t = k / n;
    out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}
/** A stroke of width w (a number, or one for each point) along a line, as a closed outline. */
function ribbon(pts, w) {
  const side = (s) => pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = s * (Array.isArray(w) ? w[i] : w) / 2;
    return [p[0] - (b[1] - a[1]) / l * h, p[1] + (b[0] - a[0]) / l * h];
  });
  return ccw([...side(-1), ...side(1).reverse()]);
}
/** The walls of an opening alone, with a polished countersink b wide. */
function cut(h, b, z0, z1) {
  const e = plate([[-40, -40], [40, -40], [40, 40], [-40, 40]], { holes: [h], z0, z1, bevel: 0, holeBevel: b, steps: b > 0.15 ? 3 : 2 }).edge, g = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(e.attributes[k].array.slice(24 * n), n));   // less the blank's own four walls
  return g;
}
/** A plate whose openings [outline, countersink] each have their own, their walls polished to `lit` below the face. `bare` are
 *  left open in the face alone. */
function solid(outline, holes, { z0, z1, bevel, bare = [], steps = 2, lit = 9 }) {
  const o = ccw(outline);
  const top = plate(bevel ? insetPoly(o, bevel) : o, { holes: [...holes.map(([h, b]) => (b ? insetPoly(ccw(h), -b) : h)), ...bare], z0, z1, bevel: 0 }).top;
  return { top, edge: join([plate(o, { z0, z1, bevel, steps }).edge, ...holes.map(([h, b]) => cut(h, b, Math.max(z0, z1 - lit), z1))]) };
}
/** A dense closed line whose corners [x, y, radius] are rounded: points too near a corner give way to it. */
function cornered(pts) {
  const corners = pts.filter(p => p[2]);
  return roundPoly(ccw(pts.filter(p => p[2] || corners.every(c => Math.hypot(p[0] - c[0], p[1] - c[1]) > c[2] * 1.9)).map(p => [p[0], p[1], p[2] || 0])), 0, 7);
}
/** Radius at which a ray at angle t (radians) leaves (far) or enters a circle, or null. */
const reach = (t, c, r, far) => { const k = c[0] * Math.cos(t) + c[1] * Math.sin(t), q = r * r - (c[0] ** 2 + c[1] ** 2 - k * k); return q <= 0 || k < 0 ? null : k + (far ? 1 : -1) * Math.sqrt(q); };
/** A sector between two radii that are functions of the angle in degrees. */
function sector(a, b, inner, outer, step = 1) {
  const n = Math.ceil(Math.abs(b - a) / step), ring = (f) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n, r = typeof f === 'number' ? f : f(t); return [r * Math.cos(t * DEG), r * Math.sin(t * DEG)]; });
  return ccw([...ring(outer), ...ring(inner).reverse()]);
}

// ------------------------------------------------------------------------------------------------ lettering

// The rotor's capitals: a sturdy Roman with bracketless slabs, drawn in cap heights. Each is [width, ...pieces], overlapping.
const T = 0.2, H = 0.085, S = 0.075;      // stem, hairline, serif
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const slab = (x, w, y, l = 0.085, r = 0.085) => (y ? [[x, 1 - S - 0.05], [x + w, 1 - S - 0.05], [x + w + 0.02, 1 - S], [x + w + r, 1 - S], [x + w + r, 1], [x - l, 1], [x - l, 1 - S], [x - 0.02, 1 - S]]
  : [[x - l, 0], [x + w + r, 0], [x + w + r, S], [x + w + 0.02, S], [x + w, S + 0.05], [x, S + 0.05], [x - 0.02, S], [x - l, S]]);
const stem = (x, w = T) => [box(x, 0.02, x + w, 0.98), slab(x, w, 0), slab(x, w, 1)];
/** A bowl: a half ring thick at its side and thin at top and bottom. */
const bowl = (x, y0, y1, far, w = T, a = -90, b = 90) => {
  const cy = (y0 + y1) / 2, ry = (y1 - y0) / 2, out = [], n = 16;
  for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * DEG; out.push([x + (far - x) * Math.cos(t), cy + ry * Math.sin(t)]); }
  for (let i = n; i >= 0; i--) { const t = (a + (b - a) * i / n) * DEG; out.push([x + (far - x - w) * Math.cos(t), cy + (ry - H) * Math.sin(t)]); }
  return out;
};
const slant = (x0, y0, x1, y1, w) => [[x0, y0], [x0 + w, y0], [x1 + w, y1], [x1, y1]];
const round = (gap) => {                   // the body of C and G
  const out = [], n = 26, a = 48, b = 312 + gap;
  for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * DEG; out.push([0.42 + 0.42 * Math.cos(t), 0.5 + 0.515 * Math.sin(t)]); }
  for (let i = n; i >= 0; i--) { const t = (a + (b - a) * i / n) * DEG; out.push([0.45 + 0.25 * Math.cos(t), 0.5 + 0.43 * Math.sin(t)]); }
  return out;
};
const LETTERS = {
  I: [0.37, ...stem(0.085)],
  L: [0.7, ...stem(0.085), box(0.2, 0, 0.66, H), [[0.6, 0], [0.68, 0], [0.7, 0.33], [0.63, 0.33], [0.52, 0.07]]],
  E: [0.74, ...stem(0.085), box(0.2, 0, 0.68, H), box(0.2, 1 - H, 0.66, 1), box(0.2, 0.47, 0.5, 0.47 + H), box(0.44, 0.35, 0.51, 0.67), [[0.62, 0], [0.7, 0], [0.73, 0.32], [0.66, 0.32], [0.54, 0.07]], [[0.52, 0.93], [0.62, 0.71], [0.69, 0.71], [0.67, 1], [0.6, 1]]],
  F: [0.7, ...stem(0.085), slab(0.085, T, 0, 0.085, 0.12), box(0.2, 1 - H, 0.66, 1), box(0.2, 0.45, 0.48, 0.45 + H), box(0.42, 0.33, 0.49, 0.65), [[0.52, 0.93], [0.62, 0.7], [0.69, 0.7], [0.67, 1], [0.6, 1]]],
  T: [0.8, box(0.3, 0.02, 0.5, 0.98), slab(0.3, T, 0, 0.1, 0.1), box(0.05, 1 - H, 0.75, 1), [[0.04, 1], [0.0, 0.68], [0.07, 0.68], [0.19, 0.93], [0.14, 1]], [[0.76, 1], [0.66, 1], [0.61, 0.93], [0.73, 0.68], [0.8, 0.68]]],
  P: [0.74, ...stem(0.085), slab(0.085, T, 0, 0.085, 0.12), box(0.2, 1 - H, 0.42, 1), box(0.2, 0.42, 0.42, 0.42 + H), bowl(0.4, 0.42, 1, 0.74)],
  R: [0.86, ...stem(0.085), box(0.2, 1 - H, 0.42, 1), box(0.2, 0.46, 0.45, 0.46 + H), bowl(0.4, 0.46, 1, 0.73), [[0.38, 0.52], [0.6, 0.52], [0.76, 0.1], [0.86, 0.08], [0.86, 0], [0.62, 0], [0.55, 0.1]]],
  D: [0.86, ...stem(0.085), box(0.2, 1 - H, 0.42, 1), box(0.2, 0, 0.42, H), bowl(0.4, 0, 1, 0.86)],
  S: [0.66, ribbon(smooth([[0.55, 0.7], [0.52, 0.86], [0.36, 0.955], [0.18, 0.9], [0.11, 0.76], [0.19, 0.62], [0.35, 0.53], [0.5, 0.42], [0.555, 0.27], [0.48, 0.11], [0.31, 0.045], [0.15, 0.11], [0.09, 0.3]], 4), smooth([[0.06, 0], [0.07, 0], [0.09, 0], [0.13, 0], [0.18, 0], [0.21, 0], [0.22, 0], [0.21, 0], [0.18, 0], [0.13, 0], [0.09, 0], [0.07, 0], [0.06, 0]], 4).map(p => p[0])),
    [[0.5, 0.66], [0.6, 0.66], [0.6, 1], [0.53, 1], [0.49, 0.9]], [[0.03, 0], [0.1, 0], [0.15, 0.1], [0.13, 0.35], [0.03, 0.35]]],
  C: [0.8, round(0), [[0.68, 0.66], [0.77, 0.66], [0.77, 1], [0.71, 1], [0.63, 0.88]], [[0.66, 0.1], [0.72, 0.1], [0.8, 0.29], [0.73, 0.31]]],
  G: [0.88, round(0), [[0.68, 0.67], [0.76, 0.67], [0.76, 1], [0.7, 1], [0.62, 0.88]], box(0.6, 0.06, 0.8, 0.42), box(0.5, 0.38, 0.88, 0.38 + S)],
  N: [0.92, box(0.12, 0.02, 0.12 + H, 0.98), slab(0.12, H, 0, 0.1, 0.1), box(0.02, 1 - S, 0.28, 1), box(0.73, 0.0, 0.73 + H, 0.98), slab(0.73, H, 1, 0.1, 0.1), slant(0.58, 0, 0.1, 1, 0.235)],
  U: [0.88, box(0.12, 0.3, 0.12 + T, 0.98), slab(0.12, T, 1), box(0.7, 0.3, 0.7 + H, 0.98), slab(0.7, H, 1, 0.1, 0.1),
    (() => { const o = arc(1, 180, 360, 18).map(([a, b]) => [0.4525 + 0.3325 * a, 0.32 + 0.335 * b]), i = arc(1, 360, 180, 18).map(([a, b]) => [0.51 + 0.19 * a, 0.32 + 0.235 * b]); return [...o, ...i]; })()],
  V: [0.88, slant(0.37, 0, 0.08, 0.97, 0.22), slant(0.43, 0, 0.71, 0.97, H), box(0, 1 - S, 0.39, 1), box(0.6, 1 - S, 0.88, 1)],
  A: [0.92, slant(0.61, 0.03, 0.34, 1, 0.22), slant(0.12, 0.03, 0.42, 1, H), box(0.22, 0.28, 0.7, 0.28 + H), box(0, 0, 0.3, S), box(0.52, 0, 0.92, S)],
  Y: [0.86, box(0.33, 0.02, 0.33 + T, 0.45), slab(0.33, T, 0, 0.1, 0.1), slant(0.33, 0.4, 0.07, 0.97, 0.22), slant(0.44, 0.4, 0.69, 0.97, H), box(0, 1 - S, 0.37, 1), box(0.58, 1 - S, 0.86, 1)],
};
// [R] each word from the middle of its first letter to the middle of its last, degrees from the weight's middle
const WORDS = [['SPRING', -80.6, -54.2], ['DRIVE', -46.6, -25.3], ['ULTRA', -15.4, 6.6], ['FINE', 13.7, 30.4], ['ACCURACY', 38.4, 80.2]];
const CAP = 1.22, TEXT_R = 11.17;          // [R] height of the capitals and the radius of their middles

/** The rotor's words as raised letters, with the weight hanging down. */
function rotorWords(z0, z1) {
  const tops = [], edges = [], lines = [];
  for (const [word, a, b] of WORDS) {
    const w = [...word].map(c => LETTERS[c][0]), mid = []; let run = 0;
    w.forEach((v, i) => { mid.push(run + v / 2); run += v + 0.075; });
    [...word].forEach((c, i) => {
      const deg = a + (b - a) * (mid[i] - mid[0]) / (mid[mid.length - 1] - mid[0]), t = (deg - 90) * DEG, o = [TEXT_R * Math.cos(t), TEXT_R * Math.sin(t)];
      LETTERS[c].slice(1).forEach((piece, k) => {
        const l = spun(piece.map(([x, y]) => [(x - w[i] / 2) * CAP, (y - 0.5) * CAP]), deg * DEG, o), p = plate(l, { z0, z1: z1 - 0.0004 * k, bevel: 0.012, steps: 1 });
        tops.push(p.top); edges.push(p.edge); lines.push(l);
      });
    });
  }
  return { top: join(tops), edge: join(edges), lines };
}
// The two stamped lines under the rotor, tops towards the middle: each letter with the angle of its middle and how far it is
// stretched. The first is on the bridge's lower rim, a screw between its halves; the second on the plate below it. [R] Read off
// two photographs of the watch with the rotor aside, which agree to half a degree; [E] for SEIKO, which the case hides there: its
// letters go on at the spacing of the other two words. The O is a nought.
const STAMPS = [
  { cap: 0.76, r: 11.76, weight: 0.12, letters: [['9', -48.7, 1.1], ['R', -44.5, 1.05], ['B', -40.5, 1.08], ['2', -36.4, 1.15], ['A', -32.1, 0.95], ['1', -26.8, 1],
    ['J', -19.2, 1.2], ['A', -15.1, 0.95], ['P', -11, 1.08], ['A', -6.8, 0.95], ['N', -2.5, 1],
    ['T', 15.8, 1.2], ['H', 19.7, 0.68], ['I', 23.3, 1], ['R', 26.6, 1.05], ['T', 30.8, 1.2], ['Y', 35.5, 1.05], ['F', 41.6, 0.66], ['0', 45.7, 1.2], ['U', 50, 1.02], ['R', 54.6, 1.05],
    ['J', 60.4, 1.2], ['E', 64.9, 1.15], ['W', 69.1, 0.8], ['E', 73.6, 1.15], ['L', 77.7, 1.2], ['S', 81.6, 1.15]] },
  { cap: 0.6, r: 13.43, weight: 0.13, letters: [['S', 46.9, 1.25], ['E', 50.6, 1.35], ['I', 53.3, 1], ['K', 56, 1.2], ['0', 60, 1.5],
    ['T', 65.3, 1.4], ['I', 67.6, 1], ['M', 70.2, 1.1], ['E', 73.9, 1.35], ['C', 78.8, 0.86], ['0', 82.3, 1.5], ['R', 86.1, 1.3], ['P', 89.8, 1.35]] },
];
function stampLines(x) {
  for (const { cap, r, weight: t, letters } of STAMPS) for (const [ch, deg, wide] of letters) {
    x.save(); x.translate(r * Math.cos(deg * DEG), r * Math.sin(deg * DEG)); x.rotate((deg + 90) * DEG);
    if ('HFC'.includes(ch)) {
      const w = wide / 2, h = t / 2;
      x.scale(cap, cap); x.lineWidth = t; x.lineCap = 'butt'; x.beginPath();
      if (ch === 'C') x.ellipse(0, 0, w - h, 0.5 - h, 0, 45 * DEG, 315 * DEG);
      else {
        x.moveTo(-w + h, -0.5); x.lineTo(-w + h, 0.5);
        if (ch === 'H') { x.moveTo(w - h, -0.5); x.lineTo(w - h, 0.5); x.moveTo(-w + h, 0.03); x.lineTo(w - h, 0.03); } else { x.moveTo(-w + h, 0.5 - h); x.lineTo(w, 0.5 - h); x.moveTo(-w + h, 0.03); x.lineTo(w * 0.8, 0.03); }
      }
      x.stroke();
    } else sans(x, ch, cap, { weight: t, wide });
    x.restore();
  }
}
const flat = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i] / 1000, l[2 * i + 1] / 1000]);
/** Outlines of a brand mark on the bridge: [[outer, ...holes], ...] in mm. */
const mark = (set, size, width, c) => set.map(g => g.map(l => spun(flat(l).map(p => [p[0] * width / size[0], p[1] * width / size[0]]), TURN * DEG, c)));

// ------------------------------------------------------------------------------------------------ surfaces

/** The even sparkling grain of a sandblasted face: { normalMap, map }, slopes without direction and grains a little lighter or
 *  darker than their neighbours. Coordinates in mm. */
function frost(aniso, size = 512, tile = 10) {
  const r = rng(417), raw = Float32Array.from({ length: size * size }, () => r() - 0.5), n = new Uint8Array(size * size * 4), c = new Uint8Array(size * size * 4);
  const at = (f, x, y) => f[((y + size) % size) * size + ((x + size) % size)];
  const h = raw.map((v, i) => { const x = i % size, y = (i / size) | 0; return v + 0.45 * (at(raw, x + 1, y) + at(raw, x, y + 1)) + 0.25 * at(raw, x + 1, y + 1); });
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (at(h, x + 1, y) - at(h, x - 1, y)) * 0.3, dy = (at(h, x, y + 1) - at(h, x, y - 1)) * 0.3, l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    n[k] = (-dx / l * 0.5 + 0.5) * 255; n[k + 1] = (-dy / l * 0.5 + 0.5) * 255; n[k + 2] = (1 / l * 0.5 + 0.5) * 255;
    c[k] = c[k + 1] = c[k + 2] = Math.max(0, Math.min(255, 232 + 34 * at(h, x, y))); n[k + 3] = c[k + 3] = 255;
  }
  const [normalMap, map] = [n, c].map((d, i) => {
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    if (i) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / tile, 1 / tile);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso || 1; t.needsUpdate = true;
    return t;
  });
  return { normalMap, map };
}
/** Soft shadow on a clear canvas, since the lamps throw none in here: paint(x, blur), blur in mm. */
function dusk(paint, half, size = 1024) {
  const { c, x, k } = mmCanvas(size, half);
  paint(x, (b) => { x.filter = `blur(${(b * (k || size / (2 * half))).toFixed(1)}px)`; });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);
  return new THREE.MeshBasicMaterial({ name: 'soft shadow', map: t, transparent: true, depthWrite: false, toneMapped: false });
}
const trace = (x, pts) => { pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };

// ------------------------------------------------------------------------------------------------ places on the bridge [R]

const P = {
  rubyH: at(-5.52, 0.5), wheel: at(-4.61, 3.52), set1: at(-2.78, 6.05), set2: at(-2.1, 9.18), darkS: at(-9.02, -2.35), rubyP: at(-8.61, -3.71),
  darkB: at(-6.9, -5.97), rubyQ: at(-3.53, -5.45), teeth: at(-3.78, -7.96), gilt: at(3.23, -3.72), darkC: at(8.3, -3.66), hand: at(8.87, 0.18),
  hubScrew: at(2.03, 3.42), barrel: at(1.05, -7.68), hub1: at(-1.55, 3.2), hub2: at(3.05, -0.3),
};
const THREADS = [at(-7.62, 5.54), at(6.75, -5.76), at(3.61, 8.4)], THREAD_LOW = at(-8.57, -6.07), DIMPLES = [at(6.08, -4.6), at(6.16, 4.98)];
const poly = (pts, r) => roundPoly(ccw(pts.map(p => [...at(p[0], p[1]), p[2] ?? r])), r, 5);
const WINDOW1 = poly([[-5.52, 8.72], [-4.5, 9.2], [-4.2, 8.5], [-3.74, 7.75], [-4.32, 6.88], [-4.76, 6.92], [-5.25, 7.8]], 0.16);
const WINDOW2 = poly([[-0.02, 10.2], [1.0, 10.2], [1.34, 9.8], [1.35, 8.9], [1.05, 7.9], [0.5, 7.0], [-0.2, 6.3], [-0.7, 6.08], [-1.34, 7.02], [-0.42, 7.68], [-0.02, 8.3], [0.08, 9.1], [-0.12, 9.75]], 0.14);
const CLICK = poly([[1.05, -6.35], [0.5, -5.5], [-0.72, -5.5], [-0.84, -5.1], [-0.55, -4.3], [0.0, -3.86], [0.55, -4.0], [0.86, -4.62], [2.15, -4.62], [2.42, -4.95], [2.36, -5.6], [1.98, -6.42]], 0.12);
/** The raised part of the bridge: everything inside FIELD_R but the lobe that holds the two gilt settings. */
function fieldOutline() {
  const lobe = smooth([[1.86, 9.86], [1.84, 8.6], [1.2, 7.1], [0.1, 5.86], [-1.0, 4.95], [-2.0, 4.5], [-3.0, 4.42], [-3.9, 4.75], [-4.42, 5.35], [-4.75, 6.2], [-5.6, 7.05], [-6.2, 8.02]].map(p => at(p[0], p[1])), 7);
  const a = Math.atan2(lobe[0][1], lobe[0][0]) / DEG, b = Math.atan2(lobe[lobe.length - 1][1], lobe[lobe.length - 1][0]) / DEG;
  return ccw([...arc(FIELD_R, a, b - 360, 150), ...lobe.slice().reverse().slice(1, -1)]);
}
/** The reserve display's recess: an arc about the hand's axis, two straight sides and a round seat for the axis. */
function fanOutline() {
  const [x, y] = P.hand, a = Math.atan2(4.65, -1.89) / DEG;
  const lobe = arc(1.12, 66, -66, 16).map(p => [x + 0.05 + 0.85 * p[0], y + p[1]]);
  return cornered([...arc(4.98, a, 360 - a, 60, P.hand).map((p, i, l) => [...p, i && i < l.length - 1 ? 0 : 0.42]), ...lobe.slice().reverse()]);
}

// ------------------------------------------------------------------------------------------------ the movement

export async function build9RB2({ M, F, S: steel, frozen, report }) {
  const K = makeFinishes(M), group = new THREE.Group(), body = new THREE.Group();
  body.name = 'calibre 9RB2';
  group.add(body);
  const frosted = frost(M.maxAniso);
  const gilt = F.gilt.clone(); gilt.color.set(0xf4d27c); gilt.roughness = 0.2;   // [R] pale and bright
  const mats = {
    blast: new THREE.MeshPhysicalMaterial({ name: 'frosted bridge', color: 0xffffff, metalness: 1, roughness: 0.5, ...frosted, normalScale: new THREE.Vector2(0.46, 0.46) }),
    edge: F.edge, blued: F.blued, gilt, ruby: F.ruby, dark: K.shadow,
    ink: new THREE.MeshPhysicalMaterial({ name: 'blue engraving', color: ENGRAVED, metalness: 0.35, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
    grain: K.grain({ ownCentre: true, color: 0xc9cbce, roughness: 0.3 }),
    ray: K.sunburst({ ownCentre: true, rays: 420, color: 0xd2d4d7, roughness: 0.24, tone: 0.18 }),
  };
  const still = Object.fromEntries(Object.keys(mats).map(k => [k, []]));
  const put = (p, top = 'blast', edge = 'edge') => { still[top].push(p.top); still[edge].push(p.edge); return p; };
  const about = (g, c) => centred(loose(g), c);
  const own = (k) => k === 'grain' || k === 'ray';
  const lay = (g, k, c) => still[k].push(own(k) ? about(g, c) : g);
  const gear = (c, r, teeth, z1, { depth = 0.14, thick = 0.18, rim = 0, hub = 0.5, arms = 4, mat = 'grain', phase = 0 } = {}) => {
    const p = plate(gearOutline(r, teeth, depth, { phase }), { holes: rim ? crossings(hub, r - depth - rim, arms, 0.3, { phase }) : [], z0: z1 - thick, z1, bevel: 0, holeBevel: 0.02 });
    for (const g of [p.top, p.edge]) g.translate(c[0], c[1], 0);
    lay(p.top, mat, c); still[mat === 'gilt' ? 'gilt' : 'edge'].push(p.edge);
  };
  const stone = (c, r, z, pin = true) => {
    still.ruby.push(jewel(c, r, z, { pivot: false, segs: 32 }).stone);
    if (pin) { const b = new THREE.SphereGeometry(r * 0.3, 14, 7, 0, TAU, 0, Math.PI / 2); b.rotateX(Math.PI / 2); b.translate(c[0], c[1], z - r * 0.22); still.edge.push(b); } else { const b = new THREE.SphereGeometry(r * 0.8, 24, 8, 0, TAU, 0, Math.PI / 2); b.scale(1, 0.35, 1); b.rotateX(Math.PI / 2); b.translate(c[0], c[1], z - r * 0.2); still.ruby.push(b); }
  };
  const bolt = (c, r, z1, deg, head = 'grain') => { const s = screw(c, r, z1 - 0.4, z1, deg, { slot: 0.11 }); lay(s.head, head, c); still.dark.push(s.slot); };

  // ---- the bridge: a raised field on a deck with a round polished edge
  const field = fieldOutline(), fan = fanOutline(), FAN_CUT = 0.22;
  const words = [...mark(GS, GS_SIZE, 2.4, at(-8.91, 0.33)), ...mark(WORD, WORD_SIZE, 8.45, at(-7.03, 0.28))];
  // [centre, bore, width of the polished countersink]
  const bores = [[P.rubyH, 0.6, 0.17], [P.wheel, 0.87, 0.21], [P.darkS, 0.44, 0.19], [P.rubyP, 0.55, 0.13], [P.darkB, 0.6, 0.21], [P.rubyQ, 0.59, 0.17], [P.teeth, 0.67, 0.21],
    [P.gilt, 0.92, 0.21], [P.darkC, 0.27, 0.12], [P.hubScrew, 0.86, 0.16], [P.hub1, 0.8, 0.06], [P.hub2, 0.7, 0.05], [P.barrel, 1.05, 0.15], ...THREADS.map(c => [c, 0.25, 0.15])];
  put(solid(field, [[insetPoly(fan, FAN_CUT), FAN_CUT], [CLICK, 0.05], ...bores.map(([c, r, b]) => [disc(c, r, r > 0.5 ? 72 : 36), b])], { z0: UNDER, z1: DECK, bevel: 0.05, bare: words.map(g => ccw(g[0])), lit: 0.42 }));
  // the deck round it, a bite out of its edge at the regulation screw
  const BITE = low(-11.4, 1.37, 0.6), BITE_R = 0.56, RIM_SCREW = [11.86 * Math.cos(7.4 * DEG), 11.86 * Math.sin(7.4 * DEG)];
  const deck = (() => {
    const e = DECK_CUT + 0.02, bites = [[RIM_SCREW, 0.87], [BITE, BITE_R]].map(([c, q]) => {
      const a = (Math.atan2(c[1], c[0]) / DEG + 360) % 360, d = Math.hypot(...c), k = DECK_R * DECK_R - q * q;
      return { c, q, a, w: Math.acos((d * d + k) / (2 * d * DECK_R)) / DEG, v: Math.acos((k - d * d) / (2 * d * q)) / DEG };
    });
    // points whose polished edge would run past a corner give way to it
    return bites.flatMap((b, i) => {
      const n = bites[(i + 1) % 2], rim = arc(DECK_R, b.a + b.w, n.a - n.w + (i ? 360 : 0), 210), bite = arc(n.q, n.a - n.v, n.a - 360 + n.v, 60, n.c);
      const clear = (p, { c, q }) => Math.hypot(p[0] * (1 - e / DECK_R) - c[0], p[1] * (1 - e / DECK_R) - c[1]) > q + e;
      return [...rim.filter((p, k, l) => !k || k === l.length - 1 || (clear(p, b) && clear(p, n))),
        ...bite.slice(1, -1).filter(p => Math.hypot(n.c[0] + (p[0] - n.c[0]) * (1 + e / n.q), n.c[1] + (p[1] - n.c[1]) * (1 + e / n.q)) < DECK_R - e)];
    });
  })();
  put(solid(deck, [[insetPoly(field, 0.03), 0], [disc(P.set1, 1.0, 72), 0.11], [disc(P.set2, 1.0, 72), 0.11], [WINDOW1, 0.08], [WINDOW2, 0.08], [disc(THREAD_LOW, 0.24, 36), 0.09]], { z0: UNDER, z1: DECK - 0.05, bevel: DECK_CUT, steps: 4 }));

  still.dark.push(...bores.map(([c, q]) => cut(disc(c, q, q > 0.5 ? 48 : 24), 0, UNDER, DECK - 0.42)), cut(CLICK, 0, UNDER, DECK - 0.42));

  // GS and Grand Seiko, cut in and filled with blue
  for (const [outer, ...holes] of words) {
    still.ink.push(sheet(outer, DECK - 0.06, holes), cut(ccw(outer), 0, DECK - 0.07, DECK));
    for (const h of holes) { const p = plate(h, { z0: DECK - 0.07, z1: DECK, bevel: 0 }); still.blast.push(p.top); still.ink.push(p.edge); }
  }
  for (const c of DIMPLES) still.edge.push(lathe([[[0.15, DECK + 0.004], [0.1, DECK - 0.02 + 0.03], [0.07, DECK + 0.006]]], { segs: 20 }).translate(...c, 0));

  // jewels and what stands in the other holes
  stone(P.rubyH, 0.58, DECK - 0.16, false); stone(P.rubyP, 0.54, DECK - 0.16); stone(P.rubyQ, 0.57, DECK - 0.16);
  for (const c of [P.hubScrew, P.barrel]) still.dark.push(sheet(disc(c, 1.15, 40), UNDER + 0.1));
  bolt(P.hubScrew, 0.8, DECK - 0.14, 3); bolt(P.barrel, 0.99, DECK - 0.08, 88);
  for (const c of [...THREADS, THREAD_LOW]) still.edge.push(lathe([[[0.25, DECK - 0.1], [0.2, DECK - 0.17], [0.25, DECK - 0.24], [0.2, DECK - 0.31], [0.25, DECK - 0.38], [0.2, DECK - 0.45]]], { segs: 24 }).translate(...c, 0));
  // the two gilt settings: a dished seat, the stone and the spring that holds it
  for (const c of [P.set1, P.set2]) {
    const z = DECK - 0.2;
    still.gilt.push(lathe([[[1.0, z - 0.3], [1.0, z - 0.02], [0.97, z]], [[0.97, z], [0.89, z]], [[0.89, z], [0.84, z - 0.14]]], { segs: 56 }).translate(...c, 0));
    still.dark.push(sheet(disc(c, 0.88, 40), z - 0.2));
    stone(c, 0.6, z - 0.1, false);
    const line = smooth([[-0.82, -0.2], [-0.6, -0.08], [-0.52, 0.2], [-0.42, 0.46], [-0.16, 0.5], [0, 0.5], [0.16, 0.5], [0.42, 0.46], [0.52, 0.2], [0.6, -0.08], [0.82, -0.2]], 3);
    const s = plate(ribbon(line, 0.125).map(p => [p[0] + c[0], p[1] + c[1]]), { z0: z - 0.03, z1: z + 0.05, bevel: 0.02, steps: 1 });
    const tab = plate(box(-0.15, 0.5, 0.15, 0.72).map(p => [p[0] + c[0], p[1] + c[1]]), { z0: z - 0.03, z1: z + 0.049, bevel: 0.02, steps: 1 });
    still.gilt.push(tab.top, tab.edge);
    still.gilt.push(s.top, s.edge);
  }

  // ---- the reserve display
  {
    const FLOOR = DECK - 0.4, ribs = 31, r0 = 2.72, r1 = 4.24, from = 118.5 * DEG, to = 241.5 * DEG, Q = [], U = [], [hx, hy] = P.hand;
    still.blast.push(sheet(insetPoly(fan, 0.05), FLOOR));
    const tri = (...v) => { for (const p of v) { Q.push(...p); U.push(p[0], p[1]); } };
    const pt = (t, r, z) => [hx + r * Math.cos(t), hy + r * Math.sin(t), z];
    for (let i = 0; i < ribs; i++) {
      // each rib a low roof, wider towards the rim, with a flat of the floor between it and the next
      const step = (to - from) / ribs, a = from + step * (i + 0.22), m = from + step * (i + 0.5), b = from + step * (i + 0.78), lo = FLOOR + 0.02, hi = FLOOR + 0.03;
      tri(pt(a, r0, lo), pt(a, r1, lo), pt(m, r1, hi)); tri(pt(a, r0, lo), pt(m, r1, hi), pt(m, r0, hi));
      tri(pt(m, r0, hi), pt(m, r1, hi), pt(b, r1, lo)); tri(pt(m, r0, hi), pt(b, r1, lo), pt(b, r0, lo));
      tri(pt(a, r1, lo), pt(b, r1, lo), pt(m, r1, hi)); tri(pt(a, r0, lo), pt(m, r0, hi), pt(b, r0, lo));
    }
    // dark lines between the ribs
    for (let i = 0; i <= ribs; i++) { const step = (to - from) / ribs, t = from + step * i, w = step * 0.22; still.dark.push(sheet([pt(t - w, r0, 0), pt(t - w, r1, 0), pt(t + w, r1, 0), pt(t + w, r0, 0)].map(p => [p[0], p[1]]), FLOOR + 0.006)); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    // a roof wound the wrong way round looks down: turn it over
    { const n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < n.count; i += 3) if (n.getZ(i) < 0) for (const A of [p, g.attributes.uv]) { const k = A.itemSize, a = A.array.slice((i + 1) * k, (i + 2) * k); A.array.copyWithin((i + 1) * k, (i + 2) * k, (i + 3) * k); A.array.set(a, (i + 2) * k); } g.computeVertexNormals(); }
    lay(g, 'grain', P.hand);
    const L = 4.4, dir = 240.4 * DEG, boss = 0.56, foot = Math.asin(0.21 / boss);
    const hand = [...Array.from({ length: 33 }, (_, i) => { const t = foot + (TAU - 2 * foot) * i / 32; return [boss * Math.cos(t), boss * Math.sin(t)]; }), [L - 0.04, -0.04], [L, 0], [L - 0.04, 0.04]];
    const h = plate(spun(hand, dir, P.hand), { holes: [disc(P.hand, 0.24, 24)], z0: DECK - 0.17, z1: DECK - 0.07, bevel: 0.03 });
    still.blued.push(h.top, h.edge);
    still.gilt.push(lathe([[[0.24, FLOOR], [0.24, DECK - 0.08], [0.2, DECK - 0.03]], [[0.2, DECK - 0.03], [0.1, DECK - 0.03]]], { segs: 24 }).translate(hx, hy, 0));
    still.dark.push(sheet(disc(P.hand, 0.11, 16), DECK - 0.05));
  }

  // ---- the click beside the barrel's screw
  {
    const z = DECK - 0.5, c = at(0.9, -5.15);
    lay(sheet(insetPoly(CLICK, -0.1), z - 0.25), 'grain', c);
    const lever = plate(roundPoly(ccw([[-0.62, -5.02], [2.5, -4.72], [2.5, -5.72], [-0.62, -5.44]].map(p => [...at(p[0], p[1]), 0.06])), 0.06, 3), { z0: z - 0.2, z1: z + 0.1, bevel: 0.03 });
    lay(lever.top, 'grain', c); still.edge.push(lever.edge);
    still.dark.push(sheet(disc(c, 0.17, 20), z + 0.105), sheet([[c[0], c[1] + 0.03], [c[0] + 1.6, c[1] + 0.05], [c[0] + 1.6, c[1] + 0.01], [c[0], c[1] - 0.01]], z + 0.105));
  }

  // ---- the lower rim: one long piece on the crown side, one on the other, held by three screws
  const SWITCH = low(-13.05, 3.17, 0.85), SW = 1.36, RSCREW = [[low(-7.65, -9.35, 0.85), 4], [low(-7.5, 9.65, 0.75), 2], [RIM_SCREW, 130]];
  const near = (t) => { const q = reach(t * DEG, SWITCH, SW, false); return q == null ? RIM_R[0] : Math.min(RIM_R[0], q); };
  const dip = (t, c, w, d) => { const k = Math.abs(t - c) / w; return k < 1 ? d * (1 + Math.cos(Math.PI * k)) / 2 : 0; };
  const crownSide = sector(117, 251, t => Math.max(10.95, reach(t * DEG, BITE, BITE_R, true) ?? 0), t => near(t) - dip(t, 226.9, 1.6, 1.05) - dip(t, 238.3, 1.6, 1.0) - dip(t, 133.3, 1.6, 0.95), 0.3);
  // the other piece is cut off square at both ends, with a boss round its screw
  const farSide = ccw([...Array.from({ length: 282 }, (_, i) => { const t = -54.6 + 140.3 * i / 281, q = Math.max(RIM_R[1], reach(t * DEG, RIM_SCREW, 1.1, true) ?? 0); return [q * Math.cos(t * DEG), q * Math.sin(t * DEG)]; }), ...arc(10.7, 87.6, -55.8, 120)]);
  const seat = (i) => [disc(RSCREW[i][0], i < 2 ? 0.75 : 0.7, 56), 0.02];
  put(solid(crownSide, [seat(0), seat(1), [roundPoly([[-6.42, 10.2, 0.1], [-5.8, 10.54, 0.1], [-6.01, 10.9, 0.1], [-6.65, 10.54, 0.1]], 0.1, 4), 0.03]], { z0: RIM - 0.55, z1: RIM, bevel: 0.07 }));
  put(solid(farSide, [seat(2)], { z0: RIM - 0.55, z1: RIM, bevel: 0.07 }));
  RSCREW.forEach(([c, deg], i) => bolt(c, i < 2 ? 0.73 : 0.68, RIM + 0.03, deg));
  // plus and minus beside the switch, and the arc of its scale
  { const sign = (o, c) => { const q = ccw(o.map(p => [p[0] + c[0], p[1] + c[1]])); still.dark.push(sheet(q, RIM + 0.004, [insetPoly(q, 0.035)])); }, a = 0.075, b = 0.27;
    sign([[-b, -a], [-a, -a], [-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a]], [-10.8, 4.8]); sign(box(-a, -b, a, b), [-11.9, 0.25]);
    still.dark.push(sheet(ribbon(arc(1.86, -72, 62, 40, SWITCH), 0.03), RIM + 0.004)); }
  still.dark.push(sheet(disc([-6.22, 10.55], 0.6, 24), RIM - 0.45));
  // the regulation screw in its bite
  { const s = screw(BITE, 0.44, RIM - 0.5, RIM - 0.12, 20, { slot: 0.12 }); still.gilt.push(s.head); still.dark.push(s.slot, sheet(disc(BITE, 0.62, 32), RIM - 0.52)); }

  // ---- the main plate beside the bridge, open over the glide wheel, under the coil block and at the switch
  const GLIDE = P.set2, BLOCK = [low(-13.4, 5.3, 1.7), low(-10.75, 9.85, 1.7), low(-9.6, 9.2, 1.7), low(-12.45, 4.8, 1.7)];
  const inner = (t) => Math.max(10.9, reach(t * DEG, GLIDE, 3.2, true) ?? 0);
  const PSCREW = [[-3.45, 12.95], [-13.5, -1.64]];
  put(solid(sector(-44, 191.5, inner, PLATE_R, 1), [[BLOCK, 0.05], [disc(SWITCH, 1.3, 56), 0.05], ...PSCREW.map(c => [disc(c, 0.74, 48), 0.02])], { z0: PLATE - 0.7, z1: PLATE, bevel: 0.08 }));
  for (const c of PSCREW) { bolt(c, 0.72, PLATE + 0.03, 0); }
  for (const l of [[[-4.5, 14.1], [-4.42, 13.2], [-4.2, 12.4], [-3.8, 12.0]], [[-2.2, 14.2], [-2.42, 13.2], [-2.75, 12.3]], [[-14.4, -0.62], [-13.6, -0.5], [-12.8, -0.62]]]) still.dark.push(sheet(ribbon(smooth(l, 5), 0.03), PLATE + 0.004));
  // the coil block: a pale lid in a gilt frame, its nearer side under the bridge's rim
  {
    const f = insetPoly(ccw(BLOCK), 0.16), lid = insetPoly(ccw(BLOCK), 0.36), frame = plate(f, { holes: [lid], z0: PLATE - 0.5, z1: PLATE - 0.12, bevel: 0.04 }), top = plate(lid, { z0: PLATE - 0.5, z1: PLATE - 0.06, bevel: 0.06 });
    still.gilt.push(frame.top, frame.edge); still.blast.push(top.top); still.edge.push(top.edge);
  }
  // the switch: a tongue of the plate inside a gilt horseshoe
  {
    const g = plate(ribbon(arc(0.98, -128, 128, 44, SWITCH), 0.56), { z0: PLATE - 0.7, z1: PLATE - 0.22, bevel: 0.14 });
    still.gilt.push(g.top, g.edge);
    for (const a of [128, -128]) { const b = new THREE.SphereGeometry(0.19, 14, 6, 0, TAU, 0, Math.PI / 2); b.rotateX(Math.PI / 2); b.translate(SWITCH[0] + 0.98 * Math.cos(a * DEG), SWITCH[1] + 0.98 * Math.sin(a * DEG), PLATE - 0.24); still.gilt.push(b); }
    const t = plate(ccw([...arc(0.6, 90, -90, 20, SWITCH), [SWITCH[0] - 1.2, SWITCH[1] - 0.5], [SWITCH[0] - 1.2, SWITCH[1] + 0.5]]), { z0: PLATE - 0.5, z1: PLATE + 0.02, bevel: 0.05 });
    still.blast.push(t.top); still.edge.push(t.edge);
  }
  // the setting works at the crown, and the long springs beside them
  {
    const c = [-13.4, -4.05];
    for (const [pts, z, m] of [[[[-14.4, -2.9], [-13.1, -2.75], [-12.0, -3.4], [-11.9, -4.3], [-12.9, -4.0], [-13.6, -3.7], [-14.4, -3.8]], -0.3, 'grain'], [[[-14.2, -4.4], [-13.4, -4.9], [-12.4, -4.6], [-11.9, -5.6], [-12.9, -6.2], [-13.8, -5.7]], -0.45, 'grain'], [[[-12.8, -4.3], [-12.1, -4.6], [-12.0, -5.0], [-12.7, -4.9]], -0.1, 'edge']]) {
      const l = plate(roundPoly(ccw(pts.map(p => [...p, 0.3])), 0.3, 4), { z0: PLATE - 0.7, z1: PLATE + z, bevel: 0.08 }); lay(l.top, m, c); still.edge.push(l.edge);
    }
    const post = plate(disc(c, 0.62, 40), { holes: [disc(c, 0.24, 24)], z0: PLATE - 0.3, z1: PLATE + 0.1, bevel: 0.07 }); lay(post.top, 'grain', c); still.edge.push(post.edge);
    put({ ...plate(sector(203, 249, 11, 14.5, 2), { z0: PLATE - 0.8, z1: PLATE - 0.25, bevel: 0.08 }) });
    for (const [r, w, z] of [[13.05, 0.32, 0.06], [13.62, 0.26, 0.0], [14.1, 0.2, -0.06]]) { const s = plate(ribbon(arc(r, 205, 248, 36), w), { z0: PLATE - 0.4, z1: PLATE + z, bevel: 0.06 }); still.edge.push(s.top, s.edge); }
    for (const q of [low(-10.2, -10.35, 1.9)]) bolt(q, 0.42, PLATE + 0.05, 30, 'edge');
  }

  // ---- wheels, seen at the bridge's edge and through its holes
  gear(P.barrel, 4.75, 96, UNDER - 0.2, { depth: 0.2, thick: 0.3, mat: 'ray' });        // [R] the ratchet wheel
  gear(P.barrel, 7.2, 172, UNDER - 0.68, { depth: 0.18, thick: 0.9, mat: 'ray' });     // [R] the barrel
  gear(P.rubyH, 3.25, 78, UNDER - 0.18, { mat: 'gilt', thick: 0.14 });                  // [E] its teeth stand in the hole beside it
  gear([0, 0], 5.0, 110, UNDER - 0.55, { mat: 'gilt', thick: 0.16 });                   // [E]
  gear([3.9, 0.6], 4.66, 124, UNDER - 0.02, { mat: 'gilt', thick: 0.14, depth: 0.15 });  // [R] its teeth cross the hole beside the reserve display
  gear(P.rubyQ, 3.4, 84, UNDER - 0.55, { thick: 0.16 });                                // [E]
  gear(P.rubyP, 2.1, 52, UNDER - 0.22, { thick: 0.16 });                                // [E]
  still.dark.push(sheet(ringPts(14.9, 120), UNDER - 1.75));
  still.edge.push(lathe([[[R, REAR], [R, PLATE - 0.12]], [[R, PLATE - 0.12], [R - 0.08, PLATE - 0.04]], [[R - 0.08, PLATE - 0.04], [R - 0.24, PLATE - 0.04]], [[R - 0.24, PLATE - 0.04], [R - 0.24, PLATE - 0.6]]], { segs: 160 }));
  still.ruby.push(jewel([10.05, -7.75], 0.3, PLATE - 0.2, { pivot: false, segs: 20 }).stone);

  // ---- the bearing's fixed middle: a grained disc with three screws round the hollow stud
  {
    const pins = [90, 210, 330].map(a => [1.14 * Math.cos(a * DEG), 1.14 * Math.sin(a * DEG)]);
    const p = solid(ringPts(1.8, 80), [[ringPts(0.66, 48), 0.05], ...pins.map(c => [disc(c, 0.23, 28), 0.05])], { z0: TOP - 0.5, z1: TOP - 0.06, bevel: 0.06 });
    lay(p.top, 'grain', [0, 0]); still.edge.push(p.edge);
    still.edge.push(lathe([[[0.6, TOP - 0.4], [0.6, TOP - 0.05], [0.56, TOP - 0.01]], [[0.56, TOP - 0.01], [0.42, TOP - 0.01]], [[0.42, TOP - 0.01], [0.36, TOP - 0.12], [0.34, TOP - 0.4]]], { segs: 40 }));
    for (const c of pins) { const b = new THREE.SphereGeometry(0.17, 12, 6, 0, TAU, 0, Math.PI / 2); b.rotateX(Math.PI / 2); b.translate(c[0], c[1], TOP - 0.26); still.edge.push(b); }
    still.dark.push(sheet(ringPts(2.3, 60), TOP - 0.36));
  }
  for (const [k, list] of Object.entries(still)) if (list.length) body.add(mesh(join(list), mats[k], `movement ${k}`));

  // ---- the holder ring: flat steel round the movement with a polished inner edge
  const HOLD = TOP - 0.95;   // NOT IN DIMS: [E]
  body.add(mesh(lathe([[[D.holderR, HOLD], [(D.holderR + R) / 2, HOLD], [R + 0.4, HOLD]]], { segs: 160 }), steel.brushed, 'movement holder ring'));
  body.add(mesh(lathe([[[D.holderR, HOLD - 0.6], [D.holderR, HOLD]], [[R + 0.4, HOLD], [R + 0.18, HOLD - 0.26]], [[R + 0.18, HOLD - 0.26], [R + 0.18, PLATE - 0.4]]], { segs: 160 }), steel.zaratsu, 'movement holder edge'));

  // ---- the glide wheel, whose gilt rim shows past the bridge and through its two windows
  const glide = new THREE.Group();
  {
    const p = plate(ringPts(2.95, 120), { holes: crossings(0.5, 2.36, 3, 0.42, { phase: 0.35, steps: 20 }), z0: UNDER - 0.55, z1: UNDER - 0.38, bevel: 0.03 });
    glide.add(mesh(join([p.top, p.edge]), K.grain({ color: 0xf4d27c, roughness: 0.26 }), 'glide wheel'));
    glide.position.set(GLIDE[0], GLIDE[1], 0);
    body.add(glide);
  }

  // ---- soft shadow under the rims
  const shade = (g, m, name, order, parent = body) => { const o = mesh(g, m, name); o.renderOrder = order; parent.add(o); };
  // light comes from the upper left, so the shade in a hollow leans to that side
  const lean = (x, d, draw) => { x.save(); x.translate(d, -d); draw(); x.restore(); };
  const line = (x, w, a, ...outlines) => { x.lineWidth = w; x.strokeStyle = `rgba(6,7,9,${a})`; for (const o of outlines) { x.beginPath(); trace(x, o); x.stroke(); } };
  const fall = (x, r0, r1, a) => {      // the case's shade, from nothing at r0 to `a` at r1, strongest above and a little to the left
    const g = x.createRadialGradient(0.2, -0.7, r0, 0.2, -0.7, r1); g.addColorStop(0, 'rgba(6,7,9,0)'); g.addColorStop(0.5, `rgba(6,7,9,${a * 0.55})`); g.addColorStop(1, `rgba(6,7,9,${a})`);
    x.filter = 'none'; x.fillStyle = g; x.fillRect(-18, -18, 36, 36);
  };
  shade(join([sheet(crownSide, RIM + 0.012, []), sheet(farSide, RIM + 0.012, []), sheet(insetPoly(fan, 0.05), DECK - 0.34), sheet(sector(43, 94, 13.02, 13.88, 1), PLATE + 0.012)]), dusk((x, blur) => {
    // the stamped lines: shade on the side of each stroke towards the light, and a little on its floor
    blur(0.012); x.strokeStyle = 'rgba(6,7,9,0.74)'; stampLines(x);
    x.globalCompositeOperation = 'destination-out'; x.strokeStyle = 'rgba(0,0,0,0.7)'; lean(x, 0.035, () => stampLines(x)); x.globalCompositeOperation = 'source-over';
    x.lineJoin = 'round'; x.save(); x.beginPath(); x.arc(0, 0, 13, 0, TAU); x.clip(); fall(x, 12, 14, 0.4); x.restore();
    blur(0.12); line(x, 0.42, 0.7, deck); blur(0.03); line(x, 0.14, 0.95, deck);
    blur(0.12); lean(x, 0.1, () => line(x, 0.42, 0.75, insetPoly(fan, 0.1)));
  }, 14, 2048), 'shadow on the bridge', 1);
  // [hole, how dark its middle is]: some show a wheel, some nothing
  const deep = [[P.wheel, 0.4], [P.darkS, 0.9], [P.darkB, 0.55], [P.teeth, 0.35], [P.gilt, 0.06], [P.darkC, 0.9], [P.hub1, 0.4], [P.hub2, 0.4]].map(([c, a]) => [disc(c, bores.find(b => b[0] === c)[1], 40), a]);
  shade(join([...deep.map(d => d[0]), WINDOW1, WINDOW2].map(o => sheet(o, UNDER + 0.04))), dusk((x, blur) => {
    for (const [o, a] of deep) { x.fillStyle = `rgba(5,6,8,${a})`; x.beginPath(); trace(x, o); x.fill(); }
    blur(0.12); lean(x, 0.14, () => { line(x, 0.6, 0.95, ...deep.map(d => d[0])); line(x, 0.34, 0.8, WINDOW1, WINDOW2); });
  }, 12), 'shadow in the holes', 1);
  // the case's rim shades the plate and the ring round it
  shade(join([sheet(ringPts(14.7, 120), PLATE + 0.16, [ringPts(11.0, 90)]), sheet(ringPts(D.holderR, 160), HOLD + 0.012, [ringPts(R + 0.4, 160)])]), dusk((x, blur) => {
    fall(x, 12.5, 15.2, 0.8);
    x.fillStyle = 'rgba(6,7,9,0.8)'; blur(0.28);
    for (const o of [crownSide, farSide, ringPts(11.5, 96)]) { x.beginPath(); trace(x, o); x.fill(); }
  }, 17.6), 'shadow on the plate', 1);

  // ---- the rotor, built with its weight hanging down
  const rotor = new THREE.Group();
  rotor.name = 'rotor';
  {
    const right = smooth([[10.4, -END], [9.4, -0.36], [8, -0.2], [7, 0.02], [6, 0.38], [5, 1.03], [4, 1.74], [3.2, 2.32], [2.5, 2.76], [1.85, 3.146]], 6), flip = (p) => p.map(q => [-q[0], q[1]]).reverse();
    const e = Math.asin(END / TOP_R) / DEG, hubArc = arc(HUB, Math.atan2(3.146, 1.85) / DEG, 180 - Math.atan2(3.146, 1.85) / DEG, 24).slice(1, -1);
    const outline = ccw([...arc(TOP_R, 180 + e, 360 - e, 180), ...right, ...hubArc, ...flip(right)]);
    // the opening between the arms: along one arm, round the hub, along the other and back along the weight
    const side = [[8.4, -2.17], [8, -2.06], [7, -1.78], [6, -1.42], [5, -1.02], [4.35, -0.8]].map(p => p.slice()), corner = [3.9, -0.62], hub0 = Math.atan2(-1.75, 3.2) / DEG;
    const half = [[...smooth(side, 5).map(p => [...p, 0])], [[...corner, 0.42]], [[HUB * Math.cos(hub0 * DEG), HUB * Math.sin(hub0 * DEG), 0.42]]].flat();
    const w0 = Math.atan2(-2.52, Math.sqrt(WIN_R ** 2 - 2.52 ** 2)) / DEG, belly = arc(HUB, hub0 - 4, -180 - hub0 + 4, 40).map(p => [...p, 0]), mir = half.map(p => [-p[0], p[1], p[2]]).reverse();
    const start = [WIN_R * Math.cos(w0 * DEG), WIN_R * Math.sin(w0 * DEG)];
    const rimArc = arc(WIN_R, -180 - w0, w0, 110).map((p, i, l) => [...p, i && i < l.length - 1 ? 0 : 0.5]);
    const win = cornered([...rimArc, ...half, ...belly, ...mir]);
    // the sunk band that carries the words, cut off square at both ends
    const ba = (r) => Math.asin(BAND_END / r) / DEG, band = ccw([...arc(BAND[1], 180 + ba(BAND[1]), 360 - ba(BAND[1]), 170), ...arc(BAND[0], 360 - ba(BAND[0]), 180 + ba(BAND[0]), 150)]);
    const LIP = 0.26, arms = solid(outline, [[insetPoly(win, LIP), LIP], [band, 0], [ringPts(3.24, 90), 0.05]], { z0: ARMS, z1: TOP, bevel: 0.1 });
    const top = [arms.top], polished = [arms.edge], dull = [], flange = [], black = [];
    const SINK = TOP - 0.13, letters = rotorWords(SINK - 0.02, TOP);
    top.push(letters.top); polished.push(letters.edge);
    dull.push(sheet(band, SINK));
    // the hub: a washer with four notches, the bearing's race and the six gaps where its balls show
    const washer = Array.from({ length: 240 }, (_, i) => { const t = TAU * i / 240, k = Math.abs(((t / DEG + 360) % 90) - 45) < 10.5; return [(k ? 2.86 : 3.2) * Math.cos(t), (k ? 2.86 : 3.2) * Math.sin(t)]; });
    const w = plate(washer, { holes: [ringPts(2.42, 90)], z0: TOP - 0.3, z1: TOP - 0.05, bevel: 0.025 });
    flange.push(w.top); polished.push(w.edge);
    const race = plate(ringPts(2.4, 90), { holes: [ringPts(2.12, 90)], z0: TOP - 0.4, z1: TOP - 0.02, bevel: 0.04 }); polished.push(race.top, race.edge);
    flange.push(sheet(ringPts(3.26, 90), TOP - 0.2, [ringPts(2.3, 90)]));
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const t = (30 + 60 * i + s * 2.6) * DEG, b = new THREE.SphereGeometry(0.07, 8, 5, 0, TAU, 0, Math.PI / 2); b.rotateX(Math.PI / 2); b.translate(1.97 * Math.cos(t), 1.97 * Math.sin(t), TOP - 0.2); polished.push(b); }
    // the lower rim outside the lettering, brushed round, and the heavy wall under it
    const ring = (r, z0, z1, rin, bevel) => { const a = Math.asin(END / r) / DEG, b = Math.asin(END / rin) / DEG; return plate([...arc(r, 180 + a, 360 - a, 190), ...arc(rin, 360 - b, 180 + b, 160)], { z0, z1, bevel }); };
    const out = ring(ROTOR_R, ARMS - 0.1, FLANGE, 12.5, 0.09), heavy = ring(ROTOR_R - 0.02, PLATE + 0.35, ARMS, 13.3, 0);
    flange.push(out.top); polished.push(out.edge, heavy.edge);
    black.push(sheet(ribbon(arc(12.74, 181.9, 358.1, 180), 0.045), FLANGE + 0.005));
    rotor.add(mesh(join(top), K.brushed({ angle: 40 * DEG, color: 0xd6d8da, roughness: 0.32, glare: 0.25 }), 'rotor top'), mesh(join(flange), K.grain({ color: 0xcdcfd2, roughness: 0.3 }), 'rotor rim'), mesh(join(polished), mats.edge, 'rotor polished'),
      mesh(join(dull), new THREE.MeshPhysicalMaterial({ name: 'grained band', color: 0xc4c5c7, metalness: 1, roughness: 0.55, ...frosted, normalScale: new THREE.Vector2(0.8, 0.8) }), 'rotor band'), mesh(join(black), mats.dark, 'rotor groove'));
    // a dark line at the foot of the letters and of the band's own walls
    shade(sheet(band, SINK + 0.004), dusk((x, blur) => { x.lineJoin = 'round'; blur(0.02); line(x, 0.13, 0.85, ...letters.lines, band); }, 12.4, 2048), 'shadow in the band', 2, rotor);
    shade(sheet(ringPts(12.9, 96), DECK + 0.03), dusk((x, blur) => {
      x.lineJoin = 'round'; x.fillStyle = 'rgba(6,7,9,0.72)'; blur(0.2); x.beginPath(); trace(x, outline); trace(x, insetPoly(win, 0.1).reverse()); x.fill(); line(x, 0.75, 0.7, outline, win);
    }, 14), 'shadow of the rotor', 3, rotor);
  }
  rotor.rotation.z = REST;
  body.add(rotor);

  // ---- checks, and the turn to face the back
  if (report) {
    let n = 0; group.traverse(m => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    report.movement = { calibre: '9RB2', triangles: Math.round(n) };
    if (ARMS - DECK < 0.15) report.warnings.push('movement: the rotor runs too close to the bridge');
    if (BACKS['9RB2'].winR > R) report.warnings.push('movement: the window is wider than the calibre');
  }
  body.rotation.y = Math.PI;

  // the rotor hangs, its weight towards whatever is down; stopped, it stands as in the maker's picture
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 26, drag: 2.2, rotor, clear: 50 });
  let glideTurn = 0;
  const spin = (speed) => { if (!frozen) hang.kick(speed); };
  const tick = (date, dt, camera) => {
    rotor.rotation.z = hang.step(dt, camera, body, frozen);
    if (frozen || !(dt > 0)) return;
    glideTurn = (glideTurn + Math.min(dt, 0.1) * 8 * TAU) % TAU;
    glide.rotation.z = glideTurn;
  };
  return { group, spin, tick };
}
