// The clasp: a brushed cover hinged on the 12 o'clock half, its plaque with the raised GS, a push button on each side, the
// U-shaped end piece of the 6 o'clock half, the two arms and the plate of the 12 o'clock half, and the closed blades under it.
//
// Drawn flat: +Y along the band towards the 12 o'clock half, +Z outward, 0 at the height of pin 7, X = 0 in the middle; pins 7
// lie at y = +-20.8. Then it is turned over and set at the seam. The free end of the cover is at -Y, by the 6 o'clock half.
// All figures below are NOT IN DIMS unless said: the side ones are read off a side-on picture of the closed clasp, on which
// both pins 7 and the 41.6 between them give the scale; the plaque off the maker's picture and two press pictures.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, roundPoly } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { raisedMark, GS } from '../gs-lake-suwa/emblem.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { bins, box, filled, mesh, outline, rim, rod, shaded, sheet, side, DOWN, GAP, LEANS, NOSE, UP } from './bracelet.js';

const HEAD = BAND.head, FINE = 0.04;
export const COVER = { crest: 6.52, mid: -0.5, R: 66, free: -15.8, hinge: 16.6, high: 4.4, half: BAND.coverWidth / 2, bevel: 0.27 };   // [R] band.js has the same length 0.8 further on
const WALL = 5.4, LEDGE = 7.0;                                 // [E] the cover's side walls start here inside; the step with the rulings
const SCREWS = [[-14.05, 1.73], [6.95, 2.6]], SCREW = 0.95;     // [R] along the band and below the top; 21 apart, 1.9 across
const BUTTON = { y0: -11.6, y1: -5.8, top: 0.55, low: 2.72, out: 0.95, gap: 0.22 };   // [R] 5.8 long, 2.2 high
const PLAQUE = { y: -9.05, long: 5.9, wide: 8.4, r: 0.95, band: 0.55, high: 0.28, floor: 0.03, letters: 4.5 };   // [R] a rectangle, wider than long
const BLADE = { mid: -1.5, R: 62.5, low: -1.5, high: 3.0, half: 5.1, rail: 3.8, pivot: 20.2, r: 1.2 };   // [R] height, line and pivot; [E] the split into a middle and two rails

const crest = (y) => COVER.crest - (y - COVER.mid) ** 2 / (2 * COVER.R), lean = (y) => Math.atan((y - COVER.mid) / COVER.R);
const under = (y) => BLADE.low - (y - BLADE.mid) ** 2 / (2 * BLADE.R);
/** The point `down` under the cover's top at y, square to it. */
const inside = (y, down) => { const a = lean(y); return [y - down * Math.sin(a), crest(y) - down * Math.cos(a)]; };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A closed anticlockwise outline [[y, z, inset]] as runs with normals; it creases where it turns more than `crease`. */
function runsOf(pts, crease = 0.42) {
  const n = pts.length, dir = pts.map((p, i) => { const b = pts[(i + 1) % n], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; return [(b[0] - p[0]) / l, (b[1] - p[1]) / l]; });
  const sharp = pts.map((_, i) => { const a = dir[(i + n - 1) % n], b = dir[i]; return Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) > crease; });
  const at = (i, d) => ({ y: pts[i][0], z: pts[i][1], in: pts[i][2] ?? FINE, n: [d[1], -d[0]] }), s = Math.max(0, sharp.indexOf(true)), runs = [];
  let run = [at(s, dir[s])];
  for (let k = 1; k <= n; k++) {
    const i = (s + k) % n, a = dir[(i + n - 1) % n], b = dir[i], m = Math.hypot(a[0] + b[0], a[1] + b[1]);
    if (sharp[i] || k === n) { run.push(at(i, sharp[i] ? a : [(a[0] + b[0]) / m, (a[1] + b[1]) / m])); runs.push(run); run = [at(i, b)]; } else run.push(at(i, [(a[0] + b[0]) / m, (a[1] + b[1]) / m]));
  }
  return runs;
}
/** A bar of that outline from x0 to x1. a and b: how its two sides are finished ({ grey, holes, fine }), or null for none. */
function bar(o, pts, x0, x1, a = {}, b = {}, { grey = 1, take = null, mid = 1 } = {}) {
  const runs = runsOf(pts), ring = outline(runs), ins = (s) => (!s || s.flush ? () => 0 : s.fine ? () => FINE : (p) => p.in), A = ins(a), B = ins(b);
  const xs = [(p) => x0 + A(p), ...span(0, 1, mid + 1).slice(1, -1).map(t => (p) => x0 + A(p) + (x1 - B(p) - x0 - A(p)) * t), (p) => x1 - B(p)];
  sheet(o.brushed, () => (take ? runs.filter(take) : runs), xs, { grey });
  if (a) { side(o.brushed, ring, () => x0, -1, { grey: a.grey ?? 1, holes: a.holes || [], inset: A }); rim(o.edge, ring, () => x0, -1, A); }
  if (b) { side(o.brushed, ring, () => x1, 1, { grey: b.grey ?? 1, holes: b.holes || [], inset: B }); rim(o.edge, ring, () => x1, 1, B); }
}
const rounded = (pts) => roundPoly(pts.map(([y, z, r = 0]) => [y, z, r]), 0, 6);

