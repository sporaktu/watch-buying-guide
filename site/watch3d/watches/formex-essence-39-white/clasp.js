// The butterfly clasp, shut, its fine adjustment pushed in: two halves that meet under the wrist, FORMEX sunk in the
// centre plate of the 12 half and the mark in the 6 half's, a push button in each flank at the seam, and the folded
// blades between them and the wrist. Drawn in the bracelet's own flat frame (link.js: x, s along the band, h outward),
// so its bars, bevels and gaps run on from the links'. Each half is built towards 12; the 6 half is turned half a turn.
//
// Read off (scales by the 18 mm width): aBlogtoWatch 15, the clasp shut; Fratello 10, shut but pulled out by the
// adjustment, for the engraving; Fratello 8 and 9, half open, for the flanks, the slide and the blades.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, roundPoly } from '../../kit/geo.js';
import { BAND, solveBand, widthOf } from './band.js';
import { EASE, LIP, Sheets, bar, bend, block, lipOf, outline, slotted, smooth, valley } from './link.js';
import { MARK, wordmark } from './logo.js';

const LAST = BAND.segments * BAND.pitch, SEAM = LAST + BAND.head, Q = BAND.pitch / 4, G = BAND.gap / 2;
// NOT IN DIMS: this part's own figures, mm
export const CLASP = {
  seam: 0.035, plate: 0.13,           // [E] each outer bar, and each centre plate, stops this far short of the seam
  lip: { r: 0.55, crease: LIP.crease },   // [R] the roll at the seam, smaller than the links'
  thick: 1.72,                        // [R] the flank grows from the links' 1.3 to this at the seam, round the hinge
  pin: { s: 1.25, h: -0.75, r: 0.27 },              // [R] the hinge pin's hole in the flank, from the seam
  word: { cap: 1.05, s: 1.63 },       // [R] FORMEX is 0.9 of the plate's width; its middle's distance from the seam
  mark: 1.13,                         // [R] times its size on the dial, in the middle of its plate
  deep: 0.1, slope: 0.05,             // [E] the engraving
  button: { half: 2.8, out: 10.1, cut: 0.85, h: [-1.82, -3.4], bevel: 0.22 },   // [R] length and reach; height [E]
  slide: { h: -1.78, s: [-0.6, 5.0], x: 7.5, screw: [0.95, 3.75, 0.68] },       // [R] the slide's plate, from the last screw on
  // [R] the blades: an arm with a long slot from each half's hinge out to the ends of the two rails that lie beside it
  arm: { half: [3.0, 3.9], h: [-1.95, -2.9], from: 1.25, to: 17.6, slot: [1.45, 4.6, 14.4] },
  rail: { x: [4.35, 6.9], h: [-1.95, -3.3], to: 18.2 },
  cross: { x: 7.3, half: 2.3, h: [-2.95, -3.6] },   // [E] joins the rails in the middle and carries the buttons
};

const mix = (a, b, t) => a + (b - a) * t, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const uv = (s, x) => [s / BRUSH_TILE, x / BRUSH_TILE];

/** The outline of a bar whose two ends are not alike: a link's end at s0, the clasp's seam at s1. */
function ends(s0, s1, down1, mark) {
  const o = { up: BAND.up, ru: BAND.lipUnder, mark }, a = outline(s0, s1, { ...o, down: BAND.down, lip: LIP });
  const b = outline(s0, s1, { ...o, down: down1, lip: CLASP.lip, ru: 0.5 }), from = s0 + BAND.lipUnder, to = s1 - 0.5, n = 14;
  const h = (s) => -mix(BAND.down, down1, smooth((s - s0 - 3) / (s1 - s0 - 4.5))), d = 0.01;
  const under = Array.from({ length: n + 1 }, (_, i) => { const s = mix(to, from, i / n), m = (h(s + d) - h(s - d)) / (2 * d), l = Math.hypot(1, m); return { s, h: h(s), n: [m / l, -1 / l], u: s, g: 1 }; });
  const top = Array.from({ length: 13 }, (_, i) => { const s = mix(s0 + lipOf(LIP).along, s1 - lipOf(CLASP.lip).along, i / 12); return { s, h: BAND.up, n: [0, 1], u: s, g: 1 }; });
  return { top, lip1: b.lip1, end1: b.end1, foot1: b.foot1, under, foot0: a.foot0, end0: a.end0, lip0: a.lip0 };
}

