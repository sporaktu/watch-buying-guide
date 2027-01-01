// Omega calibre 8900 as it shows through the sapphire back: main plate, the two rings round it, barrel and train
// bridges, the raised automatic bridge, the balance bridge along the bottom, the black free-sprung balance, and the rotor.
//
// Everything is built facing +Z in a frame where x runs right and y up as you look at the back with 12 up (crown on the
// LEFT); the group is then turned half round about Y, so nothing is mirrored. Heights in that frame are -z of the watch.
//
// Where things are [R]: the upper half was measured on Omega's straight-on back picture (49.08 px/mm, centre 758,760);
// P() turns one of its pixels into millimetres. The balance side comes from Omega's three-quarter picture of the calibre,
// flattened onto the first; it is stretched toward the rim at the bottom, and Q() takes that back out.
//
// Left out on purpose: the serial number on the strip by the balance (it belongs to one watch), and the faint engraving
// on the plate under the balance, which no picture shows whole.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, roundPoly, merge, rng } from '../../kit/geo.js';
import { polar, mmCanvas } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { makeFinishes, plate, wheel, jewel, screw, hairspring, beat, ringPts, gearOutline, domed } from '../../kit/finishes.js';
import { holdRotor } from '../../kit/rotor.js';
import { D } from './dims.js';
import { ceiling, RED, calm } from './finish.js';
import { OMEGA, scaled, fillShapes } from './emblem.js';

// ---------------------------------------------------------------------------------------------- places and heights

const C = (r, deg) => polar(r, deg);                                   // radius and clock angle
const P = (px, py) => [(px - 758) / 49.08, (760 - py) / 49.08];        // a pixel of the straight back picture
/** A pixel of the flattened calibre picture, with its stretch toward the rim taken out (12% beyond r 5 at 6 o'clock) [R]. */
function Q(px, py) {
  const [x, y] = P(px, py), r = Math.hypot(x, y);
  const k = r > 5 ? (r - 0.12 * (r - 5) * Math.min(1, Math.max(0, -y / r * 1.3))) / r : 1;
  return [x * k, y * k];
}

// heights toward the eye. The plate, the bridges' and the rotor's faces are the shared figures; the steps between are [E]
const FLOOR = -D.plateZ;
const TOP = -D.bridgeZ;            // the automatic and the balance bridge, the highest
const RING_OUT = TOP - 0.33;       // the outer ring with the red words
const RING_IN = TOP - 0.2;         // the ring inside it
const LOW = TOP - 0.15;            // barrel and train bridges
const LOW0 = LOW - 0.2;            // their underside
const ROTOR = -D.rotorZ;
const ROTOR_UNDER = TOP + 0.24;    // the lowest point of the rotor's heavy rim
const WEB = ROTOR - 0.1;

const R_OUT = 14.32;               // [R] outer ring's edge
const R_ROTOR = 14.28;             // [R] 14.3
const R_IN = 11.75;                // [R] barrel bridge's edge; the ring starts 0.12 further out
const R_AUTO = 7.5;                // [R] automatic bridge's edge

const BARREL_1 = [-3.11, 8.29], BARREL_2 = [7.31, 5.14];               // [R] barrel jewels
const WHEEL_AT = [-4.4, 2.71];                                         // [R] the wheel seen in the automatic bridge's notch
const BALANCE = Q(718, 1228), BALANCE_R = 5.1;                         // [R] by eye on the three-quarter picture
const ESCAPE = [-2.5, -5.05];                                          // [R] jewel of the co-axial escape wheel
const TRAIN = [-2.17, -2.85];                                          // [R]

// The rotor at rest stands as in Omega's picture of the calibre, its middle toward 1 o'clock (clock angle 24) [R]. A real
// rotor hangs with its weight down, toward 6, and would hide the balance: this pose is the maker's, chosen to show it.
const ROTOR_REST = (180 - 24) * DEG;

// ------------------------------------------------------------------------------------------------- small helpers

const flatten = g => (g.index ? g.toNonIndexed() : g);
/** One geometry from many: only position, normal and uv, so that lathes and plates can go together. */
function join(list, what = 'parts') {
  const g = merge(list.map(flatten).map(a => { for (const k of Object.keys(a.attributes)) if (!['position', 'normal', 'uv'].includes(k)) a.deleteAttribute(k); return a; }));
  if (!g) throw new Error(`movement: could not merge ${what}`);
  return g;
}
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const hole = (at, r, n = 36) => ringPts(r, n, at[0], at[1]);
const shift = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Points at radius r(deg) from clock angle c0 to c1. */
function run(r, c0, c1, step = 1) {
  const n = Math.max(1, Math.ceil(Math.abs(c1 - c0) / step)), f = typeof r === 'function' ? r : () => r;
  return Array.from({ length: n + 1 }, (_, i) => { const c = c0 + (c1 - c0) * i / n; return C(f(c), c); });
}
/** An edge at radius `base` that gives way inward round the discs in `bites` ([[x, y], radius]). */
const bitten = (base, bites) => c => {
  let r = base;
  for (const [at, b] of bites) {
    const d = Math.hypot(at[0], at[1]), off = Math.atan2(at[0], at[1]) - c * DEG, s = d * Math.sin(off);
    if (Math.cos(off) > 0 && Math.abs(s) < b) r = Math.min(r, d * Math.cos(off) - Math.sqrt(b * b - s * s));
  }
  return r;
};
/** A bar along a run of points, w wide (a number, or one for each point), with round ends. */
function ribbon(pts, w, cap = 6) {
  const n = pts.length, L = [], R = [], T = [], h = i => (Array.isArray(w) ? w[i] : w) / 2;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; T.push(t);
    L.push([pts[i][0] - t[1] * h(i), pts[i][1] + t[0] * h(i)]); R.push([pts[i][0] + t[1] * h(i), pts[i][1] - t[0] * h(i)]);
  }
  const out = [...R], end = (c, t, r) => { for (let k = 1; k < cap; k++) { const f = Math.PI * k / cap; out.push([c[0] + r * (Math.cos(f) * t[1] + Math.sin(f) * t[0]), c[1] + r * (-Math.cos(f) * t[0] + Math.sin(f) * t[1])]); } };
  end(pts[n - 1], T[n - 1], h(n - 1)); out.push(...L.reverse()); end(pts[0], [-T[0][0], -T[0][1]], h(0));
  return out;
}
/** A closed smooth curve through points (Catmull-Rom); a point with a third entry stays a sharp corner. */
function curve(pts, n = 5) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const b = pts[i], c = pts[(i + 1) % N], a = b[2] ? b : pts[(i + N - 1) % N], d = c[2] ? c : pts[(i + 2) % N];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
    }
  }
  return out;
}
const flat = (outline, z, holes = []) => plate(outline, { holes, z0: z - 0.01, z1: z, bevel: 0 }).top;

