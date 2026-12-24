// Everything set in and under the bridges of the 30-255 PS: jewels and screws in their polished countersinks, pins, the shock setting, both
// barrels, the going train down to lever and balance, the stud with its two-screw plate, and what shows of the setting work.
// In movement-parts.js's axes: x right, y up as the back shows it, z = h towards the glass. The outlines of the small steel parts are read
// here off the maker's calibre picture [R]; what lies deep is laid back by that camera's slant (deep()). movement-train-finish.js has the metals.
//
// Moving parts are a mesh each, turned about their own axis; all that stands still is one mesh of metal and one of rubies.
import * as THREE from '../../vendor/three.module.js';
import { DEG, merge, rng } from '../../kit/geo.js';
import { plate, crossings, beat } from '../../kit/finishes.js';
import { JEWELS, SCREW, SCREWS, CASING, PINS, STEMSCREW, KIDNEY, WHEELS, BALANCE, H } from './movement-parts.js';
import { metal, ruby, shadeMap, TONE as T, RUBY } from './movement-train-finish.js';

// ---------------------------------------------------------------- figures of its own
// NOT IN DIMS: teeth counted again by laying a comb of n teeth round each wheel's axis over the calibre picture [R]: centre 24 (not 29),
// second 75 (72), third 88 (80), winding 40 (42); fourth 96, barrels 106 and intermediate 26 hold. The distances between the axes agree
// (8.16, 3.13 and 3.00 mm ask for 24, 26 and about 21 teeth of one size), and so does the time: 24/20 x 75/12 x 88/11 = 60 turns of the
// fourth wheel to one of the centre, 96/8 = 12 of the escape wheel to one of the fourth. turn: the angle of a tooth's middle in the picture.
const TEETH = { barrelLeft: [106, 1.07], barrelRight: [106, -1.68], centre: [24, -2.2], intermediate: [26, -4.53], second: [75, -2.19], third: [88, -0.86], fourth: [96, -0.61], winding: [40, 2.48] };
// NOT IN DIMS: the first arm's angle [R] on the same pictures; rim's inner and hub's outer radius of the winding wheel
const SPOKE = { second: 54, third: 39, fourth: 75, winding: 201.5 }, WINDING = { rim: 2.22, hub: 1.28 };
// NOT IN DIMS: the centre pinion's teeth, 1.68 over all [R] (at 1.85 they would stand in the intermediate wheel's rim), 1.3 at their feet
const CENTRE = { tip: 1.68, root: 1.3 };
// NOT IN DIMS: a steel wheel on the pin at (-9.71, -0.45), under bridge A: its teeth show left of the second wheel [R]. It drives the ratchet
const SETWHEEL = { at: [-9.71, -0.45], tip: 3.46, root: 3.17, teeth: 48, turn: -2.64 };
// NOT IN DIMS: the ratchets' teeth [E]: the size of the winding wheel's, which drives them
const RATCHET = { teeth: 62, root: 4.2 };
// NOT IN DIMS: slots of the three casing screws [R] both maker's pictures of the watch's back: -25, -20, -25 (not 38, 20, 55); head 0.67
const CASESLOT = [-25, -20, -25], CASEHEAD = 0.67;
/** Heights [top, foot] of what H does not split further [E]. */
const Z = { arm: [-0.68, -0.8], weight: -0.51, post: -0.47, spring: [-0.48, -0.62], studArm: [-0.2, -0.42], studPlate: [-0.03, -0.24], leverBridge: [-0.93, -1.09], leverStone: [-1.14, -1.34],
  teeth: [-0.78, -1.28], dish: -0.82, boss: -0.68, casing: [-0.24, -0.5], floor: -0.36, setting: [-1.12, -1.3], stem: -2.0 };

const polar = (r, a, at = [0, 0]) => [at[0] + r * Math.cos(a * DEG), at[1] + r * Math.sin(a * DEG)];
const bow = (r, a0, a1, at, step = 6) => { const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step)); return Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, at)); };
const ring = (r, n = 48, at = [0, 0]) => bow(r, 0, 360, at, 360 / n).slice(0, -1);
/** The calibre picture leans: what lies h under the bridges' faces shows that much left and down of its place. */
const deep = (p, h) => [p[0] - h * 0.05 / 1.75, p[1] - h * 0.2 / 1.75, ...p.slice(2)];

// ---------------------------------------------------------------- small steel parts [R]; a third number marks a sharp corner
const STUDARM = [[4.56, -10.24, 1], [4.75, -10.4], [5.0, -10.57], [5.2, -10.68], [5.32, -10.8, 1], [5.7, -10.85], [6.5, -10.75], [7.1, -10.5], [7.23, -10.22, 1], [7.27, -10.02], [7.45, -9.7], [7.57, -9.36, 1], [7.42, -9.31], [7.2, -9.45], [6.92, -9.75], [6.5, -10.07], [5.87, -10.24], [5.2, -10.17], [4.72, -10.07, 1]];
const STUDPLATE = [[5.43, -10.5, 1], [5.6, -10.54], [5.9, -10.56], [6.25, -10.51], [6.6, -10.37], [6.85, -10.2], [7.0, -10.03, 1], [7.25, -10.25], [7.45, -10.47], [7.6, -10.68], [7.66, -10.87], [7.62, -11.05], [7.48, -11.22], [7.2, -11.38], [6.9, -11.52], [6.4, -11.67], [5.95, -11.74], [5.6, -11.72], [5.4, -11.6], [5.29, -11.38], [5.29, -11.1]];
const STUDSCREWS = [{ at: [5.75, -11.24], deg: 5 }, { at: [7.17, -10.83], deg: 20 }];
const LEVERBRIDGE = [[3.45, -7.95], [3.44, -8.4], [3.33, -8.85], [3.2, -9.15], [3.0, -9.45], [2.82, -9.72], [2.74, -9.95], [2.78, -10.2], [2.9, -10.38], [3.12, -10.52], [3.5, -10.58], [4.0, -10.72], [4.5, -10.97], [4.75, -10.8], [5.0, -10.2], [5.1, -9.5], [5.06, -8.8], [4.98, -8.0], [4.85, -7.4], [4.45, -7.08], [4.0, -7.08], [3.6, -7.4]];
const LEVERSCREW = { at: [4.28, -7.72], r: 0.36, deg: 40 };
const LEVER = [[3.27, -10.42], [3.44, -10.72], [3.5, -11.0], [3.38, -11.28, 1], [3.36, -11.76, 1], [3.9, -11.8, 1], [4.1, -11.35, 1], [3.8, -11.05], [3.62, -10.68], [3.72, -10.25], [4.2, -9.82], [4.9, -9.45, 1], [5.02, -9.32], [4.9, -9.18], [5.0, -9.02, 1], [4.75, -9.05], [4.1, -9.45], [3.6, -9.5], [3.1, -9.2], [2.9, -8.8, 1], [2.52, -8.55, 1], [2.32, -8.8, 1], [2.62, -9.35], [2.8, -9.8]];
/** The two pallet stones: middle, length, width, the way they lie. */
const STONES = [{ at: [3.44, -11.46], l: 0.94, w: 0.21, deg: -12 }, { at: [2.36, -9.02], l: 0.9, w: 0.21, deg: 48 }];
/** The shock setting's spring, a wire along two lines and the broad side they join, about the setting's middle (5.8, -8.87). */
const LYRE = [[[5.05, -8.81], [5.18, -8.76], [5.22, -8.65], [5.3, -8.5], [5.41, -8.42], [5.5, -8.46], [5.62, -8.48], [5.75, -8.45], [5.85, -8.36], [5.94, -8.28], [6.06, -8.3], [6.2, -8.4], [6.32, -8.55]],
  [[6.36, -8.92], [6.32, -9.08], [6.24, -9.22], [6.17, -9.24], [6.05, -9.17], [5.93, -9.16], [5.82, -9.22], [5.73, -9.33], [5.65, -9.39], [5.55, -9.34], [5.42, -9.25], [5.33, -9.17], [5.2, -9.21]]];
