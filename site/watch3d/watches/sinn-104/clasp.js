// The Sinn 104's quick-adjust folding clasp, closed. It lies between the outer pins of the last two pads (band.js, `clasp`).
//
// From the outside in: the cover, a channel with two side walls; the toothed slide that carries the 12 o'clock half's knuckle;
// the bridge screwed between the walls over it, with the raised piece one presses to let the slide run; then, level with the
// walls' lower edge, the frame that belongs to the 6 o'clock half, with the folding blade lying in its window. The blade is
// hinged to the cover at the push buttons and to the frame at its far end. The push buttons' barrels carry the two catches
// that hold the frame by the narrow end of its window.
//
// Every part is drawn flat, in (x, s, d), and bent to the wrist by at(): x across, s along the band from the cover's
// 6 o'clock end as seen from outside, d the depth under the cover's outer face. The whole is then laid on the loop by a
// rotation, x running towards 9 o'clock.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea, roundPoly } from '../../kit/geo.js';
import { CLASP } from './dims.js';
import { solveBand } from './band.js';
import { BRACELET, flankScrew, hexSocket, makeBag, patch, place, sheet, turned } from './bracelet.js';
import { script } from './script.js';

const T = BRUSH_TILE, W = CLASP.width / 2, IN = CLASP.inner / 2, L = CLASP.length, R = CLASP.radius;

/** Depths under the cover's outer face, mm, [E]: they share out the 5.0 of the walls. */
const Z = { cover: 1.1, slide: [1.22, 2.1], tooth: 1.7, bridge: [2.2, 2.95], push: 3.65, blade: [3.75, 4.7], frame: [3.7, 4.9], pin: 2.65 };
/** Places along the clasp from its 6 o'clock end, mm. [R] off the dealer's two pictures and Teddy Baldassarre 5, scaled to the cover's 41.8. */
const S = {
  over: 3.2,                       // the cover runs this far past the frame's pin: 1.5 past the joint on the flat picture
  screws: [5.9, 13.3, 26.8, 35.1], screwD: 2.35,   // four slotted screws a side: two hold a button's barrel, two the bridge
  bridge: [26, 36.4], push: [29.8, 32.8], pushX: 3.1,
  frameEnd: 38.6, pocket: [7.7, 11.6], window: [11.6, 30.9], small: [33.5, 36.9], hinge: 37.75,
  frameX: 8.4, windowX: 4.6, pocketX: 2.9, bladeX: 4.15,
  slide: 17, slideX: 8.7, teeth: [20.4, 34.4], teethX: 6.6,
};
const KNUCKLE = 1.48;     // [E] radius of the slide's and the frame's round ends about their pins
const EDGE = 0.5;         // [R] the cover's rounded edges
const HIDE = BRACELET.padWidth / 2 + 0.2;   // the arms begin here, beside the pad

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n));
const mix = (a, b, t) => a + (b - a) * t;

// The bend. The pins lie Z.pin deep on a circle round the same centre as the cover.
const half = BRACELET.claspPins / 2, mid = S.over + half, centre = Math.sqrt((R - Z.pin) ** 2 - half * half);
const turnAt = (s) => Math.asin((s - mid) / (R - Z.pin));
const at = (x, s, d) => { const a = turnAt(s); return [x, (R - d) * Math.sin(a), (R - d) * Math.cos(a) - centre]; };
/** A vertex: its place, its normal as (across, along, outward) and its grey. The grain runs along the clasp. */
const vert = (x, s, d, nx, ns, no, g) => { const a = turnAt(s), c = Math.cos(a), k = Math.sin(a); return [...at(x, s, d), nx, ns * c + no * k, no * c - ns * k, (s + 211) / T, (x + d) / T, g]; };

