// The folding clasp, closed: a slightly curved cover with the raised GS, a U-shaped end piece at each end whose arms hold
// the short link's centre by a screw (pin 7 of band.js), a push button on each flank, and the folded blades underneath.
//
// Drawn with +Y along the band and +Z outward, away from the wrist, 0 at the height of pin 7; then turned half a turn
// about Y and set at the bottom of the loop, so letters built the right way round here read rightly from outside.
// The inside of a closed clasp was never photographed: the blades follow the open-clasp pictures, without lettering.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, merge, roundPoly } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { densify, roundCorners as rounded } from '../../kit/link.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { GS, raisedMark } from './emblem.js';
import { EDGE, FLANK, bins, box, dress, loft, mesh, pinEnd, rod } from './bracelet.js';

const R = BAND.thickness / 2, GAP = BAND.endGap, PIN = BAND.head, HALF = BAND.coverHalf, W = BAND.coverWidth / 2;
const SPLIT = 0.07;               // [R] line between the cover and an end piece
const PROUD = 0.1;                // [R] the cover stands this much over the end pieces
const WALL = 8.3;                 // [E] inside of the cover's side walls
const SHELL = 1.3;                // [E] thickness of its top
const DEEP = 3.45;                // [R] height of its flanks
const PLAQUE = { x: 8.1, y: 6.2, r: 1.15, band: 0.6, floor: 0.32, up: 0.12, gs: 5.2 };   // [R] on Fratello's SLGH005, 32 px/mm; heights [E]
const BUTTON = { long: 5.0, low: -3.05, high: -1.35, out: 0.8 };                         // [R] heights from the cover's top; out [E]
const HOLE_Y = 7.9;               // [R] a pin hole near each end of the cover's flank

/** Round corners, and points close beside each corner, so that a flat stays flat up to it. */
const roundCorners = (p) => densify(rounded(p), 1.6, 0.04, 0.3);
const add = (list, g, grey = 1) => { delete g.attributes.color; list.push(dress(g, grey)); };

