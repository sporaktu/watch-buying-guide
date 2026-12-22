// The folding clasp, closed: the cover with its two push pieces and the engraved winged hourglass, the hinge piece at each
// end with the last pin of that half of the bracelet, and under the cover the fork and the blade folded over the plate with
// its two studs and the slide of the micro-adjustment.
//
// Frame while building: x across as on the watch, y = s along the clasp from the 12 o'clock pin (-18.5) to the 6 o'clock pin
// (+18.5), z = o outward from the line of the two pins. Everything is drawn straight and then sheared outward by one shallow
// curve, bend(s), so all the stacked parts keep their distances; past the pins the curve runs on straight.
// Only the winged hourglass is engraved. The photographs also show an arrow and three letters on the wrist side of a hinge
// piece; the letters are not confirmed for this reference, so those faces are plain.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, lathe, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { densify, placed } from '../../kit/link.js';
import { BAND, overhang, solveBand } from './band.js';
import { wings } from './lettering.js';

const HEAD = BAND.head, UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, OVER = overhang();
const BX = BAND.rowCentre / 2 + BAND.rowGap / 2;     // inner side of the outer bars

const C = {
  sag: 1.8,          // [R] the cover's own curve: its middle stands this far outside the line of the pins
  half: 18.1,        // [R] half its length
  x: 9.6,            // NOT IN DIMS: 19.2 wide, [R] against the last links on clasp-closed.png
  wall: 0.85,        // [R] thickness of its sides
  top: 1.76,         // [E] the shoulders beside the panel...
  panel: 0.28,       // [R] ...the panel stands this far above them...
  step: 6.05,        // NOT IN DIMS: [R] ...as far as this from the middle: 0.68 of the flat top's width on clasp-closed.png,
                     // 0.70 and 0.71 at the two ends on hydro-gallery-clasp-emblem.png...
  hollow: 0.34,      // [R] ...and meets them in a hollow this wide
  under: 1.34,       // inner face of its top
  bottom: -1.75,     // [R] lower edge of its sides
  bevel: 0.9,        // [R] the polished bevel along both long sides
  endBevel: 0.45,    // [R] the polished bevel across both ends, this long...
  endDrop: 0.3,      // [E] ...and this deep
  corner: 1.8,       // [R] lower corners of the sides
  wings: 10.1,       // NOT IN DIMS: [R] width of the emblem: 0.838 of the panel's on both pictures...
  wingsEnd: 6.0,     // [R] ...and how far its wing tips are from the 6 o'clock end
  hinge: 8.7,        // half width of the hinge pieces
  hingeTop: 1.27,    // their top, under the cover's
  hole: 0.55, head: 0.44, slot: 0.13,
};
const PUSH = { s: 6.6, length: 7.0, o0: -1.7, o1: 0.2, x0: 9.4, x1: 10.9 };   // [R] the push pieces

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
export const bend = (s) => (Math.abs(s) <= HEAD ? C.sag * (1 - (s / HEAD) ** 2) : -2 * C.sag / HEAD * (Math.abs(s) - HEAD));
const slope = (s) => (Math.abs(s) <= HEAD ? -2 * C.sag * s / HEAD ** 2 : -2 * C.sag / HEAD * Math.sign(s));

/** A finished part, drawn straight, laid along the clasp's curve. */
function bent(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const s = p.getY(i), ny = n.getY(i) - slope(s) * n.getZ(i), l = Math.hypot(n.getX(i), ny, n.getZ(i)) || 1;
    p.setZ(i, p.getZ(i) + bend(s)); n.setXYZ(i, n.getX(i) / l, ny / l, n.getZ(i) / l);
  }
  return g;
}

/** Vertex greys: a number, or a function of (x, s, o). */
function paint(g, grey) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(typeof grey === 'function' ? grey(p.getX(i), p.getY(i), p.getZ(i)) : grey, i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!g.index) g.setIndex([...Array(p.count).keys()]);
  return g;
}

/** UVs with the grain along the clasp, and across it on the faces that look along it. */
function grain(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.6) uv.setXY(i, p.getX(i) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);
    else uv.setXY(i, p.getY(i) / BRUSH_TILE, (p.getX(i) + p.getZ(i)) / BRUSH_TILE);
  }
  return g;
}

