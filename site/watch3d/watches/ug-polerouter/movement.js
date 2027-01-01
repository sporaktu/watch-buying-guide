// Calibre UG-110 as it shows through the sapphire back: three striped bridges round the opening the micro-rotor turns in, the
// balance under its cock, two barrels, the grey bridge with the jewel count, and the rose gold rotor over them.
//
// Positions are read off the press picture of the movement (NOTES.md: caliber_ug110.jpg), in mm from the movement's middle, x to
// the right and y to 12 as the back is seen. Heights are z here, up toward the glass: z = -(the watch's own z). All heights are
// estimates [E], held by one hard fact: the rotor turns the whole way round, so nothing inside its sweep may stand above SWEEP_Z.
// What the rotor hides on the picture (the lower half of the second barrel and of the grey bridge) is an estimate too.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, insetPoly, merge, polyArea } from '../../kit/geo.js';
import { letters, onCircle, polar } from '../../kit/type.js';
import { makeFinishes, CALIBRE, plate, gearOutline, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, centred } from '../../kit/finishes.js';
import { D } from './dims.js';

// ------------------------------------------------------------------------------------------- tones: change these first
// Read off the picture [P]: the rotor's plain rim 206 163 133, barrel sunray 207 161 127 and its rim 229 196 173, bridges 190 to 216,
// grey bridge 185, brushed plate 222, circular grain 172.
const TONE = {
  rose: '#f4c9a8',       // the rotor
  gilt: 0xf4cba9,        // barrel wheels, balance
  bridge: '#dadada',     // striped bridges and cock
  plate: 0xc4c4c4,       // circular-grained plate
  matt: '#c3c3c3',       // grey bridge and ledges
  satin: 0xe6e6e5,       // brushed plate under the hub
  cock: 0xb0b0b1,        // the cock's middle and the stud's arm
  polish: 0xf6f7f7,      // screws, bevels, pins
  ink: '#f3bf9a', inkEdge: '#5e473a',        // gilt lettering, and the shaded wall on its upper left
  roseInk: '#b98a69', roseEdge: '#ffe9d8',   // the name on the rotor's rim, and the lit wall on its lower right
  fluteDeep: 0.12,       // how dark the bottom of a flute is
};
// How bright the room stands on each metal: raise one of these when a finish reads too dark.
const LIT = { bridge: 1.14, plate: 1.15, matt: 1.1, satin: 1.35, cock: 1.1, polish: 1.5, bevel: 0.95, gilt: 1.15, rose: 1.12 };
const LAMP = 0.12;       // how much of the lamps' own glare the grained metals keep
// How strongly the two patterns model: dish is how hollow a stripe or a spot is, tone how much its scratches vary. Lower dish if they read hard.
const STRIPES = { width: 2.55, angle: 42 * DEG, centre: [0, 15.3], dish: 0.17, arc: 1.5, tone: 0.16, roughness: 0.27, glare: LAMP };   // [P] width, angle, and an edge that runs through (0, 15.3)
const SPOTS = { pitch: 0.98, spot: 0.86, dish: 0.24, tone: 0.2, roughness: 0.32, glare: 0.3 };                                        // [P] pitch

// ------------------------------------------------------------------------------------------- heights [E]
// NOT IN DIMS: every height here. The rotor's own two are held by dims.js (moveZ0) and by the glass; the rest follow from the sweep.
const PLATE_Z = -0.5, BRIDGE_Z = 0.95, SWEEP_Z = 0.3;
const ROTOR_Z0 = 0.4, ROTOR_Z = 1.11;      // the rotor's underside and its flat; its emblem stands up to -D.moveZ0
const RING_Z = 0.1, SATIN_Z = 0.2;         // the grey bridge and the brushed plate on it
const BAR1_Z = -0.1, BAR2_Z = -0.29;        // the barrels' upper faces: they overlap, so one lies lower
const COCK_Z = [0.5, 0.92, 1.0];           // the cock's underside, its feet and its middle

// ------------------------------------------------------------------------------------------- places [P]
// NOT IN DIMS: every place and size here and in the outlines below, read off the press picture to about 0.1 mm. Only the rotor's axis is in dims.js.
const AX = [D.rotorX, D.rotorY];
const EDGE = D.moveR - 0.05;
const BALANCE = [-7.2, -7.2], BALANCE_R = 4.75;     // its rim's middle reads (-7.25, -7.65) on the picture: it lies deeper than its jewel
const BAR1 = [2.9, 8.0], BAR1_SUN = [2.2, 10.3];   // the first barrel's rays meet above its middle on the picture
const BAR2 = [9.3, -0.1];                          // from its teeth at (10.4, 5.8), (13.9, 3.5) and (11.0, -5.6)
const GREY = [3.4, 3.0], GREY_R = 7.4, SATIN_R = 5.15;
const SINK = 0.83, HEAD = 0.77, CONE = 0.2;        // a large screw: its hole, its head, and the polished cone round the hole
// where, slot's angle in degrees
const SCREWS_T = [[[-8.2, 12.3], -55]], SCREWS_L = [[[-10.85, 9.85], -17]], SCREWS_B = [[[0.4, -13.3], -68]], SCREWS_R = [[[8.4, -10.6], -35]];
const COCK_SCREWS = [[[-13.25, -4.5], -80], [[-3.6, -12.6], -3]];
const TAB_L = [-14.3, 4.8], TAB_B = [3.6, -13.7];  // the casing tabs themselves lie outside the glass and are left out

