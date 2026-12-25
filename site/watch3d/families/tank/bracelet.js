// The Tank's steel bracelet: H-shaped links (two polished pads and a brushed crossbar in one piece), polished centre plates hinged between
// them, and the end pieces with their quick release. Where each piece lies: band.js. [R] read off the maker's pictures, [E] estimate.
//
// A piece is drawn in its own frame: u along the band, v out from the wrist, the pins at v = 0, x across as the watch's. Its outer face is
// cut from one smooth curve round the whole band (outerCurve), so the faces of neighbours meet without a step however the joints turn;
// checkBand of the kit measures it. The 6 o'clock half is the 12 o'clock half turned round the middle of the dial: that puts its screws on
// the 9 o'clock flank, as on the wrist in WSTA0122-3, where the 12 side has them on the crown's.
//
// The wrist view (kit/wrist.js) finds the links by their shapes: every pad, bar, plate and screw is a closed piece of its own, all of a
// kind have the same number of corners, and nothing runs from one link to the next. Links can then be copied or taken out whole.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge } from '../../kit/geo.js';
import { densify, insetPoly2, normals2, polyGap, roundCorners, strip, sweep } from '../../kit/link.js';
import { checkBand } from '../../kit/knuckle.js';
import { domed, plate as blank } from '../../kit/finishes.js';
import { lifted } from './finish.js';

const { PI, sin, cos, sqrt, hypot, abs, min, max } = Math, TAU = 2 * PI;

/** NOT IN DIMS. [R] unless marked: WSTA0106-5 (side, 22 px a mm, every pad turned level and averaged), WSTA0106-1 (front, 22.8), WSTA0122-6 (back). */
export const LINK = {
  down: 0.375,          // x padT: from the pins to the underside; the rest of the thickness is above them
  cornerIn: 0.4,        // x padT: the round at a pad's ends on the wrist side (1.25 mm)
  cornerOut: 0.17,      // x padT: and on the outside (0.5 mm)
  crown: 0.045,         // x padT: how much more a pad falls to its ends than the band does (the maker's: 0.05 large, 0.1 small)
  plateLow: 0.05, barLow: 0.1,   // mm: plates and bars lie this much under the pads' line
  plateCrown: 0.05,     // mm
  seam: 0.1,            // mm between a pad and a plate (0.07 to 0.12 on the front picture; padW of dims would leave 0.2)
  screwR: 0.72, ringR: 0.78, slot: 0.13, sunk: 0.05,   // mm: a screw's head, its hole, half its slot, how deep the head sits
  slots: [[95, -30], [10, 65], [75, -38], [95, 50], [-45, 2], [55, 2], [95, 45], [55, 38]],   // degrees from the band's direction, by link
  holeR: 0.56, pinR: 0.36, holeV: -0.35,               // mm: the hole in the middle link and the pin in it
  barUp: 2.15,          // mm: the tube at the case, its outer face above the band's bar
  tubeGap: 0.23,        // mm between the end plate and the tube beside it
};
/** The same for one bracelet: `link` in its dims has the figures that were read otherwise there. */
export const linkOf = (spec) => ({ ...LINK, ...spec.link });

/** The band's outer face as one curve, [y, z] from the case at 12 round to the case at 6: through the point `up` over each pin, square to the
 *  joint's middle direction, smooth from pin to pin. up < 0 gives the inside. */
export function outerCurve(B, up, atBar = up, n = 24) {
  const pins = B.pins, H = B.headings, N = pins.length - 1, dir = (k) => (k === 0 ? H[0] : k === N ? -PI : (H[k - 1] + H[k]) / 2), half = [];
  const at = (k) => { const a = dir(k), h = k === 0 ? atBar : up; return [pins[k][0] - h * sin(a), pins[k][1] + h * cos(a)]; };
  if (atBar > 0) for (let i = 0; i < 18; i++) { const a = PI * 0.72 + (H[0] + PI / 2 - PI * 0.72) * i / 18; half.push([pins[0][0] + atBar * cos(a), pins[0][1] + atBar * sin(a)]); }   // round the tube at the case
  for (let k = 0; k < N; k++) {
    const p = at(k), q = at(k + 1), a = dir(k), b = dir(k + 1), l = hypot(q[0] - p[0], q[1] - p[1]) / cos((a - b) / 4) ** 2;
    for (let i = 0; i < n; i++) {
      const t = i / n, t2 = t * t, t3 = t2 * t, f = [2 * t3 - 3 * t2 + 1, t3 - 2 * t2 + t, 3 * t2 - 2 * t3, t3 - t2];
      half.push([f[0] * p[0] + f[1] * l * cos(a) + f[2] * q[0] + f[3] * l * cos(b), f[0] * p[1] + f[1] * l * sin(a) + f[2] * q[1] + f[3] * l * sin(b)]);
    }
  }
  return [...half, at(N), ...half.map(([y, z]) => [-y, z]).reverse()];
}