/** A polished side face reads as a slight dome: its normals lean by up to 3 degrees along the clasp and 4.5 across. */
function domed(g, [s0, s1], [o0, o1]) {
  const p = g.attributes.position, n = g.attributes.normal, lean = (v, a, b, deg) => Math.tan(deg * Math.PI / 180) * (2 * v - a - b) / (b - a);
  for (let i = 0; i < p.count; i++) { const y = lean(p.getY(i), s0, s1, 3), z = lean(p.getZ(i), o0, o1, 4.5), l = Math.hypot(1, y, z); n.setXYZ(i, Math.sign(n.getX(i)) / l, y / l, z / l); }
  return g;
}

// --- the cover ------------------------------------------------------------------------------------------------------

const END = [0, 0.03, 0.1, 0.22, C.endBevel, 0.7, 1.0, 1.35, 1.8];
const S = [...END.map(e => -C.half + e), ...Array.from({ length: 27 }, (_, i) => -C.half + 1.8 + (i + 1) * (2 * C.half - 3.6) / 28), ...END.map(e => C.half - e).reverse()];
const round = (e, r) => (e < r ? r - Math.sqrt(r * r - (r - e) ** 2) : 0);
const FLAT = S.filter(s => Math.abs(s) < C.half - C.endBevel + 1e-6);      // between the two end bevels
const drop = (s) => C.endDrop * Math.max(0, 1 - (C.half - Math.abs(s)) / C.endBevel), foot = (s) => C.bottom + round(C.half - Math.abs(s), C.corner);

/**
 * One strip of the cover: line(s) gives its points [x, o] across, in the order that keeps the metal on the right; at: the
 * places along the clasp it is drawn through. grey: one shade, or one to each point across.
 */
function strip(line, grey, at = S) {
  const rows = at.map(line), n = rows[0].length, mid = rows[at.length >> 1], v = [0];
  for (let i = 1; i < n; i++) v.push(v[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
  return gridGeo(n, at.length, (i, j, out) => { const [x, o] = rows[j][i]; out[0] = x; out[1] = at[j]; out[2] = o; },
    (i, j, out) => { out[0] = at[j] / BRUSH_TILE; out[1] = (mid[0][0] + v[i]) / BRUSH_TILE; }, { color: (i, j, out) => { out[0] = out[1] = out[2] = Array.isArray(grey) ? grey[i] : grey; } });
}

function cover(set) {
  const { x: X, top: T, bevel: B, step: P, hollow: H, under: U } = C, IN = X - C.wall, peak = T + C.panel, mirror = (line) => (s) => line(s).map(([x, o]) => [-x, o]).reverse();
  const crest = (x) => peak + 0.04 * (1 - (x / P) ** 2);
  const wall = (s) => [0, 0.33, 0.66, 1].map(t => { const a = foot(s) + 0.16, b = T - B - drop(s); return [-X, a + (b - a) * t]; });
  const bevel = (s) => [[-X, T - B - drop(s)], [-X + B * 0.5, T - B * 0.5 - drop(s)], [-X + B, T - drop(s)]];
  const side = (s) => [[-X + B, T - drop(s)], [-(X - B + P + H) / 2, T - drop(s)], [-P - H, T - drop(s)]];
  // the step: a hollow that starts level with the shoulder and ends nearly upright, and a small round onto the panel
  const HOLLOW = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 1.35; return [-P - H * (1 - Math.sin(a) / Math.sin(1.35)), (C.panel - 0.06) * (1 - Math.cos(a)) / (1 - Math.cos(1.35))]; });
  const rise = (s) => [...HOLLOW.map(([x, o]) => [x, T + o - drop(s)]), [-P + 0.02, crest(P) - 0.018 - drop(s)], [-P + 0.06, crest(P) - drop(s)]];
  const RISE = [0.45, 0.5, 0.6, 0.75, 0.9, 1, 1, 1, 1, 1, 1];
  const rim = (s) => { const f = foot(s); return [[-IN, f + 0.16], [-IN - 0.05, f + 0.05], [-IN - 0.16, f], [-X + 0.16, f], [-X + 0.05, f + 0.05], [-X, f + 0.16]]; };
  const inner = (s) => [[-IN, U - 0.02], [-IN, (U + foot(s)) / 2], [-IN, foot(s) + 0.16]];
  const panel = (s) => Array.from({ length: 9 }, (_, i) => { const x = (P - 0.06) * (i / 4 - 1); return [x, crest(Math.abs(x)) - drop(s)]; });
  const ends = [-1, 1].map(e => [e * C.half, e * (C.half - C.endBevel)].sort((a, b) => a - b));
  for (const m of [(l) => l, mirror]) {
    set.brushed.push(strip(m(wall), 0.97), strip(m(side), 1, FLAT), strip(m(inner), 0.5));
    set.polished.push(strip(m(bevel), 1, FLAT), strip(m(rise), m === mirror ? [...RISE].reverse() : RISE, FLAT), strip(m(rim), 0.9));
    for (const at of ends) set.polished.push(strip(m(bevel), 0.95, at), strip(m(side), 1, at), strip(m(rise), 0.8, at));
  }
  set.brushed.push(strip(panel, 1, FLAT));
  for (const at of ends) set.polished.push(strip(panel, 1, at));
  set.brushed.push(strip(() => [[IN, U], [0, U], [-IN, U]], 0.32));
  // its two ends: the section itself, closed
  for (const e of [-1, 1]) {
    const s = e * C.half, half = [...wall(s), ...bevel(s).slice(1), ...side(s).slice(1), ...rise(s).slice(1)], f = foot(s);
    const pts = [[-IN, f + 0.16], ...rim(s).slice(1), ...half.slice(1)];
    const outline = [...pts, ...pts.map(([x, o]) => [-x, o]).reverse(), [IN, U], [-IN, U]];
    const g = new THREE.ShapeGeometry(new THREE.Shape(outline.map(q => new THREE.Vector2(...q))));     // in (x, o), facing +Z
    g.rotateX(Math.PI / 2);                                                                     // now (x, -o) down: faces -Y, o is kept as z
    if (e > 0) { const ix = g.index, n = g.attributes.normal; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
    set.polished.push(paint(g.translate(0, s, 0), 0.9));
  }
  // the winged hourglass, its feet towards 12: dark lines just over the panel
  const [outline, ...holes] = wings(C.wings), shape = new THREE.Shape(outline.map(q => new THREE.Vector2(...q)));
  shape.holes = holes.map(q => new THREE.Path(q.map(v => new THREE.Vector2(...v))));
  const g = new THREE.ShapeGeometry(shape), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, crest(Math.abs(p.getX(i))) + 0.02);
  set.dark.push(paint(g.translate(0, C.half - C.wingsEnd, 0), 1));
}