export function buildClasp({ M, F = {} }) {
  const { L } = solveBand(), out = bins(), satin = [], group = new THREE.Group();
  // The outer line: one shallow arc, tangent to the last link's top over pin 7, so the band runs through the clasp.
  const lean = Math.abs(L.turns[L.turns.length - 1]) / 2, yT = PIN + R * Math.sin(lean), k = Math.tan(lean) / (2 * yT);
  const top = (y) => R * Math.cos(lean) + k * (yT * yT - y * y);
  // points close enough that roundCorners() above takes the arc for a curve and not for a row of flats
  const run = (f, a, b, n = Math.ceil(Math.abs(b - a) / 0.28)) => Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n; return [y, f(y)]; });
  const off = (d) => (y) => top(y) - d;

  // ---- the end pieces ----
  const y0 = HALF + SPLIT, under = off(2 * R), x0 = rowsAt(BAND.widthClasp)[2].x0, x1 = BAND.widthClasp / 2, slot = PIN - R - GAP;
  const round = Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 - lean + Math.PI * i / 14; return [PIN + R * Math.cos(a), R * Math.sin(a)]; });
  const arm = roundCorners([[y0, under(y0), 0.3, 4], ...run(under, y0 + 0.6, PIN - 0.4), ...round, ...run(top, PIN - 0.3, y0 + 0.5), [y0, top(y0), 0.24, 4]]);
  const base = roundCorners([[y0, under(y0), 0.3, 4], [slot, under(slot), 0.3, 4], [slot, top(slot), 0.15, 3], ...run(top, slot - 0.4, y0 + 0.5), [y0, top(y0), 0.24, 4]]);
  for (const s of [1, -1]) {
    const o = bins();
    loft(o, () => arm, x0, x1, { a: { r: 0 }, b: { r: EDGE, bright: true, dome: FLANK }, n: 3 });
    loft(o, () => arm, -x1, -x0, { a: { r: EDGE, bright: true, dome: FLANK }, b: { r: 0 }, n: 3 });
    loft(o, () => base, -x0, x0, { a: { r: 0, open: true }, b: { r: 0, open: true }, n: 8 });
    // the screw in each arm: heads on the 9 o'clock side, +X in this frame, whichever end it is
    for (const d of [-1, 1]) pinEnd(o, d * (x1 + FLANK), d, PIN, 0, d * s > 0 ? 0.7 + s : null);
    o.dark.push(rod(1.45, -x1 + 0.45, x1 - 0.45, PIN), box(-x0 - 0.3, x0 + 0.3, slot - 0.4, PIN - R + 0.45, -0.3, 0.3));
    o.dark.push(box(-W + 0.6, W - 0.6, HALF - 0.45, y0 + 0.45, top(HALF) - 2.4, top(HALF) - 0.7));   // behind the line to the cover
    for (const b of Object.keys(o)) out[b].push(...o[b].map(g => (s < 0 ? g.rotateZ(Math.PI) : g)));
  }

  // ---- the cover ----
  const face = off(-PROUD), H = PLAQUE.y / 2 - 0.35, X = PLAQUE.x / 2 - 0.35;
  const shell = (a, b, depth, ra = 0.24, rb = 0.24) => { const f = off(depth - PROUD); return roundCorners([[a, f(a), ra ? 0.25 : 0, 4], ...run(f, a + 0.6, b - 0.6), [b, f(b), rb ? 0.25 : 0, 4], [b, face(b), rb, 4], ...run(face, b - 0.6, a + 0.6), [a, face(a), ra, 4]]); };
  // which stretches of the outline are its thin polished ends: the two short rounds at the outer corners
  const wall = shell(-HALF, HALF, DEEP), slab = shell(-HALF, HALF, SHELL);
  const bright = (p) => (i) => { const a = p[i], b = p[(i + 1) % p.length], m = Math.abs(a[0] + b[0]) / 2; return m > HALF - 0.235 && (a[1] + b[1]) / 2 > face(HALF) - 0.26 ? 'edge' : ''; };
  loft(out, () => wall, WALL, W, { a: { r: 0 }, b: { r: EDGE, bright: true, dome: 0.03 }, n: 2, kind: bright(wall) });
  loft(out, () => wall, -W, -WALL, { a: { r: EDGE, bright: true, dome: 0.03 }, b: { r: 0 }, n: 2, kind: bright(wall) });
  for (const [a, b] of [[-WALL, -X], [X, WALL]]) loft(out, () => slab, a, b, { a: { r: 0 }, b: { r: 0 }, n: 3, kind: bright(slab) });
  for (const [a, b] of [[-HALF, -H], [H, HALF]]) { const p = shell(a, b, SHELL, a < -H ? 0.24 : 0, b > H ? 0.24 : 0); loft(out, () => p, -X, X, { a: { r: 0, open: true }, b: { r: 0, open: true }, n: 6, kind: bright(p) }); }

  // ---- the plaque: a polished frame round a sunk satin floor, and the letters. Their heads point to 6 o'clock ----
  const c = top(0) + PROUD, rect = (x, y, r) => roundPoly([[-x, -y], [x, -y], [x, y], [-x, y]], r, 8);
  const frame = plate(rect(PLAQUE.x / 2, PLAQUE.y / 2, PLAQUE.r), { holes: [rect(PLAQUE.x / 2 - PLAQUE.band, PLAQUE.y / 2 - PLAQUE.band, PLAQUE.r - 0.4)], z0: c - 0.6, z1: c + PLAQUE.up, bevel: 0.13, holeBevel: 0.22, steps: 3 });
  add(out.edge, frame.top); add(out.edge, frame.edge);
  satin.push(box(-X, X, -H, H, c - SHELL + 0.02, c - PLAQUE.floor));
  for (const g of raisedMark(GS, { width: PLAQUE.gs, turn: 180, z0: c - PLAQUE.floor - 0.05, z1: c + 0.08, bevel: 0.14 })) { add(out.edge, g.top); add(out.edge, g.edge); }

  // ---- the push buttons, each in its cut-out, and the pin holes beside them ----
  const mid = c + (BUTTON.low + BUTTON.high) / 2, hh = (BUTTON.high - BUTTON.low) / 2;
  for (const d of [-1, 1]) {
    const shape = roundPoly([[-BUTTON.long / 2, mid - hh], [BUTTON.long / 2, mid - hh], [BUTTON.long / 2, mid + hh], [-BUTTON.long / 2, mid + hh]], 0.3, 5);
    const e = extrude(shape, 2, { edge: 0.28, center: d * (W + BUTTON.out - 1) });
    for (const g of [e.skin, e.capA, e.capB]) add(out.edge, g);
    out.dark.push(box(...(d > 0 ? [W - 0.3, W + 0.045] : [-W - 0.045, -W + 0.3]), -BUTTON.long / 2 - 0.13, BUTTON.long / 2 + 0.13, mid - hh - 0.13, mid + hh + 0.13));
    for (const y of [-HOLE_Y, HOLE_Y]) pinEnd(out, d * (W + 0.02), d, y, top(y) - 1.75);
  }

  // ---- the blades, folded flat under the cover: the middle one, the long one against the wrist, their hinge, the stud ----
  const blade = (a, b, d0, d1) => { const lo = off(d1 - PROUD), hi = off(d0 - PROUD); return roundCorners([[a, lo(a), 0.3, 4], ...run(lo, a + 0.7, b - 0.7), [b, lo(b), 0.3, 4], [b, hi(b), 0.15, 3], ...run(hi, b - 0.7, a + 0.7), [a, hi(a), 0.15, 3]]); };
  const b = bins(), one = blade(-9.4, 9.75, SHELL + 0.06, SHELL + 1.12), two = blade(-9.0, 9.75, SHELL + 1.18, SHELL + 2.35);
  loft(b, () => one, -7.7, 7.7, { a: { r: 0.15 }, b: { r: 0.15 }, n: 4 });
  loft(b, () => two, -6.4, 6.4, { a: { r: 0.18 }, b: { r: 0.18 }, n: 4 });
  const hy = -8.95, hz = top(hy) + PROUD - SHELL - 1.45;
  b.edge.push(rod(0.95, -7.7, 7.7, hy, hz, 32), rod(0.45, -7.9, 7.9, hy, hz, 20));                // the hinge's barrel and pin
  const zs = top(4.5) + PROUD - SHELL - 2.35;
  add(b.edge, new THREE.CylinderGeometry(0.75, 0.9, 0.24, 48).rotateX(-Math.PI / 2).translate(0, 4.5, zs - 0.06));   // foot of the stud, riveted through
  out.brushed.push(...b.brushed); out.edge.push(...b.edge);

  group.add(mesh(merge(out.brushed), M.brushedAO, 'clasp'), mesh(merge(out.edge), F.flank, 'clasp, polished', false), mesh(merge(out.dark), M.gasket, 'clasp seams'), mesh(merge(satin), M.satin, 'clasp plaque floor'));
  for (const m of group.children) m.geometry.rotateY(Math.PI).translate(0, 0, L.seam[1]);
  // the floor's grain runs along the band like the cover's
  const p = group.children[3].geometry, u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.attributes.position.getY(i) / BRUSH_TILE, p.attributes.position.getX(i) / BRUSH_TILE);
  return { group };
}