/** The curve as a height over a piece's own line: v at u. */
function seenFrom(curve, f) {
  const p = [];
  for (const [y, z] of curve) { const dy = y - f.P[0], dz = z - f.P[1], v = dy * f.N[0] + dz * f.N[1]; if (v > -4 && v < 5) p.push([dy * f.T[0] + dz * f.T[1], v]); }
  return (u) => { let i = 0; while (i < p.length - 2 && p[i + 1][0] < u) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
}

/** A piece seen from the side, anticlockwise: flat underneath, top(u) above, its four corners rounded. */
function profile(l0, l1, down, top, rIn, rOut, n) {
  const arc = [], a = l1 - rOut * 1.25, b = l0 + rOut * 1.25;
  for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; arc.push([u, top(u)]); }
  return densify(roundCorners([[l0, -down, rIn, 5], [l1, -down, rIn, 5], [l1, top(l1), rOut, 4], ...arc, [l0, top(l0), rOut, 4]]), 99, 0.06, 0.62);
}

/** The pieces' surfaces, gathered by finish. */
export class Bins {
  constructor() { this.bins = {}; }
  add(bin, g) { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); (this.bins[bin] ||= []).push(g); return g; }
  meshes(mats, name) {
    return Object.entries(this.bins).map(([bin, list]) => {
      const tinted = mats[bin].vertexColors;
      for (const g of list) { if (!tinted) g.deleteAttribute('color'); else if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); }
      const m = new THREE.Mesh(merge(list), mats[bin]); m.name = `${name}, ${bin}`; m.castShadow = m.receiveShadow = true; return m;
    });
  }
}

/** A flat face at x (a function of u), its outline and holes in (u, v), looking to side +1 or -1. lean: how far its normals turn outwards at its rim, as polishing leaves them. */
export function flank(outline, holes, x, side, grey, lean = 0) {
  const flat = [outline, ...holes].flat(), mid = [0, 1].map((k) => (max(...outline.map((p) => p[k])) + min(...outline.map((p) => p[k]))) / 2), far = [0, 1].map((k) => max(...outline.map((p) => abs(p[k] - mid[k])))), v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), P = [], N = [], U = [], C = [];
  for (const t of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) {
    const [a, b, c] = t.map((i) => flat[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (const p of ccw === side > 0 ? [a, b, c] : [a, c, b]) { P.push(x(p[0]), p[0], p[1]); const nu = lean * (p[0] - mid[0]) / far[0], nv = lean * (p[1] - mid[1]) / far[1], l = hypot(1, nu, nv); N.push(side / l, nu / l, nv / l); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); C.push(grey, grey, grey); }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, l, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s));
  return g;
}

/**
 * One piece: prof pushed from x0 to x1 (numbers, or functions of u). a, b: its two sides, { r: the round of the edge, n: steps round it, grey: how much light the side gets,
 * bright: the edge is polished under the piece too, holes: circles [u, v, r] left open in it }. under: the finish of what faces the wrist, wall: of its two ends.
 * shade(nu, nv): the light on a face by the way it looks.
 */
