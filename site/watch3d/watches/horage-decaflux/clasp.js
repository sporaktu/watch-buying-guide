// The HMAC folding clasp, closed as worn: one part across the bottom of the loop, from pin N of the 12 o'clock half to pin N
// of the 6 o'clock half.
//
// How it folds (p-clasp-open.png): a wide outer blade, two rails joined by a cross piece, is held by pin N of the 6 o'clock
// half. At its 12 o'clock end a hinge pin joins it to the inner blade with HORAGE on it, which lies back between the rails and
// is hinged to the cover beside the push buttons. The cover holds the 12 o'clock half on a slider in its hollow; the slider
// carries '+' and '-' on the side that the shut blades lie on, so neither shows here and neither is drawn.
//
// The clasp's own frame: +Y toward the 6 o'clock half, +Z out from the wrist, X as in the watch; the line between the two
// pins is z = 0. It is turned half round about X into the watch and leaned with the loop. Figures marked [R] were read off
// q-band-side.png and enlarged by 7% for its distance; those on the blades were moved into the flank's plane first.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, merge, roundPoly } from '../../kit/geo.js';
import { placed } from '../../kit/link.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { bag, circle, cut, flat, prism, shadowSteel } from './bracelet.js';
import { emblem, wordmark } from './emblem.js';

/** mm. */
export const CLASP = {
  half: 8.6,           // [R] half the cover's width
  y0: -21.6, y1: 18.9, // [R] the outside's two ends: 3.4 past pin N at 12 o'clock, 0.7 at 6 o'clock
  wall: 0.65, plate: 1.0,              // [E] thickness of its sides and of its outside
  bevel: 0.22,         // [R] the polished line along each long edge
  tab: { x: 5.4, back: 0.6 },          // [R] p-clasp-open.png: the outside stands out in the middle of the button end
  button: { y: 9.95, z: 2.8, a: 3.9, b: 1.2, r: 0.8, proud: 0.6, gap: 0.24 },   // [R] middle, half length, half height, corners; proud [E]
  mark: { y: 6.8, cap: 6.0, deep: 0.16 },   // [R] d-clasp-outer.png: the H's middle and height; it is out of focus there
  pin: BAND.head,
  blade: 1.35,         // [R] thickness of both blades
  frame: { x0: 4.28, x1: 7.7, in1: 12.7, out1: 14.9 },   // [R] the rails' two sides; the cross piece from in1 to out1
  hole: { x: 5.95, y: 8.9, r: 0.85 },  // [R]
  inner: { x: 4.2, y1: 12.4 },         // [R]
  slot: { x: 1.5, y0: 7.1, y1: 7.9 },  // [R] the catch's window in the inner blade: open down to y1, the cover's tongue beyond it
  hinge: { y: -18.95, z: -2.93, r: 0.8 },   // [R]
  word: { y: -5.8, cap: 3.0 },         // [R] HORAGE: its middle and its height
};
const C = CLASP, R = BAND.thicknessUp, F2 = C.frame, X = C.half, XI = X - C.wall, mix = (a, b, t) => a + (b - a) * t;
/** Heights along the clasp: the cover's outside, its sides' edge toward the wrist, and the blades' face on the wrist. All [R]. */
const outer = (y) => { const t = (y + 1.35) / 20.25; return 5.9 + 0.3 * t - 3.5 * t * t; };
const lower = (y) => 1.7 - 3.1 * ((y + 1.7) / 18.8) ** 2;
const inside = (y) => 0.5 - (y > -1.5 ? 0.0066 : 0.0142) * (y + 1.5) ** 2;
const slope = (f, y) => (f(y + 1e-3) - f(y - 1e-3)) / 2e-3;
const lean = (f, y) => { const m = slope(f, y), l = Math.hypot(1, m); return [0, -m / l, 1 / l]; };   // the way a face along f looks, outward