// --- push pieces ----------------------------------------------------------------------------------------------------

function pushPieces(set) {
  const { s, length, o0, o1, x0, x1 } = PUSH, box = (m, r) => densify(roundPoly([[s - length / 2 - m, o0 - m], [s + length / 2 + m, o0 - m], [s + length / 2 + m, o1 + m], [s - length / 2 - m, o1 + m]], r, 6), 1.2);
  for (const e of [-1, 1]) {
    const b = extrude(box(0, 0.6), x1 - x0, { center: e * (x0 + x1) / 2, edge: 0.28 });
    set.polished.push(paint(b.skin, 0.95), paint(domed(e > 0 ? b.capB : b.capA, [s - length / 2, s + length / 2], [o0, o1]), 1));
    const gap = extrude(box(0.12, 0.7), 0.3, { center: e * (C.x - 0.13), edge: 0.005 });
    set.dark.push(paint(e > 0 ? gap.capB : gap.capA, 1));
  }
}

// --- hinge pieces ---------------------------------------------------------------------------------------------------

/** Side profile of a hinge piece's bars in its own link frame, [y, z], from the pin: it starts as the links do. */
export function hingeProfile(length) {
  const y0 = -OVER.h, top = C.hingeTop;
  return densify(roundPoly([[y0, -DOWN, 1.0], [length, -DOWN, 0.2], [length, top, 0.2], [0.5, top, 2], [y0, top - 0.55, 1.0]], 0.2, 7), 1.0);
}

/** A cap in the plane x with a round hole in it at the pin. poly is in [y, z]. */
function holedCap(poly, x, r) {
  const side = Math.sign(x), shape = new THREE.Shape(poly.map(q => new THREE.Vector2(...q))), hole = new THREE.Path();
  hole.absarc(0, 0, r, 0, 2 * Math.PI, true); shape.holes.push(hole);
  const g = new THREE.ShapeGeometry(shape, 12).rotateY(Math.PI / 2).rotateX(Math.PI / 2);      // (y, z) in the plane x = 0, facing +X
  if (side < 0) { const ix = g.index, n = g.attributes.normal; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } for (let i = 0; i < n.count; i++) n.setXYZ(i, -1, 0, 0); }
  return paint(domed(g.translate(x, 0, 0), [-4, 4], [-DOWN, C.hingeTop]), 0.96);
}