export function bar(out, put, prof, x0, x1, a, b, { top = 'polished', under = 'brushed', wall = top, nTop = 2, crown = 0, u0 = 0, shade = () => 1 } = {}) {
  const side = (s) => ({ r: s.r, n: s.n, rings: 1, dome: 0 }), [xa, xb] = [x0, x1].map((v) => (typeof v === 'function' ? v : () => v)), G = sweep(prof, xa, xb, { a: side(a), b: side(b), crown, nTop }), n = G.n, nor = normals2(prof), len = [0];
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + hypot(q[0] - p[0], q[1] - p[1])); }
  const jA0 = 2, jA1 = jA0 + a.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + b.n, light = prof.map((_, i) => shade(...nor[i]));
  const uv = (i, j, x, o) => { o[0] = (u0 + len[i]) / BRUSH_TILE; o[1] = x / BRUSH_TILE; };
  const grey = (i, j) => { const q = G.kinds[j], l = light[i % n]; if (!q.fil) return l; const s = q.fil < 0 ? a : b, f = sin(q.phi); return s.bright ? l + (1 - l) * f : l + (min(l, s.grey) - l) * f * f; };
  const kind = (i) => { const q = nor[i % n], w = nor[(i + 1) % n]; return min(abs(q[0]), abs(w[0])) > 0.9 ? wall : max(q[1], w[1]) < -0.45 ? under : top; };
  const sA = a.bright ? jA1 : jA0, sB = b.bright ? jB0 : jB1;
  for (let i = 0; i < n;) {      // runs of rows of one finish
    let e = i + 1; while (e < n && kind(e) === kind(i)) e++;
    out.add(kind(i), put(strip(G, sA, sB, uv, grey, i, e))); i = e;
  }
  if (a.bright) out.add('polished', put(strip(G, jA0, jA1, uv, grey)));
  if (b.bright) out.add('polished', put(strip(G, jB0, jB1, uv, grey)));
  for (const [s, x, dir] of [[a, xa, -1], [b, xb, 1]]) {
    const c = Array.isArray(crown) ? crown[dir < 0 ? 0 : 1] : crown, ring = insetPoly2(prof, s.r + c), round = ([u, v, r]) => Array.from({ length: 20 }, (_, i) => [u + r * cos(TAU * i / 20), v + r * sin(TAU * i / 20)]);
    out.add(s.finish || top, put(flank(ring, (s.holes || []).map(round), x, dir, s.bright ? 0.95 : s.grey, s.lean)));
  }
}

export const placed = (f) => (g) => { g.rotateX(f.th); g.translate(0, f.P[0], f.P[1]); return g; };
const box = (x0, x1, u0, u1, v0, v1) => { const g = new THREE.BoxGeometry(x1 - x0, u1 - u0, v1 - v0); g.translate((x0 + x1) / 2, (u0 + u1) / 2, (v0 + v1) / 2); return g; };
/** Something drawn facing +Z, set on a flank: its own x runs along the band. */
export const onFlank = (g, side, x, u, v) => { g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, side, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(side, 0, 0))); g.translate(side * x, u, v); return g; };

/** A round pit in a flank: its wall, and its floor (bin), in which the outlines of what stands there are left open. Every edge is shared, with the flank's
 *  hole and with the feet of what stands in it: that is how the wrist and hand views know a pit for a part of its link (meeting() in kit/wrist.js). Loose, it swings out of its hole. */
function pit(out, on, r, deep, stands, bin) {
  const wall = lathe([[[r, 0], [r, -deep]]], { segs: 20 }), n = wall.attributes.normal, p = wall.attributes.position, path = (l) => l.map(([x, y]) => new THREE.Vector2(x, y));
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -p.getX(i) / r, -p.getY(i) / r, 0);      // it looks inwards
  const floor = new THREE.Shape(path(ring20(r))); floor.holes = stands.map((l) => new THREE.Path(path(l)));
  out.add('dark', on(wall)); out.add(bin, on(new THREE.ShapeGeometry(floor).translate(0, 0, -deep)));
}
const ring20 = (r) => Array.from({ length: 20 }, (_, i) => [r * cos(TAU * i / 20), r * sin(TAU * i / 20)]);

/** A slotted screw in its hole: the hole's wall, the two halves of the head, the floor of the slot. */
export function screw(out, put, K, side, x, u, v, turn) {
  const r = K.screwR, a0 = Math.asin(K.slot / r), z1 = -K.sunk, deep = K.sunk + 0.2, half = Array.from({ length: 9 }, (_, i) => { const a = a0 + (PI - 2 * a0) * i / 8; return [r * cos(a), r * sin(a)]; });
  const on = (g) => put(onFlank(g, side, x, u, v)), turns = [0, PI].map((t) => t + turn * PI / 180);
  for (const t of turns) { const h = blank(half, { z0: -deep, z1, bevel: 0.07, steps: 1 }), g = merge([domed(h.top, [0, 0], r, 0.3), h.edge]); g.rotateZ(t); out.add('soft', on(g)); }
  pit(out, on, K.ringR, deep, turns.map((t) => half.map(([a, b]) => [a * cos(t) - b * sin(t), a * sin(t) + b * cos(t)])), 'engraved');
}
/** The plain hole in a flank with the end of a pin in it. */
export function pinHole(out, put, K, side, x, u, v) {
  const on = (g) => put(onFlank(g, side, x, u, v)), r = K.pinR, deep = 0.35;
  out.add('soft', on(lathe([[[r, -deep], [r, -0.12]], [[r, -0.12], [r - 0.06, -0.07], [r * 0.5, -0.05], [0, -0.04]]], { segs: 20 })));
  pit(out, on, K.holeR, deep, [ring20(r)], 'dark');
}