/** A face ruled between two lines a(t) and b(t), t from 0 to 1, turned to look along `way`. The grain runs along the band. */
function ruled(a, b, way, { n = 1, m = 1, grey = 1 } = {}) {
  const at = (i, j) => { const p = a(i / n), q = b(i / n); return [0, 1, 2].map(k => mix(p[k], q[k], j / m)); };
  const u = [0, 1, 2].map(k => at(n, 0)[k] - at(0, 0)[k]), v = [0, 1, 2].map(k => at(0, m)[k] - at(0, 0)[k]);
  const x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], long = Math.abs(u[1]) + Math.abs(v[1]) > 0.5;
  return gridGeo(n + 1, m + 1, (i, j, o) => at(i, j).forEach((q, k) => { o[k] = q; }),
    (i, j, o) => { const p = at(i, j); o[0] = (long ? p[1] : p[2]) / BRUSH_TILE; o[1] = (Math.abs(way[0]) > 0.7 ? p[2] : p[0]) / BRUSH_TILE; },
    { flip: x[0] * way[0] + x[1] * way[1] + x[2] * way[2] < 0, color: (i, j, o) => o.fill(grey) });
}
/** Flat outlines in plan laid on a height z(y), looking out (up 1) or to the wrist (up -1), with the curve's own normals. */
function laid(faces, z, up, grey = 1) {
  return curved(flat(faces.map(f => [...f.map(([x, y]) => [x, y, z(y)]), [0, 0, up], grey])), z, up);
}
/** Give a face along the height z(y) the curve's own normals, so that pieces of one face meet without a line. */
function curved(g, z, up) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) n.setXYZ(i, ...lean(z, p.getY(i)).map(v => v * up));
  return g;
}
const box = (xa, xb, ya, yb) => [[xa, ya], [xb, ya], [xb, yb], [xa, yb]];
/** The walls of a hole through a face: ring in plan, from height za(y) to zb(y). */
const walls = (ring, za, zb, grey) => {
  const c = [0, 1].map(k => ring.reduce((s, p) => s + p[k] / ring.length, 0));
  return flat(ring.flatMap((a, i) => { const b = ring[(i + 1) % ring.length], n = [2 * c[0] - a[0] - b[0], 2 * c[1] - a[1] - b[1], 0], P = (p, z) => [...p, z(p[1])]; return [[P(a, za), P(b, za), P(b, zb), n, grey], [P(a, za), P(b, zb), P(a, zb), n, grey]]; }));
};
/** A round bar across the clasp. */
const rod = (xa, xb, y, z, r, list, grey = 1) => list.push(gridGeo(2, 24, (i, j, o) => { const a = 2 * Math.PI * j / 24; o[0] = i ? xb : xa; o[1] = y + r * Math.cos(a); o[2] = z + r * Math.sin(a); },
  (i, j, o) => { o[0] = (i ? xb : xa) / BRUSH_TILE; o[1] = r * j / 24; }, { closedJ: true, flip: xb > xa, color: (i, j, o) => o.fill(grey) }),
  flat(circle(r, 24, y, z).flatMap((a, i, q) => { const b = q[(i + 1) % 24]; return [[xa, Math.sign(xa - xb)], [xb, Math.sign(xb - xa)]].map(([x, s]) => [[x, y, z], [x, ...a], [x, ...b], [s, 0, 0], grey]); })));

/** The cover's outline from the side, [y, z]: arched, its corners toward the wrist rounded and standing back from the outside's ends. */
function sideOutline(drop) {
  const y1 = C.y1 - C.tab.back, run = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [y, f(y), 0]; });
  return roundPoly([...run(lower, -19.7, 17.0, 40).map((p, i, q) => [p[0], p[1], i === 0 || i === q.length - 1 ? 1.1 : 0]), ...run(y => outer(y) - drop, y1, C.y0, 44)], 0, 8);
}