/** Closed outlines of a set of strokes `w` wide with round ends: the zero line of their distance, walked over a fine grid.
 *  Outer lines run anticlockwise, the inside of a ring (O) clockwise. */
function strokeOutlines(strokes, w, step = 0.03) {
  const segs = strokes.flatMap(s => s.slice(1).map((b, i) => [s[i][0], s[i][1], b[0] - s[i][0], b[1] - s[i][1]]));
  const xs = strokes.flat().map(p => p[0]), ys = strokes.flat().map(p => p[1]), x0 = Math.min(...xs) - w, y0 = Math.min(...ys) - w;
  const nx = Math.ceil((Math.max(...xs) + w - x0) / step), ny = Math.ceil((Math.max(...ys) + w - y0) / step);
  const dist = (x, y) => { let best = 1e9; for (const [a, b, c, d] of segs) { const t = Math.min(1, Math.max(0, ((x - a) * c + (y - b) * d) / (c * c + d * d || 1))); best = Math.min(best, (x - a - c * t) ** 2 + (y - b - d * t) ** 2); } return Math.sqrt(best) - w / 2 + 1e-7; };
  const val = Array.from({ length: nx + 1 }, (_, i) => Float64Array.from({ length: ny + 1 }, (_, j) => dist(x0 + i * step, y0 + j * step)));
  const next = new Map(), point = new Map();
  const cross = (i, j, k, l) => { const a = val[i][j], b = val[k][l], id = i < k || j < l ? `${i},${j},${k},${l}` : `${k},${l},${i},${j}`, t = a / (a - b); if (!point.has(id)) point.set(id, [x0 + mix(i, k, t) * step, y0 + mix(j, l, t) * step]); return id; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    // the cell's corners anticlockwise: the line leaves where the walk goes from inside to outside and comes in at the next way back
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], out = [], back = [];
    for (let k = 0; k < 4; k++) { const [p, q] = c[k], [r, s] = c[(k + 1) % 4], a = val[p][q] < 0, b = val[r][s] < 0; if (a && !b) out.push([k, cross(p, q, r, s)]); if (!a && b) back.push([k, cross(p, q, r, s)]); }
    for (const [k, id] of out) { const hit = back.slice().sort((p, q) => (p[0] - k + 4) % 4 - (q[0] - k + 4) % 4)[0]; next.set(id, hit[1]); }
  }
  const loops = [];
  while (next.size) { let id = next.keys().next().value; const loop = []; while (next.has(id)) { loop.push(point.get(id)); const to = next.get(id); next.delete(id); id = to; } loops.push(loop); }
  return loops.map(l => l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > step * 0.2; }));
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** The flat top of a centre plate, x to either side of the middle and s0..s1, with `loops` ([x, s]) sunk in it. */
function engravedTop(S, B, half, s0, s1, loops) {
  const V = (x, s, h, n, g = 1, turn = false) => ({ p: B.at(x, s, h), n: B.dir(s, n), uv: turn ? uv(x, s) : uv(s, x + 5), g }), up = BAND.up;
  const outer = loops.filter(l => area(l) > 0), rings = loops.filter(l => area(l) < 0), corners = [[-half, s0], [half, s0], [half, s1], [-half, s1]];
  S.face('brush', corners, outer, ([x, s]) => V(x, s, up, [0, 0, 1]));
  for (const l of rings) S.face('brush', [...l].reverse(), [], ([x, s]) => V(x, s, up, [0, 0, 1]));   // what stands inside an O
  const foot = new Map(loops.map(l => [l, insetPoly(l, CLASP.slope)]));
  for (const l of loops) {
    const f = foot.get(l), n = l.length;
    S.grid('brush', n + 1, 2, (i, j) => { const k = i % n, p = (j ? f : l)[k], a = l[(k + n - 1) % n], b = l[(k + 1) % n], t = unit([b[0] - a[0], b[1] - a[1]]); return V(p[0], p[1], up - (j ? CLASP.deep : 0), unit([-t[1] * CLASP.deep, t[0] * CLASP.deep, CLASP.slope]), j ? 0.6 : 0.95); });
  }
  // the floor's grain lies across, so it answers the light where the plate does not
  for (const l of outer) S.face('brush', foot.get(l), rings.filter(r => inside(r[0], l)).map(r => foot.get(r)), ([x, s]) => V(x, s, up - CLASP.deep, [0, 0, 1], 0.62, true));
}
const inside = ([x, y], l) => { let hit = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, d] = l[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) hit = !hit; } return hit; };