// -------------------------------------------------------------------------------- the waves (Geneva in arabesque)

const HALF = 14.5, ARMS = 40;      // [R] forty bands, counted on the rotor by folding its edges round the circle
/** Clock angle (degrees) of a band's edge at radius r: 1.31 degrees a millimetre [R], steeper near the hub. */
const swirl = r => 3.96 + 1.31 * (12.6 - r) + (r < 7 ? 0.12 * (7 - r) * (7 - r) : 0);
const swirlSlope = r => -1.31 - (r < 7 ? 0.24 * (7 - r) : 0);

/**
 * The waves as maps, worked out pixel by pixel: colour, the lean of the surface, and the way its grooves run. The cutter
 * is a small disc drawn along each band, so the grooves are arcs that start across the band and end along its far edge;
 * each band leans from one side to the other. That turn of the grooves and that lean make a band flash as the watch turns.
 */
function waves(size = 2048) {
  const N = 4096, per = 90, tone = new Float32Array(N), slope = new Float32Array(N), rand = rng(8900);
  // grooves about 0.1 mm apart [R], with coarser ones among them; the line closes on itself
  for (const [step, amp] of [[16, 0.3], [64, 0.1]]) {
    const n = N / step, v = Array.from({ length: n }, () => rand() - 0.5);
    for (let i = 0; i < N; i++) { const f = i / step, k = Math.floor(f), t = f - k; tone[i] += amp * mix(v[k % n], v[(k + 1) % n], t * t * (3 - 2 * t)); }
  }
  // the grooves themselves: evenly cut, a little unsteady (plain noise blurs into fish scales from further off)
  const drift = tone.slice();
  for (let i = 0; i < N; i++) tone[i] = 0.4 * tone[i] + 0.42 * Math.sin(TAU * 430 * i / N + 5 * drift[i]);
  for (let i = 0; i < N; i++) slope[i] = (tone[(i + 1) % N] - tone[(i + N - 1) % N]) * per / 2;
  const band = Array.from({ length: ARMS }, () => [rand() * 40, 0.965 + 0.07 * rand()]);
  const W = Float32Array.from({ length: 1024 }, (_, i) => { const t = i / 1023 * 0.97; return 1 - Math.sqrt(1 - t * t); });
  const dW = Float32Array.from({ length: 1024 }, (_, i) => { const t = i / 1023 * 0.97; return 0.97 * t / Math.sqrt(1 - t * t); });
  const col = new Uint8Array(size * size * 4), nor = new Uint8Array(size * size * 4), way = new Uint8Array(size * size * 4);
  const mm = 2 * HALF / size, inRad = ARMS / TAU, per9 = 360 / ARMS, rMax = 14.45;
  for (let j = 0, k = 0; j < size; j++) {
    const y = (j + 0.5) * mm - HALF;
    for (let i = 0; i < size; i++, k += 4) {
      const x = (i + 0.5) * mm - HALF, r = Math.sqrt(x * x + y * y);
      col[k + 3] = nor[k + 3] = way[k + 3] = 255;
      if (r > rMax || r < 0.5) { col[k] = col[k + 1] = col[k + 2] = 215; nor[k] = nor[k + 1] = 128; nor[k + 2] = 255; way[k] = 255; way[k + 1] = 128; continue; }
      let u = (Math.atan2(x, y) / DEG - swirl(r)) / per9; u -= Math.floor(u / ARMS) * ARMS;
      const b = Math.min(ARMS - 1, u | 0), t = u - b, w = r * TAU / ARMS, q = (t * 1023) | 0;
      const L = r + w * W[q] + band[b][0], n = ((L * per) | 0) & (N - 1);
      // the grooves' gradient, outward and clockwise
      const at = w * dW[q], gr = 1 + W[q] * TAU / ARMS + at * -swirlSlope(r) / per9, gc = at * inRad / r;
      const l = Math.sqrt(gr * gr + gc * gc), er0 = x / r, er1 = y / r;      // outward (er0, er1), clockwise (er1, -er0)
      const ax = (gr * er0 + gc * er1) / l, ay = (gr * er1 - gc * er0) / l;
      const far = Math.min(1, r / 5), fine = slope[n] * 0.013 * far, lean = (t - 0.5) * 0.3;
      const nx = -ax * fine + er1 * lean, ny = -ay * fine - er0 * lean, nl = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nor[k] = 128 + 127 * nx * nl; nor[k + 1] = 128 + 127 * ny * nl; nor[k + 2] = 128 + 127 * nl;
      way[k] = 128 + 127 * ax; way[k + 1] = 128 + 127 * ay; way[k + 2] = 255;
      // light to dark across the band, with a pale burr on its edge
      const edge = Math.min(t, 1 - t) * w, g = 255 * band[b][1] * (0.985 - 0.2 * t * t + 0.15 * tone[n] * far) + (edge < 0.025 ? (t < 0.5 ? 14 : -34) : 0);
      const v = g > 255 ? 255 : g; col[k] = v; col[k + 1] = v; col[k + 2] = v;
    }
  }
  return { col, nor, way, size };
}

function mapOf(source, { size = 0, srgb = false, aniso = 8, half = HALF } = {}) {
  const t = size ? new THREE.DataTexture(source, size, size, THREE.RGBAFormat) : new THREE.CanvasTexture(source);
  if (size) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; }
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5, 0.5);     // the parts' UVs are millimetres
  t.needsUpdate = true;
  return t;
}

// ------------------------------------------------------------------------------------------------- the lettering

/** Capitals along a circle, their feet outward (tops to the centre) as all of this movement's words stand, set to a width. */
function word(x, str, r, deg, cap, fit, { pen = 0.02, up = false } = {}) {
  const FS = 100, SP = 0.32;
  x.font = `500 ${cap / 0.7 * FS}px Jost`;
  const w = [...str].map(c => (c === ' ' ? SP * cap : c === 'J' ? 0.5 * cap : x.measureText(c).width / FS)), sum = w.reduce((a, b) => a + b, 0);
  const squeeze = Math.min(1, fit / (sum * 1.04)), gap = (fit - sum * squeeze) / Math.max(1, str.length - 1);
  let at = -fit / 2;
  [...str].forEach((c, i) => {
    const mid = at + w[i] * squeeze / 2, a = deg + (up ? 1 : -1) * mid / r / DEG, p = C(r, a);
    x.save(); x.translate(p[0], p[1]); x.rotate(-a * DEG + (up ? 0 : Math.PI)); x.scale(squeeze / FS, -1 / FS);
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = 2 * pen * FS;
    if (c === 'J') {                                                // Jost's J hangs below the line; the engraved one has a hook on it [R]
      const e = cap * FS; x.lineWidth = 0.15 * e + 2 * pen * FS; x.beginPath(); x.moveTo(0.14 * e, -0.44 * e); x.lineTo(0.14 * e, 0.2 * e); x.arc(-0.06 * e, 0.2 * e, 0.2 * e, 0, 0.85 * Math.PI); x.stroke();
    } else { x.fillText(c, 0, cap / 2 * FS); x.strokeText(c, 0, cap / 2 * FS); }
    x.restore();
    at += w[i] * squeeze + gap;
  });
}