/** The profiles of the whole band and what they were checked for. */
export function shapes(B) {
  const o = B.spec, K = linkOf(o), T = o.padT, down = K.down * T, up = T - down, curve = outerCurve(B, up, K.barUp), fall = K.crown * T;
  const pads = B.links.map((f) => { const c = seenFrom(curve, f); return profile(-o.padL / 2, o.padL / 2, down, (u) => c(u) - fall * (2 * u / o.padL) ** 2, K.cornerIn * T, K.cornerOut * T, 16); });
  const bars = B.links.map((f) => { const c = seenFrom(curve, f); return profile(-o.barL / 2, o.barL / 2, down, (u) => c(u) - K.barLow, 0.2, 0.2, 5); });
  const plates = B.plates.map((f) => { const c = seenFrom(curve, f); return profile(-o.plateL / 2, o.plateL / 2, down, (u) => c(u) - K.plateLow - K.plateCrown * (2 * u / o.plateL) ** 2, 0.24 * T, 0.28, 12); });
  return { down, up, curve, pads, bars, plates };
}

/** checkBand of the kit on this chain (its rows: the pads, and the plates with the bars), and the room between neighbours. */
export function checks(B, S) {
  const o = B.spec, set = (f, poly) => poly.map(([u, v]) => [f.P[0] + u * f.T[0] + v * f.N[0], f.P[1] + u * f.T[1] + v * f.N[1]]);
  const pads = B.links.map((f, i) => set(f, S.pads[i])), bars = B.links.map((f, i) => set(f, S.bars[i])), plates = B.plates.map((f, i) => set(f, S.plates[i])), n = B.n;
  // the kit's check wants pins at even steps, and these are not (6.55, 4.2): it is given the smooth line through all the pins, cut evenly.
  // (Fed with every second pin, that line itself wanders 0.09 of the thickness about a perfectly smooth band.)
  const line = outerCurve(B, 0), half = line.slice(0, (line.length + 1) / 2), far = [0]; half.slice(1).forEach((p, i) => far.push(far[i] + hypot(p[0] - half[i][0], p[1] - half[i][1])));
  const m = 4 * n, step = far[far.length - 1] / m, pins = Array.from({ length: m + 1 }, (_, k) => { let i = 1; while (i < far.length - 1 && far[i] < k * step - 1e-9) i++; const t = (k * step - far[i - 1]) / (far[i] - far[i - 1]); return [0, 1].map((c) => half[i - 1][c] + (half[i][c] - half[i - 1][c]) * t); });
  const heading = pins.slice(1).map((p, i) => { const a = Math.atan2(p[1] - pins[i][1], p[0] - pins[i][0]); return a > 0 ? a - TAU : a; });
  const L = { pins, heading, headHeading: -TAU - heading[m - 1], opts: { pitch: step } };
  const r = checkBand(L, { outer: pads, centre: [...bars, ...plates], thickness: o.padT, turn0: heading[0] - B.headings[0], from: (o.end + 0.3) / step, to: m - 0.05 });
  const room = (A, C, shift) => A.reduce((m, p, i) => (C[i + shift] ? min(m, polyGap(p, C[i + shift])) : m), Infinity);
  const gaps = { pads: room(pads, pads, 1), after: room(bars, plates, 0), before: room(plates, bars, 1) };
  const failures = [...r.failures]; for (const [k, g] of Object.entries(gaps)) if (g < 0.08) failures.push(`${k}: only ${g.toFixed(2)} mm between neighbours`);
  return { ripple: r.ripple, step: r.step, mismatch: r.mismatch, gaps, failures };
}

/** The end piece at 12, in the watch's own (y, z): the two short tubes, the plate between them that carries the first link, and in the window
 *  under it the lever of the quick release. */