/** A strip of steel along the band from s0 to s1 between x0(s) and x1(s), h0 (towards the links) to h1 (the wrist), with a polished bevel on the wrist side. */
function strip(S, B, { x0, x1, h: [h0, h1], s0, s1, n = 22, bevel = 0.16, inner = () => bevel, m = 1, at = Array.from({ length: n + 1 }, (_, i) => mix(s0, s1, i / n)) }) {
  const f = (v) => (typeof v === 'function' ? v : () => v), a = f(x0), b = f(x1), D = Math.SQRT1_2;
  const V = (x, s, h, nn, g = 1) => ({ p: B.at(m * x, s, h), n: B.dir(s, [m * nn[0], nn[1], nn[2]]), uv: uv(s, x + h), g });
  const run = (key, p, q, nn) => S.grid(key, at.length, 2, (i, j) => { const s = at[i], [x, h] = (j ? q : p)(s); return V(x, s, h, nn); });
  const A = (s) => [a(s), h0], C = (s) => [b(s), h0], A1 = (s) => [a(s), h1 + inner(s)], C1 = (s) => [b(s), h1 + bevel], A2 = (s) => [Math.min(b(s) - bevel, a(s) + inner(s)), h1], C2 = (s) => [b(s) - bevel, h1];
  run('satin', A, C, [0, 0, 1]); run('satin', A2, C2, [0, 0, -1]);
  run('satin', A, A1, [-1, 0, 0]); run('satin', C, C1, [1, 0, 0]); run('polish', A1, A2, [-D, 0, -D]); run('polish', C1, C2, [D, 0, -D]);
  for (const [s, k] of [[s0, -1], [s1, 1]]) S.grid('satin', 2, 2, (i, j) => V((i ? b : a)(s), s, j ? h1 + 0.02 : h0, [0, k, 0]));
}

/** A round bar across the bracelet: a hinge. */
function barrel(S, B, x0, x1, s, h, r, n = 24) {
  const w = (i) => 2 * Math.PI * i / n;
  S.grid('satin', n + 1, 2, (i, j) => { const c = Math.cos(w(i)), k = Math.sin(w(i)); return { p: B.at(j ? x1 : x0, s + r * c, h + r * k), n: B.dir(s, [0, c, k]), uv: uv(j ? x1 : x0, r * w(i)) }; });
  for (const [x, m] of [[x0, -1], [x1, 1]]) S.face('satin', Array.from({ length: n }, (_, i) => [r * Math.cos(w(i)), r * Math.sin(w(i))]), [], ([a, b]) => ({ p: B.at(x, s + a, h + b), n: [m, 0, 0], uv: uv(a, b) }));
}