/** Outline points no further apart along the band than `max`, so that a long straight edge bends with the clasp. */
const cut = (poly, max = 1.5) => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.ceil(Math.abs(q[1] - p[1]) / max)); return steps(0, 1, n).slice(0, -1).map(t => [mix(p[0], q[0], t), mix(p[1], q[1], t)]); });
const wound = (poly, ccw) => ((polyArea(poly) > 0) === ccw ? poly : [...poly].reverse());
/** The way out of the steel at both ends of every edge of an outline with the steel on its left: shared at a soft corner. */
function wayOut(poly) {
  const n = poly.length, dir = poly.map((p, i) => { const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  const joined = (a, b) => (a[0] * b[0] + a[1] * b[1] > 0.78 ? [a[0] + b[0], a[1] + b[1]].map((v, _, m) => v / Math.hypot(...m)) : null);
  return dir.map((d, i) => [joined(dir[(i + n - 1) % n], d) || d, joined(d, dir[(i + 1) % n]) || d]);
}

/** A flat part: an outline [x, s] with holes, from depth d0 to d1, its edges broken by e. grey: [outer face, edge, wrist face]. */
function plate(outline, holes, d0, d1, { e = 0.1, grey = [0.6, 0.6, 1] } = {}) {
  const loops = [wound(cut(outline), true), ...holes.map(h => wound(cut(h), false))], inner = loops.map(p => insetPoly(p, e)), list = [];
  for (const [d, no, g] of [[d0, 1, grey[0]], [d1, -1, grey[2]]]) list.push(sheet(inner[0], inner.slice(1), (x, s) => vert(x, s, d, 0, 0, no, g), { max: 1.6, weigh: [0, 1] }));
  loops.forEach((p, k) => {
    const out = wayOut(p), q = inner[k], n = p.length;
    p.forEach((a, i) => {
      const j = (i + 1) % n, ends = [[a, q[i], out[i][0]], [p[j], q[j], out[i][1]]];
      list.push(patch(2, 2, (u, v) => { const [o, c, m] = ends[u]; return v ? vert(o[0], o[1], d0 + e, m[0], m[1], 1, grey[1]) : vert(c[0], c[1], d0, m[0], m[1], 1, grey[0]); }));
      list.push(patch(2, 2, (u, v) => { const [o, , m] = ends[u]; return vert(o[0], o[1], v ? d1 - e : d0 + e, m[0], m[1], 0, grey[1]); }));
      list.push(patch(2, 2, (u, v) => { const [o, c, m] = ends[u]; return v ? vert(c[0], c[1], d1, m[0], m[1], -1, grey[2]) : vert(o[0], o[1], d1 - e, m[0], m[1], -1, grey[1]); }));
    });
  });
  return list;
}

/** A bar across the clasp: a side profile [s, d] pushed from x0 to x1, its ends broken by e. */
function bar(profile, x0, x1, { e = 0.12, grey = 0.9, ends = grey, holes = [] } = {}) {
  const p = wound(profile.map(([s, d]) => at(0, s, d).slice(1)), true), out = wayOut(p), q = insetPoly(p, e), n = p.length, list = [];
  const v = (x, y, z, nx, ny, nz, g) => [x, y, z, nx, ny, nz, (y + 211) / T, (x + z) / T, g];
  p.forEach((a, i) => {
    const j = (i + 1) % n, two = [[a, q[i], out[i][0]], [p[j], q[j], out[i][1]]];
    const rows = [[x0, 1, -1], [x0 + e, 0, -1], [x0 + e, 0, 0], [x1 - e, 0, 0], [x1 - e, 0, 1], [x1, 1, 1]];
    for (const r of [0, 2, 4]) list.push(patch(2, 2, (u, w) => { const [o, c, m] = two[u], [x, inside, nx] = rows[r + w], y = inside ? c : o; return v(x, y[0], y[1], nx, m[0], m[1], grey); }));
  });
  for (const [x, nx] of [[x0, -1], [x1, 1]]) list.push(sheet(q, holes, (y, z) => v(x, y, z, nx, 0, 0, ends)));
  return list;
}

const box = (x, s0, s1, r = 0.4) => roundPoly([[-x, s0], [x, s0], [x, s1], [-x, s1]], r, 5);
const round = (s, d, r, a0 = 0, a1 = 2 * Math.PI, n = 24) => steps(a0, a1, n).map(a => [s + r * Math.cos(a), d + r * Math.sin(a)]);
const ringAt = (c, r, n = 26) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return [c[1] + r * Math.cos(a), c[2] + r * Math.sin(a)]; });