/** Paint red-filled engraving on a clear canvas: a dark wall first, the lacquer inside it, a glint on its lower lip. */
function engraved(paint, half, size, aniso) {
  const { c, x } = mmCanvas(size, half);
  const pass = (color, pen, dx, dy) => { x.save(); x.translate(dx, dy); x.fillStyle = x.strokeStyle = color; paint(x, pen); x.restore(); };
  pass('rgba(255,255,255,0.55)', 0.03, 0.022, -0.026);
  pass('#3c0c0e', 0.032, 0, 0);
  pass(RED, 0.004, 0.006, -0.008);
  return mapOf(c, { srgb: true, aniso, half });
}

// [R] every word's radius and clock angles, measured on the red pixels of the straight picture
const WORDS = [
  ['SWISS', 13.82, -84.9, 0.54, 1.66, 'out'], ['JEWELS', 13.65, -43, 0.54, 2.1, 'out'], ['(39)', 13.6, -0.1, 0.5, 1.08, 'out'],
  ['THIRTY - NINE', 13.65, 26.45, 0.52, 4.1, 'out'], ['BARREL ONE', 11.17, -20.1, 0.62, 5.75, 'low'], ['BARREL TWO', 11.26, 55.25, 0.62, 6.0, 'low'],
];
const BAND_R = 9.32;
function paintRotorWords(x, pen) {
  const k = 0.95 / 1.69, p = C(BAND_R, 258.8);
  x.save(); x.translate(p[0], p[1]); x.rotate(-258.8 * DEG + Math.PI);
  const o = scaled(OMEGA, k, 0, -0.475);
  fillShapes(x, [o]); x.lineWidth = 2 * pen; x.beginPath(); o.outline.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); x.stroke();
  x.restore();
  for (const [s, a, b] of [['OMEGA', 215.9, 251.1], ['MASTER', 174.6, 211.7], ['CO-AXIAL', 122.8, 170.6], ['8900', 97.8, 118.7]]) word(x, s, BAND_R, (a + b) / 2, 0.92, (b - a) * DEG * BAND_R, { pen: pen + 0.012 });
}

// -------------------------------------------------------------------------------------------------- the outlines

/** The rotor's plan, its weight toward -Y: half a disc whose straight side swells round the hub [R]. */
const EDGE_Y = -0.67;
const SWELL = [[-5.9, EDGE_Y], [-5.0, -0.57], [-4.24, -0.35], [-3.18, 0.45], [-2.6, 1.0], [-1.95, 1.72], [-1.1, 2.33], [0, 2.55]];
function rotorPlan(r) {
  const x0 = Math.sqrt(r * r - EDGE_Y * EDGE_Y), a = Math.asin(-EDGE_Y / r), out = [];
  for (let i = 0; i <= 150; i++) { const t = Math.PI + a + (Math.PI - 2 * a) * i / 150; out.push([r * Math.cos(t), r * Math.sin(t)]); }
  const half = curve([[-x0, EDGE_Y, 1], [-6.3, EDGE_Y, 1], ...SWELL.slice(0, -1), ...SWELL.slice().reverse().map(p => [-p[0], p[1]]), [6.3, EDGE_Y, 1], [x0, EDGE_Y, 1]], 4);
  out.push(...half.slice(0, (4 + 2 * SWELL.length - 2) * 4 + 1).reverse().filter(p => Math.abs(p[0]) < x0 - 1e-3));
  return out;
}
/** Its opening beside the hub, a crescent with two rounded ends [R]. */
function rotorOpening() {
  const side = [[3.95, 139, 1], [4.6, 131.5], [5.5, 124.5], [6.3, 119.6], [6.62, 115.6], [6.3, 112.4], [5.72, 111.6], [5.0, 114], [4.1, 119], [3.4, 123.8], [2.92, 130.5], [2.68, 141, 1]];
  const right = curve(side.map(([r, c, sharp]) => [...C(r, c), sharp]), 6).slice(0, 11 * 6 + 1), left = right.map(([x, y]) => [-x, y]).reverse();
  return [...right, ...run(2.67, 143, 217, 4), ...left, ...run(3.95, 219, 141, 4)];
}
/** Part of a ring cut off at the rotor's straight side. */
function rotorBand(r0, r1) {
  const arcAt = (r, dir) => { const a = Math.asin(-EDGE_Y / r), out = []; for (let i = 0; i <= 120; i++) { const t = Math.PI + a + (Math.PI - 2 * a) * (dir > 0 ? i : 120 - i) / 120; out.push([r * Math.cos(t), r * Math.sin(t)]); } return out; };
  return [...arcAt(r1, 1), ...arcAt(r0, -1)];
}

/** The automatic bridge: a disc with a notch at 10 o'clock and an opening toward the escapement [R]. */
function autoPlan() {
  const notch = c => R_AUTO - 0.56 * smooth(-72.5, -68, c) * (1 - smooth(-48, -43.5, c));
  const boss = Array.from({ length: 11 }, (_, i) => { const a = (-46 - 92 * i / 10) * DEG; return [0.75 + 1.5 * Math.cos(a), -3.1 + 1.5 * Math.sin(a)]; });
  const lobe = Array.from({ length: 11 }, (_, i) => { const a = (-38 - 142 * i / 10) * DEG; return [TRAIN[0] + 0.98 * Math.cos(a), TRAIN[1] + 0.98 * Math.sin(a)]; });
  return [...run(R_AUTO, 139.5, -42, 1.5), ...run(notch, -42.5, -74, 0.75), ...run(R_AUTO, -75, -136, 1.5),
    Q(540, 988), Q(585, 952), ...lobe.reverse(), Q(700, 893), Q(722, 925), ...boss.reverse(), ...curve([[...boss[boss.length - 1], 1], Q(872, 961), Q(900, 958), Q(930, 978), Q(966, 1022), [...C(R_AUTO, 140.5), 1]], 5).slice(1, 26)];
}