function endPiece(out, D, B, S) {
  const o = B.spec, K = linkOf(o), e = B.ends[0], bar0 = [D.barY, D.barZ], X = o.plateW / 2, W = o.width / 2, put = (g) => g;
  const at = (s, v) => [bar0[0] + s * e.T[0] + v * e.N[0], bar0[1] + s * e.T[1] + v * e.N[1]], wall = D.bodyY + 0.45;   // [R] front: 13.3, dark from there to the brushed bar
  const over = (s0, s1, drop) => S.curve.filter(([y, z]) => { const s = (y - bar0[0]) * e.T[0] + (z - bar0[1]) * e.T[1]; return y > wall + 0.12 && y < D.barY + 12 && z > -12 && s < s1 && s > s0; }).map(([y, z]) => [y - e.N[0] * drop, z - e.N[1] * drop]).reverse();
  const lip = [wall, bar0[1] + sqrt(K.barUp ** 2 - (wall - bar0[0]) ** 2)];     // where the round of the tube meets its flat side to the case
  const turn = (p) => densify(roundCorners(p), 1.3, 0.06, 0.62);
  // [R] WSTA0106-5, the tube beside the plate: it reaches 2.8 along the band, 1.75 under the bar, and closes to the case behind the brancard
  const tube = turn([[wall, 0.25, 0.3, 4], [...at(0.35, -2.05), 0.5, 4], [...at(2.8, -1.75), 0.95, 7], [...at(2.8, 1.98), 1.3, 9], ...over(-9, 1.15, 0), [...lip, 0.12, 3]]);
  const end = o.end + (o.plateL - o.pinPlate) / 2, foot = 2.0;
  const topEnd = seenFrom(S.curve, { P: bar0, T: e.T, N: e.N }), cover = over(-9, end - 0.4, K.plateLow), tip = [...at(end, topEnd(end) - K.plateLow), 0.28, 4], heel = [...at(end, -S.down), 0.24 * o.padT, 6];
  const full = turn([[wall, 0.25, 0.3, 4], [...at(0.35, -2.05), 0.5, 4], [...at(foot, -1.8), 0.8, 5], [...at(4.6, -S.down), 1.2, 4], heel, tip, ...cover, [...lip, 0.12, 3]]);
  const ceil = 0.45, win = end - 1.4, shell = turn([[wall, bar0[1] + 0.9, 0.1, 2], [...at(-0.2, ceil), 0.1, 2], [...at(win, ceil), 0.1, 2], [...at(win, -S.down), 0.12, 2], heel, tip, ...cover, [...lip, 0.12, 3]]);
  const arm = 0.122 * o.plateW, dim = (u, v) => (v < -0.5 ? 0.9 : 0.7 + 0.3 * max(0, v)), hair = { r: 0.12, n: 2, grey: 0.6 }, cut = { r: 0, n: 1, grey: 0.35 };
  for (const s of [1, -1]) {
    const x = [X + K.tubeGap, W], side = s > 0 ? x : [-x[1], -x[0]];
    bar(out, put, tube, side[0], side[1], { r: 0.14, n: 2, grey: 0.7 }, { r: 0.14, n: 2, grey: 0.7 }, { under: 'polished', shade: dim });
    const q = s > 0 ? [X - arm, X] : [-X, arm - X]; bar(out, put, full, q[0], q[1], s > 0 ? cut : hair, s > 0 ? hair : cut, { under: 'polished', nTop: 1, shade: dim });
    // the band's bar runs into the brancard
    const pin = new THREE.CylinderGeometry(0.55, 0.55, D.innerX + 0.4 - W + 0.5, 16, 1); pin.rotateZ(PI / 2); pin.translate(s * (W - 0.5 + (D.innerX + 0.4 - W + 0.5) / 2), bar0[0], bar0[1]); out.add('soft', pin);
  }
  bar(out, put, shell, arm - X - 0.004, X - arm + 0.004, cut, cut, { under: 'shaded', shade: (u, v) => (v < -0.5 ? 0.35 : dim(u, v)) });
  // the lever [R] WSTA0122-6: a thick rounded grip across the window, a narrower neck, and the sleeve round the bar
  const G = X - arm - 0.12, lay = placed({ P: bar0, th: e.th }), c = { r: 0.12, n: 2, grey: 0.5 }, round = (p) => densify(roundCorners(p), 1.3, 0.06, 0.62), soft = { under: 'polished', nTop: 1 };
  bar(out, lay, round([[win - 2.25, -1.6, 0.75, 5], [win - 0.12, -1.6, 0.75, 5], [win - 0.12, 0.2], [win - 2.25, 0.2]]), -G, G, c, c, soft);
  bar(out, lay, round([[0.4, -0.95, 0.1, 2], [win - 2.0, -0.95, 0.1, 2], [win - 2.0, 0.2], [0.4, 0.2]]), -0.46 * G, 0.46 * G, c, c, soft);
  bar(out, lay, Array.from({ length: 24 }, (_, i) => [1.05 * cos(TAU * i / 24), 1.05 * sin(TAU * i / 24)]), -G, G, c, c, { ...soft, shade: () => 0.8 });
  // dark behind the slits: along the brushed bar, and beside the tubes; the sleeve stays open to the back
  out.add('dark', box(-D.innerX - 0.1, D.innerX + 0.1, D.bodyY - 0.2, wall + 0.2, 1.2, 2.7));
  for (const s of [1, -1]) for (const [x0, x1] of [[X - 0.1, X + K.tubeGap + 0.1], [W - 0.1, D.innerX + 0.1]]) out.add('dark', box(...(s > 0 ? [x0, x1] : [-x1, -x0]), wall + 0.1, D.barY + 1.2, 1.4, 2.6));
}