const LYRESIDE = [[6.12, -8.27, 1], [6.27, -8.4], [6.42, -8.47, 1], [6.5, -8.55], [6.57, -8.72], [6.59, -8.9, 1], [6.47, -8.9], [6.41, -9.0, 1], [6.32, -9.03, 1], [6.34, -8.85], [6.31, -8.65], [6.22, -8.49], [6.08, -8.36, 1]];
/** The setting work in the slot between bridges A and D: a cover, its spring, the plate with the pin. */
const SETTING = [[[-9.35, -7.0, 1], [-8.8, -7.27], [-8.1, -7.32, 1], [-8.4, -8.3, 1], [-8.95, -8.18], [-9.75, -7.72, 1]], [[-10.0, -8.05, 1], [-9.4, -8.18], [-8.7, -8.32, 1], [-8.72, -8.42, 1], [-9.4, -8.29], [-10.0, -8.16, 1]], [[-10.1, -8.2, 1], [-8.8, -8.5, 1], [-9.2, -9.2, 1], [-9.5, -9.28], [-9.85, -9.3], [-10.3, -9.12, 1]]];

/** A closed line through points, smooth but for the corners marked. */
function curveThrough(p, per = 4) {
  const n = p.length, out = [], at = (i) => p[(i + n) % n], sharp = (i) => at(i)[2] === 1;
  for (let i = 0; i < n; i++) {
    const b = at(i), c = at(i + 1), a = sharp(i) ? b : at(i - 1), d = sharp(i + 1) ? c : at(i + 2);
    for (let k = 0; k < per; k++) { const t = k / per, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  }
  return out.filter((q, i) => { const r = out[(i + 1) % out.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > 0.004; });
}
/** A wire w wide along a line, as an outline. */
function wire(line, w) {
  const p = curveThrough([...line.map((q, i) => (i === 0 || i === line.length - 1 ? [...q, 1] : q))], 4), stop = p.findIndex((q) => Math.hypot(q[0] - line[line.length - 1][0], q[1] - line[line.length - 1][1]) < 0.01), l = p.slice(0, stop + 1), m = l.length;
  const side = (s) => l.map((q, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(m - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - (b[1] - a[1]) / d * w / 2 * s, q[1] + (b[0] - a[0]) / d * w / 2 * s]; });
  return [...side(1), ...side(-1).reverse()];
}

// teeth: [place in the pitch, share of the height]
const ROUNDED = [[-0.5, 0], [-0.31, 0.03], [-0.26, 0.3], [-0.235, 0.58], [-0.16, 0.84], [-0.06, 0.98], [0.06, 0.98], [0.16, 0.84], [0.235, 0.58], [0.26, 0.3], [0.31, 0.03]];
const POINTED = [[-0.5, 0], [-0.33, 0.06], [-0.23, 0.45], [-0.13, 0.86], [-0.04, 1], [0.04, 1], [0.13, 0.86], [0.23, 0.45], [0.33, 0.06]];
const gear = (tip, root, [teeth, turn], form = ROUNDED) => { const o = []; for (let i = 0; i < teeth; i++) for (const [t, d] of form) o.push(polar(root + (tip - root) * d, turn + (i + t) * 360 / teeth)); return o; };
/** The escape wheel's club teeth, leaning the way it turns, clockwise. */
const clubs = (r, root, teeth, turn) => { const o = [], p = 360 / teeth; for (let i = 0; i < teeth; i++) for (const [t, q] of [[-0.42, root], [-0.12, root + 0.02], [0.0, r * 0.9], [-0.06, r * 0.955], [0.1, r], [0.2, r * 0.975], [0.2, r * 0.9], [0.3, root + 0.1]]) o.push(polar(q, turn - (i + t - 0.1) * p)); return o.reverse(); };

// ---------------------------------------------------------------- solids with their finish
const ST = {
  steel: { tone: T.steel, rough: 0.09, least: 0.17 }, sink: { tone: T.steel, rough: 0.16, least: 0.1, black: -1 }, cone: { tone: T.balance, rough: 0.14, least: 0.1, black: -2 }, head: { tone: T.black, rough: 0.05, black: 1 }, leaf: { tone: T.grey, rough: 0.13, least: 0.12 },
  satin: { tone: T.steel, rough: 0.27, least: 0.42, kind: 3, at: [1, 0] }, dull: { tone: T.grey, rough: 0.42, least: 0.26 }, dark: { tone: T.dark, rough: 0.6, least: 0 },
  gold: { tone: T.gold, rough: 0.09, least: 0.14 }, wheel: { tone: T.wheel, rough: 0.25, least: 0.3, kind: 1 }, bevel: { tone: T.gold, rough: 0.1, least: 0.2 }, flank: { tone: T.wheel, rough: 0.2, least: 0.16, shade: 0.7 },
  cover: { tone: T.cover, rough: 0.22, least: 0.36, kind: 2 }, balance: { tone: T.balance, rough: 0.08, least: 0.1 }, arm: { tone: T.balance, rough: 0.24, least: 0.15, kind: 3, at: [1, 0] }, silicon: { tone: T.silicon, rough: 0.16, least: 0.05 },
};
/** Every piece carries the same attributes, whichever finish it has. shade: a number, or f(x, y, z). */
function tag(g, s, more = {}) {
  const { tone, rough, least = 0.1, black = 0, kind = 0, at = [0, 0], shade = 1 } = { ...s, ...more };
  const o = g.index ? g.toNonIndexed() : g, p = o.attributes.position, n = p.count, uv = new Float32Array(n * 2), c = new Float32Array(n * 3), f = new Float32Array(n * 4), l = new Float32Array(n * 2);
  for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k);
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = typeof shade === 'function' ? shade(x, y, z) : shade, t = Array.isArray(k) ? k : tone.map((v) => v * k);
    uv[i * 2] = x + z * 0.7; uv[i * 2 + 1] = y + z * 0.4;      // never flat: three.js builds the grain's frame from it
    c.set(t, i * 3); f.set([at[0], at[1], kind, rough], i * 4); l[i * 2] = least; l[i * 2 + 1] = black;
  }
  o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.setAttribute('fin', new THREE.BufferAttribute(f, 4)); o.setAttribute('lift', new THREE.BufferAttribute(l, 2));
  return o;
}
/** A flat part: [top, edge], the edge a polished bevel over an upright wall. */
function flat(loop, [z1, z0], top, edge, { holes = [], bevel = 0.03, holeBevel = bevel, steps = 1, at = [0, 0] } = {}) {
  const g = plate(loop, { holes, z0, z1, bevel, holeBevel, steps });
  return [tag(g.top, top, top.kind === 3 ? {} : { at }), tag(g.edge, edge)];
}
/** A turned part about `at`: a run of [radius, z] from the middle outward, its face up and out; upward along a wall it faces the axis. */
function turned(at, run, s, segs = 48, more = {}) {
  const g = new THREE.LatheGeometry(run.map((p) => new THREE.Vector2(Math.max(p[0], 0), p[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(at[0], at[1], 0);
  return tag(g, s, { at, ...more });
}
const mesh3 = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };

/** A slotted screw: two half moons polished flat, a chamfer round the head and a finer one along the slot, whose floor is satin. */
function slotted(at, r, z1, z0, deg, { slot = SCREW.slot, rim = 0.075, ease = 0.03, cut = 0.13, segs = 22 } = {}) {
  const s = slot / 2, R = r - rim, top = [], tn = [], ch = [], cn = [], wl = [], wn = [], out = [], k = Math.SQRT1_2;
  const a0 = Math.asin((s + ease) / R), b0 = Math.asin(s / r), arc = (q, a, i) => { const t = a + (Math.PI - 2 * a) * i / segs; return [q * Math.cos(t), q * Math.sin(t), t]; };
  const quad = (P, N, a, b, c, d, na, nb = na, nc = nb, nd = na) => { P.push(...a, ...b, ...c, ...a, ...c, ...d); N.push(...na, ...nb, ...nc, ...na, ...nc, ...nd); };
  const face = (x, y) => { const v = [x / r * 0.05, y / r * 0.05, 1], l = Math.hypot(...v); return v.map((c) => c / l); };      // no lap leaves a head quite flat: a trace of a dome draws its tone out into a gradient
  const low = z1 - rim * 0.8, xt = R * Math.cos(a0), xs = r * Math.cos(b0), floor = z1 - cut;
  for (let i = 0; i < segs; i++) {
    const p = arc(R, a0, i), q = arc(R, a0, i + 1), u = arc(r, b0, i), v = arc(r, b0, i + 1), n = (t, up) => [Math.cos(t) * Math.sqrt(1 - up * up), Math.sin(t) * Math.sqrt(1 - up * up), up];
    top.push(0, s + ease, z1, p[0], p[1], z1, q[0], q[1], z1); tn.push(...face(0, s), ...face(p[0], p[1]), ...face(q[0], q[1]));
    quad(ch, cn, [u[0], u[1], low], [v[0], v[1], low], [q[0], q[1], z1], [p[0], p[1], z1], n(u[2], 0.5), n(v[2], 0.5), n(q[2], 0.85), n(p[2], 0.85));
    quad(wl, wn, [u[0], u[1], z0], [v[0], v[1], z0], [v[0], v[1], low], [u[0], u[1], low], n(u[2], 0), n(v[2], 0));
  }
  quad(ch, cn, [-xs, s, z1 - ease], [xs, s, z1 - ease], [xt, s + ease, z1], [-xt, s + ease, z1], [0, -k, k]);
  quad(wl, wn, [-xs, s, floor], [xs, s, floor], [xs, s, z1 - ease], [-xs, s, z1 - ease], [0, -1, 0]);
  for (const turn of [0, 180]) for (const [P, N, st, more] of [[top, tn, ST.head, {}], [ch, cn, ST.steel, { least: 0.38 }], [wl, wn, ST.steel, { shade: 0.45 }]]) {
    const g = mesh3(P.slice(), N.slice()); g.rotateZ((deg + turn) * DEG); if (st === ST.head) tilt(g, at); g.translate(at[0], at[1], 0); out.push(tag(g, st, more));
  }
  const f = mesh3([-xs, -s, floor, xs, -s, floor, xs, s, floor, -xs, -s, floor, xs, s, floor, -xs, s, floor], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  f.rotateZ(deg * DEG); f.translate(at[0], at[1], 0); out.push(tag(f, ST.head, { shade: 0.4 }));      // a groove: grey seen straight down, dark from the side
  return out;
}
/** Every head lies a degree or two its own way, so they do not all turn dark at once. */
const tilt = (g, at) => { const rnd = rng(Math.round(at[0] * 37 + at[1] * 91 + 5000)), a = (rnd() - 0.5) * 0.07, b = (rnd() - 0.5) * 0.07, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); v.x += a; v.y += b; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } };
/** The mirror countersink that fills a bridge's hole of radius R: from a hair over its face down to the part it holds, then the dark gap. */
function countersink(at, R, r, z = 0, { gap = 0.3, segs = 56 } = {}) {
  const d = Math.min(0.17, (R - r) * 1.05), m = (R - r) / 2;
  return [turned(at, [[r, z - d], [r + m * 0.5, z - d * 0.72], [r + m * 1.1, z - d * 0.4], [r + m * 1.6, z - d * 0.12], [R, z + 0.008]], ST.sink, segs), turned(at, [[R, z + 0.008], [R + 0.016, z + 0.01], [R + 0.024, z - 0.03]], ST.steel, segs, { least: 0.4 }),
    turned(at, [[r - 0.12, z - gap], [r, z - gap]], ST.dark, segs), turned(at, [[r, z - gap], [r, z - d]], ST.steel, segs, { shade: 0.16, least: 0.03 })];
}

/** A stone set with its crest a little under the bridge. Its tones lie in rings: deep round the pivot, pale at the rim. leaves: the pinion's
 *  leaves, which show through the clear stone of the fourth and the escape wheel. */
function stone(at, r, z, { hole = 0, leaves = 0, segs = 56 } = {}) {
  const h = Math.max(hole, 0.001), cup = hole ? [[h, z - 0.2], [h + (r - h) * 0.12, z - 0.15], [h + (r - h) * 0.3, z - 0.1]] : [[0, z - 0.028], [r * 0.15, z - 0.029], [r * 0.3, z - 0.032]];
  const edge = [[r * 0.91, z - 0.035], [r * 0.97, z - 0.085], [r, z - 0.16], [r, z - 0.24]], dome = hole ? [cup[2], [r * 0.6, z - 0.045], [r * 0.72, z - 0.012], [r * 0.82, z - 0.008], ...edge] : [cup[2], [r * 0.45, z - 0.04], [r * 0.6, z - 0.055], [r * 0.75, z - 0.075], [r * 0.88, z - 0.105], [r * 0.96, z - 0.14], [r, z - 0.18], [r, z - 0.24]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
  const tone = (x, y) => {
    const dx = x - at[0], dy = y - at[1], q = Math.hypot(dx, dy) / r, e = Math.max(hole / r, 0.16);
    let c = !hole && q < 0.45 ? mix(RUBY.deep, RUBY.body, (q - 0.08) / 0.3) : q < e + 0.05 ? mix(RUBY.pale, RUBY.deep, (q - e) / 0.05) : q < 0.7 ? mix(RUBY.deep, RUBY.body, (q - e - 0.05) / 0.3) : mix(RUBY.body, RUBY.pale, (q - 0.86) / 0.16);
    if (leaves && q > 0.45 && q < 0.93) c = mix(c, Math.sin(Math.atan2(dy, dx) * leaves) > 0 ? RUBY.deep : RUBY.pale, 0.24);
    return c;
  };
  return [turned(at, cup, { tone: RUBY.body, rough: 0.06 }, segs, { shade: tone }), turned(at, dome, { tone: RUBY.body, rough: 0.06 }, segs, { shade: tone })];
}
const pivot = (at, r, z) => turned(at, [[0, z - 0.03], [r * 0.45, z - 0.038], [r * 0.75, z - 0.06], [r * 0.94, z - 0.1], [r, z - 0.16], [r, z - 0.3]], ST.steel, 28, { least: 0.3 });

// ---------------------------------------------------------------- what stands still
function buildStill(metalOf, rubyOf) {
  for (const [name, j] of Object.entries(JEWELS)) {
    if (name === 'balance') continue;
    const low = name === 'pallet', z = low ? Z.leverBridge[0] : 0, at = low ? deep(j.at, Z.leverBridge[0]) : j.at, seat = j.gold || j.r;
    metalOf(...countersink(at, j.sink, seat, z, { segs: low ? 36 : 64, gap: low ? 0.12 : 0.36 }));
    const top = z - (low ? 0.01 : 0.03);
    if (j.gold) metalOf(turned(at, [[j.r - 0.01, top - 0.2], [j.r, top - 0.03], [j.r + 0.02, top + 0.01], [j.gold - 0.025, top + 0.015], [j.gold - 0.004, top - 0.02], [j.gold, top - 0.16]], ST.gold, 64, { least: 0.34 }));
    rubyOf(...stone(at, j.r, top, { hole: j.pivot * 1.1, leaves: name === 'fourth' ? 11 : 0, segs: low ? 32 : name === 'fourth' ? 88 : 56 }));
    if (j.pivot) metalOf(pivot(at, j.pivot, top - 0.01));
  }
  for (const s of SCREWS) metalOf(...countersink(s.at, SCREW.sink, SCREW.r + 0.035, 0, { gap: 0.24 }), ...slotted(s.at, SCREW.r, 0.012, -0.3, s.deg));
  for (const p of PINS) metalOf(...countersink(p.at, p.sink, p.r + 0.02, 0, { segs: 32 }), turned(p.at, [[0, 0.035], [p.r * 0.4, 0.03], [p.r * 0.7, 0.012], [p.r * 0.9, -0.02], [p.r, -0.07], [p.r, -0.3]], ST.steel, 32, { least: 0.3 }));
  dimpled(STEMSCREW.at, STEMSCREW.r, 0, metalOf); metalOf(...countersink(STEMSCREW.at, STEMSCREW.sink, STEMSCREW.r + 0.04, 0, { segs: 40 }));

  // the click's opening: its floor and the pin in it
  const [k0, k1] = [KIDNEY.from, KIDNEY.to], along = Math.atan2(k1[1] - k0[1], k1[0] - k0[0]) / DEG, bean = (g) => [...bow(KIDNEY.r1 + g, along - 90, along + 90, k1, 12), ...bow(KIDNEY.r0 + g, along + 90, along + 270, k0, 12)];
  metalOf(...flat(bean(0.12), [Z.floor, Z.floor - 0.05], ST.satin, ST.dull, { bevel: 0 }).map((g, i) => (i ? g : tag(g, ST.satin, { at: [Math.cos(100 * DEG), Math.sin(100 * DEG)], shade: 0.6, least: 0.3 }))));
  dimpled(KIDNEY.pin, KIDNEY.pinR, -0.05, metalOf);

  // winding work under the bridges: the winding wheel, both ratchets, the steel wheel that drives them
  const w = WHEELS.winding;
  metalOf(...flat(gear(w.tip, w.root, TEETH.winding), H.winding, ST.wheel, ST.flank, { bevel: 0, holeBevel: 0.03, holes: crossings(WINDING.hub, WINDING.rim, 5, 0.34, { phase: SPOKE.winding * DEG }) }).map((g) => shift(g, w.at)));
  for (const b of [WHEELS.barrelLeft, WHEELS.barrelRight]) {
    const face = Math.atan2(w.at[1] - b.at[1], w.at[0] - b.at[0]) / DEG, p = 360 / RATCHET.teeth, other = (face + 180 - TEETH.winding[1]) / (360 / 40), f = other - Math.floor(other);
    metalOf(...flat(gear(WHEELS.ratchet.tip, RATCHET.root, [RATCHET.teeth, face - (0.5 - f) * p], POINTED), H.ratchet, { ...ST.satin, kind: 1 }, ST.leaf, { bevel: 0 }).map((g) => shift(g, b.at)));
  }
  metalOf(...flat(gear(SETWHEEL.tip, SETWHEEL.root, [SETWHEEL.teeth, SETWHEEL.turn]), H.ratchet, { ...ST.satin, kind: 1, tone: T.grey }, ST.leaf, { bevel: 0 }).map((g) => shift(g, SETWHEEL.at)));

  // the stud: the ring's arm round the bridge's nose, the plate on it with two screws, the spring's end
  const lean = (a) => [Math.cos(a * DEG), Math.sin(a * DEG)];
  metalOf(...flat(curveThrough(STUDARM, 3), Z.studArm, { ...ST.dull, shade: 0.8 }, ST.steel, { bevel: 0.02 }));
  metalOf(...flat(curveThrough(STUDPLATE, 3), Z.studPlate, { ...ST.satin, at: lean(17) }, ST.steel, { bevel: 0.032, steps: 2, holes: STUDSCREWS.map((s) => ring(0.365, 32, s.at)), holeBevel: 0.018 }));
  for (const s of STUDSCREWS) metalOf(...slotted(s.at, 0.33, Z.studPlate[0] + 0.015, Z.studPlate[1], s.deg, { slot: 0.13, rim: 0.03, ease: 0.014, cut: 0.09, segs: 16 }), turned(s.at, [[0.28, -0.14], [0.38, -0.14]], ST.dark, 28));
  const end = polar(2.2, 251.5, BALANCE.at);
  metalOf(turned(end, [[0, Z.spring[0] + 0.03], [0.1, Z.spring[0] + 0.03], [0.12, Z.spring[0]], [0.12, Z.spring[1]]], ST.silicon, 18), turned([end[0] + 0.12, end[1] + 0.03], [[0, -0.43], [0.07, -0.43], [0.08, Z.spring[1]]], ST.steel, 14));

  // the lever's little bridge with its screw
  const lb = Z.leverBridge[0], low = (l) => curveThrough(l.map((p) => deep(p, lb)), 3), ls = deep(LEVERSCREW.at, lb);
  metalOf(...flat(low(LEVERBRIDGE), Z.leverBridge, { ...ST.satin, at: lean(97), shade: 0.92 }, ST.steel, { bevel: 0.03, holes: [ring(JEWELS.pallet.sink, 36, deep(JEWELS.pallet.at, lb)), ring(LEVERSCREW.r + 0.04, 32, ls)] }));
  metalOf(...slotted(ls, LEVERSCREW.r, lb + 0.02, Z.leverBridge[1], LEVERSCREW.deg, { slot: 0.13, rim: 0.035, ease: 0.014, cut: 0.09, segs: 14 }), turned(ls, [[LEVERSCREW.r - 0.05, lb - 0.13], [LEVERSCREW.r + 0.05, lb - 0.13]], ST.dark, 28));

  // the shock setting: gold rim, the capped ruby in its steel bed, the lyre over it
  const j = JEWELS.balance, at = j.at, rim = j.gold;
  metalOf(...countersink(at, j.sink, rim + 0.02, 0, { segs: 64, gap: 0.2 }));
  metalOf(turned(at, [[0.52, -0.16], [0.53, -0.05], [0.56, -0.03], [0.74, -0.03], [0.757, -0.05]], ST.gold, 64, { least: 0.42 }), turned(at, [[0.757, -0.075], [0.775, -0.075]], ST.dark, 48), turned(at, [[0.775, -0.05], [0.785, -0.03], [rim, -0.045], [rim + 0.02, -0.1], [rim + 0.02, -0.2]], ST.gold, 64, { least: 0.3 }), turned(at, [[j.r, -0.16], [0.53, -0.16]], ST.dark, 48));
  rubyOf(...stone(at, j.r, -0.045, { segs: 56 }));
  const spring = (loop) => metalOf(...flat(loop, [0.012, -0.045], { ...ST.steel, rough: 0.14, least: 0.42 }, ST.steel, { bevel: 0.016 }));
  for (const l of LYRE) spring(wire(l, 0.082)); spring(curveThrough(LYRESIDE, 3));

  // the casing screws, each on its clamp out to the rim
  CASING.forEach((s, i) => {
    const out = Math.atan2(s.at[1], s.at[0]) / DEG, reach = 15.12 - Math.hypot(...s.at), foot = polar(reach, out, s.at), side = polar(0.76, out + 90);
    metalOf(...flat([...bow(0.76, out + 90, out + 270, s.at, 10), [foot[0] - side[0], foot[1] - side[1]], [foot[0] + side[0], foot[1] + side[1]]], [Z.casing[1], Z.casing[1] - 0.2], { ...ST.satin, at: lean(out + 90), shade: 0.8 }, ST.steel, { bevel: 0.025 }));
    metalOf(...slotted(s.at, CASEHEAD, Z.casing[0], Z.casing[1], CASESLOT[i], { rim: 0.05 }), turned(s.at, [[CASEHEAD - 0.02, Z.casing[1] + 0.004], [CASEHEAD + 0.035, Z.casing[1] + 0.004]], ST.dark, 40));
  });

  // the setting work in the slot; the stem's end in the plate's side
  const zs = Z.setting[0], hole = deep([-8.62, -7.8], zs);
  SETTING.forEach((l, i) => metalOf(...flat(curveThrough(l.map((p) => deep(p, zs)), 3), i === 1 ? [zs + 0.06, zs - 0.1] : [zs - i * 0.03, Z.setting[1] - i * 0.03], i === 1 ? ST.steel : { ...ST.satin, at: lean(i ? 160 : 75), shade: 0.8 }, ST.steel, { bevel: 0.03, holes: i ? [] : [ring(0.27, 28, hole)] })));
  metalOf(turned(hole, [[0, zs - 0.12], [0.3, zs - 0.12]], ST.dark, 24), turned(hole, [[0, zs - 0.02], [0.1, zs - 0.03], [0.17, zs - 0.08], [0.17, zs - 0.14]], ST.steel, 24));
  dimpled(deep([-9.77, -8.5], zs), 0.2, zs + 0.02, metalOf); metalOf(turned(deep([-9.77, -8.5], zs), [[0.18, zs - 0.045], [0.27, zs - 0.045]], ST.dark, 28));
  const stem = new THREE.CylinderGeometry(0.36, 0.36, 0.7, 28).rotateZ(Math.PI / 2).translate(-14.83, 0, Z.stem); metalOf(tag(stem, ST.steel));
}
const shift = (g, at) => { g.translate(at[0], at[1], 0); const f = g.attributes.fin; for (let i = 0; i < f.count; i++) if (f.getZ(i) > 0.5 && f.getZ(i) < 2.5) f.setXY(i, f.getX(i) + at[0], f.getY(i) + at[1]); return g; };
/** A polished round head with a turned dimple. */
const dimpled = (at, r, z, add) => add(turned(at, [[0, z - 0.09], [r * 0.3, z - 0.035]], ST.steel, 28, { shade: 0.6 }), turned(at, [[r * 0.3, z - 0.035], [r * 0.36, z - 0.02], [r * 0.72, z - 0.02]], ST.head, 32), turned(at, [[r * 0.72, z - 0.02], [r * 0.95, z - 0.05], [r, z - 0.1], [r, z - 0.32]], ST.steel, 32, { least: 0.3 }));

// ---------------------------------------------------------------- what turns, each about its own axis
const wheelOf = (k, [z1, z0], hub, spokeW, more = []) => (add) => {
  const w = WHEELS[k];
  add(...flat(gear(w.tip, w.root, TEETH[k]), [z1, z0], ST.wheel, ST.flank, { bevel: 0, holeBevel: 0.032, holes: [...crossings(hub, w.rim, 5, spokeW, { phase: SPOKE[k] * DEG, steps: 14 }), ...(more.bore ? [ring(more.bore, 72)] : [])] }).map((g, i) => (i ? polish(g, w.root) : g)));
};
/** The walls and bevels of the crossings are polished; those of the teeth are cut metal. */
const polish = (g, root) => { const p = g.attributes.position, l = g.attributes.lift, c = g.attributes.color, f = g.attributes.fin; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getY(i)) < root - 0.04) { l.setX(i, 0.3); f.setW(i, 0.12); c.setXYZ(i, ...T.gold); } return g; };

function buildBarrel(k) {
  return (add) => {
    const w = WHEELS[k], c = H.barrelCover, foot = H.barrel[1] + 0.02;
    add(turned([0, 0], [[1.0, c], [w.cover - 0.1, c]], ST.cover, 160), turned([0, 0], [[w.cover - 0.1, c], [w.cover - 0.05, c - 0.02], [w.cover, c - 0.07]], ST.cone, 160), turned([0, 0], [[w.cover, c - 0.07], [w.cover, Z.teeth[0] + 0.01]], ST.flank, 160));
    add(...flat(gear(w.tip, w.root, TEETH[k], POINTED), Z.teeth, { ...ST.wheel, least: 0.2 }, ST.flank, { bevel: 0, holes: [ring(w.cover - 0.2, 96)] }));
    add(turned([0, 0], [[6.0, Z.teeth[1] + 0.01], [6.0, foot]], ST.flank, 120, { shade: 0.5 }), turned([0, 0], [[0.3, c + 0.05], [0.8, c + 0.05], [1.0, c - 0.01]], ST.steel, 40));
  };
}
const leaves = (n, tip, root, [z1, z0], turn = 0) => flat(gear(tip, root, [n, turn]), [z1, z0], ST.leaf, ST.leaf, { bevel: 0 });
const PARTS = {
  barrelLeft: buildBarrel('barrelLeft'), barrelRight: buildBarrel('barrelRight'),
  centre: (add) => { add(...flat(gear(CENTRE.tip, CENTRE.root, TEETH.centre), H.centre, { ...ST.leaf, least: 0.2 }, ST.leaf, { bevel: 0.02 })); add(turned([0, 0], [[0.3, -0.46], [0.9, -0.46], [0.95, -0.5]], ST.steel, 40)); },
  intermediate: (add) => {
    const w = WHEELS.intermediate, [z1, z0] = H.intermediate;
    add(...flat(gear(w.tip, w.root, TEETH.intermediate), [z1, z0], ST.wheel, ST.flank, { bevel: 0, holes: [ring(w.ring + 0.02, 64)], holeBevel: 0.02 }));
    add(turned([0, 0], [[0.74, z1 - 0.1], [0.74, z1 - 0.02], [0.76, z1], [w.ring - 0.03, z1], [w.ring, z1 - 0.03], [w.ring, z1 - 0.12]], { ...ST.dull, rough: 0.3, tone: T.grey, least: 0.16 }, 64));      // the ball bearing: its ring, balls and stud
    add(turned([0, 0], [[0.5, z1 - 0.13], [1.0, z1 - 0.13]], ST.dull, 40, { shade: 0.3, least: 0.08 }), turned([0, 0], [[0, z1 - 0.06], [0.08, z1 - 0.05], [0.5, z1 - 0.01]], ST.steel, 48, { kind: 1, rough: 0.2 }), turned([0, 0], [[0.5, z1 - 0.01], [0.58, z1 - 0.03], [0.6, z1 - 0.15]], ST.steel, 48));
    for (let i = 0; i < 7; i++) { const p = polar(0.668, i * 360 / 7 + 12); add(turned(p, [[0, z1 - 0.02], [0.04, z1 - 0.03], [0.066, z1 - 0.07], [0.066, z1 - 0.12]], ST.steel, 12, { least: 0.35 })); }
  },
  second: (add) => {
    const w = WHEELS.second, [z1] = H.second;
    wheelOf('second', H.second, w.hub, 0.42, { bore: 2.02 })(add);
    add(turned([0, 0], [[1.9, z1 - 0.09], [2.08, z1 - 0.09]], ST.dark, 64), turned([0, 0], [[1.72, z1], [1.985, z1]], ST.wheel, 96), turned([0, 0], [[1.985, z1], [2.0, z1 - 0.02], [2.0, z1 - 0.1]], ST.gold, 96));
    add(turned([0, 0], [[1.58, Z.dish], [1.61, Z.dish + 0.03], [1.72, z1]], ST.cone, 96), turned([0, 0], [[0.7, Z.dish], [1.58, Z.dish]], ST.wheel, 96), turned([0, 0], [[0.2, -0.45], [0.42, -0.45], [0.5, -0.5], [0.52, Z.dish]], ST.steel, 36));
  },
  third: (add) => {
    const [z1, z0] = H.third; wheelOf('third', H.third, 0.95, 0.42)(add);
    add(turned([0, 0], [[0.15, -0.45], [0.34, -0.45], [0.36, -0.5]], ST.steel, 32), ...leaves(12, 0.62, 0.42, [z0 + 0.01, H.second[1] - 0.06])); void z1;
  },
  fourth: (add) => {
    const [z1] = H.fourth; wheelOf('fourth', H.fourth, 1.15, 0.36)(add);
    add(turned([0, 0], [[0.95, z1 - 0.01], [0.95, Z.boss - 0.14], [0.9, Z.boss - 0.09]].reverse(), ST.gold, 64), turned([0, 0], [[0.4, Z.boss], [0.72, Z.boss], [0.9, Z.boss - 0.09]], ST.cone, 64), ...leaves(11, 0.44, 0.32, [-0.45, Z.boss - 0.02]));
  },
  escape: (add) => {
    const w = WHEELS.escape, steel = { ...ST.leaf, rough: 0.16, least: 0.2, tone: T.grey };
    add(...flat(clubs(w.tip, 1.9, w.teeth, 6), H.escape, steel, ST.leaf, { bevel: 0, holeBevel: 0.02, holes: crossings(0.6, 1.66, 5, 0.2, { phase: 0.4 }) }), ...leaves(8, 0.34, 0.22, [-0.9, H.escape[0] + 0.01]));
  },
};
/** The lever about its pivot, and its stones. */
function buildLever(add, stones) {
  const z = H.lever[0], piv = deep(JEWELS.pallet.at, z), local = (p) => { const q = deep(p, z); return [q[0] - piv[0], q[1] - piv[1], p[2]]; };
  add(...flat(curveThrough(LEVER.map(local), 3), H.lever, { ...ST.head, tone: T.grey, black: 0, least: 0.2 }, ST.steel, { bevel: 0.025 }), turned([0, 0], [[0.05, Z.leverBridge[1] + 0.02], [0.12, Z.leverBridge[1] + 0.02], [0.13, z]], ST.steel, 18));
  for (const s of STONES) { const g = plate([[-s.l / 2, -s.w / 2], [s.l / 2, -s.w / 2], [s.l / 2, s.w / 2], [-s.l / 2 + 0.08, s.w / 2]], { z0: Z.leverStone[1], z1: Z.leverStone[0], bevel: 0.015, steps: 1 }), at = local(s.at); for (const part of [g.top, g.edge]) { part.rotateZ(s.deg * DEG); part.translate(at[0], at[1], 0); stones(tag(part, { tone: RUBY.stone, rough: 0.06 }, { shade: s === STONES[1] ? 0.45 : (x) => (x > at[0] ? 0.55 : 1) })); } }
  return piv;
}
/** The Gyromax balance about its staff: rim, four arms that flare into it, four slit weights on their posts. */
function buildBalance(add) {
  const { outer: R, inner: r, arms, weightAt, weightR } = BALANCE, [z1, z0] = H.balance, o = [0, 0], [a1, a0] = Z.arm;
  // NOT IN DIMS: the rim's top [R] on the calibre picture and the macros: a satin flat 4.0 to 4.14, a broad polished chamfer inside it, a fine one outside
  add(turned(o, [[4.0, z1], [R - 0.045, z1]], ST.balance, 144, { kind: 1, rough: 0.2, least: 0.24 }), turned(o, [[R - 0.045, z1], [R - 0.012, z1 - 0.014], [R, z1 - 0.045]], ST.balance, 144, { least: 0.34 }), turned(o, [[R, z1 - 0.045], [R, z0]], ST.balance, 144));
  add(turned(o, [[r + 0.05, z1 - 0.18], [r + 0.13, z1 - 0.128], [r + 0.26, z1 - 0.04], [4.0, z1]], ST.cone, 144), turned(o, [[r + 0.05, z0], [r + 0.05, z1 - 0.18]], ST.balance, 144, { shade: 0.7 }));
  const half = [[0.3, 0.24], [1.6, 0.235], [2.4, 0.255], [2.75, 0.31], [3.05, 0.41], [3.3, 0.56], [3.48, 0.77], [3.6, 1.0], [3.78, 1.12]];       // [R] an arm's half width by radius
  for (const a of arms) {
    const at = polar(weightAt, a), side = [...half, ...half.map(([x, y]) => [x, -y]).reverse()].map(([x, y]) => polar(Math.hypot(x, y), a + Math.atan2(y, x) / DEG));
    add(...flat(side, Z.arm, { ...ST.arm, at: [Math.cos(a * DEG), Math.sin(a * DEG)] }, { ...ST.balance, least: 0.62 }, { bevel: 0.05, steps: 2 }));
    const cut = a - 75, c = Math.acos(0.3 / weightR) / DEG, w = 0.045, h = 0.17, open = Math.asin(w / h) / DEG;      // [R] the slit's way in all four, and the flat it runs out in
    const e = (x, y) => { const q = polar(Math.hypot(x, y), cut + Math.atan2(y, x) / DEG); return [at[0] + q[0], at[1] + q[1]]; };
    add(...flat([...bow(weightR, cut + c, cut + 360 - c, at, 9), e(0.3, -w), ...bow(h, cut + 360 - open, cut + open, at, 24), e(0.3, w)], [Z.weight, a1 - 0.01], { ...ST.balance, rough: 0.07, least: 0.13 }, { ...ST.balance, least: 0.7 }, { bevel: 0.05, steps: 2 }));
    add(turned(at, [[0, Z.post], [0.06, Z.post - 0.006], [0.11, Z.post - 0.03], [0.13, Z.post - 0.07], [0.13, a1]], ST.balance, 20, { least: 0.4 }), turned(at, [[0.1, a1 + 0.004], [0.2, a1 + 0.004]], ST.dark, 20, { tone: T.wheel, shade: 0.25 }));
  }
  add(turned(o, [[0.1, -0.44], [0.24, -0.44], [0.26, -0.48], [0.26, a1]], ST.steel, 28), turned(o, [[0.26, a1 + 0.03], [0.52, a1 + 0.03], [0.55, a1], [0.55, a0]], ST.balance, 40));
}
/** The Spiromax spring: silicon, flat, its last coil standing out and thicker. hold: the share of the swing each point takes, 1 at the staff. */
function balanceSpring() {
  const pos = [], nor = [], hold = [], [z1, z0] = Z.spring, turns = 11.5, end = 249, n = 900, a0 = end - 360 * turns;
  const at = (i) => { const t = i / n, a = a0 + (end - a0) * t, left = end - a, out = left < 95 ? 1 - left / 95 : 0, thick = Math.exp(-(((left - 52) / 26) ** 2)); return [a, 0.42 + 1.37 * t + 0.41 * out * out * (3 - 2 * out) + 0.03 * thick, 0.034 + 0.05 * thick, 1 - t]; };
  const side = [[-1, 0, -1, 0], [-1, 1, -1, 0], [-1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 0], [1, 0, 1, 0]];
  const put = (i, k) => { const [a, r, w, h] = at(i), [s, u, nr, nz] = side[k], c = Math.cos(a * DEG), d = Math.sin(a * DEG), R = r + s * w / 2; pos.push(R * c, R * d, u ? z1 : z0); nor.push(nr * c, nr * d, nz); hold.push(h); };
  for (let i = 0; i < n; i++) for (const k of [0, 2, 4]) { put(i, k); put(i, k + 1); put(i + 1, k + 1); put(i, k); put(i + 1, k + 1); put(i + 1, k); }
  const g = tag(mesh3(pos, nor), ST.silicon); g.setAttribute('hold', new THREE.Float32BufferAttribute(hold, 1));
  return g;
}

// ---------------------------------------------------------------- checks
/** The discs that turn or lie over each other: [name, axis, radius, top, foot]. meshing: pairs whose teeth stand in one another. */
export function discs(h = H, z = Z) {
  const W = WHEELS, J = JEWELS, d = (n, at, r, [a, b]) => [n, at, r, a, b], out = [d('winding wheel', W.winding.at, W.winding.tip, h.winding), d('steel wheel', SETWHEEL.at, SETWHEEL.tip, h.ratchet), d('centre pinion', W.centre.at, CENTRE.tip, h.centre),
    d('intermediate wheel', W.intermediate.at, W.intermediate.tip, h.intermediate), d('second wheel', W.second.at, W.second.tip, h.second), d('third wheel', W.third.at, W.third.tip, h.third), d('fourth wheel', W.fourth.at, W.fourth.tip, h.fourth),
    d('fourth wheel\'s boss', W.fourth.at, 0.95, [z.boss, h.fourth[0]]), d('escape wheel', W.escape.at, W.escape.tip, h.escape), d('balance rim', BALANCE.at, BALANCE.outer, h.balance), d('balance spring', BALANCE.at, 2.26, z.spring), d('balance arms', BALANCE.at, BALANCE.inner, z.arm)];
  for (const k of ['barrelLeft', 'barrelRight']) out.push(d(`${k} cover`, W[k].at, W[k].cover, [h.barrelCover, z.teeth[0]]), d(`${k} teeth`, W[k].at, W[k].tip, [z.teeth[0], h.barrel[1]]), d(`${k} ratchet`, W[k].at, W.ratchet.tip, h.ratchet));
  out.push(d('lever bridge', deep(J.pallet.at, z.leverBridge[0]), 0.5, z.leverBridge), d('stud plate and arm', [6.45, -10.75], 1.2, [z.studPlate[0], z.studArm[1]]));
  return out;
}
const TOGETHER = ['centre pinion|barrelLeft teeth', 'centre pinion|barrelRight teeth', 'centre pinion|intermediate wheel', 'winding wheel|barrelLeft ratchet', 'winding wheel|barrelRight ratchet', 'steel wheel|barrelLeft ratchet', 'balance rim|balance spring', 'balance rim|balance arms', 'fourth wheel|fourth wheel\'s boss'];
/** Failures as text: parts that pass over each other keep 0.03, none stands out of the movement's room. built: [name, top, foot] of the meshes. */
export function checkTrain({ list = discs(), built = [], h = H } = {}) {
  const bad = [];
  for (let i = 0; i < list.length; i++) {
    const [n, p, r, a, b] = list[i];
    if (a > h.bridgeUnder - 0.03 && n !== 'stud plate and arm') bad.push(`the ${n} touches the bridges over it (${a})`);
    for (let k = i + 1; k < list.length; k++) {
      const [m, q, s, c, d] = list[k]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= r + s || n.split(' ')[0] === m.split(' ')[0] && n.startsWith('barrel') || TOGETHER.includes(`${n}|${m}`) || TOGETHER.includes(`${m}|${n}`)) continue;
      const gap = Math.max(b - c, d - a); if (gap < 0.03 - 1e-6) bad.push(`the ${n} and the ${m} pass ${gap.toFixed(3)} mm apart, less than 0.03`);
    }
  }
  for (const [n, top, foot] of built) { if (!(top <= 0.12)) bad.push(`${n} stands ${top.toFixed(3)} mm over the bridges' faces`); if (!(foot >= h.plate - 1e-4)) bad.push(`${n} reaches ${foot.toFixed(3)}, below the plate`); }
  return bad;
}