/** The push button on the 3 o'clock flank: a long block with cut corners, bevelled all round, satin on its outer face. */
function button(S, B) {
  const { half, out, cut, h: [h0, h1], bevel } = CLASP.button, pts = [[7, SEAM - half], [out - cut, SEAM - half], [out, SEAM - half + cut], [out, SEAM + half - cut], [out - cut, SEAM + half], [7, SEAM + half]];
  const top = insetPoly(pts, bevel), n = pts.length, V = (p, h, nn) => ({ p: B.at(p[0], p[1], h), n: B.dir(SEAM, nn), uv: uv(p[1], p[0] + h), g: 1 });
  for (let i = 0; i + 1 < n; i++) {
    const a = pts[i], b = pts[i + 1], [tx, ty] = unit([b[0] - a[0], b[1] - a[1]]), N = [ty, -tx, 0], tilt = (k, c) => unit([N[0] + (i === 2 ? 0 : 0.12 * c * tx), N[1] + (i === 2 ? 0 : 0.12 * c * ty), k]);
    S.grid(i === 2 ? 'satin' : 'polish', 2, 2, (u, v) => V(u ? b : a, v ? h1 + bevel : h0 - bevel, tilt(0, u ? 1 : -1)));
    for (const [h, k, d] of [[h0, 1, -bevel], [h1, -1, bevel]]) S.grid('polish', 2, 2, (u, v) => V(v ? (u ? top[i + 1] : top[i]) : u ? b : a, v ? h : h + d, tilt(k, u ? 1 : -1)));
  }
  for (const [h, k] of [[h0, 1], [h1, -1]]) S.face('satin', top, [], (p) => V(p, h, [0, 0, k]));
}

/** One half with its share of what lies under it, built towards 12. loops: what is sunk in its centre plate. */
function clasp(B, loops) {
  const S = new Sheets(), half = BAND.centre / 2, xi = half + BAND.hair, b = (s) => widthOf(Math.min(s, LAST)) / 2, e = EASE;
  const o0 = LAST - Q + G, o1 = SEAM - CLASP.seam, c0 = LAST + Q + G, c1 = SEAM - CLASP.plate;
  const outer = ends(o0, o1, CLASP.thick, BAND.bevel), { s: ps, h: ph, r: pr } = CLASP.pin;
  const lit = valley(LIP, G), open = (d) => lit(d + (o0 + o1) / 2 - LAST - Q);   // the centre row's gap lets light on to the outer bars' sides
  for (const m of [1, -1]) {
    bar(S, B, outer, { m, a: xi, b, up: BAND.up, bevel: BAND.bevel, open, grain: 31 + 2 * m, hole: { s: SEAM - ps, h: ph, r: pr, sunk: 0.35, slot: 0.004, rim: 0.05 } });
    const x = [m * (half - 0.08), m * (xi + 0.08)].sort((p, q) => p - q);
    block(S, B, ...x, o0 + 0.12, o1 - 0.12, -0.6, 0.6);                       // dark in the hairline between the rows
  }
  // the centre plate: its top is drawn apart, with the engraving in it
  const plate = ends(c0, c1, 1.5, 0);
  bar(S, B, plate, { m: 1, a: -half, b: () => half, up: BAND.up, grain: 5, skin: false });
  engravedTop(S, B, half - e, plate.top[0].s, plate.top.at(-1).s, loops((c0 + c1) / 2));
  // dark behind the seam, and where the slide leaves the last links
  block(S, B, -b(SEAM) + 0.25, b(SEAM) - 0.25, SEAM - 0.5, SEAM, -0.9, 0.62);
  block(S, B, -half - 0.1, half + 0.1, c0 - 0.5, c0 + 0.3, -0.8, 0.5);

  // towards the wrist: the slide with its two screws, the arm, the rails and what joins them
  const L = CLASP.slide, [sx, ss, sr] = L.screw, holes = [1, -1].map(m => Array.from({ length: 28 }, (_, i) => [m * sx + (sr + 0.05) * Math.cos(2 * Math.PI * i / 28), LAST + ss + (sr + 0.05) * Math.sin(2 * Math.PI * i / 28)]));
  S.face('satin', [[-L.x, LAST + L.s[0]], [L.x, LAST + L.s[0]], [L.x, LAST + L.s[1]], [-L.x, LAST + L.s[1]]], holes, ([x, s]) => ({ p: B.at(x, s, L.h), n: B.dir(s, [0, 0, -1]), uv: uv(x, s) }));
  for (const m of [1, -1]) slotted(S, (u, v, w) => B.at(m * sx + u, LAST + ss + v, L.h - w + 0.02), ([p, q, r]) => B.dir(LAST + ss, [p, q, -r]), { r: sr, slot: 0.09, turn: 0.75, deep: 0.2, low: 0.25 });
  const A = CLASP.arm, R = CLASP.rail, C = CLASP.cross, [w, from, to] = A.slot, mid = (from + to) / 2, long = (to - from) / 2 - w;
  const slot = (s) => { const d = Math.max(0, Math.abs(SEAM - s - mid) - long); return d >= w ? 0 : Math.sqrt(w * w - d * d); };
  const lip = (s) => Math.min(0.16, slot(s)), round = Array.from({ length: 13 }, (_, i) => w * (1 - Math.cos(Math.PI / 2 * i / 12)));
  const cuts = [SEAM - A.to, ...round.map(d => SEAM - to + d), ...Array.from({ length: 20 }, (_, i) => mix(SEAM - to + w, SEAM - from - w, (i + 1) / 21)), ...round.map(d => SEAM - from - d).reverse(), SEAM - A.from];
  const wide = (s) => mix(A.half[0], A.half[1], smooth((SEAM - s - 1.5) / 5));
  for (const m of [1, -1]) {
    strip(S, B, { m, x0: slot, x1: wide, h: A.h, s0: SEAM - A.to, s1: SEAM - A.from, at: cuts, inner: lip });
    strip(S, B, { m, x0: R.x[0], x1: R.x[1], h: R.h, s0: SEAM - R.to, s1: SEAM });
    barrel(S, B, m > 0 ? R.x[0] - 0.02 : -R.x[1], m > 0 ? R.x[1] : -R.x[0] + 0.02, SEAM - R.to, (R.h[0] + R.h[1]) / 2 - 0.02, 0.72);
    strip(S, B, { m, x0: 0, x1: C.x, h: C.h, s0: SEAM - C.half, s1: SEAM, n: 2, inner: () => 0 });
  }
  barrel(S, B, -A.half[1], A.half[1], SEAM - A.to, (A.h[0] + A.h[1]) / 2 - 0.15, 0.68); barrel(S, B, -A.half[0], A.half[0], SEAM - A.from, A.h[0] - 0.35, 0.62);
  button(S, B);
  return S.geometries();
}