function cover(out) {
  const y1 = C.y1 - C.tab.back, top = X - C.bevel, end = (x) => C.y1 - C.tab.back * Math.min(1, Math.max(0, (Math.abs(x) - C.tab.x) / 0.7));
  // the outside, on a lattice whose lines pass between the H's blocks: each block's cell is cut out and sunk
  const H = emblem(C.mark.cap).map(b => b.map(([x, y]) => [-x, C.mark.y - y])), seen = (k) => H.map(b => [Math.min(...b.map(p => p[k])), Math.max(...b.map(p => p[k]))]);
  const lines = (k) => {
    const spans = [];
    for (const s of seen(k).sort((a, b) => a[0] - b[0])) { const l = spans[spans.length - 1]; if (l && s[0] < l[1] - 0.01) l[1] = Math.max(l[1], s[1]); else spans.push([...s]); }
    return [spans[0][0] - 0.1, ...spans.slice(1).map((s, i) => (spans[i][1] + s[0]) / 2), spans[spans.length - 1][1] + 0.1];
  };
  const xs = lines(0), ys = lines(1), skin = [], floor = (y) => outer(y) - C.mark.deep, long = { n: 40, m: 2 };
  const plain = (xa, xb, ya, yb, o) => out.brushed.push(curved(ruled(t => { const y = mix(ya, yb, t); return [xa, y, outer(y)]; }, t => { const y = mix(ya, yb, t); return [xb, y, outer(y)]; }, [0, 0, 1], o), outer, 1));
  plain(-top, top, C.y0, ys[0], long);
  plain(-top, xs[0], ys[0], ys[ys.length - 1], { n: 8 }); plain(xs[xs.length - 1], top, ys[0], ys[ys.length - 1], { n: 8 });
  plain(-top, top, ys[ys.length - 1], y1, { n: 10, m: 2 });
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    const ring = box(xs[i], xs[i + 1], ys[j], ys[j + 1]), hole = H.find(b => b.every(p => p[0] > xs[i] && p[0] < xs[i + 1] && p[1] > ys[j] && p[1] < ys[j + 1]));
    skin.push(...cut(ring, hole ? [hole] : []));
    if (hole) { out.brushed.push(laid(cut(hole), floor, 1, 0.45)); out.cut.push(walls(hole, outer, floor, 0.5)); }
  }
  out.brushed.push(laid(skin, outer, 1));
  // the middle of the button end stands out; both ends are a plate's thickness deep
  const wave = [-top, -C.tab.x - 0.7, -C.tab.x - 0.35, -C.tab.x, C.tab.x, C.tab.x + 0.35, C.tab.x + 0.7, top], ceil = (y) => outer(y) - C.plate;
  wave.slice(1).forEach((b, i) => {
    const a = wave[i], P = (x, z) => [x, end(x), z(end(x))];
    out.brushed.push(laid([[[a, y1], [b, y1], [b, end(b)]], [[a, y1], [b, end(b)], [a, end(a)]]], outer, 1), laid([[[a, y1], [b, y1], [b, end(b)]], [[a, y1], [b, end(b)], [a, end(a)]]], ceil, -1, 0.6));
    out.brushed.push(flat([[P(a, outer), P(b, outer), P(b, ceil), [0, 1, 0], 0.9], [P(a, outer), P(b, ceil), P(a, ceil), [0, 1, 0], 0.9]]));
  });
  out.brushed.push(ruled(() => [-top, C.y0, outer(C.y0)], () => [top, C.y0, outer(C.y0)], [0, -1, 0]), ruled(t => [-top, C.y0, mix(outer(C.y0), ceil(C.y0), t)], t => [top, C.y0, mix(outer(C.y0), ceil(C.y0), t)], [0, -1, 0], { grey: 0.9 }));
  out.dark.push(ruled(t => { const y = mix(C.y0, y1, t); return [-XI, y, ceil(y)]; }, t => { const y = mix(C.y0, y1, t); return [XI, y, ceil(y)]; }, [0, 0, -1], { n: 30, grey: 0.3 }));

  // the two sides: brushed, a recess with the push button in it, the rim toward the wrist, the polished line outside
  const line = sideOutline(C.bevel), B = C.button, tilt = Math.atan((slope(outer, B.y) + slope(lower, B.y)) / 2), c = Math.cos(tilt), q = Math.sin(tilt);
  const turn = ([a, b]) => [B.y + a * c - b * q, B.z + a * q + b * c], pill = (g) => roundPoly(box(-B.a - g, B.a + g, -B.b - g, B.b + g).map(p => [...p, B.r + g]), 0, 7), recess = pill(B.gap).map(turn);
  for (const s of [-1, 1]) {
    const at = (p, x = X) => [s * x, ...p], n = [s, 0, 0], face = flat(cut(line, [recess]).map(t => [...t.map(p => at(p)), n]));
    const p = face.attributes.position, nor = face.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(s, 0.006 * p.getY(i), 0.03 * (p.getZ(i) - 3)).normalize(); nor.setXYZ(i, v.x, v.y, v.z); }   // [E] a hair of dome, or it mirrors one flat tone
    out.brushed.push(face);
    out.dark.push(flat(cut(line).map(t => [...t.map(k => at(k, XI)), [-s, 0, 0], 0.4])));
    const N = line.length - 45, rim = line.slice(0, N + 1), foot = [line[line.length - 1], line[0]];   // the wrist edge and the button end; then the other end
    const edge = (l) => out.brushed.push(gridGeo(l.length, 2, (i, j, o) => { o[0] = s * (j ? X : XI); [o[1], o[2]] = l[i]; }, (i, j, o) => { o[0] = l[i][0] / 9; o[1] = j * C.wall / 9; }, { flip: s < 0, color: (i, j, o) => o.fill(0.95) }));
    edge(rim); edge(foot);
    out.polished.push(ruled(t => { const y = mix(C.y0, y1, t); return [s * X, y, outer(y) - C.bevel]; }, t => { const y = mix(C.y0, y1, t); return [s * top, y, outer(y)]; }, [s, 0, 1], { n: 40 }));
    for (const [y, w] of [[C.y0, -1], [y1, 1]]) out.brushed.push(flat([[at([y, outer(y) - C.bevel]), at([y, outer(y)], top), at([y, ceil(y)], top), [0, w, 0]], [at([y, outer(y) - C.bevel]), at([y, ceil(y)], top), at([y, ceil(y)]), [0, w, 0]]]));
    const mid = [B.y, B.z], pit = [], lip = [];
    recess.forEach((a, i) => { const b = recess[(i + 1) % recess.length], w = [0, 2 * mid[0] - a[0] - b[0], 2 * mid[1] - a[1] - b[1]]; lip.push([at(a), at(b), at(b, X - 0.1), w, 0.7], [at(a), at(b, X - 0.1), at(a, X - 0.1), w, 0.7]); pit.push([at(a, X - 0.1), at(b, X - 0.1), at(b, X - 0.6), w, 0.12], [at(a, X - 0.1), at(b, X - 0.6), at(a, X - 0.6), w, 0.12], [at(mid, X - 0.6), at(a, X - 0.6), at(b, X - 0.6), n, 0.05]); });
    out.polished.push(flat(lip)); out.dark.push(flat(pit));
    // the button: its side, a round shoulder, and a gently arched face, one surface so that it never mirrors a single tone
    const ring = pill(0), prof = [[0, -0.55], [0, B.proud - 0.55], ...Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 * (i + 1) / 6; return [0.34 * (1 - Math.cos(a)), B.proud - 0.55 + 0.3 * Math.sin(a)]; }), ...[0.5, 0.7, 0.9, 1.1, B.b].map(k => [k, B.proud - 0.25 * ((B.b - k) / 0.86) ** 2])];
    out.polished.push(gridGeo(prof.length, ring.length, (i, j, o) => {
      const [k, h] = prof[i], [a, b] = ring[j], y = turn([a * (1 - k / B.a), b * (1 - k / B.b)]); o[0] = s * (X + h); o[1] = y[0]; o[2] = y[1];
    }, (i, j, o) => { o[0] = j / ring.length; o[1] = i / 20; }, { closedJ: true, flip: s > 0, color: (i, j, o) => o.fill(i ? 1 : 0.3) }));
  }
}