// ------------------------------------------------------------------------------------------- small tools
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const hole = (at, r, n = 28) => ringPts(r, n, at[0], at[1]);
const shift = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);
/** Points round `at` from angle a0 to a1 (degrees, anticlockwise from +x), whichever way that runs. */
function arcD(at, r, a0, a1, step = 3) {
  const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = [];
  for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; out.push([at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)]); }
  return out;
}
const angleOf = (x, y, at = [0, 0]) => Math.atan2(y - at[1], x - at[0]) / DEG;
/** A smooth run through points (Catmull-Rom), n steps between two. */
function smooth(pts, n = 5) {
  const out = [], at = i => pts[Math.min(pts.length - 1, Math.max(0, i))];
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
/** One grey for every vertex of a part whose metal takes its shade from its colours. */
const tint = (g, c) => g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(c), 3));
const box = (w, h = w) => [[-w, -h], [w, -h], [w, h], [-w, h]];
const tinted = (g, c) => { tint(g, c); return g; };
/** A flat sheet over an outline at height z, facing the glass, uv in mm. */
const sheet = (pts, z, holes = []) => plate(pts, { holes, z0: z - 0.01, z1: z, bevel: 0, holeBevel: 0 }).top;
function distTo(poly, x, y) {
  let best = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
  }
  return inside ? -best : best;
}
/** Quads and triangles with one normal a corner, uv in mm. */
function builder() {
  const P = [], N = [], U = [], E = [];
  const put = (p, n, e) => { P.push(...p); N.push(...n); U.push(p[0], p[1]); if (e) E.push(...e); };
  return {
    quad(a, b, c, d, na, nb = na, nc = nb, nd = na, ea, eb, ec, ed) { put(a, na, ea); put(b, nb, eb); put(c, nc, ec); put(a, na, ea); put(c, nc, ec); put(d, nd, ed); },
    geometry(extra) {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      if (extra) g.setAttribute(extra, new THREE.Float32BufferAttribute(E, 2));
      return g;
    },
  };
}
/** A raised half-round line along a path: `w` half its width, standing `h` over z. */
function ridge(path, w, z, h, closed = false, k = 4) {
  const b = builder(), n = path.length, side = path.map((p, i) => {
    const a = closed ? path[(i + n - 1) % n] : path[Math.max(0, i - 1)], c = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
    let u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v); u = lu ? [u[0] / lu, u[1] / lu] : [v[0] / lv, v[1] / lv]; v = lv ? [v[0] / lv, v[1] / lv] : u;
    const m = [-(u[1] + v[1]), u[0] + v[0]], l = 1 + u[0] * v[0] + u[1] * v[1];
    return [m[0] / l, m[1] / l];
  });
  const at = (i, j) => { const a = Math.PI * j / k, s = side[i], c = Math.cos(a); return [path[i][0] + s[0] * w * c, path[i][1] + s[1] * w * c, z + h * Math.sin(a)]; };
  const no = (i, j) => { const a = Math.PI * j / k, s = side[i], l = Math.hypot(...s), c = Math.cos(a) * h, v = Math.sin(a) * w, q = Math.hypot(c, v) || 1; return [s[0] / l * c / q, s[1] / l * c / q, v / q]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) { const i2 = (i + 1) % n; for (let j = 0; j < k; j++) b.quad(at(i, j), at(i, j + 1), at(i2, j + 1), at(i2, j), no(i, j), no(i, j + 1), no(i2, j + 1), no(i2, j)); }
  return b.geometry();
}
/** A profile of [r, z] points swept about the origin from a0 to a1 (degrees); lean is each point's normal, degrees up from outward. */
function swept(profile, a0, a1, segs) {
  const b = builder();
  const at = (i, j) => { const a = (a0 + (a1 - a0) * j / segs) * DEG, [r, z] = profile[i]; return [r * Math.cos(a), r * Math.sin(a), z]; };
  const no = (i, j) => { const a = (a0 + (a1 - a0) * j / segs) * DEG, t = profile[i][2] * DEG; return [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)]; };
  for (let i = 0; i + 1 < profile.length; i++) {
    if (Math.hypot(profile[i][0] - profile[i + 1][0], profile[i][1] - profile[i + 1][1]) < 1e-6) continue;   // a corner
    for (let j = 0; j < segs; j++) b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), no(i, j), no(i + 1, j), no(i + 1, j + 1), no(i, j + 1));
  }
  return b.geometry();
}

// ------------------------------------------------------------------------------------------- the bridges' outlines [P]
const HOLE = D.rotorHole;
const top = () => [
  ...arcD([0, 0], 15.9, 129.5, 63.7),
  ...arcD(AX, HOLE, 71.2, 163.9),
  ...smooth([[-7.75, 6.66], [-7.95, 7.2], [-8.35, 8.5], [-8.75, 9.7], [-9.4, 11.1], [-10.0, 12.1]], 3),
];
const left = () => [
  ...arcD([0, 0], 15.9, 131, 157.6),
  ...arcD(TAB_L, 1.2, 108, -118, 9),
  ...arcD([0, 0], 15.75, 166.4, 188.2),
  ...smooth([[-14, -2.14], [-12.4, -2.25], [-10.0, -2.75]], 3), ...smooth([[-9.5, -2.38], [-8.4, -2.05], [-7.3, -1.95], [-6.4, -1.92]], 3),
  ...arcD(AX, HOLE, 208.4, 180.5), [-8.25, 3.4], [-8.25, 4.95],
  ...arcD([-7.6, 7.6], 2.65, 256, 127, 6), ...smooth([[-9.36, 9.92], [-9.78, 10.9], [-10.4, 11.9]], 3),
];
const bottom = () => [
  ...arcD(AX, HOLE, -117, -81),
  ...smooth([[5.35, -8.3], [5.75, -9.2], [6.1, -10.4], [6.3, -12], [6.25, -13.8]], 3),
  ...arcD([0, 0], 15.3, -66.2, -71.2),
  ...arcD(TAB_B, 1.25, -33, 212, 9),
  ...arcD([0, 0], 15.3, -80.5, -93.7),
  ...smooth([[-1.05, -13], [-1.15, -11.6], [-1.4, -10.7], [-1.72, -10.27]], 3),
  ...arcD([-1.9, -9.4], 0.85, 275, 128, 10), [-1.95, -8.0],
];
const right = () => [
  ...arcD(AX, HOLE, -0.6, -77.4),
  ...smooth([[5.95, -8.3], [6.5, -9.6], [6.85, -11.2], [6.9, -12.8], [6.75, -13.6]], 3),
  ...arcD([0, 0], 15.5, -63, 12.2),
];
// The cock, in three lengths that share their cut lines: a foot, the middle that carries the balance's jewel, a foot.
const COCK_UP = smooth([[-12.4, -3.1], [-12.1, -3.6], [-11.5, -4.2], [-10.7, -4.72]], 3), COCK_DOWN = smooth([[-11.3, -6.36], [-12.3, -6.12], [-13.4, -6.0], [-14.6, -6.02]], 3);
const COCK_MID_UP = smooth([[-10.7, -4.72], [-9.6, -4.98], [-8.4, -5.35], [-7.2, -5.6], [-6.4, -5.85], [-5.85, -6.4], [-5.5, -7.2], [-5.1, -8.2], [-4.55, -9.2], [-4.0, -10.0]], 3);
const COCK_MID_DOWN = smooth([[-5.75, -10.85], [-6.35, -9.95], [-7.1, -9.15], [-7.9, -8.72], [-8.5, -8.35], [-8.95, -7.75], [-9.5, -7.15], [-10.3, -6.68], [-11.3, -6.36]], 3);
const COCK_END = smooth([[-4.0, -10.0], [-3.3, -10.95], [-2.75, -11.45], [-2.2, -11.62]], 3), COCK_END_IN = smooth([[-5.0, -13.9], [-5.1, -12.9], [-5.3, -11.7], [-5.75, -10.85]], 3);
const cockMiddle = () => [...COCK_MID_UP, ...COCK_MID_DOWN];
const cockFeet = () => [[[-15.0, -3.27], ...COCK_UP, ...COCK_DOWN], [...COCK_END, [-2.05, -14.5], ...COCK_END_IN]];
const cockWhole = () => [[-15.0, -3.27], ...COCK_UP, ...COCK_MID_UP.slice(1), ...COCK_END.slice(1), [-2.05, -14.5], ...COCK_END_IN, ...COCK_MID_DOWN.slice(1), ...COCK_DOWN.slice(1)];

// ------------------------------------------------------------------------------------------- lettering
/**
 * A canvas `half` mm either way round `at` in the metal's own tone, with the lettering painted on it. It holds the whole colour, so
 * the metal under it is left white. Not the kit's `engrave`: its cut walls are a pixel wide and broke small letters up from afar.
 * `paint` runs twice: shifted by `edge` mm in the edge's tone for the lit or shaded wall, then in the ink.
 */