const NAMES = { brush: 'brushed', polish: 'polished', satin: 'satin', gap: 'dark' };

export function buildClasp({ M, F }) {
  const { line } = solveBand(), B = bend(line), group = new THREE.Group(), steel = { brush: M.brushedAO, polish: M.polishedAO, satin: M.satin, gap: F.gap };
  // Seen from below with the crown to the right, 12 is at the foot of the picture and s runs up it: FORMEX stands upright
  // there, its feet towards 12. The mark is the same upside down.
  const word = wordmark(CLASP.word.cap), name = strokeOutlines(word.strokes, word.stroke).map(l => l.map(([x, y]) => [x, SEAM - CLASP.word.s + y]));
  const mark = (s) => [roundPoly(MARK.map(([x, y, r]) => [x * CLASP.mark, y * CLASP.mark, r * CLASP.mark]), 0, 4).map(([x, y]) => [x, s + y])];
  for (const [title, turn, loops] of [['clasp 12, FORMEX', 0, () => name], ['clasp 6, the mark', Math.PI, mark]]) {
    const part = new THREE.Group(); part.name = title; part.rotation.z = turn;
    for (const [key, g] of Object.entries(clasp(B, loops))) { const mesh = new THREE.Mesh(g, steel[key]); mesh.name = `${title}: ${NAMES[key]}`; mesh.castShadow = key !== 'gap'; mesh.receiveShadow = true; part.add(mesh); }
    group.add(part);
  }
  return { group };
}