const back = (y) => inside(y) + C.blade;
/** A blade from ya to yb between xa and xb: its wrist face (unless `open`: that is laid apart), its back, its two sides with a fine broken edge. */
function strap(xa, xb, ya, yb, out, { open = false, n = 26, z = inside } = {}) {
  const e = 0.12, L = (x, h) => (t) => { const y = mix(ya, yb, t); return [x, y, h(y)]; }, o = { n };
  if (!open) out.brushed.push(curved(ruled(L(xa + e, z), L(xb - e, z), [0, 0, -1], o), z, -1));
  out.brushed.push(ruled(L(xa, y => z(y) + C.blade), L(xb, y => z(y) + C.blade), [0, 0, 1], { n, grey: 0.5 }));
  for (const [x, i, s] of [[xa, xa + e, -1], [xb, xb - e, 1]]) out.brushed.push(ruled(L(x, y => z(y) + e), L(x, y => z(y) + C.blade), [s, 0, 0], { n, grey: 0.85 }), ruled(L(x, y => z(y) + e), L(i, z), [s, 0, -1], o));
}
/** An end face of a blade at y. */
const endFace = (xa, xb, y, s, out, grey = 0.8) => out.brushed.push(ruled(t => [xa, y, mix(inside(y), back(y), t)], t => [xb, y, mix(inside(y), back(y), t)], [0, s, 0], { grey }));