function lettered(at, half, size, aniso, ground, inks, edge, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * half);   // drawn by the processor: the card's canvas has come back blank here
  x.setTransform(k, 0, 0, -k, size / 2 - at[0] * k, size / 2 + at[1] * k);
  x.fillStyle = ground; x.fillRect(at[0] - half, at[1] - half, 2 * half, 2 * half);
  for (const [tone, d] of [[inks[1], edge], [inks[0], 0]]) { x.save(); x.translate(d, -d); x.fillStyle = x.strokeStyle = tone; paint(x); x.restore(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5 - at[0] / (2 * half), 0.5 - at[1] / (2 * half));
  return t;
}
/** Capitals narrowed by `narrow`, `wide` mm long, centred at a point. The movement's letters are a condensed bold; Jost is squeezed to it. */
function line(x, str, at, cap, wide, narrow, weight = 600, turn = 0) {
  x.save(); x.translate(at[0], at[1]); x.rotate(turn * DEG); x.scale(narrow, 1);
  letters(x, str, cap, { weight, fit: wide / narrow });
  x.restore();
}
function round(x, str, r, deg, cap, { wide, narrow = 1, weight = 600, inward = false }) {
  const FS = 100; x.font = `${weight} ${cap / 0.7 * FS}px Jost`;
  const w = [...str].map(ch => x.measureText(ch).width / FS * narrow), gap = (wide - w.reduce((a, b) => a + b, 0)) / (w.length - 1);
  let c = -wide / 2;
  [...str].forEach((ch, i) => {
    onCircle(x, r, deg + (inward ? -1 : 1) * (c + w[i] / 2) / r / DEG, () => {
      x.scale(narrow / FS, -1 / FS); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(ch, 0, cap / 2 * FS);
    }, inward);
    c += w[i] + gap;
  });
}
/** The emblem's two lines: a round U inside a U whose foot comes to a point. half: the outer one's half width; up: its arms' end. */
function emblemPaths(half, up, down) {
  const u = (w, low, point) => {
    const mid = low + w, out = [[-w, up]];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24), px = w * Math.cos(a); out.push([px, mid + w * Math.sin(a) - point * Math.max(0, 1 - Math.abs(px) / (0.2 * w))]); }
    return [...out, [w, up]];
  };
  return [u(half, down + half * 0.08, half * 0.08), u(half * 0.6, down + half * 0.54, 0)];
}
function paintLeft(x) {
  x.lineJoin = 'miter';
  x.save(); x.translate(-11.35, 4.78);
  x.lineWidth = 0.075; x.strokeRect(-0.84, -0.82, 1.68, 1.64);
  x.lineWidth = 0.13;
  for (const p of emblemPaths(0.52, 0.6, -0.6)) { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.stroke(); }
  x.restore();
  line(x, 'UNIVERSAL', [-11.35, 2.92], 0.74, 4.85, 0.72);
  line(x, 'GENEVE', [-11.4, 2.03], 0.42, 1.75, 0.72);
  line(x, 'SWISS', [-11.5, -1.12], 0.62, 2.4, 0.74, 600, -7);
}
function paintBottom(x) {
  line(x, 'CAL.', [0.42, -9.5], 0.5, 1.12, 0.72, 600, -6);
  line(x, 'UG-110', [2.95, -9.72], 0.84, 3.15, 0.74, 600, -3);
  line(x, 'P41', [2.35, -10.98], 0.62, 1.42, 0.8, 600, -4);
}
function paintGrey(x) {
  x.save(); x.translate(...GREY);
  round(x, '28 TWENTY-EIGHT JEWELS', 6.27, 56.5, 0.72, { wide: 10.6, narrow: 0.66 });
  x.restore();
}