/** What shows in a hole at x (looking outward): a slotted screw, or the plain end of a pin. */
function screw(set, x, slotted, turn) {
  const { hole: R, head: r, slot } = C, sink = 0.24, lay = (g) => (x > 0 ? g.rotateZ(turn).rotateY(Math.PI / 2) : g.rotateZ(turn).rotateY(-Math.PI / 2)).translate(x, 0, 0);
  const steel = [lathe([[[R - 0.05, -sink - 0.1], [R - 0.05, -0.05], [R, 0]]], { segs: 20, shade: (q, z) => 0.2 + 0.5 * smooth((z + 0.3) / 0.3) })];
  if (slotted) {
    const a0 = Math.asin(slot / 2 / r);
    for (const k of [0, Math.PI]) {
      const moon = Array.from({ length: 13 }, (_, i) => { const a = a0 + (Math.PI - 2 * a0) * i / 12 + k; return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a)); });
      steel.push(paint(new THREE.ShapeGeometry(new THREE.Shape(moon)).translate(0, 0, -sink), 0.95));
    }
  } else steel.push(lathe([[[r - 0.06, -sink - 0.07], [r - 0.1, -sink + 0.03], [r - 0.2, -sink + 0.06], [1e-4, -sink + 0.07]]], { segs: 18, shade: (q) => (q > r - 0.09 ? 0.35 : 0.9) }));
  set.polished.push(...steel.map(lay));
  set.dark.push(lay(paint(lathe([[[R, -sink - 0.08], [1e-4, -sink - 0.08]]], { segs: 20 }), 1)));
}

/** One hinge piece in its own link frame; h: 0 at 12 o'clock, 1 at 6 o'clock. */
function hingePiece(set, h) {
  const length = h ? 6.25 : 4.6, poly = hingeProfile(length), wide = C.hinge - BX, edge = 0.14;
  if (polyArea(poly) < 0) poly.reverse();
  const nor = polyNormals(poly), face = poly.map((q, i) => [q[0] - nor[i][0] * edge, q[1] - nor[i][1] * edge]);
  const shade = (x, y, z) => (y < -0.8 ? 1 - 0.55 * smooth((-y - 0.8) / 0.95) : 1) * (y > 1.4 && z > 0 ? 0.6 : 1);
  for (const e of [-1, 1]) {
    const b = extrude(poly, wide, { center: e * (BX + C.hinge) / 2, edge });
    set.brushed.push(paint(b.skin, shade), paint(e > 0 ? b.capA : b.capB, 0.4));
    set.polished.push(holedCap(face, e * C.hinge, C.hole));
    screw(set, e * C.hinge, e < 0, 0.7 + 1.9 * h);      // slotted on the same side as the links of its half
  }
  const block = (y0, y1, z0, z1, xa, xb, grey) => {
    const b = extrude(densify(roundPoly([[y0, z0], [y1, z0], [y1, z1], [y0, z1]], 0.15, 3), 1), xb - xa, { center: (xa + xb) / 2, edge: 0.08 });
    set.brushed.push(paint(b.skin, grey), paint(b.capA, grey), paint(b.capB, grey));
  };
  const lit = (x, y, z) => (y < 0.7 ? 0.45 : z > 0 ? 0.7 : 0.95);
  if (h) {
    block(0.6, 2.9, -DOWN + 0.01, C.hingeTop - 0.02, -BX - 0.1, BX + 0.1, lit);
    for (const e of [-1, 1]) block(2.7, length - 0.01, -DOWN + 0.02, C.hingeTop - 0.03, Math.min(e * 3.6, e * (BX + 0.1)), Math.max(e * 3.6, e * (BX + 0.1)), 0.85);
  } else {
    block(0.6, length - 0.01, -DOWN + 0.01, C.hingeTop - 0.02, -BX - 0.1, BX + 0.1, lit);
    block(length - 0.3, 6.6, -0.55, 0.6, -5.5, 5.5, 0.85);
  }
}

// --- what lies under the cover -----------------------------------------------------------------------------------

/** Points added along a closed outline so that a plate can follow the clasp's curve. */
const along = (pts, max = 1.2) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });

/** A flat plate from o = z0 to z1 with its edges broken all round, its outline and holes in [x, s]. */
function plate(outline, holes, z0, z1, bevel = 0.1) {
  const shape = new THREE.Shape(along(outline).map(q => new THREE.Vector2(...q)));
  shape.holes = holes.map(q => new THREE.Path(along(q).map(v => new THREE.Vector2(...v))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
  return grain(g.translate(0, 0, z0 + bevel));
}

const ring = (x, s, r, n = 20) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), s + r * Math.sin(2 * Math.PI * i / n)]);
/** Half a circle about (x, s), from the +s side round through -x (left) or +x to the -s side. */
const bite = (x, s, r, left) => Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (left ? 1 : -1) * Math.PI * i / 10; return [x + r * Math.cos(a), s + r * Math.sin(a)]; });

function folding(set) {
  const Z0 = -1.6, Z1 = -0.75, STUD = { x: 3.0, s: 7, r: 1.05 }, FOLD = -12.6;
  // the fork: two arms from the fold to the 6 o'clock hinge piece, each with a bite round its stud
  const inner = [[3.3, 10.9], ...bite(3.3, STUD.s, STUD.r, false), [3.3, 0], [3.0, FOLD + 0.2]];
  const outer = [[5.9, FOLD], [5.9, -6], [6.3, -1], [7.3, 4], [7.4, 6], [7.4, 12.1], [3.5, 12.1], [3.5, 15.3]];
  const flip = (l) => l.map(([x, y]) => [-x, y]).reverse();
  // outline once round: right arm up, the tab, left arm down, then back up inside the left arm and down inside the right
  const loop = roundPoly([...outer, ...flip(outer), ...[...inner].reverse().map(([x, y]) => [-x, y]), ...inner], 0.0, 1);
  set.brushed.push(paint(plate(loop, [], Z0, Z1, 0.12), 0.92));
  // the blade, folded back between its arms
  const right = [[1.9, FOLD], [2.3, -6], [2.4, STUD.s - STUD.r * 0.72], ...bite(3.0, STUD.s, STUD.r + 0.1, true).filter(([x]) => x < 2.4).reverse(), [2.4, STUD.s + STUD.r * 0.85], [2.4, 10.6]];
  set.brushed.push(paint(plate([...right, ...flip(right)], [], Z0 + 0.05, Z1 - 0.02, 0.12), 0.88));
  // the fold's barrel and the blade's hinge bar
  const barrel = (r, half, s, o) => lathe([[[r - 0.12, -half], [r, -half + 0.12], [r, half - 0.12], [r - 0.12, half]], [[r - 0.12, half], [1e-4, half]], [[1e-4, -half], [r - 0.12, -half]]], { segs: 18, shade: () => 0.85 }).rotateY(Math.PI / 2).translate(0, s, o);
  set.polished.push(barrel(0.55, 5.95, FOLD, -1.12));
  const bar = extrude(roundPoly([[10.1, -0.55], [11.5, -0.55], [11.5, 0.7], [10.1, 0.7]], 0.35, 5), 17.4, { edge: 0.1 });
  set.polished.push(paint(bar.skin, 0.7), paint(bar.capA, 0.5), paint(bar.capB, 0.5));
  set.brushed.push(paint(plate([[-2.3, 9.9], [2.3, 9.9], [2.3, 11.2], [-2.3, 11.2]], [], -1.0, -0.2, 0.08), 0.7));
  // the blasted plate with the two studs
  const rect = (x, s0, s1, r) => roundPoly([[-x, s0], [x, s0], [x, s1], [-x, s1]], r, 5);
  set.blasted.push(paint(plate(rect(8.35, 1, 9.5, 0.3), [ring(-STUD.x, STUD.s, 1.15), ring(STUD.x, STUD.s, 1.15)], -0.6, 0.9, 0.2), 0.8));
  for (const e of [-1, 1]) {
    set.polished.push(lathe([[[1e-4, -1.72], [0.4, -1.68], [0.62, -1.5], [0.6, -1.25], [0.36, -1.1], [0.34, -0.6], [0.34, 0.8]]], { segs: 20, shade: (r, z) => 0.35 + 0.6 * smooth((-z - 0.4) / 0.8) }).translate(e * STUD.x, STUD.s, 0));
    set.dark.push(paint(new THREE.CircleGeometry(1.2, 20).rotateX(Math.PI).translate(e * STUD.x, STUD.s, 0.5), 1));
  }
  // the slide: a frame with a notch for the hinge piece's tongue, and the ribbed button in its window
  const frame = roundPoly([[-8.35, -13.4, 0.3], [-5.65, -13.4, 0.2], [-5.65, -11.75, 0.4], [5.65, -11.75, 0.4], [5.65, -13.4, 0.2], [8.35, -13.4, 0.3], [8.35, -3, 0.3], [-8.35, -3, 0.3]], 0.3, 4);
  set.blasted.push(paint(plate(frame, [rect(4.8, -10.7, -4.7, 0.7)], -0.6, 0.6, 0.12), 0.85));
  const face = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, s = -10.5 + 5.6 * t, u = (s + 7.7) / 1.9; face.push([s, -0.62 + 0.3 * (2 * t - 1) ** 4 + (Math.abs(u) < 1 ? 0.13 * (1 - Math.cos(6 * Math.PI * (u + 1))) / 2 : 0)]); }
  const button = extrude([...face, [-4.9, 0.5], [-10.5, 0.5]], 9.2, { edge: 0.12 });
  set.blasted.push(paint(button.skin, (x, s, o) => (o > -0.55 && Math.abs(s + 7.7) < 1.9 ? 0.5 : 0.95)), paint(button.capA, 0.6), paint(button.capB, 0.6));
}