// ---- the cover ----------------------------------------------------------------------------------------------------------

function cover(o) {
  const { free, hinge, high, half, bevel } = COVER, b = bevel;
  // the free end: square to the top, its lower corner round; the hinge end: its lower corner cut away
  const foot = (y0, y1, h, n) => span(y0, y1, n).map(y => inside(y, h));
  const flankAt = (h) => {
    const f = inside(free, 0), h0 = inside(hinge, 0);
    const corner = [[...inside(free, 2.0)], ...span(0, 1, 6).map(t => { const a = Math.PI + t * Math.PI / 2, y = free + 0.95 + 0.95 * Math.cos(a), d = h - 0.95 - 0.95 * Math.sin(a); return inside(y, d); })];
    return [...corner, ...foot(free + 1.6, hinge - 1.95, h, 14), inside(hinge - 1.15, h - 0.12), inside(hinge, h - 1.95), inside(hinge, b * 1.6), [...h0, b],
      ...span(hinge, free, 26).slice(1, -1).map(y => [y, crest(y), b]), [...f, b], inside(free, b * 1.6)];
  };
  const isTop = (r) => r.length > 12 && r[8].n[1] > 0.8, pts = flankAt(high), step = flankAt(high - 0.35);
  const cut = roundPoly([[BUTTON.y0 - BUTTON.gap, BUTTON.top - 0.12], [BUTTON.y1 + BUTTON.gap, BUTTON.top - 0.12], [BUTTON.y1 + BUTTON.gap, BUTTON.low + BUTTON.gap + 0.1], [BUTTON.y0 - BUTTON.gap, BUTTON.low + BUTTON.gap + 0.1]], 0.6, 5);
  const holes = [...SCREWS.map(([y, d]) => { const [py, pz] = inside(y, d); return { y: py, z: pz, r: SCREW }; }), { pts: cut.map(([y, d]) => new THREE.Vector2(...inside(y, d))) }];
  for (const d of [-1, 1]) {
    const X = (p, q) => (d > 0 ? [p, q] : [-q, -p]), outer = { holes }, inner = { fine: true, grey: 0.45 }, not = { take: (r) => !isTop(r) };
    bar(o, pts, ...X(LEDGE, half), ...(d > 0 ? [inner, outer] : [outer, inner]), not);
    bar(o, step, ...X(WALL, LEDGE), ...(d > 0 ? [inner, null] : [null, inner]), { ...not, grey: 0.7 });
    for (const y of [-6.4, -4.4, -2.4, -0.4]) { const [py, pz] = inside(y, high - 0.35); box(o.dark, ...X(WALL + 0.25, LEDGE - 0.2), py - 0.04, py + 0.04, pz - 0.03, pz + 0.1); }   // [E] the rulings of the adjustment
    SCREWS.forEach((_, i) => filled(o, d * half, d, holes[i].y, holes[i].z, SCREW, { slot: i ? -0.95 : 0.95 }, 32));
    button(o, d, cut);
  }
  // the top over everything, and the thin plate it is between the walls
  sheet(o.brushed, () => runsOf(pts).filter(isTop), [(p) => -half + p.in, -half / 2, 0, half / 2, (p) => half - p.in]);
  const web = [...foot(free, hinge, 1.0, 16), ...span(hinge, free, 16).map(y => [y, crest(y)])];
  bar(o, web, -WALL, WALL, null, null, { take: (r) => !isTop(r), grey: 0.42 });
}
/** The push button in its cut-out. */
function button(o, d, cut) {
  const x = COVER.half, put = (deep) => (p, n) => { const [y, z] = inside(p[0], -p[1]), a = -lean(p[0]); return [[d * (x + deep + p[2]), y, z], [d * n[2], n[0] * Math.cos(a) - n[1] * Math.sin(a), n[0] * Math.sin(a) + n[1] * Math.cos(a)], y / BRUSH_TILE, z / BRUSH_TILE]; };
  const l = roundPoly([[BUTTON.y0, -BUTTON.low], [BUTTON.y1, -BUTTON.low], [BUTTON.y1, -BUTTON.top], [BUTTON.y0, -BUTTON.top]], 0.5, 6);
  // more points along its long sides, so that it follows the curve of the cover
  const fine = l.flatMap((p, i) => { const q = l[(i + 1) % l.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.8)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
  const b = plate(fine, { z0: -1.0, z1: BUTTON.out, bevel: 0.24, steps: 4 });
  o.brushed.lay(b.top, put(0)); o.edge.lay(b.edge, put(0));
  // the wall of the cut-out, and its dark floor
  const ring = [...cut, cut[0]].map(([y, dd]) => inside(y, dd)), cy = ring.reduce((t, p) => t + p[0], 0) / ring.length, cz = ring.reduce((t, p) => t + p[1], 0) / ring.length;
  let run = 0; const past = ring.map((p, i) => (run += i ? Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]) : 0));
  o.brushed.net([0, 0.9].map(deep => ring.map(([y, z], i) => o.brushed.v(d * (x - deep), y, z, 0, cy - y, cz - z, past[i] / BRUSH_TILE, deep / BRUSH_TILE, 0.3))));
  const m = o.dark.v(d * (x - 0.9), cy, cz, d, 0, 0), r = ring.map(([y, z]) => o.dark.v(d * (x - 0.9), y, z, d, 0, 0)); for (let i = 1; i < r.length; i++) o.dark.tri(m, r[i - 1], r[i]);
}
/** The plaque: a raised polished frame, a matt floor, and the letters with their heads towards the free end. */
function plaque(o) {
  const { y: yc, long, wide, r, band, high, floor, letters } = PLAQUE;
  const bend = (p, n) => { const y = yc + p[1], a = -lean(y), c = Math.cos(a), s = Math.sin(a); return [[p[0], y - p[2] * s, crest(y) + p[2] * c], [n[0], n[1] * c - n[2] * s, n[1] * s + n[2] * c], y / BRUSH_TILE, p[0] / BRUSH_TILE]; };
  const rect = (l, w, q) => { const c = roundPoly([[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]], q, 7); return c.flatMap((p, i) => { const e = c[(i + 1) % c.length], n = Math.max(1, Math.round(Math.hypot(e[0] - p[0], e[1] - p[1]) / 0.8)); return Array.from({ length: n }, (_, k) => [p[0] + (e[0] - p[0]) * k / n, p[1] + (e[1] - p[1]) * k / n]); }); };
  const frame = plate(rect(long, wide, r), { holes: [rect(long - 2 * band, wide - 2 * band, r - band * 0.7)], z0: -0.05, z1: high, bevel: 0.12, holeBevel: 0.1, steps: 1 });
  o.edge.lay(frame.top, bend); o.edge.lay(frame.edge, bend);
  // the floor is a sheet that follows the cover; its corners lie under the frame
  const at = ([x, y]) => { const [p, n, u, w] = bend([x, y, floor], [0, 0, 1]); return o.brushed.v(...p, ...n, u, w, 0.55); }, hl = long / 2 - band + 0.05, hw = wide / 2 - band + 0.05;
  o.brushed.net(span(-hl, hl, 10).map(y => span(-hw, hw, 4).map(x => at([x, y]))));
  for (const l of raisedMark(GS, { width: letters, turn: 180, z0: 0, z1: high - 0.02, bevel: 0.05 })) { o.edge.lay(l.top, bend); o.edge.lay(l.edge, bend); }
}