function blades(out) {
  const h = C.hinge, e = 0.12, K = C.hole, I = C.inner, S = C.slot, yh = h.y + 0.35, wrist = (faces, g, z = inside) => out.brushed.push(laid(faces, z, -1, g));
  // the outer blade: two rails with a round hole each, the cross piece with its rounded inner corners
  const cellA = K.y - 1.1, cellB = K.y + 1.1, corner = 11.4;
  for (const s of [-1, 1]) {
    const [xa, xb] = s < 0 ? [-F2.x1, -F2.x0] : [F2.x0, F2.x1], W = (ya, yb, n) => out.brushed.push(curved(ruled(t => { const y = mix(ya, yb, t); return [xa + e, y, inside(y)]; }, t => { const y = mix(ya, yb, t); return [xb - e, y, inside(y)]; }, [0, 0, -1], { n }), inside, -1));
    strap(xa, xb, yh, F2.out1, out, { open: true });
    W(yh, cellA, 24); W(cellB, corner, 2);
    const hole = circle(K.r, 32, s * K.x, K.y);
    wrist(cut(box(xa + e, xb - e, cellA, cellB), [hole]));
    out.brushed.push(walls(hole, inside, y => inside(y) + 0.18, 0.6)); out.dark.push(walls(hole, y => inside(y) + 0.18, y => inside(y) + 1.1, 0.12), laid(cut(hole), y => inside(y) + 1.1, -1, 0.04));
  }
  const xo = F2.x1 - e, plan = roundPoly([[-xo, corner, 0], [-F2.x0 + e, corner, 0], [-F2.x0 + e, F2.in1, 0.9], [F2.x0 - e, F2.in1, 0.9], [F2.x0 - e, corner, 0], [xo, corner, 0], [xo, F2.out1, 0], [-xo, F2.out1, 0]], 0, 7);
  wrist(cut(plan));
  endFace(-F2.x0, F2.x0, F2.in1, -1, out, 0.35); endFace(-rowsAt(1)[1].x1 - 0.1, rowsAt(1)[1].x1 + 0.1, F2.out1, 1, out, 0.45);
  out.brushed.push(ruled(t => [-F2.x0, mix(F2.in1, F2.out1, t), back(mix(F2.in1, F2.out1, t))], t => [F2.x0, mix(F2.in1, F2.out1, t), back(mix(F2.in1, F2.out1, t))], [0, 0, 1], { n: 3, grey: 0.5 }));

  // its two lugs: they bend level and end in rounds about pin N, one on each side of the last link's centre bar
  const y0 = F2.out1, arch = Array.from({ length: 21 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 20; return [C.pin + R * Math.cos(a), R * Math.sin(a)]; });
  const lug = [[y0, inside(y0)], [mix(y0, C.pin, 0.35), -R + 0.03], ...arch, [y0 + 1.2, 1.35], [y0, back(y0)]], xl = rowsAt(1)[2].x0;
  for (const s of [-1, 1]) round(lug, s * xl, s * F2.x1, out, 1);

  // the inner blade: plain up to the catch's window, two legs beside it, and the cover's tongue lying in it
  strap(-I.x, I.x, yh, S.y0, out);
  endFace(-S.x, S.x, S.y0, 1, out, 0.3);
  for (const s of [-1, 1]) { const [xa, xb] = s < 0 ? [-I.x, -S.x] : [S.x, I.x]; strap(xa, xb, S.y0, I.y1, out, { n: 6 }); endFace(xa, xb, I.y1, 1, out, 0.7); }
  strap(-S.x + 0.1, S.x - 0.1, S.y1, I.y1 + 0.25, out, { n: 6, z: (y) => inside(y) + 0.22 });
  out.brushed.push(ruled(t => [-S.x + 0.1, S.y1, mix(inside(S.y1) + 0.22, back(S.y1), t)], t => [S.x - 0.1, S.y1, mix(inside(S.y1) + 0.22, back(S.y1), t)], [0, -1, 0], { grey: 0.7 }));
  // HORAGE: read from the wrist, it runs from the buttons toward the hinge, the letters' tops toward 9 o'clock
  // Each block is dark with a paler floor in it, as an engraving's two shaded walls leave it
  const word = wordmark(C.word.cap).map(b => b.map(([x, y]) => [-y, C.word.y - x]));
  out.cut.push(laid(word.flatMap(b => cut(b)), (y) => inside(y) - 0.012, -1, 0.35));
  wrist(word.flatMap((b) => { const m = [0, 1].map(k => b.reduce((s, p) => s + p[k] / b.length, 0)); return cut(b.map(p => p.map((v, k) => m[k] + 0.6 * (v - m[k]) + 0.045))); }), 0.7, (y) => inside(y) - 0.024);

  // the hinge at the 12 o'clock end: the inner blade's round between the rails' two, and the pin's polished ends
  rod(-I.x, I.x, h.y, h.z, h.r, out.brushed, 0.95);
  for (const s of [-1, 1]) {
    rod(s * F2.x0, s * F2.x1, h.y, h.z, h.r, out.brushed, 0.95);
    out.polished.push(gridGeo(8, 24, (i, j, o) => { const a = Math.PI / 2 * i / 7, b = 2 * Math.PI * j / 24, r = 0.52 * Math.cos(a); o[0] = s * (F2.x1 + 0.22 * Math.sin(a)); o[1] = h.y + r * Math.cos(b); o[2] = h.z + r * Math.sin(b); }, (i, j, o) => { o[0] = i / 8; o[1] = j / 24; }, { closedJ: true, flip: s > 0, color: (i, j, o) => o.fill(1) }));
  }
}