// --- the clasp ---------------------------------------------------------------------------------------------------------

export async function buildClasp({ M, F, report } = {}) {
  const { halves } = solveBand(), [A] = halves, set = { brushed: [], polished: [], blasted: [], dark: [] };
  cover(set); pushPieces(set); folding(set);
  for (const h of [0, 1]) {
    const own = { brushed: [], polished: [], blasted: [], dark: [] };
    hingePiece(own, h);
    for (const k of Object.keys(own)) set[k].push(...own[k].map(g => { g.translate(0, -HEAD, 0); return h ? g.rotateZ(Math.PI) : g; }));
  }
  for (const list of Object.values(set)) list.forEach(bent);

  // Dark tongues that shut the gaps to the last H and the last centre piece of each half. Those stand where band.js says,
  // so the tongues are drawn from its numbers, brought into this frame, after the bend.
  const c = Math.cos(A.headHeading), n = Math.sin(A.headHeading);
  const local = (h, [y, z]) => { const a = (h ? -y : y) - A.seam[0], b = z - A.seam[1]; return [a * c + b * n, -a * n + b * c]; };
  halves.forEach((L, h) => {
    const N = L.heading.length, e = h ? -1 : 1, from = (k, y, z) => local(h, placed([[y, z]], L.pins[k], L.heading[k])[0]);
    const own = (y, z) => { const s = -HEAD + y; return [e * s, z + bend(s)]; };
    const tongue = (a, b, r, xa, xb) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l * r, (b[0] - a[0]) / l * r];
      const g = extrude([[a[0] - m[0], a[1] - m[1]], [b[0] - m[0], b[1] - m[1]], [b[0] + m[0], b[1] + m[1]], [a[0] + m[0], a[1] + m[1]]], xb - xa, { center: (xa + xb) / 2, edge: 0.01 });
      set.dark.push(paint(g.skin, 1), paint(g.capA, 1), paint(g.capB, 1));
    };
    for (const q of [-1, 1]) { const xs = [q * (BX - 0.1), q * (C.hinge - 0.75)].sort((u, v) => u - v); tongue(from(N - 2, BAND.hPins + OVER.h - 0.45, 0), own(-OVER.h + 0.5, 0), 0.28, ...xs); }
    tongue(from(N - 1, BAND.cPins, 0), own(1.2, 0), 0.42, -BX - 0.1, BX + 0.1);
  });

  const group = new THREE.Group(), mats = { brushed: M && M.brushedAO, polished: F ? F.flankAO : M && M.polishedAO, blasted: F && F.blasted, dark: M && M.gasket };
  group.name = 'clasp';
  let triangles = 0;
  for (const kind of Object.keys(set)) {
    const m = new THREE.Mesh(merge(set[kind].map(g => { g.morphAttributes = {}; return g; })), mats[kind] || undefined);
    m.name = `clasp, ${kind}`; m.castShadow = kind === 'brushed'; m.receiveShadow = true;
    triangles += m.geometry.index.count / 3; group.add(m);
  }
  group.position.set(0, A.seam[0], A.seam[1]); group.rotation.x = A.headHeading;
  if (report) report.clasp = { triangles, width: 2 * C.x, length: 2 * C.half, sag: C.sag, seam: A.seam.map(v => +v.toFixed(3)) };
  return { group };
}