// ---- the pieces at pin 7 -------------------------------------------------------------------------------------------------

/** One of them, from the side: its own frame has pin 7 at the origin and s towards the cover. way +1: the 6 o'clock one. */
function arm({ tilt, slope, bend, way, end, r }) {
  const c = Math.cos(tilt), s = Math.sin(tilt), put = ([a, z, i]) => [way * (-HEAD + a * c - z * s), a * s + z * c, i], top = (a) => UP + slope * a - bend * a * a;
  // the end by the cover is square to the cover: find where the top and the underside reach it
  const lie = Math.tan(Math.abs(lean(way > 0 ? COVER.free : COVER.hinge))), at = (z, f) => { let a = 0; for (let i = 0; i < 30; i++) { const q = put([a, f(a)]); a += (-end + (z - q[1]) * lie - way * q[0]) / c; } return a; };
  const z1 = crest(way * -end), e1 = at(z1, top), e0 = at(z1, () => -DOWN), a0 = Math.atan2(-DOWN, -Math.sqrt(NOSE * NOSE - DOWN * DOWN));
  const pts = [
    ...span(-Math.PI, a0, 7).map(a => [NOSE * Math.cos(a), NOSE * Math.sin(a)]), ...span(-Math.sqrt(NOSE * NOSE - DOWN * DOWN), e0 - r, 6).slice(1).map(a => [a, -DOWN]),
    ...(r > 0 ? span(-Math.PI / 2, 0, 5).slice(1).map(a => [e0 - r + r * Math.cos(a), -DOWN + r + r * Math.sin(a)]) : []), [e1 + (e0 - e1) * 0.15, top(e1) * 0.85 - DOWN * 0.15], [e1, top(e1), 0.3],
    ...span(e1, -NOSE + 0.12, 8).slice(1).map(a => [a, top(a), 0.3]), [-NOSE, top(-NOSE) - 0.12, 0.3], [-NOSE, top(-NOSE) - 0.6],
  ].map(put);
  return { pts: way > 0 ? pts : pts.slice().reverse(), put, top, e1, e0 };
}
function ends(o) {
  const rows = rowsAt(BAND.widthClasp), x0 = rows[2].x0, half = BAND.widthClasp / 2 + 0.05, notch = NOSE + GAP, d0 = { fine: true, grey: 0.5 }, in0 = { flush: true, grey: 0.5 };
  // the U-shaped piece at 6: two arms and the bridge at its cover end, one brushed surface, with two plain pins a side
  const u = arm({ tilt: 28 * Math.PI / 180, slope: Math.tan(LEANS[6] - 28 * Math.PI / 180), bend: 0.0034, way: 1, end: 16.08, r: 0 });
  const plain = [u.put([0, 0]), u.put([3.18, 0.05])].map(([y, z]) => ({ y, z, r: 0.64 }));
  bar(o, u.pts, x0, half, in0, { holes: plain }); bar(o, u.pts, -half, -x0, { holes: plain }, in0);
  for (const d of [-1, 1]) for (const p of plain) filled(o, d * half, d, p.y, p.z, p.r, { pin: true });
  const bridge = [[notch, -DOWN], [u.e0, -DOWN], [u.e1, u.top(u.e1)], ...span(u.e1, notch, 5).slice(1).map(a => [a, u.top(a)])].map(u.put);
  bar(o, bridge, -x0, x0, null, null);
  // the 12 o'clock half: two arms that end at the cover, a slotted screw on one side and the pin's plain end on the other
  const t = 14.5 * Math.PI / 180, w = arm({ tilt: t, slope: Math.tan(LEANS[12] - t), bend: 0.0125, way: -1, end: COVER.hinge + 0.14, r: 0.6 }), [py, pz] = w.put([0, 0]);
  const on = [{ y: py, z: pz, r: 0.78 }];
  bar(o, w.pts, x0, half, d0, { holes: on }); bar(o, w.pts, -half, -x0, { holes: on }, d0);
  filled(o, half, 1, py, pz, 0.78, { slot: -0.35 }); filled(o, -half, -1, py, pz, 0.78, { pin: true });
  // the plain plate between them, a little lower, which slides under the cover
  const low = 0.28, deep = [15.4, 13, 11, 9], plateTop = [...span(notch, w.e1 - 0.2, 4).map(a => w.put([a, w.top(a) - low])), ...deep.map(y => inside(y, 1.35))];
  const tongue = [...plateTop, ...deep.slice().reverse().map(y => inside(y, 2.6)), ...span(w.e1 - 0.2, notch, 3).map(a => w.put([a, w.top(a) - low - 1.5]))];
  bar(o, tongue, -x0 + 0.02, x0 - 0.02, null, null, { grey: 0.9 });
}