// ------------------------------------------------------------------------------------------- the rotor, in its own frame, heavy side to -y
// It stands nearer the camera than the plate, so what is read off the picture is multiplied by 0.934 about its axis (briefed).
// NOT IN DIMS: all of these; only the outer radius, D.rotorR, is there.
const HUB = 3.1, BORE = 2.47, FLUTE_R = 8.45, FLAT_R = 10.09;
const FLUTES = 188;                        // [P] counted by Fourier peak on both sides of the emblem: 186 and 190
const BAND = [8.68, 9.88];                 // the brushed band with the name
const SQUARE = [0, -5.38], SQUARE_H = 1.8;
// the upper edge from the rim's end to the hub, right-hand side
const EDGE_RUN = smooth([[FLAT_R, 0], [8.5, -0.02], [7.1, -0.07], [6.2, -0.22], [5.2, -0.56], [4.4, -0.92], [3.85, -1.19], [3.5, -1.33], [3.2, -1.31], [2.93, -1.02]], 4);
const mirror = pts => pts.map(p => [-p[0], p[1]]).reverse();
function rotorOutline() {
  const a = angleOf(...EDGE_RUN[EDGE_RUN.length - 1]);
  return [...EDGE_RUN, ...arcD([0, 0], HUB, a, 180 - a, 4).slice(1, -1), ...mirror(EDGE_RUN), ...arcD([0, 0], FLAT_R, 180, 360, 2).slice(1, -1)];
}
/** The upper edge moved in by the plain border: [degrees below level, radius], from the rim inward. */
const BORDER = 0.27;
const FAN = EDGE_RUN.map((p, i) => {
  const a = EDGE_RUN[Math.max(0, i - 1)], b = EDGE_RUN[Math.min(EDGE_RUN.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const q = [p[0] - (b[1] - a[1]) / l * -BORDER, p[1] + (b[0] - a[0]) / l * BORDER];
  return [-angleOf(...q), Math.hypot(...q)];
}).filter(([d, r], i, all) => r > HUB + 0.12 && all.slice(0, i).every(o => o[0] < d));
/** Where the flute that lies `d` degrees below level begins. */
function fluteStart(d) {
  if (d >= FAN[FAN.length - 1][0]) return HUB + 0.1;
  for (let i = 1; i < FAN.length; i++) if (d <= FAN[i][0]) { const t = (d - FAN[i - 1][0]) / (FAN[i][0] - FAN[i - 1][0]); return FAN[i - 1][1] + (FAN[i][1] - FAN[i - 1][1]) * Math.max(0, t); }
  return HUB + 0.1;
}
const FAN_FROM = Math.asin((BORDER + 0.02) / FLUTE_R) / DEG;     // the first flute's angle below level
function fluteWindow() {
  const side = [];
  for (let d = FAN_FROM; d < 90; d += d < 32 ? 1 : 4) { const r = Math.min(FLUTE_R - 0.02, fluteStart(d)); side.push([r * Math.cos(d * DEG), -r * Math.sin(d * DEG)]); }
  return [...arcD([0, 0], FLUTE_R, 180 + FAN_FROM, 360 - FAN_FROM, 2), ...side, ...mirror(side)];
}
/** The flutes as real grooves: a flat crest and two walls each. `flute`: the count along the turn, and how near the crest. */
function flutes() {
  const b = builder(), pitch = 360 / FLUTES, CREST = 0.34, z = ROTOR_Z - 0.05, up = [0, 0, 1];
  const tan = 0.016 / (TAU / FLUTES * (1 - CREST) / 2), lean = Math.hypot(tan, 1);    // a wall falls 0.016 r over its own width
  const row = (deg, deep, f) => {
    const below = deg <= 270 ? deg - 180 : 360 - deg, r0 = Math.min(FLUTE_R, fluteStart(Math.max(FAN_FROM, below)) - 0.03), c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    return [r0, FLUTE_R + 0.03].map(r => ({ p: [r * c, r * s, z - (deep ? 0.016 * r : 0)], e: [f, deep ? 0 : 1] }));
  };
  const strip = (d0, d1, deep0, deep1, f0, f1) => {
    const [a, A] = row(d0, deep0, f0), [c, C] = row(d1, deep1, f1), m = (d0 + d1) / 2 * DEG, w = deep0 === deep1 ? 0 : deep1 ? 1 : -1;
    const n = w ? [-Math.sin(m) * w * tan / lean, Math.cos(m) * w * tan / lean, 1 / lean] : up;
    b.quad(a.p, A.p, C.p, c.p, n, n, n, n, a.e, A.e, C.e, c.e);
  };
  const half = Math.floor((90 - FAN_FROM) / pitch);
  for (let k = -half; k <= half; k++) {
    const c = 270 + k * pitch, w = CREST * pitch / 2, h = pitch / 2;
    strip(c - h, c - w, true, false, k - 0.5, k - CREST / 2); strip(c - w, c + w, false, false, k - CREST / 2, k + CREST / 2); strip(c + w, c + h, false, true, k + CREST / 2, k + 0.5);
  }
  return b.geometry('flute');
}
/** Rose gold for the flutes: the kit's sunray, with the grooves shaded dark. Smaller than a pixel they become their mean, so no moire. */
function fluted(fin) {
  const m = fin.sunburst({ rays: 1200, color: TONE.rose, roughness: 0.22, tone: 0.1, relief: 0.02, glare: 0.4 }), kit = m.onBeforeCompile;
  const mean = 0.34 + 0.66 * (1 + TONE.fluteDeep) / 2;
  m.onBeforeCompile = s => {
    kit(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flute;\nvarying vec2 vFlute;\nvarying vec3 vFluteUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlute = flute; vFluteUp = normalize( normalMatrix * vec3( 0.0, 0.0, 1.0 ) );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlute;\nvarying vec3 vFluteUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fluteFar = smoothstep( 0.22, 0.6, length( vec2( dFdx( vFlute.x ), dFdy( vFlute.x ) ) ) );
        diffuseColor.rgb *= mix( mix( ${TONE.fluteDeep.toFixed(3)}, 1.0, vFlute.y * vFlute.y ), ${mean.toFixed(3)}, fluteFar );`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, normalize( vFluteUp ), fluteFar ) );');
  };
  m.customProgramCacheKey = () => 'ug-polerouter flutes';
  return m;
}

// ------------------------------------------------------------------------------------------- the movement
export function buildMovement({ M, F, renderer, frozen = false, report = {} }) {
  const fin = makeFinishes(M), own = [], warn = (ok, text) => { if (!ok) (report.warnings ||= []).push(`movement: ${text}`); };
  const aniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 1);
  // every metal here mirrors the movement's own pale room (rooms.js), `lit` times as bright as it is painted
  const keep = (m, lit = 1) => { own.push(m); if (m.map) own.push(m.map); if (m.metalness > 0.5 && F?.movementRoom) { m.envMap = F.movementRoom; m.envMapIntensity = lit; } return m; };
  const group = new THREE.Group(), calibre = new THREE.Group();   // built facing +z, then turned to face the back
  calibre.name = 'calibre UG-110'; calibre.rotation.y = Math.PI; group.add(calibre);
  const add = (geo, mat, name, to = calibre) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = false; to.add(m); return m;
  };

  // ---- materials
  const STRIPE = { ...STRIPES, color: TONE.bridge };
  const stripes = keep(fin.stripes(STRIPE), LIT.bridge);
  const stripesLeft = keep(fin.stripes({ ...STRIPE, color: 0xffffff, tint: true, map: lettered([-11.35, 2], 4.4, 1024, aniso, TONE.bridge, [TONE.ink, TONE.inkEdge], -0.035, paintLeft) }), LIT.bridge);
  const stripesBottom = keep(fin.stripes({ ...STRIPE, color: 0xffffff, tint: true, map: lettered([2.4, -10.2], 3, 1024, aniso, TONE.bridge, [TONE.ink, TONE.inkEdge], -0.035, paintBottom) }), LIT.bridge);
  const grained = keep(fin.perlage({ ...SPOTS, color: TONE.plate }), LIT.plate); grained.vertexColors = true;
  const matt = keep(new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.5, vertexColors: true, map: lettered(GREY, 7.6, 2048, aniso, TONE.matt, [TONE.ink, TONE.inkEdge], -0.035, paintGrey) }), LIT.matt);
  const satin = keep(fin.brushed({ angle: 40 * DEG, color: TONE.satin, roughness: 0.3, glare: LAMP }), LIT.satin);
  const cockGrey = keep(fin.brushed({ angle: 118 * DEG, color: TONE.cock, roughness: 0.3, glare: LAMP }), LIT.cock);
  const sunGilt = keep(fin.sunburst({ rays: 520, color: TONE.gilt, roughness: 0.28, tone: 0.24, relief: 0.09, glare: LAMP, ownCentre: true }), LIT.gilt);
  const gilt = keep(new THREE.MeshPhysicalMaterial({ color: TONE.gilt, metalness: 1, roughness: 0.2 }), LIT.gilt);
  const ruby = keep(fin.ruby.clone()); ruby.color.set(0x7a2648); ruby.emissive.set(0x4e122e);        // [P] pinker and quieter than the kit's stone
  const steelSun = keep(fin.sunburst({ rays: 700, color: TONE.satin, roughness: 0.28, glare: LAMP }), LIT.satin);
  const frosted = keep(new THREE.MeshPhysicalMaterial({ color: TONE.rose, metalness: 1, roughness: 0.4 }), LIT.rose);
  const rosePolish = keep(new THREE.MeshPhysicalMaterial({ color: TONE.rose, metalness: 1, roughness: 0.12 }), LIT.rose);
  const roseBand = keep(fin.grain({ fine: 0.05, color: 0xffffff, roughness: 0.3, glare: LAMP, tint: true,
    map: lettered([0, 0], 10.4, 2048, aniso, TONE.rose, [TONE.roseInk, TONE.roseEdge], 0.035, x => round(x, 'UNIVERSAL GENEVE', 9.26, 178.6, 0.7, { wide: 11.7, weight: 500, inward: true })) }), LIT.rose);
  const roseFlutes = keep(fluted(fin), LIT.rose);
  // bevels and walls: the same steel, less lit, so an edge runs from white to grey as it turns
  const bevels = keep(new THREE.MeshPhysicalMaterial({ color: TONE.polish, metalness: 1, roughness: 0.1, vertexColors: true }), LIT.bevel);
  const polished = keep(new THREE.MeshPhysicalMaterial({ color: TONE.polish, metalness: 1, roughness: 0.12 }), LIT.polish), dark = fin.shadow;
  own.push(fin.gold, fin.rose, fin.blued, fin.ruby, fin.shadow);

  // what goes in each of the still meshes
  const still = { stripes: [], matt: [], satin: [], polished: [], bevels: [], gilt: [], sunGilt: [], ruby: [], dark: [], steelSun: [], cockGrey: [] };
  const put = (p, where, edge = 'bevels', shade = 1) => { if (where === 'matt') tint(p.top, shade); still[where].push(p.top); still[edge].push(p.edge); return p; };
  const fix = (at, r, z0, z1, deg) => { const s = screw(at, r, z0, z1, deg, { slot: 0.115 }); still.polished.push(s.head); still.dark.push(s.slot); };
  const stone = (at, r, z, ring = 0) => { const j = jewel(at, r, z, { chaton: ring }); still.ruby.push(j.stone); still.polished.push(j.pivot); if (j.chaton) still.polished.push(j.chaton); };
  const floor = (pts, z) => still.dark.push(sheet(pts, z));

  // ---- the striped bridges
  const T = top(), L = left(), B = bottom(), R = right(), feet = cockFeet(), whole = cockWhole();
  const sinks = list => list.map(([at]) => hole(at, SINK, 36));
  const bridge = (outline, holes, bevel = 0.13) => plate(outline, { holes, z0: PLATE_Z, z1: BRIDGE_Z, bevel, holeBevel: CONE, steps: 3 });
  const WELLS = [[-12.8, 7.2], [11.0, -8.2]], TUBE = [-14.4, -0.62], PIN = [-11.2, 1.1];
  put(bridge(T, sinks(SCREWS_T), 0.11), 'stripes');
  put(bridge(R, [...sinks(SCREWS_R), hole(WELLS[1], 0.72, 32)]), 'stripes');
  const l = bridge(L, [...sinks(SCREWS_L), hole(WELLS[0], 0.72, 32), hole(TUBE, 0.6)]), b = bridge(B, [...sinks(SCREWS_B), hole([-1.72, -9.42], 0.5)]);
  still.bevels.push(l.edge, b.edge);
  add(l.top, stripesLeft, 'left bridge'); add(b.top, stripesBottom, 'lower bridge');
  for (const [at, deg] of [...SCREWS_T, ...SCREWS_L, ...SCREWS_B, ...SCREWS_R]) { floor(hole(at, SINK), BRIDGE_Z - 0.42); fix(at, HEAD, BRIDGE_Z - 0.42, BRIDGE_Z - 0.04, deg); }
  fix(TAB_L, 0.9, 0.1, BRIDGE_Z - 0.05, 15); fix(TAB_B, 0.95, 0.1, BRIDGE_Z - 0.05, 18);
  WELLS.forEach((at, i) => { floor(hole(at, 0.9), PLATE_Z + 0.03); fix([at[0] + (i ? 0.1 : 0), at[1] - 0.3], 0.55, PLATE_Z + 0.04, PLATE_Z + 0.4, i ? 0 : 82); });
  put(plate(hole(PIN, 0.38, 24), { z0: BRIDGE_Z - 0.1, z1: BRIDGE_Z + 0.08, bevel: 0.12, steps: 3 }), 'polished');
  put(plate(hole(TUBE, 0.56), { holes: [hole(TUBE, 0.3, 20)], z0: PLATE_Z, z1: BRIDGE_Z - 0.06, bevel: 0.08 }), 'polished'); floor(hole(TUBE, 0.62), 0.3);
  stone([-1.72, -9.42], 0.49, BRIDGE_Z - 0.06);
  // the grooves between bridges: a grey floor deep down, which reads as a wall in shade
  const groove = pts => still.matt.push(tinted(sheet(pts, 0.25), 0.42));
  groove([...smooth([[-7.6, 6.4], [-8.2, 8], [-8.6, 9.6], [-9.2, 11.1], [-9.9, 12.2]], 3), [-10.8, 11.6], ...smooth([[-10.1, 10.9], [-9.5, 9.8], [-9.0, 8], [-8.4, 6.4]], 3)]);
  groove([[5.1, -7.7], [5.6, -9.2], [6, -10.6], [6.15, -13.9], [6.95, -13.9], [7.0, -12], [6.7, -9.8], [6.0, -7.7]]);

  // ---- lower ledges, matt grey, edges too [P]
  const ledge = (pts, z, shade) => { const p = plate(pts, { z0: PLATE_Z, z1: z, bevel: 0.05 }); still.matt.push(tinted(p.top, shade), tinted(p.edge, shade)); };
  const LEDGE_L = [[-15.5, -2.2], [-14, -2.0], [-12.4, -2.1], [-10.0, -2.6], [-10.5, -3.0], [-11.3, -3.8], [-11.8, -4.6], [-13.4, -5.6], [-14.9, -5.4]];
  const LEDGE_B = [[-2.2, -12.4], [-1.0, -12.4], [-0.95, -15.2], [-2.2, -15.2]];
  ledge(LEDGE_L, 0.35, 0.5); ledge(LEDGE_B, 0.25, 0.42);
  const WHEEL3 = [-3.3, 4.0];
  const DECK = [[-7.95, 6.45], [-4.45, 5.72], ...arcD(WHEEL3, 2.1, 124, 236, 8), [-4.7, 0.6], [-5.4, -1.2], [-7.0, -0.4], [-7.9, 2.4]];
  ledge(DECK, -0.1, 0.62);
  // the click's spring: a pale plate on that deck with a long thin arm
  const click = [...smooth([[-7.65, 3.0], [-7.6, 4.6], [-6.7, 5.7], [-5.9, 5.82]], 4), ...smooth([[-2.7, 4.98], [-2.75, 4.82], [-5.7, 5.55], [-6.4, 5.3], [-6.65, 4.7], [-6.35, 4.2], [-5.95, 3.7], [-5.9, 3.0]], 4), [-6.1, 1.2], [-7.4, 1.0]];
  put(plate(click, { z0: -0.1, z1: 0.06, bevel: 0.03 }), 'satin');
  put(plate(hole([-7.0, 4.12], 0.3, 22), { z0: 0, z1: 0.14, bevel: 0.05 }), 'polished'); fix([-6.75, 2.95], 0.5, 0.05, 0.16, 10);

  // ---- the crown wheel at the left. A stated trick: only the part that shows is built, closed by a straight cut under the bridge
  const crownWheel = shift(gearOutline(2.55, 54, 0.27), [-7.0, 7.4]).filter(p => p[0] < -7.7);
  put(plate(crownWheel, { z0: 0.1, z1: 0.21, bevel: 0 }), 'satin');
  floor([...arcD([-7.6, 7.6], 2.75, 105, 255, 8)], PLATE_Z + 0.08);
  put(plate(hole([-8.15, 7.5], 0.45, 20), { z0: 0.25, z1: 0.34, bevel: 0.04 }), 'gilt', 'gilt');

  // ---- barrels: a gilt wheel each, with a sunray face let into a bright rim
  const barrel = (at, z, sun) => {
    const w = plate(shift(gearOutline(6.0, 128, 0.3), at), { z0: z - 0.2, z1: z, bevel: 0 });
    still.gilt.push(w.top, w.edge);
    const face = plate(hole(at, 5.1, 96), { z0: z - 0.01, z1: z + 0.03, bevel: 0.03 });
    still.sunGilt.push(centred(face.top, sun)); still.gilt.push(face.edge);
  };
  floor(hole(BAR1, 6.22, 80), PLATE_Z + 0.03); floor(hole(BAR2, 6.2, 80), PLATE_Z + 0.05);
  barrel(BAR1, BAR1_Z, BAR1_SUN); barrel(BAR2, BAR2_Z, BAR2);

  // ---- the grey bridge with the jewel count, the brushed plate on it, and the winding wheels beside them
  const grey = [...arcD(GREY, GREY_R, 128, -112), ...smooth([[-2.0, -1.4], [-1.9, 0.5], [-1.6, 2.4], [-1.5, 5.2]], 3), ...smooth([[-2.1, 5.62], [-2.85, 5.8], [-3.1, 6.3]], 3), ...arcD([-3.5, 7.1], 0.72, -50, -290, 12), [-2.6, 7.75]];
  put(plate(grey, { holes: [hole([2.8, 9.6], 0.52), hole([-3.5, 7.1], 0.45), hole([-1.0, 3.8], 0.6)], z0: -0.06, z1: RING_Z, bevel: 0.06 }), 'matt');
  put(plate(hole(GREY, SATIN_R, 96), { holes: [hole([-1.0, 3.8], 0.51), hole([7.0, 5.55], 0.59)], z0: RING_Z - 0.02, z1: SATIN_Z, bevel: 0.05, holeBevel: 0.09 }), 'satin', 'bevels');
  stone([2.8, 9.6], 0.5, RING_Z + 0.02); stone([-3.5, 7.1], 0.42, RING_Z + 0.07, 0.16);
  stone([-1.0, 3.8], 0.5, SATIN_Z + 0.04);
  put(plate(hole([3.05, 7.55], 0.27, 20), { z0: SATIN_Z - 0.02, z1: SATIN_Z + 0.06, bevel: 0.05 }), 'polished');
  floor(hole([7.0, 5.55], 0.58), RING_Z + 0.03); fix([7.0, 5.55], 0.55, RING_Z, SATIN_Z + 0.07, 63);
  const third = wheel({ r: 1.95, teeth: 40, depth: 0.2, rim: 0.3, hub: 0.6, spokes: 5, spokeW: 0.32, z0: -0.35, z1: -0.24 });
  still.gilt.push(third.top.translate(...WHEEL3, 0), third.edge.translate(...WHEEL3, 0)); floor(hole(WHEEL3, 2.12, 40), PLATE_Z + 0.04);
  put(plate([...arcD(WHEEL3, 0.92, 20, 200, 12), [-4.0, 1.2], [-2.3, 1.2], [-2.3, 3.6]], { holes: [hole(WHEEL3, 0.62)], z0: -0.2, z1: -0.02, bevel: 0.04 }), 'matt');
  stone(WHEEL3, 0.6, 0.01);
  const winder = wheel({ r: 1.78, teeth: 26, depth: 0.34, spokes: 0, z0: 0.0, z1: 0.07 });
  still.satin.push(winder.top.translate(-1.0, 3.9, 0)); still.polished.push(winder.edge.translate(-1.0, 3.9, 0));
  floor(arcD([-1.0, 3.9], 1.95, 95, 265, 8), -0.05);

  // ---- the corner at upper right: a sunk grey seat with a hole, and a screw beside it
  put(plate([...arcD([10.75, 9.75], 0.95, 150, 330, 12), [12.1, 9.9], [11.0, 11.2]], { holes: [hole([10.95, 9.65], 0.42, 22)], z0: PLATE_Z, z1: PLATE_Z + 0.14, bevel: 0.05 }), 'matt', 'bevels', 0.62); floor(hole([10.95, 9.65], 0.5), PLATE_Z + 0.02);
  still.dark.push(sheet(hole([10.9, 7.6], 1.05, 36), PLATE_Z + 0.03)); put(plate(hole([10.9, 7.6], 1.0, 36), { holes: [hole([10.9, 7.6], 0.84, 32)], z0: PLATE_Z, z1: PLATE_Z + 0.2, bevel: 0.07 }), 'polished');
  fix([10.9, 7.6], HEAD, PLATE_Z, PLATE_Z + 0.42, 0);

  // ---- under the balance: a dark deck, two screws, the escape wheel, the fork and its stones. The picture shows these only in part [E]
  still.matt.push(tinted(sheet([[-5.7, -4.6], [-4.6, -4.2], [-2.9, -5.6], [-2.2, -7.6], [-2.6, -9], [-1.4, -11], [-1.3, -12.6], [-2.4, -12.6], [-3.6, -11], [-4.7, -9.6], [-5.6, -7.4], [-6.1, -5.8]], PLATE_Z + 0.04), 0.3));
  for (const [at, deg] of [[[-5.0, -5.5], 27], [[-6.95, -11.0], 4]]) {
    put(plate(hole(at, 1.02, 36), { holes: [hole(at, HEAD + 0.06, 32)], z0: PLATE_Z, z1: PLATE_Z + 0.14, bevel: 0.05, holeBevel: 0.08 }), 'matt', 'bevels', 0.6);
    floor(hole(at, 0.9), PLATE_Z + 0.07); fix(at, HEAD, PLATE_Z, PLATE_Z + 0.26, deg);
  }
  const ESCAPE = [-4.4, -7.75], escape = wheel({ r: 1.22, teeth: 20, depth: 0.25, club: true, spokes: 4, rim: 0.13, hub: 0.3, spokeW: 0.14, z0: -0.36, z1: -0.28 });
  const escapement = new THREE.Group(); escapement.name = 'escape wheel'; escapement.position.set(...ESCAPE, 0); calibre.add(escapement);
  add(join([escape.top, escape.edge]), gilt, 'escape wheel teeth', escapement);
  const bar = (at, half, wide, deg, z) => { const p = plate(box(half, wide), { z0: z, z1: z + 0.12, bevel: 0.03 }); for (const g of [p.top, p.edge]) g.rotateZ(deg * DEG).translate(at[0], at[1], 0); return p; };
  put(bar([-3.95, -7.25], 0.52, 0.17, 62, -0.24), 'satin'); put(bar([-4.05, -6.8], 0.3, 0.14, 10, -0.24), 'satin');
  for (const [at, half, deg] of [[[-3.85, -7.65], 0.5, -64], [[-3.6, -8.35], 0.3, 25]]) put(bar(at, half, 0.12, deg, -0.2), 'ruby', 'ruby');
  stone([-4.6, -9.15], 0.42, -0.2); stone([-2.35, -10.85], 0.5, -0.2);

  // ---- the cock: two striped feet and the brushed middle that holds the jewel and its spring
  for (const [i, foot] of feet.entries()) put(plate(foot, { holes: [hole(COCK_SCREWS[i][0], SINK, 36)], z0: PLATE_Z, z1: COCK_Z[1], bevel: 0.12, holeBevel: CONE, steps: 3 }), 'stripes');
  for (const [at, deg] of COCK_SCREWS) { floor(hole(at, SINK), COCK_Z[1] - 0.4); fix(at, HEAD, COCK_Z[1] - 0.4, COCK_Z[1] - 0.03, deg); }
  const SMALL = [[[-9.68, -5.9], 87], [[-5.55, -9.3], -63]];
  put(plate(cockMiddle(), { holes: [hole(BALANCE, 0.86, 32), ...SMALL.map(([at]) => hole(at, 0.62))], z0: COCK_Z[0], z1: COCK_Z[2], bevel: 0.13, holeBevel: 0.07 }), 'cockGrey');
  for (const [at, deg] of SMALL) { floor(hole(at, 0.64), COCK_Z[2] - 0.3); fix(at, 0.53, COCK_Z[2] - 0.3, COCK_Z[2] - 0.02, deg); }
  put(plate(hole(BALANCE, 0.8, 32), { holes: [hole(BALANCE, 0.46, 24)], z0: COCK_Z[0], z1: COCK_Z[2] - 0.08, bevel: 0.08 }), 'gilt', 'gilt');
  { const j = jewel(BALANCE, 0.48, COCK_Z[2] - 0.12, { pivot: false }); still.ruby.push(j.stone, sheet(hole(BALANCE, 0.3, 16), COCK_Z[2] - 0.2)); }
  still.gilt.push(ridge(shift(smooth([[-0.5, -0.42], [-0.44, 0.02], [-0.2, 0.18], [-0.34, 0.48]], 4), BALANCE), 0.045, COCK_Z[2] - 0.1, 0.06), ridge(shift(smooth([[0.5, -0.42], [0.44, 0.02], [0.2, 0.18], [0.34, 0.48]], 4), BALANCE), 0.045, COCK_Z[2] - 0.1, 0.06));
  // the stud's arm below it, open round the spring's outer coil, with its polished pin and its small bolt
  put(plate([[-8.5, -7.7], [-8.64, -8.3], [-8.85, -8.68], [-9.2, -8.84], [-9.64, -8.78], [-9.95, -9.44], [-9.85, -9.94], [-9.1, -10.47], [-8.47, -10.37], [-8.16, -9.9], [-8.08, -9.3], [-7.75, -8.85], [-7.2, -8.5], [-7.6, -7.9]], { z0: 0.45, z1: 0.72, bevel: 0.07 }), 'cockGrey');
  put(plate(hole([-9.03, -9.5], 0.29, 20), { z0: 0.7, z1: 0.8, bevel: 0.05 }), 'polished');
  put(plate(hole([-9.62, -10.32], 0.24, 6), { z0: 0.4, z1: 0.62, bevel: 0.04 }), 'polished');

  // ---- the plate below everything, circular-grained, darker beside every wall (a stated trick: shade laid in the colours)
  {
    const P = [], N = [], U = [], C = [], I = [], rings = 64, segs = 288;
    const walls = [T, L, B, R, whole, hole(BAR1, 6.1, 48), LEDGE_L, DECK];
    const lay = (x, y, z, n, c) => { P.push(x, y, z); N.push(...n); U.push(x, y); C.push(c, c, c); };
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
      const r = EDGE * i / rings, a = TAU * j / segs, x = r * Math.cos(a), y = r * Math.sin(a);
      let near = 9; for (const w of walls) near = Math.min(near, distTo(w, x, y));
      let c = 1 - 0.65 * Math.exp(-((Math.max(0, near) / 0.42) ** 2));
      c *= 1 - 0.3 * Math.exp(-((Math.hypot(x - BALANCE[0], y - BALANCE[1]) / 5) ** 4));      // the well under the balance is dim
      lay(x, y, PLATE_Z, [0, 0, 1], c);
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) { const a = i * (segs + 1) + j, d = a + segs + 1; I.push(a, d, d + 1, a, d + 1, a + 1); }
    const base = P.length / 3;
    for (const z of [PLATE_Z, -D.moveZ1]) for (let j = 0; j <= segs; j++) { const a = TAU * j / segs; lay(EDGE * Math.cos(a), EDGE * Math.sin(a), z, [Math.cos(a), Math.sin(a), 0], 0.3); }
    for (let j = 0; j < segs; j++) { const a = base + j, d = a + segs + 1; I.push(a, d, d + 1, a, d + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(I);
    add(g, grained, 'plate');
  }

  // ---- the balance: gilt, four arms [P] (the fourth shows at the left past the cock), a timing weight near the end of each
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(BALANCE[0], BALANCE[1], 0); calibre.add(balance);
  {
    const PHASE = 75 * DEG, z = [0.02, 0.2], parts = [], steel = [];
    const w = wheel({ r: BALANCE_R, rim: 0.26, hub: 0.55, spokes: 4, spokeW: 0.5, z0: z[0], z1: z[1], bevel: 0.08, phase: PHASE, round: 128 });
    parts.push(w.top, w.edge);
    for (let k = 0; k < 4; k++) {
      const a = PHASE + k * TAU / 4, at = [3.85 * Math.cos(a), 3.85 * Math.sin(a)];
      const p = plate(hole(at, 0.42, 24), { z0: z[1] - 0.02, z1: z[1] + 0.07, bevel: 0.03 }); parts.push(p.top, p.edge);
      steel.push(sheet([[-0.05, -0.3], [0.05, -0.3], [0.05, 0.3], [-0.05, 0.3]].map(([x, y]) => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)]), z[1] + 0.09));
    }
    add(join(parts), gilt, 'balance wheel', balance);
    const staff = plate(ringPts(0.3, 20), { z0: 0.1, z1: 0.62, bevel: 0.04 });
    add(join([staff.top, staff.edge]), polished, 'balance staff', balance);
    add(join(steel), dark, 'balance weight slots', balance);
  }
  const spring = hairspring({ r0: 0.42, r1: 2.75, turns: 12, width: 0.03, height: 0.1, z: 0.3, segs: 32 });
  { const p = spring.geometry.attributes.position; spring.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i)]).flat(), 2)); }
  spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = 232 * DEG; keep(spring.material);   // its outer end is held at the stud
  calibre.add(spring);

  // ---- the bearing's still middle: a sunray disc and the slotted screw, with the balls' dark ring round them
  put(plate(hole(AX, 1.69, 64), { holes: [hole(AX, 0.8, 40)], z0: SATIN_Z, z1: 1.0, bevel: 0.05, holeBevel: 0.22, steps: 3 }), 'steelSun'); centred(still.steelSun[0], AX);
  floor(hole(AX, 0.85), 0.7); fix(AX, 0.72, 0.7, 1.02, 39); floor(hole(AX, 2.6, 48), SATIN_Z + 0.02);

  const mats = { stripes, matt, satin, polished, bevels, gilt, sunGilt, ruby, dark, steelSun, cockGrey };
  for (const [key, list] of Object.entries(still)) {
    const g = join(list);
    if (key === 'bevels') {      // upright walls stand in shade, the deeper the darker; the bevels above them stay bright
      const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, (p.getZ(i) - PLATE_Z) / (BRIDGE_Z - PLATE_Z))), up = Math.min(1, Math.max(0, n.getZ(i) / 0.4)); c.fill(up + (1 - up) * (0.12 + 0.33 * k), i * 3, i * 3 + 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    add(g, mats[key], `movement ${key}`);
  }

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(AX[0], AX[1], 0); calibre.add(rotor);
  {
    const flat = [], bright = [], steel = [], black = [];
    const body = plate(rotorOutline(), { holes: [ringPts(BORE, 64), fluteWindow()], z0: ROTOR_Z0, z1: ROTOR_Z, bevel: 0.05, holeBevel: 0.03 });
    flat.push(body.top); bright.push(body.edge);
    add(flutes(), roseFlutes, 'rotor flutes', rotor);
    // the band with the name, a hair proud, its ends short of the straight edges
    const end = r => Math.asin(0.36 / r) / DEG;
    const band = plate([...arcD([0, 0], BAND[1], 180 + end(BAND[1]), 360 - end(BAND[1]), 2), ...arcD([0, 0], BAND[0], 360 - end(BAND[0]), 180 + end(BAND[0]), 2)], { z0: ROTOR_Z - 0.03, z1: ROTOR_Z + 0.022, bevel: 0.03 });
    add(band.top, roseBand, 'rotor band with the name', rotor); bright.push(band.edge);
    // outside the flat: a polished slope down to a low lip, cut off square at both ends
    const rim = [[FLAT_R - 0.02, ROTOR_Z, 62], [FLAT_R + 0.2, ROTOR_Z - 0.09, 55], [FLAT_R + 0.42, ROTOR_Z - 0.27, 46], [FLAT_R + 0.58, ROTOR_Z - 0.44, 40], [FLAT_R + 0.58, ROTOR_Z - 0.44, 88], [D.rotorR - 0.04, ROTOR_Z - 0.46, 80], [D.rotorR, ROTOR_Z - 0.5, 20], [D.rotorR, ROTOR_Z0, 0]];
    bright.push(swept(rim, 180, 360, 160));
    for (const s of [1, -1]) {
      const cut = builder(), n = [0, 1, 0];
      for (let i = 0; i + 1 < rim.length; i++) { const [r0, z0] = rim[i], [r1, z1] = rim[i + 1]; if (r1 - r0 < 1e-6) continue; const q = [[s * r0, 0, ROTOR_Z0], [s * r0, 0, z0], [s * r1, 0, z1], [s * r1, 0, ROTOR_Z0]]; cut.quad(...(s > 0 ? q : q.reverse()), n); }
      bright.push(cut.geometry());
    }
    // the small point in the middle of the rim
    const tip = plate([...smooth([[-1.05, -FLAT_R + 0.02], [-0.45, -FLAT_R - 0.07], [-0.16, -FLAT_R - 0.2], [0, -FLAT_R - 0.36]], 3), ...smooth([[0, -FLAT_R - 0.36], [0.16, -FLAT_R - 0.2], [0.45, -FLAT_R - 0.07], [1.05, -FLAT_R + 0.02]], 3).slice(1), [0.8, -FLAT_R + 0.2], [-0.8, -FLAT_R + 0.2]], { z0: ROTOR_Z - 0.4, z1: ROTOR_Z + 0.022, bevel: 0.02 });
    flat.push(tip.top); bright.push(tip.edge);
    // the emblem: a square with a raised frame, and the U of two lines
    const sq = plate(shift(box(SQUARE_H), SQUARE), { z0: ROTOR_Z - 0.25, z1: ROTOR_Z + 0.02, bevel: 0.05 }), zs = ROTOR_Z + 0.02;
    flat.push(sq.top); bright.push(sq.edge);
    bright.push(ridge(shift(box(1.5), SQUARE), 0.08, zs, 0.06, true), ridge(shift(box(1.31), SQUARE), 0.03, zs, 0.03, true));
    for (const p of emblemPaths(1.0, 1.1, -1.13)) bright.push(ridge(shift(p, SQUARE), 0.1, zs, 0.065));
    bright.push(ridge(ringPts(2.64, 72), 0.035, ROTOR_Z, 0.02, true, 3));      // a fine turned line on the hub
    // the bearing's outer race: a steel ring with black notches, and a polished ring inside it
    const notched = plate(gearOutline(BORE - 0.01, 42, 0.17), { holes: [ringPts(2.2, 48)], z0: ROTOR_Z0, z1: 1.0, bevel: 0, holeBevel: 0.02 });
    steel.push(notched.top, notched.edge, swept([[2.06, 0.5, 180], [2.06, 0.94, 180], [2.06, 0.94, 150], [2.1, 0.99, 110], [2.17, 1.0, 80], [2.24, 0.95, 50]], 0, 360, 72));
    black.push(sheet(ringPts(BORE + 0.05, 48), 0.82, [ringPts(2.24, 48)]));
    for (let k = 0; k < 26; k++) { const a = TAU * k / 26; steel.push(new THREE.SphereGeometry(0.07, 8, 6).translate(1.91 * Math.cos(a), 1.91 * Math.sin(a), 0.72)); }   // the balls, which go round with the race
    add(join(flat), frosted, 'rotor frosted faces', rotor); add(join(bright), rosePolish, 'rotor polished edges', rotor);
    add(join(steel), polished, 'rotor ball race', rotor); add(join(black), dark, 'rotor dark notches', rotor);
  }

  // ---- checks
  {
    const room = new THREE.Box3().setFromObject(calibre), r = new THREE.Vector3(), reach = m => { const p = m.geometry.attributes.position; let v = 0; for (let i = 0; i < p.count; i++) v = Math.max(v, Math.hypot(r.fromBufferAttribute(p, i).x, r.y)); return v; };
    warn(room.min.z >= D.moveZ0 - 0.001 && room.max.z <= D.moveZ1 + 0.001, `heights ${room.min.z.toFixed(2)} to ${room.max.z.toFixed(2)} leave the room of dims.js`);
    const far = Math.max(...rotor.children.map(reach)); warn(far <= D.rotorR + 0.001, `the rotor reaches ${far.toFixed(2)}`);
    calibre.traverse(o => { if (o.isMesh) warn(o.geometry.attributes.uv && o.geometry.attributes.normal, `${o.name} lacks uv or normals`); });
  }

  // ---- the motion
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, rotor, clear: 74 }), SWING = 2.4;      // the balance swings about 137 degrees either way [E]
  const tick = (date, dt, camera) => {
    const now = beat(date, 4);                                                 // from the clock, so a frozen clock gives a still movement
    balance.rotation.z = SWING * now.swing; spring.userData.wind(SWING * now.swing);
    escapement.rotation.z = -((now.beats % 40) - 1 + now.step) * TAU / 40;
    rotor.rotation.z = hang.step(dt, camera, calibre, frozen);
  };
  return { group, tick, dispose: () => { for (const o of new Set(own)) o.dispose(); } };
}