/** The balance bridge: two wings joined by a narrow back over the balance's bearing [R]. */
const SEAT_R = 2.35;
function balancePlan() {
  const seat = []; for (let i = 0; i <= 26; i++) { const a = (-22 + 224 * i / 26) * DEG; seat.push([BALANCE[0] + SEAT_R * Math.cos(a), BALANCE[1] + SEAT_R * Math.sin(a)]); }
  const top = curve([C(11.85, 124.6), Q(1160, 1072), Q(1070, 1062), Q(990, 1066), Q(900, 1084), Q(840, 1102), Q(805, 1100), Q(770, 1078), Q(720, 1062), Q(668, 1068), Q(630, 1092), Q(595, 1108), Q(540, 1102), Q(470, 1094), Q(400, 1102), Q(320, 1128), C(11.85, 231.6)].map((p, i, l) => (i === 0 || i === l.length - 1 ? [...p, 1] : p)), 4).slice(0, 16 * 4 + 1);
  const [a0, a1] = [231.6 - 360, 124.6];
  // the rim, from the left tip down to where the balance starts, and on the right the same
  const left = run(12.0, a0 + 358, 213, 1.5), right = run(12.0, 152, a1 + 2, 1.5);
  const lowL = [Q(520, 1312), Q(600, 1282)], lowR = [Q(825, 1276), Q(900, 1292), Q(965, 1332)];
  return [...top, ...left, ...lowL, ...seat.reverse(), ...lowR, ...right];
}

// ------------------------------------------------------------------------------------------------- the movement