/** A brushed bar with a round end: a [y, z] profile pushed from xa to xb, shaded smooth along the profile. */
function round(poly, xa, xb, out, grey = 0.9) {
  const l = [0];
  poly.forEach((p, i) => { if (i) l.push(l[i - 1] + Math.hypot(p[0] - poly[i - 1][0], p[1] - poly[i - 1][1])); });
  out.brushed.push(gridGeo(poly.length, 2, (i, j, o) => { o[0] = j ? xb : xa; [o[1], o[2]] = poly[i]; }, (i, j, o) => { o[0] = l[i] / 9; o[1] = (j ? xb : xa) / 9; }, { flip: xb < xa, color: (i, j, o) => o.fill(grey) }));
  out.brushed.push(flat([xa, xb].flatMap((x, k) => cut(poly).map(t => [...t.map(p => [x, ...p]), [(k ? 1 : -1) * Math.sign(xb - xa), 0, 0], grey * 0.85]))));
}

/** The slider in the cover's hollow that carries the 12 o'clock half, and what is dark behind the gaps. */
function slider(out) {
  const y1 = -C.pin + R + 0.25, xl = rowsAt(1)[2].x0, xo = XI - 0.12, hi = (y) => outer(y) - C.plate - 0.05, lo = (y) => back(y) + 0.12;
  const run = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const y = mix(a, b, i / n); return [y, f(y)]; });
  out.dark.push(prism([...run(lo, y1, 11.5, 12), ...run(hi, 11.5, y1, 12)], -xo, xo, true, 0.12));
  const arc = Array.from({ length: 21 }, (_, i) => { const a = Math.PI / 2 + Math.PI * i / 20; return [-C.pin + R * Math.cos(a), R * Math.sin(a)]; });
  for (const s of [-1, 1]) {
    round([[y1 + 0.1, R], ...arc, [y1 + 0.1, Math.max(-R, lo(y1 + 0.1))]], s * xl, s * (BAND.widthClasp / 2 - 0.02), out, 0.8);
    for (const y of [-C.pin, C.pin]) out.dark.push(prism(circle(R - 0.2, 24, y), s * (xl - 0.35), s * (xl + 0.3)));
  }
  // tongues into the last links' rounds, and the floor of the opening before the 6 o'clock half's
  const gap = R + BAND.endGap, xr = BAND.widthClasp / 2 - 0.35;
  for (const s of [-1, 1]) { const a = s * (C.pin + R - 0.5), b = s * (C.pin + gap + 0.5); out.dark.push(prism([[a, -0.2], [b, -0.2], [b, 0.2], [a, 0.2]], -xr, xr, true)); }
  out.dark.push(prism([[F2.out1 - 0.3, 0.6], [C.pin - 1.0, 0.6], [C.pin - 1.0, 0.9], [F2.out1 - 0.3, 0.9]], -xl - 0.2, xl + 0.2, true, 0.04));
}