// ---- the blades, folded ---------------------------------------------------------------------------------------------------

function blades(o) {
  const { high, half, rail, pivot, r } = BLADE, zp = under(pivot) + r, tint = 0.72, g = { fine: true, grey: tint }, dim = { fine: true, grey: 0.4 };
  // the end at the pivot: square across, its two corners rounded
  const lean = Math.atan((under(pivot + 0.1) - under(pivot - 0.1)) / 0.2), [c, s] = [Math.cos(lean), Math.sin(lean)], far = 1.08, up1 = 1.0;
  const nose = [[far - 0.45, 0.45 - r, 0.45, -Math.PI / 2], [far - 0.6, up1 - 0.6, 0.6, 0]].flatMap(([u, w, k, a]) => span(a, a + Math.PI / 2, 5).map(b => { const [m, n] = [u + k * Math.cos(b), w + k * Math.sin(b)]; return [pivot + m * c - n * s, zp + m * s + n * c]; }));
  // a rail: along the wrist from the pivot, then up to the cross bar in the cover's free end
  const tip = -11.45, rails = [...span(tip, pivot, 20).slice(0, -1).map(y => [y, under(y)]), ...nose, ...span(pivot - 1.2, -9.4, 16).map(y => [y, under(y) + high]),
    [-11.4, 2.75], [-13.4, 4.2], [-14.6, 3.3], [-13.0, 1.75], [-10.9, 0.95], [-10.15, 0.45], [-10.1, -0.1], [-10.35, -0.7], [-10.8, -1.25], [-11.25, -1.65]];
  bar(o, rails, rail, half, dim, { ...g, holes: [{ y: pivot, z: zp, r: 0.73 }] }, { grey: tint }); bar(o, rails, -half, -rail, { ...g, holes: [{ y: pivot, z: zp, r: 0.73 }] }, dim, { grey: tint });
  for (const d of [-1, 1]) { filled(o, d * half, d, pivot, zp, 0.73, { pin: true, deep: 0.3 }); }
  // the wide middle one, fixed to the end piece at 6 by its neck
  const neck = [[-18.3, -1.35], [-16.2, under(-15.6) + 0.1], [-15.2, under(-15.2)]], lift = [[-16.0, 0.7], [-18.2, -0.4]];
  const middle = [...neck, ...span(-14, pivot, 18).slice(0, -1).map(y => [y, under(y)]), ...nose, ...span(pivot - 0.6, -13.4, 16).map(y => [y, under(y) + 1.25]), [-15.2, -0.25], ...lift];
  bar(o, middle, -rail + 0.08, rail - 0.08, dim, dim, { grey: tint });
  const wing = [...neck, ...span(-14.2, -11.6, 4).map(y => [y, under(y)]), [-11.75, under(-11.75) + 0.16], [-12.6, under(-12.6) + 0.42], [-13.5, -1.6], [-14.4, -1.05], [-15.2, -0.25], ...lift];
  bar(o, wing, rail - 0.08, half, null, g, { grey: tint }); bar(o, wing, -half, -rail + 0.08, g, null, { grey: tint });
  // no light comes through between the blades and the cover
  const core = [...span(-15.0, 17.0, 14).map(y => [y, under(y) + 1.1]), [16.2, 1.2], ...span(15.4, -15.0, 12).map(y => inside(y, 1.3))], dark = { brushed: o.dark, edge: o.dark };
  bar(dark, core, 0.2 - rail, rail - 0.2);
  // the cross bar the rails turn on, and the catch: a small post with a round head
  rod(o.edge, 0.95, -WALL, WALL, ...inside(...SCREWS[0]));
  const cy = -5.2, z = under(cy) + 1.2, up = (geo, h) => geo.rotateX(Math.PI / 2).translate(0, cy, z + h);
  o.edge.add(up(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 20), 0.6)); o.edge.add(up(new THREE.CylinderGeometry(0.55, 0.8, 0.4, 20), 1.4));
}

export function buildClasp({ M, S = {}, report }) {
  const { L } = solveBand(), o = bins(), group = new THREE.Group();
  cover(o); plaque(o); ends(o); blades(o);
  const lay = (s) => s.geometry().rotateY(Math.PI).translate(0, 0, L.seam[1]), bright = S.edge || (M && M.polished);
  group.add(mesh([lay(o.brushed)], S.band || shaded(S.brushed, M), 'clasp, brushed'), mesh([lay(o.edge)], bright, 'clasp, polished edges', false), mesh([lay(o.head)], S.satin || (M && M.satin), 'clasp, satin', false), mesh([lay(o.dark)], M && M.gasket, 'clasp, seams'));
  group.name = 'clasp';
  if (report) report.clasp = { triangles: group.children.reduce((t, m) => t + m.geometry.index.count / 3, 0), cover: +(COVER.hinge - COVER.free).toFixed(1) };
  return { group };
}