export async function buildMovement({ M, F: WF, renderer, frozen = false, report = {} }) {
  await document.fonts.load('500 40px Jost');
  if (!document.fonts.check('500 40px Jost')) throw new Error('the lettering face (Jost) is not loaded');
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), started = performance.now();
  const group = new THREE.Group(), cal = new THREE.Group();
  cal.name = 'calibre 8900'; cal.rotation.y = Math.PI; group.add(cal);

  // ---- materials. A movement's steel lies flat and mirrors the dark floor, so all of it is partly matt
  const F = makeFinishes(M), own = [], keep = m => { own.push(m); return m; };
  const WHITE = 0xe6e3de, GREY = 0xc6c3be;                           // rhodium, warm
  const [wCol, wNor, wWay] = await kept('aqua-terra-41', 'movement waves', [], () => {
    const w = waves();
    return [{ data: w.col, width: w.size, height: w.size }, { data: w.nor, width: w.size, height: w.size }, { data: w.way, width: w.size, height: w.size }];
  });
  const wave = keep(new THREE.MeshPhysicalMaterial({
    color: WHITE, metalness: 1, roughness: 0.36, anisotropy: 0.72,
    map: keep(mapOf(wCol.data, { size: wCol.width, srgb: true, aniso })), normalMap: keep(mapOf(wNor.data, { size: wNor.width, aniso })),
    anisotropyMap: keep(mapOf(wWay.data, { size: wWay.width, aniso })),
  }));
  calm(wave, 0.4, 'waves');
  const mats = {
    wave,
    brushed: keep(F.brushed({ color: 0xd3d0cb, angle: 38 * DEG, fine: 0.045, roughness: 0.4, glare: 0.2, envMapIntensity: 0.84 })),
    rim: keep(ceiling(F.brushed({ color: 0xb5b2ad, angle: 38 * DEG, fine: 0.045, roughness: 0.44, glare: 0.2, envMapIntensity: 0.84 }), 0.9, 'rotor-rim')),   // [R] satin, a mid grey beside the bright waves
    perlage: keep(F.perlage({ pitch: 0.85, dish: 0.07, color: 0xd6d3ce, roughness: 0.38, anisotropy: 0.6 })),
    polished: keep(new THREE.MeshPhysicalMaterial({ color: 0xe2e0dc, metalness: 1, roughness: 0.17 })),
    steel: keep(new THREE.MeshPhysicalMaterial({ color: 0xdddbd7, metalness: 1, roughness: 0.3 })),
    gun: keep(new THREE.MeshPhysicalMaterial({ color: 0x77767a, metalness: 1, roughness: 0.3 })),
    dull: keep(new THREE.MeshPhysicalMaterial({ color: 0xa9a6a2, metalness: 1, roughness: 0.45 })),   // the slots of the bright screws
    black: keep(WF.black.clone()),
    drum: keep(F.sunburst({ color: 0x5a595b, rays: 700, roughness: 0.42, ownCentre: true })),
    sun: keep(F.sunburst({ color: GREY, rays: 420, roughness: 0.34, tone: 0.3 })),
    grained: keep(calm(new THREE.MeshPhysicalMaterial({ color: 0xc9c6c1, metalness: 1, roughness: 0.5 }), 0.3, 'grained')),
    ruby: keep(F.ruby.clone()),
    gold: keep(new THREE.MeshPhysicalMaterial({ color: 0xb8924a, metalness: 1, roughness: 0.3 })),
    chrome: keep(new THREE.MeshPhysicalMaterial({ color: 0x8b898a, metalness: 1, roughness: 0.16 })),   // black-polished steel
    shadow: keep(F.shadow.clone()),
    soot: keep(new THREE.MeshPhysicalMaterial({ color: 0x1c1a18, metalness: 0.2, roughness: 0.55, envMapIntensity: 0.7 })),   // the balance's black
  };
  mats.black.color.set(0x45433f); mats.black.roughness = 0.2;
  // the stones are nearer purple than the kit's ruby [R]: 175,105,160 in the middle tone on the maker's back picture
  mats.ruby.color.set(0x7d2c66); mats.ruby.emissive.set(0xad75a0); mats.ruby.emissiveIntensity = 0.42;

  const still = {};
  const put = (key, ...g) => { (still[key] ||= []).push(...g); };
  const slab = (key, outline, z0, z1, o = {}) => { const p = plate(outline, { z0, z1, bevel: 0.07, ...o }); put(key, p.top); put(o.edge || 'polished', p.edge); return outline; };
  const fix = (at, r, z, deg, key = 'black', floor = z - 0.15) => { const s = screw(at, r, z - 0.16, z, deg, { slot: 0.13 }); put(key, s.head); put(key === 'black' ? 'gun' : 'dull', s.slot); put('shadow', flat(hole(at, r + 0.12, 28), floor)); };
  const stone = (at, r, z, o) => { const j = jewel(at, r, z, { segs: 28, ...o }); put('ruby', j.stone); put('ruby', flat(hole(at, r * 0.3, 14), z - r * 0.33)); if (j.pivot) put('polished', j.pivot); };

  // ---- the main plate with its bevelled rim
  slab('perlage', ringPts(D.movementR, 160), FLOOR - 0.35, FLOOR, { bevel: 0.12 });

  // ---- barrels: a dark toothed drum and the bright ratchet wheel over it, seen in the two openings at the rim [R]
  const drums = [];
  for (const [at, ph] of [[BARREL_1, 0.01], [BARREL_2, 0.03]]) {
    const drum = plate(shift(gearOutline(5.28, 112, 0.2, { phase: ph }), at), { z0: 0, z1: 0.14, bevel: 0 });
    const g = join([drum.top, drum.edge]), n = g.attributes.position.count, a = new Float32Array(2 * n);
    for (let i = 0; i < n; i++) { a[2 * i] = at[0]; a[2 * i + 1] = at[1]; }
    g.setAttribute('finCentre', new THREE.BufferAttribute(a, 2)); drums.push(g);
    const ratchet = plate(shift(gearOutline(3.83, 50, 0.4, { phase: ph }), at), { z0: 0.2, z1: 0.34, bevel: 0 });
    put('steel', ratchet.top); put('polished', ratchet.edge);
  }
  cal.add(mesh(merge(drums), mats.drum, 'barrel drums'));

  // ---- the two rings round the bridges
  const seats = [[P(164, 638), 0.78, 8], [P(1013, 215), 0.76, -30], [C(12.38, 87), 0.76, 45]];      // [R] black screws on the inner ring
  const pin = P(265, 440);
  const bites = [...seats.map(s => [s[0], 1.15]), [pin, 0.56]];
  const window = c => { const f = (a, b) => smooth(a, a + 3.2, c) * (1 - smooth(b - 3.2, b, c)); return 12.93 - 0.8 * Math.max(f(-39.5, -2.5), f(35.5, 73)); };
  slab('brushed', [...run(R_IN + 0.15, 108, -134.5, 1), ...run(window, -134.5, 108, 0.7)], FLOOR, RING_IN, { bevel: 0.05 });
  for (const [at, r, deg] of seats) { slab('brushed', hole(at, 1.06), LOW0, RING_IN + 0.07, { holes: [hole(at, r + 0.06)], bevel: 0.04, holeBevel: 0.06 }); fix(at, r, RING_IN + 0.06, deg, 'black', RING_IN + 0.02); }
  slab('steel', hole(pin, 0.45), LOW0, RING_IN + 0.03, { bevel: 0.05 }); slab('polished', hole(pin, 0.2, 20), RING_IN, RING_IN + 0.07, { bevel: 0.05 });
  const bigScrew = P(862, 112);
  const outer = (c0, c1, o = {}) => slab('brushed', [...run(13.06, c1, c0, 1), ...run(R_OUT, c0, c1, 1)], FLOOR, RING_OUT, { bevel: 0.05, ...o });
  outer(-104, -75); outer(-49, -37.7); outer(-3.4, 3.6); outer(14.4, 36.8); outer(72.5, 109);
  outer(-133, -105.2);                                              // [E] past the gap in the train bridge
  // the polished ends of those pieces, cut round where a tool ran out [R]
  for (const c of [-35.6, -5.2, 38.6, 71]) slab('grained', hole(C(13.72, c), 0.5, 20), FLOOR, RING_OUT - 0.06, { bevel: 0.06 });
  // the big bright screw at 12
  slab('steel', hole(bigScrew, 1.18), FLOOR, RING_IN + 0.08, { holes: [hole(bigScrew, 0.99)], bevel: 0.05, holeBevel: 0.08 }); fix(bigScrew, 0.93, RING_IN + 0.07, 34, 'polished', RING_IN + 0.02);
  // the setting lever's corner at 10: screw, copper pin and the lever with its hole [R]
  const levScrew = P(140, 515);
  slab('steel', [...run(13.0, -50, -74, 1.5), ...run(14.1, -74, -50, 1.5)], FLOOR, 0.05, { bevel: 0.04 });
  slab('steel', curve([P(212, 372), P(238, 392), P(222, 436), P(206, 442), P(216, 492), P(196, 520), P(168, 530), P(182, 500), P(178, 474), P(146, 462), P(166, 438), P(176, 400)], 4), 0.05, 0.3, { holes: [hole(P(197, 409), 0.24, 18)], bevel: 0.05 });
  slab('steel', hole(levScrew, 0.82), 0.02, 0.26, { bevel: 0.05 }); fix(levScrew, 0.64, 0.4, -32, 'polished');
  slab('gold', hole(P(113, 560), 0.36, 20), 0, 0.36, { bevel: 0.06, edge: 'gold' });
  // the jewel set in a slot by the crown side, half past eight [R]
  const slotAt = C(13.65, -95.6);
  slab('polished', hole(slotAt, 0.44, 24), RING_OUT - 0.1, RING_OUT + 0.03, { bevel: 0.1 }); slab('shadow', hole(slotAt, 0.24, 16), RING_OUT, RING_OUT + 0.045, { bevel: 0 }); put('steel', flat(hole(slotAt, 0.12, 14), RING_OUT + 0.07));

  // ---- barrel bridge, and the train bridge beside the balance: one level, a dark curved gap between them
  const gapL = [[7.62, -106], [8.6, -103], [9.8, -99.8], [10.8, -100.2], [11.78, -102.6]];
  const gapR = [[7.62, 87.6], [8.8, 88.4], [10, 90.6], [11, 94], [11.78, 99]];
  const lean = (l, by) => l.map(([r, c]) => C(r, c + by / r / DEG));
  const J = [[P(606, 353), 1.0], [P(894, 322), 1.0], [P(1117, 508), 1.0], [P(326, 550), 0.57]];     // [R]
  const pins = [P(218, 787), P(301, 785)];
  const sinks = l => l.map(([at, r]) => hole(at, r + 0.07, 40));
  slab('wave', [...lean(gapL, 0.11), ...run(bitten(R_IN, bites), -101.5, 98, 0.75), ...lean(gapR, -0.11).reverse(), ...run(7.65, 86.6, -105, 1.5)], LOW0, LOW, { holes: [...sinks(J), ...pins.map(p => hole(p, 0.3, 20))], bevel: 0.06, holeBevel: 0.08 });
  for (const [at, r] of J) stone(at, r, LOW - 0.04);
  for (const at of pins) { slab('polished', hole(at, 0.24, 20), LOW0, LOW + 0.02, { bevel: 0.07 }); }
  // [R] the train bridge's screw; its lower edge runs under the balance bridge
  const trainScrew = C(10.55, 246);                                 // the flattened picture puts it 0.4 further out, over the edge
  slab('wave', [...lean(gapL, -0.11), ...run(R_IN, -103.2, -136, 1), ...run(7.65, -140, -106.6, 1.5)], LOW0, LOW, { holes: [hole(trainScrew, 1.0)], bevel: 0.06, holeBevel: 0.09 });
  fix(trainScrew, 0.88, LOW - 0.02, 38);
  slab('wave', [...lean(gapR, 0.11), ...run(R_IN, 100, 127, 1), ...run(7.65, 131, 88.4, 1.5)], LOW0, LOW, { bevel: 0.06 });
  // the little round-ended piece with a pin at the notch [R]
  slab('steel', hole(P(368, 673), 0.52, 30), LOW - 0.05, LOW + 0.03, { bevel: 0.04 }); slab('polished', hole(P(368, 673), 0.24, 20), LOW, LOW + 0.07, { bevel: 0.05 });
  // the wheel in the automatic bridge's notch
  { const g = plate(shift(gearOutline(2.47, 46, 0.2), WHEEL_AT), { holes: [hole(WHEEL_AT, 0.95)], z0: LOW + 0.015, z1: LOW + 0.055, bevel: 0 }); put('steel', g.top); put('gun', g.edge); }

  // the gaps between the bridges are black to the bottom
  const trench = (r0, r1, c0, c1, z) => put('shadow', flat([...run(r0, c1, c0, 2), ...run(r1, c0, c1, 2)], z));
  trench(R_IN - 0.15, R_IN + 0.27, -134, 107, LOW - 0.13); trench(R_AUTO - 0.15, R_AUTO + 0.25, -137, 139, LOW - 0.07);

  // ---- the automatic bridge, a step above
  const autoJ = [[P(808, 546), 0.44], [P(686, 594), 0.6], [P(542, 627), 0.68], [P(826, 620), 0.44], [P(900, 883), 0.47], [TRAIN, 0.52]];
  autoJ.push([[6.05, -2.3], 0.5]);                                  // [P] seen on the press picture, under the rotor's end at rest
  const autoS = [[P(873, 473), 0.92, -52, 'black'], [P(971, 694), 0.92, 20, 'black'], [P(452, 794), 0.88, 118, 'black'], [P(758, 453), 0.86, -72, 'polished'], [P(575, 812), 0.86, 62, 'polished'], [[0.75, -3.1], 0.86, -58, 'polished']];
  const auto = autoPlan();
  slab('wave', auto, TOP - 0.13, TOP, { holes: [...sinks(autoJ), ...autoS.map(([at, r]) => hole(at, r + 0.13, 40))], bevel: 0.07, holeBevel: 0.1 });
  for (const [at, r] of autoJ) stone(at, r, TOP - 0.04);
  for (const [at, r, deg, key] of autoS) fix(at, r, TOP - 0.02, deg, key);

  // ---- the escapement's opening: dark floor, train wheels, co-axial escape wheel and its black-polished cock
  put('shadow', flat([...run(7.9, 232, 128, 2), ...run(3, 128, 232, 6)], FLOOR + 0.03));
  const gearAt = (at, o, key) => { const g = wheel(o); put(key, g.top.translate(at[0], at[1], 0), g.edge.translate(at[0], at[1], 0)); };
  gearAt(TRAIN, { r: 1.75, teeth: 60, depth: 0.13, spokes: 4, z0: 0.22, z1: 0.3 }, 'steel');
  gearAt([0.75, -3.1], { r: 2.4, teeth: 80, depth: 0.12, spokes: 5, z0: 0.06, z1: 0.14 }, 'gun');
  slab('gold', hole([-1.55, -4.15], 0.2, 14), 0.1, 0.5, { bevel: 0.04, edge: 'gold' }); slab('steel', shift(gearOutline(0.34, 10, 0.1), [-1.75, -4.45]), 0.1, 0.46, { bevel: 0 });
  // [R] seen between the bridges: a cock swept to both sides of the escape wheel's jewel
  { const p = plate(curve([Q(560, 1040), Q(592, 1012), Q(606, 978), Q(636, 958), Q(664, 976), Q(676, 1006), Q(706, 1014), Q(744, 996), Q(770, 990), Q(774, 1026), Q(752, 1052), Q(700, 1052), Q(640, 1056), Q(596, 1050)], 5), { holes: [hole(ESCAPE, 0.37, 24)], z0: 0.36, z1: 0.5, bevel: 0.2, holeBevel: 0.05, steps: 4 }); put('chrome', domed(p.top, [-1.4, -5.4], 1.8, 0.7), p.edge); }
  stone(ESCAPE, 0.33, 0.49);

  // ---- the balance bridge
  const wing = balancePlan();
  const wingS = [[C(10.85, 219.5), 0.9, 88], [C(10.6, 144.5), 0.95, -42]];
  slab('wave', wing, TOP - 0.36, TOP, { holes: wingS.map(([at, r]) => hole(at, r + 0.13, 40)), bevel: 0.09, holeBevel: 0.12 });
  for (const [at, r, deg] of wingS) fix(at, r, TOP - 0.02, deg);
  // its sunk seat round the bearing, and on it the hairspring stud's carrier: a brushed ring with an arm toward 6 [R]
  const arc = (r, a0, a1, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [BALANCE[0] + r * Math.cos(a), BALANCE[1] + r * Math.sin(a)]; });
  slab('steel', [...arc(SEAT_R + 0.12, -20, 200), ...arc(1.7, 200, 340, 16)], TOP - 0.36, TOP - 0.13, { holes: [arc(1.2, 0, 350, 35)], bevel: 0.05 });
  const armEnd = [BALANCE[0] + 0.98, BALANCE[1] - 3.35];
  const armDir = Math.atan2(armEnd[1] - BALANCE[1], armEnd[0] - BALANCE[0]) / DEG;
  const local = (s, t) => { const p = rot([s, t], armDir * DEG); return [BALANCE[0] + p[0], BALANCE[1] + p[1]]; };
  slab('brushed', [...arc(1.88, armDir + 26, armDir + 334, 60), ...curve([[1.95, -0.62], [2.5, -0.5], [3.1, -0.58], [3.62, -0.66], [3.72, 0], [3.62, 0.66], [3.1, 0.58], [2.5, 0.5], [1.95, 0.62]].map(([s, t]) => local(s, t)), 3).slice(0, 25)], TOP - 0.13, TOP + 0.04, { holes: [arc(1.27, 0, 352, 44).slice(), hole(local(3.12, 0), 0.24, 18)], bevel: 0.05 });
  slab('polished', hole(local(3.12, 0), 0.2, 16), TOP - 0.13, TOP + 0.05, { bevel: 0.05 });
  // the shock absorber: dark well, bright lyre spring in two halves with its tongues, gilt ring, jewel [R]
  put('shadow', flat(arc(1.3, 0, 350, 35), TOP - 0.12));
  const band = (r0, r1, a0, a1, z0, z1, key) => slab(key, [...arc(r1, a0, a1, 24), ...arc(r0, a1, a0, 24)], z0, z1, { bevel: 0.03, edge: key });
  band(1.0, 1.17, 18, 162, TOP - 0.12, TOP - 0.02, 'polished'); band(1.0, 1.17, 198, 342, TOP - 0.12, TOP - 0.02, 'polished');
  for (const a of [18, 162, 198, 342]) slab('polished', hole([BALANCE[0] + 1.04 * Math.cos(a * DEG), BALANCE[1] + 1.04 * Math.sin(a * DEG)], 0.15, 12), TOP - 0.12, TOP, { bevel: 0.04 });
  for (const s of [1, -1]) { const y = v => BALANCE[1] + s * v; slab('polished', ribbon([[BALANCE[0], y(1.06)], [BALANCE[0], y(0.52)]], 0.2), TOP - 0.07, TOP + 0.01, { bevel: 0.03 }); slab('polished', ribbon([[BALANCE[0] - 0.24, y(0.5)], [BALANCE[0], y(0.44)], [BALANCE[0] + 0.24, y(0.5)]], 0.17), TOP - 0.07, TOP + 0.01, { bevel: 0.03 }); }
  { const g = plate(arc(0.86, 0, 350, 35), { holes: [arc(0.74, 0, 350, 35)], z0: TOP - 0.13, z1: TOP - 0.05, bevel: 0.02 }); put('gold', g.top, g.edge); }
  stone(BALANCE, 0.76, TOP - 0.06, { pivot: false }); put('ruby', flat(arc(0.4, 0, 340, 17), TOP - 0.085));
  // the strip beyond the bridge (its serial number is left off) and the little block with a black screw beside the balance
  slab('brushed', [...run(12.12, 146.5, 114, 1), ...run(R_OUT, 114, 150.5, 1)], FLOOR, TOP - 0.1, { bevel: 0.06 });
  slab('brushed', [...run(12.12, 236, 218.5, 1), ...run(12.93, 218.5, 226, 1)], FLOOR, TOP - 0.12, { bevel: 0.05 });
  const block = C(13.3, 157);
  slab('brushed', roundPoly([C(12.3, 153), C(14.25, 152.6), C(14.25, 160.6), C(12.65, 160.2)], 0.12, 3), FLOOR, RING_OUT + 0.06, { bevel: 0.06 }); fix(block, 0.56, RING_OUT + 0.14, 24);
  // two casing screws at the rim [P]: threaded holes in the maker's picture of the bare calibre, filled in a cased watch
  for (const [c, deg] of [[111.5, 60], [215.5, 80]]) { slab('steel', hole(C(13.35, c), 0.88), FLOOR, RING_OUT + 0.03, { bevel: 0.07 }); fix(C(13.35, c), 0.66, RING_OUT + 0.12, deg); }

  // ---- the balance and what drives it: these turn
  const turning = (at, name, parent = cal) => { const g = new THREE.Group(); g.position.set(at[0], at[1], 0); g.name = name; parent.add(g); return g; };
  const balance = turning(BALANCE, 'balance');
  // four curved arms, so that the two with words lie as in the maker's picture when it stands still [R]
  const armAt = [-49, 41, 131, 221], armPts = a => Array.from({ length: 9 }, (_, i) => { const t = i / 8, r = mix(0.4, BALANCE_R - 0.62, t), q = (a + 18 * t * t) * DEG; return [r * Math.cos(q), r * Math.sin(q)]; });
  {
    const parts = [], add = (o, z0, z1, opt = {}) => { const p = plate(o, { z0, z1, bevel: 0.05, ...opt }); parts.push(p.top, p.edge); };
    add(ringPts(BALANCE_R, 128), 0.08, 0.32, { holes: [ringPts(BALANCE_R - 0.5, 112)] });
    for (const a of armAt) add(ribbon(armPts(a), [1.1, 0.95, 0.86, 0.82, 0.82, 0.84, 0.88, 0.96, 1.05], 4), 0.1, 0.24);
    add(ringPts(0.75, 32), 0.06, 0.27);
    balance.add(mesh(join(parts), mats.soot, 'balance wheel'));
    // the timing weights inside the rim, square-headed and bright [R]
    const nuts = [];
    for (const a of armAt) for (const [r, s] of [[BALANCE_R - 0.62, 0.2]]) { const q = (a + 63) * DEG, c = [r * Math.cos(q), r * Math.sin(q)]; const p = plate([[-0.24, -s], [0.24, -s], [0.24, s], [-0.24, s]].map(v => { const e = rot(v, q); return [e[0] + c[0], e[1] + c[1]]; }), { z0: 0.1, z1: 0.34, bevel: 0.04 }); nuts.push(p.top, p.edge); }
    balance.add(mesh(join(nuts), mats.gun, 'balance weights'));
  }
  const spring = hairspring({ r0: 0.5, r1: 2.95, turns: 13, width: 0.035, height: 0.07, z: 0.34, color: 0x33302d });
  spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = armDir * DEG; cal.add(spring); own.push(spring.material);
  const escape = turning(ESCAPE, 'co-axial escape wheel'), fork = turning([mix(ESCAPE[0], BALANCE[0], 0.45), mix(ESCAPE[1], BALANCE[1], 0.45)], 'lever');
  const TEETH = 8;                                                  // [E] teeth on the co-axial wheel's rim
  { const g = wheel({ r: 1.5, teeth: TEETH, depth: 0.36, club: true, spokes: 4, rim: 0.12, hub: 0.35, spokeW: 0.16, z0: 0.22, z1: 0.3 }); escape.add(mesh(join([g.top, g.edge]), mats.gold, 'escape wheel')); }
  {
    const to = Math.atan2(BALANCE[1] - ESCAPE[1], BALANCE[0] - ESCAPE[0]);
    const a = plate(ribbon([[-0.7, 0.55], [-0.35, 0.1], [0.3, 0], [1.3, 0]], [0.2, 0.3, 0.24, 0.16], 4), { z0: 0.03, z1: 0.1, bevel: 0.02 }), b = plate(ribbon([[-0.7, -0.55], [-0.35, -0.1], [0, 0]], [0.2, 0.3, 0.24], 4), { z0: 0.03, z1: 0.095, bevel: 0.02 });
    const m = mesh(join([a.top, a.edge, b.top, b.edge]), mats.gun, 'lever'); m.rotation.z = to; fork.add(m);
  }

  // ---- the rotor: a heavy brushed rim, a thinner web with the waves, the raised plain band with the name, the hub
  const rotor = new THREE.Group(); rotor.name = 'rotor'; cal.add(rotor);
  {
    const web = plate(rotorPlan(13.05), { holes: [rotorOpening(), ringPts(0.75, 32)], z0: ROTOR - 0.3, z1: WEB, bevel: 0.07, holeBevel: 0.12 });
    const rim = plate(rotorBand(12.88, R_ROTOR), { z0: ROTOR_UNDER, z1: ROTOR, bevel: 0.06 });
    const name = plate(rotorBand(8.45, 10.17), { z0: WEB - 0.02, z1: WEB + 0.045, bevel: 0.035 });
    const hub = plate(ringPts(2.0, 96), { holes: [ringPts(0.64, 40)], z0: ROTOR - 0.3, z1: ROTOR + 0.03, bevel: 0.09, holeBevel: 0.06 });
    const well = jewel([0, 0], 0.6, ROTOR - 0.16, { pivot: false, segs: 28 });
    rotor.add(mesh(web.top, mats.wave, 'rotor waves'), mesh(rim.top, mats.rim, 'rotor rim'), mesh(name.top, mats.grained, 'rotor band'), mesh(hub.top, mats.sun, 'rotor hub'));
    rotor.add(mesh(join([web.edge, rim.edge, name.edge, hub.edge]), mats.polished, 'rotor edges'));
    const dim = keep(mats.ruby.clone()); dim.emissiveIntensity = 0.06; dim.color.set(0x2c0626);                                    // deep in its hole
    rotor.add(mesh(join([well.stone, flat(ringPts(0.3, 20), ROTOR - 0.35)]), dim, 'rotor jewel'));
    const ink = keep(new THREE.MeshStandardMaterial({ map: keep(engraved(paintRotorWords, 10.3, 2048, aniso)), transparent: true, roughness: 0.45, metalness: 0, depthWrite: false }));
    const words = mesh(flat(rotorBand(8.5, 10.12), WEB + 0.056), ink, 'rotor lettering'); words.renderOrder = 4; rotor.add(words);
  }

  // ---- red words on the rings and the barrel bridge
  {
    const paint = (x, pen) => { for (const [s, r, c, cap, fit] of WORDS) word(x, s, r, c, cap, fit, { pen: pen + 0.012 }); };
    const ink = keep(new THREE.MeshStandardMaterial({ map: keep(engraved(paint, HALF, 2048, aniso)), transparent: true, roughness: 0.45, metalness: 0, depthWrite: false }));
    const g = WORDS.map(([, r, c, cap, fit, on]) => { const h = fit / r / DEG / 2 + 0.6, e = cap / 2 + 0.07; return flat([...run(r - e, c + h, c - h, 1), ...run(r + e, c - h, c + h, 1)], (on === 'out' ? RING_OUT : LOW) + 0.014); });
    const m = mesh(join(g), ink, 'lettering'); m.renderOrder = 1; cal.add(m);
  }
  // pale words on two arms of the balance [R]: OMEGA reads outward, Si14 inward
  {
    const { c, x } = mmCanvas(1024, BALANCE_R);
    x.fillStyle = x.strokeStyle = '#d9d8d4';
    const say = (str, a, t, cap, inward) => {
      const l = armPts(a), i = Math.round(t * 8), p = l[i], q = l[i + 1], o = l[i - 1], d = Math.atan2(q[1] - o[1], q[0] - o[0]) + (inward ? Math.PI : 0);
      x.save(); x.translate(p[0], p[1]); x.rotate(d); x.scale(0.01, -0.01); x.font = `500 ${cap / 0.7 * 100}px Jost`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 2.4; x.fillText(str, 0, cap * 50); x.strokeText(str, 0, cap * 50); x.restore();
    };
    say('OMEGA', armAt[0], 0.75, 0.4, false); say('Si 14', armAt[3], 0.75, 0.4, true);
    const ink = keep(new THREE.MeshStandardMaterial({ map: keep(mapOf(c, { srgb: true, aniso, half: BALANCE_R })), transparent: true, roughness: 0.5, depthWrite: false }));
    const m = mesh(join([armAt[0], armAt[3]].map(a => flat(ribbon(armPts(a).slice(3, 9), 0.68, 3), 0.252))), ink, 'balance lettering'); m.renderOrder = 1; balance.add(m);
  }

  // ---- shade: the lamps throw no shadows inside the movement, and without them the bridges read as one sheet
  const shade = (shapes, blur, dark, clear = []) => {
    const { c, x, k } = mmCanvas(1024, HALF + 0.5);
    const trace = s => { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
    x.filter = `blur(${(blur * k).toFixed(1)}px)`; x.fillStyle = `rgba(8,7,7,${dark})`; shapes.forEach(trace);
    if (clear.length) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,0.8)'; clear.forEach(trace); }
    return keep(new THREE.MeshBasicMaterial({ map: keep(mapOf(c, { srgb: true, aniso, half: HALF + 0.5 })), transparent: true, depthWrite: false, toneMapped: false }));
  };
  const lay = (parent, outline, z, m, order) => { const o = mesh(flat(outline, z), m, 'shade'); o.renderOrder = order; parent.add(o); };
  lay(cal, ringPts(14.2, 96), FLOOR + 0.05, shade([ringPts(12.6, 90), run(14.2, 100, 240, 3)], 0.4, 0.8, [hole([BALANCE[0], BALANCE[1] - 1.6], 3.1)]), 0);
  lay(cal, ringPts(11.6, 96), LOW + 0.008, shade([auto, wing], 0.22, 0.6), 1);
  lay(rotor, ringPts(14.35, 120), TOP + 0.075, shade([rotorPlan(R_ROTOR - 0.1)], 0.4, 0.42), 3);

  const fixed = new THREE.Group(); fixed.name = 'plates and bridges'; cal.add(fixed);
  for (const [key, list] of Object.entries(still)) { if (!mats[key]) throw new Error(`movement: no material called ${key}`); fixed.add(mesh(join(list, key), mats[key], `movement-${key}`)); }

  // ---- checks that fail aloud
  const need = (ok, what) => { if (!ok) throw new Error(`movement: ${what}`); };
  need(Math.hypot(...BALANCE) + BALANCE_R < D.movementR, 'the balance does not fit inside the movement');
  const box = new THREE.Box3().setFromObject(fixed, true);
  need(-box.min.z < ROTOR_UNDER - 0.05 || box.max.z < ROTOR_UNDER - 0.05, 'a bridge stands in the rotor\'s way');
  need(C(13.8, -85)[0] < 0, 'SWISS is not on the crown side');

  // ---- motion
  const FORK = 7 * DEG, SWING = 2.4;
  let turn = 0, speed = 0;                                          // the rotor's angle from its rest, radians
  const hold = holdRotor(rotor, { clear: 175, kick: v => { speed += v; } });
  const tick = (date, dt) => {
    if (frozen) { rotor.rotation.z = hold.at(ROTOR_REST, dt); return; }
    const b = beat(date, 3.5);                                      // 25,200 an hour
    balance.rotation.z = SWING * b.swing; spring.userData.wind(SWING * b.swing);
    escape.rotation.z = -((b.beats % (TEETH * 2)) - 1 + b.step) * TAU / (TEETH * 2);
    fork.rotation.z = FORK * (b.beats % 2 ? 1 : -1) * (2 * b.step - 1);
    for (let left = Math.min(dt || 0, 0.1); left > 1e-5; left -= 1 / 240) { const h = Math.min(left, 1 / 240); speed += (-7 * Math.sin(turn) - 0.9 * speed) * h; turn += speed * h; }
    const rock = 0.045 * Math.sin(TAU * (date.getTime() % 7000) / 7000), a = hold.at(ROTOR_REST + turn + rock, dt);
    if (hold.held) { turn = a - ROTOR_REST - rock; speed = 0; }          // let go, it swings back from where it was left
    rotor.rotation.z = a;
  };
  rotor.rotation.z = ROTOR_REST;

  let triangles = 0, draws = 0;
  cal.traverse(o => { if (o.isMesh) { draws++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.movement = { triangles: Math.round(triangles), draws, buildMs: Math.round(performance.now() - started) };
  const dispose = () => { cal.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); own.forEach(o => o.dispose()); };
  return { group, tick, dispose };
}