export default (size) => ({
  buildBracelet({ metal, model, report }) {
    const D = size.of(model), B = size.bracelet(model), o = B.spec, K = linkOf(o), F = metal(model), S = shapes(B), group = new THREE.Group(); group.name = 'bracelet';
    const check = checks(B, S); if (report) { report.bracelet = { ...B.summary, band: check }; for (const t of [...B.failures, ...check.failures]) report.warnings.push(`bracelet: ${t}`); }
    const X = o.plateW / 2, Xi = X + K.seam, W = o.width / 2, half = new Bins(), middle = new Bins(), V = 0.72;
    const ends = (u) => 1 - 0.75 * u ** 4, inner = { r: 0.12, n: 2, grey: 0.3 }, seam = { r: 0.12, n: 2, grey: 0.55 };
    const link = (out, i, s, holes) => {      // holes: { 1: [...], '-1': [...] } in the crown's flank and in the other
      const f = B.links[i], put = placed(f), outer = (side) => ({ r: 0.3, n: 4, bright: true, lean: 0.07, holes: holes[side] || [] }), u0 = i * 3.7;
      bar(out, put, S.pads[i], Xi, W, inner, outer(1), { crown: [0.02, 0.05], wall: 'walls', shade: ends, u0 });
      bar(out, put, S.pads[i], -W, -Xi, outer(-1), inner, { crown: [0.05, 0.02], wall: 'walls', shade: ends, u0: u0 + 1.3 });
      bar(out, put, S.bars[i], -Xi - 0.25, Xi + 0.25, { r: 0.02, n: 1, grey: 0.3 }, { r: 0.02, n: 1, grey: 0.3 }, { top: 'brushed', nTop: 1, shade: (u) => 1 - 0.85 * u * u, u0: u0 + 2.1 });
      // dark behind the slits between the plates and the pads: one block through the bar to short of the pads' ends (in one piece: it has the link's own middle, by which the hand view turns it)
      out.add('dark', put(box(-Xi - 0.1, Xi + 0.1, V - o.padL / 2, o.padL / 2 - V, -0.5, 0.95)));
    };
    for (let i = 0; i < B.n; i++) {
      const at = [-o.pinH / 2, o.pinH / 2]; link(half, i, 1, { 1: at.map((u) => [u, 0, K.ringR]) });
      at.forEach((u, k) => screw(half, placed(B.links[i]), K, 1, W, u, 0, K.slots[i % K.slots.length][k]));
      bar(half, placed(B.plates[i]), S.plates[i], -X, X, seam, seam, { crown: 0.02, wall: 'walls', shade: ends, u0: i * 5.1 + 2 });
    }
    endPiece(half, D, B, S);
    const hole = [[0, K.holeV, K.holeR]]; link(middle, B.n, 0, { 1: hole, '-1': hole });
    for (const s of [1, -1]) pinHole(middle, placed(B.middle), K, s, W, 0, K.holeV);
    // the 6 o'clock half is this one turned round the axis of the dial
    const all = new Bins(); for (const src of [half, middle]) for (const [bin, list] of Object.entries(src.bins)) for (const g of list) { all.add(bin, g); if (src === half) { const t = g.clone(); t.rotateZ(PI); all.add(bin, t); } }
    const walls = lifted(F.polishedAO.clone(), 0.09, 0.045); walls.envMap = null;      // two walls a hair apart are dark, but not black: 32 to 48 of 255 between the maker's pads [R] WSTA0106-1
    group.add(...all.meshes({ polished: F.polishedAO, walls, brushed: F.brushedAO, shaded: F.brushedAO, soft: F.soft, engraved: F.engraved, dark: F.dark }, 'links'));
    return { group, dispose() { walls.dispose(); } };
  },
});