/** The lower edge of a side wall, as [s, d]: a wide round at the 6 o'clock end, a slant at the other. [R] the dealer's picture 1. */
const ROLL = 0.35;   // [E] the cover's 6 o'clock end is rounded over less than its other edges
const LIP = [
  [0, EDGE + ROLL + 0.01],
  ...steps(0, Math.PI / 2, 10).map(a => [4.6 * (1 - Math.cos(a)), Z.cover + (CLASP.depth - Z.cover) * Math.sin(a)]),
  ...steps(4.6, L - 5, 22).slice(1).map(s => [s, CLASP.depth]),
  ...roundPoly([[L - 5, CLASP.depth, 0], [L - 4.3, CLASP.depth, 0.9], [L, Z.cover, 0], [L - 5, Z.cover, 0]], 0, 6).slice(1, -1),
  [L, 2 * EDGE + 0.01],
];

function addCover(bag) {
  const roll = ROLL, s0 = roll, s1 = L - EDGE, name = script('sinn', CLASP.scriptW);
  // Sinn reads with its tops towards the 6 o'clock end; x runs towards 9 o'clock, so both axes turn round: no mirror.
  const letters = name.map(o => o.pts.map(([x, y]) => [-x, CLASP.script - y])), flatX = W - EDGE, deep = 0.13;
  bag.add('brushed', sheet(cut([[-flatX, s0], [flatX, s0], [flatX, s1], [-flatX, s1]]), letters.filter((_, i) => !name[i].hole), (x, s) => vert(x, s, 0, 0, 0, 1, 1), { max: 1.6, weigh: [0.1, 1] }));
  letters.forEach((pts, i) => {
    if (name[i].hole) return;
    const p = wound(pts, false), out = wayOut(p), n = p.length;
    bag.add('blasted', sheet(p, [], (x, s) => vert(x, s, deep, 0, 0, 1, 0.42), { max: 1.6, weigh: [0.1, 1] }));
    // A STATED TRICK: the engraving's upright walls are shaded as if they leaned back, as a cutter leaves them, so they catch light.
    p.forEach((a, k) => { const b = p[(k + 1) % n]; bag.add('polished', patch(2, 2, (u, v) => { const q = u ? b : a, m = out[k][u]; return vert(q[0], q[1], v * deep, m[0], m[1], 0.8, v ? 0.5 : 0.95); })); });
  });
  // the skin's section from edge to edge: [x, d, nx, no]
  const side = (k) => steps(0, Math.PI / 2, 6).map(a => [k * (flatX + EDGE * Math.sin(a)), EDGE * (1 - Math.cos(a)), k * Math.sin(a), Math.cos(a)]);
  const along = steps(s0, s1, 28);
  for (const k of [-1, 1]) { const q = side(k); bag.add('brushed', patch(along.length, q.length, (i, j) => vert(q[j][0], along[i], q[j][1], q[j][2], 0, q[j][3], 1))); }
  const section = [...side(-1).reverse(), ...steps(-flatX, flatX, 6).slice(1, -1).map(x => [x, 0, 0, 1]), ...side(1)];
  for (const [end, k, r] of [[0, -1, roll], [L, 1, EDGE]]) {
    bag.add('brushed', patch(6, section.length, (i, j) => { const a = Math.PI / 2 * i / 5, [x, d, nx, no] = section[j], c = Math.cos(a), n = Math.sin(a); return vert(x, end - k * r * (1 - n), d + r * (1 - c), nx * c, k * n, no * c, 1); }));
    bag.add('brushed', patch(2, section.length, (i, j) => { const [x, d] = section[j]; return vert(x, end, i ? (Math.abs(x) > IN ? EDGE + r + 0.02 : Z.cover + 0.02) : d + r, 0, k, 0, i ? 0.8 : 1); }));
  }
  // Walls, their lower edges broken, from nothing at both ends. The outer face is flat, so it is cut in the plane, with true round holes for the screws and the button.
  const wide = LIP.map((_, i) => 0.2 * Math.min(1, i / 3, (LIP.length - 1 - i) / 2)), yz = (s, d) => at(0, s, d).slice(1), end = (e0, k, r) => steps(0, Math.PI / 2, 5).map(a => [e0 - k * r * (1 - Math.sin(a)), EDGE + r * (1 - Math.cos(a))]);
  const lipOut = LIP.map((p, i) => { const a = LIP[Math.max(0, i - 1)], b = LIP[Math.min(LIP.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const upper = LIP.map((p, i) => [p[0] - lipOut[i][0] * wide[i], p[1] - lipOut[i][1] * wide[i]]);
  const face = [...end(0, -1, roll), ...upper, ...end(L, 1, EDGE).reverse(), ...[...along].reverse().slice(1, -1).map(s => [s, EDGE])].map(p => yz(...p));
  const holes = [...S.screws.map(s => ringAt(at(0, s, S.screwD), 1.03)), ringAt(at(0, CLASP.button, S.screwD), CLASP.buttonR + 0.1)];
  for (const k of [-1, 1]) {
    bag.add('brushed', sheet(face, holes, (y, z) => [k * W, y, z, k, 0, 0, (y + 211) / T, z / T, 1]));
    const across = [[W, 0, 0, 1, 0], [W, -0.3, 0.7, 0.71, 0.71], [W, -1, 1, 0, 1], [IN, 1, 1, 0, 1], [IN, 0.3, 0.7, -0.71, 0.71], [IN, 0, 0, -1, 0]];
    bag.add('brushed', patch(LIP.length, 6, (i, j) => { const [x0, dx, up, nx, nd] = across[j], o = lipOut[i], x = x0 + dx * wide[i], h = up * wide[i]; return vert(k * x, upper[i][0] + o[0] * h, upper[i][1] + o[1] * h, k * nx, nd * o[0], -nd * o[1], 1); }));
    bag.add('blasted', patch(LIP.length, 5, (i, j) => vert(k * IN, upper[i][0], mix(Z.cover, Math.max(Z.cover, upper[i][1]), j / 4), -k, 0, 0, mix(0.4, 0.85, j / 4))));
    for (const s of S.screws) { const c = at(k * W, s, S.screwD); for (const g of slotScrew(c, k, 0.4 + s * 1.7)) bag.add('brushed', g); }
    const c = at(k * W, CLASP.button, S.screwD), b = CLASP.buttonR, out = CLASP.buttonOut;
    bag.add('polished', turned([[0, out], [b - 0.28, out], [b - 0.08, out - 0.08], [b, out - 0.28], [b, 0.05], [b, -0.5, 0.25]], c, k, { segs: 40 }));
    bag.add('blasted', turned([[b, -0.45, 0.25], [b + 0.1, -0.45, 0.25], [b + 0.1, 0, 0.5]], c, k, { segs: 40 }));
  }
  bag.add('blasted', patch(along.length + 2, 9, (i, j) => { const x = mix(-IN, IN, j / 8), s = mix(0, L, i / (along.length + 1)); return vert(x, s, Z.cover, 0, 0, -1, mix(0.62, 0.42, Math.abs(j / 4 - 1) ** 3)); }));
}

/** A slotted screw let into a wall. */
function slotScrew(c, sx, turn) {
  const r = 0.94, w = 0.17, sink = -0.08, low = -0.34, ca = Math.cos(turn), sa = Math.sin(turn), a0 = Math.asin(w / r);
  const spin = (a, b) => [c[1] + a * ca - b * sa, c[2] + a * sa + b * ca], X = (d) => c[0] + sx * d, v = (d, y, z, nx, ny, nz, g) => [X(d), y, z, nx, ny, nz, y / T, z / T, g];
  const list = [turned([[r - 0.02, -0.4, 0.25], [1.03, -0.4, 0.25], [1.03, 0, 0.6]], c, sx, { segs: 26 })];
  for (const k of [1, -1]) {
    const seg = steps(a0, Math.PI - a0, 14).map(a => spin(r * Math.cos(a), k * r * Math.sin(a)));
    list.push(sheet(seg, [], (y, z) => v(sink, y, z, sx, 0, 0, 0.92)));
    const p = [spin(r * Math.cos(a0), k * w), spin(-r * Math.cos(a0), k * w)];
    list.push(patch(2, 2, (i, j) => v(j ? low : sink, ...p[i], 0, k * sa, -k * ca, 0.35)));
  }
  const slot = [spin(r, -w), spin(r, w), spin(-r, w), spin(-r, -w)];
  list.push(sheet(slot, [], (y, z) => v(low, y, z, sx, 0, 0, 0.25)));
  return list;
}

/** The slide: a plate under the cover with the last joint's knuckle, and the pocket whose toothed ends give the six stops. */
function addSlide(bag) {
  const s1 = S.over + 2 * half, stop = s1 - 1.95;   // its pin; the plate ends short of the pad between the knuckle's two barrels
  const body = roundPoly([[-S.slideX, S.slide, 0.8], [S.slideX, S.slide, 0.8], [S.slideX, s1, 0], [HIDE + 0.05, s1, 0], [HIDE + 0.05, stop, 0.6], [-HIDE - 0.05, stop, 0.6], [-HIDE - 0.05, s1, 0], [-S.slideX, s1, 0]], 0, 5);
  // [M] six stops 2.05 apart: seven teeth on each side
  const tooth = (k) => steps(0, 5, 5).flatMap(i => { const s = S.teeth[0] + 0.95 + i * 2.05; return steps(0, Math.PI, 7).map(a => [k * (S.teethX + 0.72 * Math.sin(a)), s + 0.1 + 0.85 * (1 - Math.cos(a))]); });
  const pocket = [[-S.teethX, S.teeth[0]], [S.teethX, S.teeth[0]], ...tooth(1), [S.teethX, S.teeth[1]], [-S.teethX, S.teeth[1]], ...tooth(-1).reverse()];
  for (const g of plate(body, [], Z.slide[0], Z.tooth, { grey: [0.5, 0.6, 0.55] })) bag.add('blasted', g);
  for (const g of plate(body, [pocket], Z.tooth - 0.02, Z.slide[1], { e: 0.08, grey: [0.5, 0.45, 0.8] })) bag.add('blasted', g);
  addKnuckle(bag, s1, true);
}

/** The two barrels of an outer pin, one each side of the pad. */
function addKnuckle(bag, s, screwed) {
  const c = at(0, s, Z.pin), wide = BRACELET.widthClasp / 2;
  for (const k of [-1, 1]) {
    const from = [k * HIDE, c[1], c[2]], w = wide - HIDE, face = screwed ? 1.03 : 0;
    bag.add('brushed', turned([[face, w], [KNUCKLE - 0.13, w], [KNUCKLE, w - 0.13], [KNUCKLE, 0.1], [KNUCKLE - 0.1, 0]], from, k, { segs: 40 }));
    bag.add('brushed', turned([[0, 0, 0.5], [KNUCKLE - 0.1, 0, 0.5]], from, -k, { segs: 40 }));
    if (screwed) bag.add('brushed', flankScrew([k * wide, c[1], c[2]], k));
  }
}

/** The bridge over the slide, screwed to both walls, and the rectangular piece that is pressed to free the slide. */
function addBridge(bag) {
  for (const g of plate(cut(box(IN + 0.15, ...S.bridge, 0.1)), [], ...Z.bridge, { e: 0.28, grey: [0.5, 0.7, 0.8] })) bag.add('blasted', g);
  for (const g of plate(box(S.pushX, ...S.push, 0.35), [], Z.bridge[1] - 0.2, Z.push, { e: 0.14, grey: [0.5, 0.7, 0.95] })) bag.add('blasted', g);
}

/** The frame: the 6 o'clock half ends in it. Its window is narrow where the catches hold it. */
function addFrame(bag) {
  const s0 = S.over, X = S.frameX, wx = S.windowX, p = S.pocketX, [a, b] = S.pocket, [, w1] = S.window, foot = s0 + 1.95;
  const outline = roundPoly([[-X, s0 + 1, 0], [-HIDE - 0.05, s0 + 1, 0], [-HIDE - 0.05, foot, 0.3], [HIDE + 0.05, foot, 0.3], [HIDE + 0.05, s0 + 1, 0], [X, s0 + 1, 0], [X, S.frameEnd, 0.7], [-X, S.frameEnd, 0.7]], 0, 5);
  const ear = (k) => [[k * p, a, 0.25], [k * p, a + 0.8, 0.2], [k * (p + 0.45), a + 1.2, 0.35], [k * (p + 0.45), b - 1.0, 0.35], [k * p, b - 0.6, 0.2], [k * p, b, 0.12], [k * wx, b, 0.12], [k * wx, w1, 0.2]];
  // The window runs on past the strip across it, which is a thinner piece of its own: the blade is milled away to pass over it.
  const open = roundPoly([...ear(1).slice(0, -1), [wx, S.small[1], 0.2], [-wx, S.small[1], 0.2], ...ear(-1).slice(0, -1).reverse()], 0.2, 4);
  for (const g of plate(outline, [open], ...Z.frame, { e: 0.12, grey: [0.5, 0.8, 1] })) bag.add('brushed', g);
  for (const g of plate([[-wx - 0.3, w1], [wx + 0.3, w1], [wx + 0.3, S.small[0]], [-wx - 0.3, S.small[0]]], [], 4.35, Z.frame[1] - 0.01, { e: 0.08, grey: [0.5, 0.8, 1] })) bag.add('brushed', g);
  addKnuckle(bag, s0, false);
  // From each barrel down to the plate, and in its flank the ends of the two pins that hold the pad ([R] the dealer's picture 1).
  for (const k of [-1, 1]) {
    const x = [k * HIDE, k * BRACELET.widthClasp / 2].sort((q, r) => q - r), neck = [[s0 - 0.9, Z.pin + 1.05], [s0 - 0.2, Z.frame[1] - 0.45], [s0 + 0.5, Z.frame[1]], [s0 + 2.4, Z.frame[1]], [s0 + 2.4, Z.pin - 0.3], [s0 + 1, Z.pin - 0.9], [s0, Z.pin]];
    for (const g of bar(neck, ...x, { grey: 0.95 })) bag.add('brushed', g);
    for (const [ds, d] of [[-0.35, Z.pin - 0.25], [0.55, Z.pin + 0.75]]) bag.add('blasted', turned([[0, 0.012, 0.25], [0.3, 0.012, 0.25]], at(k * BRACELET.widthClasp / 2, s0 + ds, d), k, { segs: 16 }));
    bag.add('blasted', turned([[0, 0.012, 0.8], [0.42, 0.012, 0.8], [0.5, 0.012, 0.3]], at(k * X, S.hinge, mix(...Z.frame, 0.5)), k, { segs: 20 }));
  }
}

/** The blade in the frame's window, its two hinges, and the push buttons' barrels with their catches. */
function addBlade(bag) {
  const x = S.bladeX, [d0, d1] = Z.blade, b = S.window[0] + 0.7, e = S.hinge - 0.1, thin = d0 + 0.5, neck = 1.15;
  const outline = roundPoly([[-neck, CLASP.button, 0], [neck, CLASP.button, 0], [neck, b, 0.3], [x, b, 0.3], [x, e, 0], [-x, e, 0], [-x, b, 0.3], [-neck, b, 0.3]], 0, 5);
  for (const g of plate(outline, [], d0, thin, { e: 0.08, grey: [0.5, 0.6, 0.75] })) bag.add('blasted', g);
  for (const [p, q] of [[b + 1.6, S.window[1] - 0.45], [S.small[0] + 0.45, e]]) for (const g of plate(box(x, p, q, 0.05), [], thin - 0.1, d1, { e: 0.12, grey: [0.5, 0.75, 1] })) bag.add('blasted', g);
  const tube = (s, d, r, w, g) => { for (const q of bar(round(s, d, r, 0, 2 * Math.PI, 20).slice(0, -1), -w, w, { e: 0.08, grey: g })) bag.add('blasted', q); };
  tube(S.hinge, mix(...Z.frame, 0.5), 0.62, S.windowX + 0.2, 0.85);
  tube(CLASP.button, d0 + 0.2, 0.55, 2.6, 0.7);
  for (const k of [-1, 1]) {
    const c = at(k * 2.55, CLASP.button, S.screwD);
    bag.add('blasted', turned([[1.18, IN - 2.4, 0.6], [1.18, 0, 0.6]], c, k, { segs: 28 }));
    bag.add('blasted', turned([[0, 0, 0.5], [1.18, 0, 0.6]], c, -k, { segs: 28 }));
    const q = [k * 1.4, k * 2.65].sort((m, n) => m - n), s = CLASP.button;
    for (const g of bar([[s - 0.75, S.screwD], [s + 0.75, S.screwD], [s + 0.75, 4.45], [s + 0.4, 4.75], [s - 0.75, 4.75]], ...q, { grey: 0.85 })) bag.add('blasted', g);
  }
}

export function buildClasp({ M, F = {}, report = {} }) {
  report.warnings ||= [];
  const band = solveBand(BRACELET), bag = makeBag(report, 'clasp');
  addCover(bag); addSlide(bag); addBridge(bag); addFrame(bag); addBlade(bag);

  const group = new THREE.Group(), body = new THREE.Group();
  // The insides are bead blasted on every photograph: matt, no grain. Polished steel made rough, and a copy, not the shared one.
  const blasted = (F.pad || M.polishedAO).clone();
  blasted.envMap = null; blasted.roughness = 0.46; blasted.vertexColors = true;
  delete blasted.userData.sparkle;                            // matt: the display case picks its soft room by itself
  if (M.polished && M.polished.color) blasted.color.copy(M.polished.color).multiplyScalar(0.6);   // blasting greys the steel
  body.add(bag.mesh('brushed', M.brushedAO, 'clasp'), bag.mesh('blasted', blasted, 'clasp, inside'), bag.mesh('polished', F.steelAO || M.polishedAO, 'push buttons'));
  body.applyMatrix4(place({ a: band.clasp.b, b: band.clasp.a, th: band.clasp.th + Math.PI, half: 1 }));
  group.name = 'clasp';
  group.add(body);
  selfCheck(band, report);
  return { group, dispose: () => blasted.dispose() };
}

/** The clasp must meet the two pins of the loop, and the band must clear the cover it runs under. */
function selfCheck(band, report) {
  const fail = (text) => report.warnings.push(`clasp: ${text}`), m = place({ a: band.clasp.b, b: band.clasp.a, th: band.clasp.th + Math.PI, half: 1 });
  for (const [s, pin, name] of [[S.over, band.clasp.b, '6'], [S.over + 2 * half, band.clasp.a, '12']]) {
    const p = new THREE.Vector3(...at(0, s, Z.pin)).applyMatrix4(m), miss = Math.hypot(p.y - pin[0], p.z - pin[1]);
    if (!(miss < 0.01)) fail(`the ${name} o'clock pin is ${miss.toFixed(3)} mm off the band's`);
  }
  const back = m.clone().invert(), o = BRACELET;
  const depth = (q, v, h) => { const p = new THREE.Vector3(0, v, h).applyMatrix4(place(q)).applyMatrix4(back), r = Math.hypot(p.y, p.z + centre); return { s: mid + (R - Z.pin) * p.y / r, d: R - r }; };
  let room = Infinity;
  for (const q of [...band.pads, ...band.links].filter(p => p.s > (p.half ? o.segmentsLower - 1 : o.segments - 1) * o.pitch - 0.1)) {
    const pad = band.pads.includes(q), reach = pad ? o.padLength / 2 : (o.pitch - o.gap) / 2, up = pad ? 1.5 : o.thicknessUp;
    for (const v of steps(-reach, reach, 24)) { const { s, d } = depth(q, v, up - v * v / (pad ? 22.6 : 34)); if (s > 0 && s < L) room = Math.min(room, d - Z.cover); }
  }
  if (!(room > 0.05)) fail(`the band has ${room.toFixed(2)} mm of room under the cover`);
  if (!(Z.blade[0] > Z.push && Z.bridge[0] > Z.slide[1] && Z.slide[0] > Z.cover)) fail('two of its layers touch');
  if (!(S.frameEnd < S.over + 2 * half - KNUCKLE)) fail('the frame runs into the slide\'s knuckle');
}