export async function buildClasp({ M, F, report }) {
  const { halves, tilt } = solveBand(), seam = halves[0].seam, group = new THREE.Group(), faults = [];
  const out = { ...bag(), cut: [] }, place = (g) => g.rotateX(Math.PI).rotateX(tilt).translate(0, seam[0], seam[1]);
  cover(out); blades(out); slider(out);

  // pin N of each half lies where the clasp's rounds are, and the last link clears the cover it runs in under
  halves.forEach((L, h) => {
    const sg = h ? -1 : 1, end = L.pins[L.pins.length - 1], off = Math.hypot(seam[0] + sg * C.pin * Math.cos(tilt) - sg * end[0], seam[1] + sg * C.pin * Math.sin(tilt) - end[1]);
    if (off > 1e-6) faults.push(`pin N of the ${h ? 6 : 12} o'clock half misses the clasp by ${off.toFixed(4)} mm`);
    const turn = Math.abs(L.turns[L.turns.length - 1]), last = placed([[0, R + 0.25], [R, R + 0.25], [3.4, R + 0.25]], [0, 0], -turn);
    for (const [d, z] of last) { const y = (h ? 1 : -1) * (C.pin + d); if (y > C.y0 && y < C.y1 && outer(y) - C.plate < z - 0.25 + 0.03) faults.push(`the cover touches the ${h ? 6 : 12} o'clock half's last link at y ${y.toFixed(1)}`); }
  });
  // both marks read the right way round: reading direction x cap direction must look at the reader
  const reads = (name, along, up, face) => { const [a, b, c] = [along, up, face].map(v => new THREE.Vector3(...v).applyAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI)); if (!(a.cross(b).dot(c) > 0.5)) faults.push(`${name} is mirrored`); };
  reads('HORAGE', [0, -1, 0], [-1, 0, 0], [0, 0, -1]); reads('the H', [-1, 0, 0], [0, -1, 0], [0, 0, 1]);

  let triangles = 0;
  for (const [name, mat, list] of [['clasp brushed', M.brushedAO, out.brushed], ['clasp buttons and edges', F.mirrorAO, out.polished], ['clasp engraving', Object.assign(F.cut.clone(), { vertexColors: true }), out.cut], ['clasp joint shadow', shadowSteel(), out.dark]]) {
    const g = merge(list), o = new THREE.Mesh(place(g), mat);
    if (!g.attributes.position.array.every(Number.isFinite)) faults.push(`${name} has points that are not numbers`);
    triangles += g.index.count / 3;
    o.name = name; o.castShadow = /brushed/.test(name); o.receiveShadow = true;
    group.add(o);
  }
  if (report) {
    report.clasp = { triangles, meshes: group.children.length, cover: [2 * X, C.y1 - C.y0], pinToPin: 2 * C.pin };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...faults.map(f => `clasp: ${f}`));
  }
  return { group };
}