// ---------------------------------------------------------------- all of it
/** Where everything stands at a moment, in degrees from the picture's pose, anticlockwise as the back shows it. */
export function poseAt(date) {
  const b = beat(date, BALANCE.hz), n = b.beats + b.step, s = n / (2 * BALANCE.hz), centre = s * 0.1, side = b.beats % 2 ? 1 : -1;      // seconds; the seconds hand goes round in 60, eight steps to each
  return { fourth: (s * 6) % 360, third: (-s * 6 / 8) % 360, second: (centre * 24 / 20) % 360, intermediate: (-centre * 24 / 26) % 360, centre: centre % 360, barrelLeft: (-centre * 24 / 106) % 360, barrelRight: (-centre * 24 / 106) % 360,
    escape: (-n * 9) % 360, lever: LEVERSWING * (side * (2 * b.step - 1) - 1) / 2, balance: b.swing * BALANCE.swing };
}
const LEVERSWING = 9;      // [E] degrees from bank to bank

export function buildTrain({ frozen = false, report }) {
  const group = new THREE.Group(), shade = shadeMap(), turning = {};
  /** One mesh of a part's pieces. */
  const mesh = (name, list, material, at = [0, 0]) => {
    const m = new THREE.Mesh(merge(list), material); m.name = name; m.position.set(at[0], at[1], 0); material.userData.seat.set(at[0], at[1], 0);
    m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };
  const still = [], stones = []; buildStill((...g) => still.push(...g), (...g) => stones.push(...g));
  mesh('screws, settings and steel parts', still, metal(shade)); mesh('rubies', stones, ruby(shade));
  for (const [k, make] of Object.entries(PARTS)) { const l = []; make((...g) => l.push(...g)); turning[k] = [mesh(`${k} wheel`, l, metal(shade), WHEELS[k].at)]; }
  { const l = [], s = [], at = buildLever((...g) => l.push(...g), (...g) => s.push(...g)); turning.lever = [mesh('lever', l, metal(shade), at), mesh('pallet stones', s, ruby(shade), at)]; }
  { const l = []; buildBalance((...g) => l.push(...g)); turning.balance = [mesh('balance', l, metal(shade), BALANCE.at)]; }
  const spring = mesh('balance spring', [balanceSpring()], metal(shade, { spring: true }), BALANCE.at); spring.frustumCulled = false;

  const built = group.children.map((m) => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [m.name, b.max.z, b.min.z]; });
  for (const b of built) if (b[0].startsWith('screws')) b[2] = Math.min(...still.map((g) => { g.computeBoundingBox(); return g.boundingBox; }).filter((q) => q.min.x > -15.15).map((q) => q.min.z));      // the stem lies in the plate, below its face
  if (report) report.warnings.push(...checkTrain({ built }).map((t) => `movement train: ${t}`));

  const tick = (date) => {
    if (frozen) return;
    const p = poseAt(date);
    for (const [k, list] of Object.entries(turning)) for (const m of list) { m.rotation.z = p[k] * DEG; m.material.userData.seat.z = p[k] * DEG; }
    spring.material.userData.twist.value = p.balance * DEG;
  };
  return { group, tick, dispose: () => shade.dispose() };
}
