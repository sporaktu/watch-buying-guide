// The folding clasp with the T-fit adjustment, closed: one rigid body across the seam at the bottom of the loop, from one
// half's pin 13 to the other's. It holds rows 1, 3 and 5 at both pins, between the last links' rows 2 and 4.
//
// Which end is which, from the sibling's side picture (crown towards the camera, so 12 o'clock is on the right): the long
// cover belongs to the 12 o'clock half, whose last links enter under its open end on the T-fit's yoke; the end piece with
// the shield catch belongs to the 6 o'clock half. So the catch is at the y < 0 end and the clasp sits off-centre.
//
// Pieces, from the outside in:
//   cover       satin, a raised polished panel down its middle, polished chamfers, tall polished side walls cut back at a slant
//               where the links enter, and a pocket at the other end in which the catch's point lies
//   end piece   a satin block of the same section, then two cheeks and three fingers round pin 13
//   catch       a polished plate with the shield cut into it, whose point is the plate's own, and beyond a slot a polished lip
//   inside      the T-fit's sliding block with its four side slots and rollers, the yoke with its coil spring, two oval
//               recesses in the cover's floor, a satin bar across, then the two folded blades
// No wording: none can be read on any photograph.
//
// Drawn in the clasp's own frame: x across, y along the bracelet as in the watch, o outward from the line through both pins
// 13. Most of it is drawn straight and then bowed: the photograph's clasp is an arc of about 80 mm. The outside faces -Z, so
// at the end x and o are both turned over: the crown side (+X) is this frame's -x.
//
// Sizes are measured on the sibling's pictures (side view 5_24_31 at 21.1 px a mm, closed 5_18_15, inside 5_19_53): [S] all,
// unless marked [E].
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, insetPoly, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { densify, normals2, placed, polyGap } from '../../kit/link.js';
import { BAND, LENS, lens, rowsAt, solveBand } from './band.js';
import { shield } from './emblem.js';

export const CLASP = {
  bowR: 80.5, bowY: -1.3,       // the arc's radius, and where its lowest point lies
  half: 9,                      // half the width: 18 against the links' 17
  top: 5.07,                    // outer face, from the pins' line at the arc's lowest point
  lip: 0.45,                    // wrist-side edge of the walls: they are 4.6 tall
  roof: 4.28, wall: 1.05,       // [E] floor of the channel inside, and the walls' thickness
  chamfer: 0.2, ease: 0.07,     // the bright chamfer along the outer edges; the broken edge of the ends
  y0: -8.0, y1: 19.6,           // the cover, 27.6 long...
  slant: 3.1,                   // ...its walls cut back by this at the wrist side where the links enter
  panel: 4.55, panelY: -5.55, raise: 0.13, crown: 0.09,   // the polished panel: half its width, its start, height, crown [E]
  pocket: 3.6,                  // [E] floor of the pocket in the cover's end
  stripY: [-7.96, -6.07],       // the polished strip in the pocket, notched for the catch's point
  endY: [-13.5, -8.32],         // the end piece's block, 5.2 long
  bed: 4.1,                     // [E] floor under the catch
  plateY: [-12.42, -8.64], point: 1.53, plate: 4.5, shieldH: 4.73, cut: 0.13, line: 0.085,   // the shield: height, depth of the cut, and how wide the line along its top and sides is
  lipY: [-15.72, -13.04],
  pinHead: [-4.9, 2.75],        // the blade's pin through the walls: y, and height before the bow
};
// [R] the gold shield on the closed clasp of the 79683 (Tudor's bracelet picture): how far inside the cut outline it ends, how proud it stands,
// its bevel, how much smaller its fields are than the printed shield's (in shield heights), and how deep they are let in; heights [E]
const SHIELD = { in: 0.05, high: 0.07, bevel: 0.05, fields: -0.02, sink: 0.05, clear: 0.3 };
const C = CLASP, PIN = BAND.head, W = C.half, Q = Math.PI / 2;
const bow = (y) => (y - C.bowY) ** 2 / (2 * C.bowR);

// A link's outline, as bracelet.js draws it (its own file; the figures are explained there): for the fingers and for the check.
const HALF = LENS.half, RHO = HALF - BAND.pitch / 2, UP = BAND.thicknessUp, TY = HALF - LENS.tip, AR = (TY * TY + UP * UP - LENS.tip ** 2) / (2 * (UP - LENS.tip));
const face = (y) => { y = Math.min(HALF, Math.abs(y)); const m = TY * AR / (AR - LENS.tip); return 0.33 * lens(y) + 0.67 * (y < m ? Math.sqrt(AR * AR - y * y) - (AR - UP) : Math.sqrt(Math.max(0, LENS.tip ** 2 - (y - TY) ** 2))); };
const lensPoly = (n = 30) => [-1, 1].flatMap((s) => Array.from({ length: n }, (_, i) => { const y = s * HALF * Math.cos(Math.PI * i / n); return [BAND.pitch / 2 + y, s * face(y)]; }));

// ---------------------------------------------------------------------------------------------------------------
// Small geometry. Everything ends up with position, normal, uv and a grey; uv are laid last, from where the point is.

function raw(P, N, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(idx);
  return g;
}
function paint(g, v) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3), f = typeof v === 'function' ? v : () => v;
  for (let i = 0; i < p.count; i++) c[3 * i] = c[3 * i + 1] = c[3 * i + 2] = f(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** Grain along y, or along x, `fine` times finer than the brushing. */
function grain(g, along = 'y', fine = 1) {
  const p = g.attributes.position, u = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), o = p.getZ(i); u[2 * i] = (along === 'y' ? y : x) * fine / BRUSH_TILE; u[2 * i + 1] = ((along === 'y' ? x : y) + o) * fine / BRUSH_TILE; }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return g;
}
/** Move a geometry's points by to(x, y, o) and turn its normals with them, by the map's own slopes. */
function warp(g, to) {
  const p = g.attributes.position, n = g.attributes.normal, h = 1e-3, v = new THREE.Vector3(), J = new THREE.Matrix3();
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], c = [0, 1, 2].map((k) => { const a = q.slice(), b = q.slice(); a[k] += h; b[k] -= h; const A = to(...a), B = to(...b); return A.map((w, m) => (w - B[m]) / (2 * h)); });
    J.set(c[0][0], c[1][0], c[2][0], c[0][1], c[1][1], c[2][1], c[0][2], c[1][2], c[2][2]).invert().transpose();
    v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(J).normalize();
    n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, ...to(...q));
  }
  return g;
}

/** A surface through a grid of points at(i, j) -> [x, y, o]; it faces d/di x d/dj. `round`: the last i is the first again. */
function grid(ni, nj, at, round = false) {
  const P = [], N = [], idx = [], pt = Array.from({ length: ni }, (_, i) => Array.from({ length: nj }, (_, j) => at(i, j)));
  const near = (a, p, b) => { const u = p.map((w, k) => w - a[k]), v = b.map((w, k) => w - p[k]), lu = Math.hypot(...u), lv = Math.hypot(...v), wu = lu < 1e-9 ? 0 : lv < 1e-9 ? 1 : lv / lu, wv = lv < 1e-9 ? 0 : lu < 1e-9 ? 1 : lu / lv; return u.map((w, k) => w * wu + v[k] * wv); };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const p = pt[i][j], a = near(pt[i ? i - 1 : round ? ni - 2 : 0][j], p, pt[i < ni - 1 ? i + 1 : round ? 1 : i][j]), b = near(pt[i][Math.max(0, j - 1)], p, pt[i][Math.min(nj - 1, j + 1)]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1;
    P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l);
    if (i && j) { const d = i * nj + j, c = d - 1, q = d - nj, r = q - 1; idx.push(r, d, q, r, c, d); }
  }
  return raw(P, N, idx);
}

/** A flat face with holes: points [x, y] at height o, facing up or down; `dome` leans the normals out from the middle a little. */
const torn = [];   // faces whose triangles do not add up to their outline: an outline that crosses itself
function flat(outline, holes, o, up = true, dome = 0) {
  const all = outline.concat(...holes), v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])), P = [], N = [], idx = [];
  const cx = outline.reduce((t, p) => t + p[0], 0) / outline.length, cy = outline.reduce((t, p) => t + p[1], 0) / outline.length;
  for (const [x, y] of all) { const nx = dome * (x - cx), ny = dome * (y - cy), l = Math.hypot(nx, ny, 1); P.push(x, y, o); N.push(nx / l, ny / l, (up ? 1 : -1) / l); }
  let area = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) {
    const twice = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]);
    area += Math.abs(twice) / 2;
    idx.push(a, ...(twice > 0 === up ? [b, c] : [c, b]));
  }
  const due = Math.abs(polyArea(outline)) - holes.reduce((t, h) => t + Math.abs(polyArea(h)), 0);
  if (Math.abs(area - due) > 0.002 + 0.002 * due) torn.push(`the face at height ${o.toFixed(2)} round (${cx.toFixed(1)}, ${cy.toFixed(1)}) covers ${area.toFixed(2)} sq mm of ${due.toFixed(2)}`);
  return raw(P, N, idx);
}
/** A strip between two outlines of as many points: a wall or a bevel. Each point keeps its own smooth normal. */
function skirt(A, oA, B, oB, inward = false, soft = false) {
  const n = A.length, P = [], N = [], idx = [], nor = polyNormals(A);
  let run = 0; for (let i = 0; i < n; i++) run += Math.hypot(B[i][0] - A[i][0], B[i][1] - A[i][1]) / n;
  const l = Math.hypot(oB - oA, run) || 1, s = inward ? -1 : 1, c = Math.abs(oB - oA) / l, t = run / l;
  for (let i = 0; i < n; i++) {
    for (const [q, o, k] of [[A[i], oA, 1], [B[i], oB, soft ? 0.1 : 1]]) { const h = c * k, u = soft && k < 1 ? 1 : t, m = Math.hypot(h, u); P.push(q[0], q[1], o); N.push(s * nor[i][0] * h / m, s * nor[i][1] * h / m, u / m); }
    const a = 2 * i, b = 2 * ((i + 1) % n);
    idx.push(...(inward ? [a, b + 1, b, a, a + 1, b + 1] : [a, b, b + 1, a, b + 1, a + 1]));
  }
  return raw(P, N, idx);
}
/** A bevelled rim round a recess that faces the wrist: from outline A at height oA to outline B, nearer the wrist, at oB. */
function rimDown(A, B, oA, oB) {
  const n = A.length, P = [], N = [], idx = [], nor = polyNormals(A);
  for (let i = 0; i < n; i++) { P.push(A[i][0], A[i][1], oA, B[i][0], B[i][1], oB); for (let k = 0; k < 2; k++) N.push(nor[i][0] * 0.5, nor[i][1] * 0.5, -0.866); const a = 2 * i, b = 2 * ((i + 1) % n); idx.push(a, b, b + 1, a, b + 1, a + 1); }
  fixWinding(P, N, idx);
  return raw(P, N, idx);
}
const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
/** Extra points along long edges, so a plate can follow the bow; the ones by the corners stand further in than the bevel. */
const fine = (p, bevel = 0, max = 1.6) => densify(ccw(p), max, 0.06 + 1.5 * bevel, 0.5);
/**
 * A part cut from plate, drawn in plan, standing from o0 to o1 with a bevel round its show face (o1, or o0 with `down`).
 * holes go through; cuts are sunk `sink` deep. With `soft` the bevel shades as a rounded edge that runs into the face. Returns lists { face, rim, floor, back }.
 */
function plate(outline, o0, o1, { bevel = 0.08, holes = [], cuts = [], sink = 0, down = false, dome = 0, soft = false } = {}) {
  const p = fine(outline, bevel), hs = holes.map(ccw), cs = cuts.map(ccw), inner = insetPoly(p, bevel);
  const out = {
    face: [flat(inner, [...hs, ...cs], o1, true, dome)],
    rim: [skirt(p, o0, p, o1 - bevel), skirt(p, o1 - bevel, inner, o1, false, soft), ...hs.map((h) => skirt(h, o0, h, o1, true)), ...cs.map((h) => skirt(h, o1 - sink, h, o1, true))],
    floor: cs.map((h) => flat(h, [], o1 - sink)),
    back: [flat(p, hs, o0, false)],
  };
  if (down) for (const g of Object.values(out).flat()) {
    const q = g.attributes.position, n = g.attributes.normal, ix = g.index.array;
    for (let i = 0; i < q.count; i++) { q.setZ(i, o0 + o1 - q.getZ(i)); n.setZ(i, -n.getZ(i)); }
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
  return out;
}
/** The line `d` to the right of an open run of points, without the loops it would make inside sharp corners. */
function within(run, d) {
  const off = run.map((p, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
  const far = (p) => { let m = Infinity; for (let i = 0; i + 1 < run.length; i++) { const [a, b] = [run[i], run[i + 1]], u = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t)); } return m; };
  return off.filter((p) => far(p) > 0.97 * d);
}
/** A plain closed solid, the outline `poly` of [y, o] from x0 to x1: only ever drawn into the shadow map. */
function prism(poly, x0, x1) {
  const q = ccw(poly), n = q.length, P = [], idx = [];
  for (const x of [x0, x1]) for (const [y, o] of q) P.push(x, y, o);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(i, j, n + j, i, n + j, n + i); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(q.map((v) => new THREE.Vector2(...v)), [])) idx.push(a, c, b, n + a, n + b, n + c);
  const g = raw(P, new Array(P.length).fill(0), idx);   // y, o and x turn the same way as x, y and o: the sides face out
  g.deleteAttribute('normal');
  return g;
}
const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A rod across the clasp from x0 to x1 about (y, o), its ends broken by `e`. */
function rod(x0, x1, y, o, r, segs = 24, e = 0.06) {
  const st = [[x0, 0], [x0, r - e], [x0 + e, r], [x1 - e, r], [x1, r - e], [x1, 0]], out = [];
  for (let k = 0; k + 1 < st.length; k++) out.push(grid(segs + 1, 2, (i, j) => { const a = 2 * Math.PI * i / segs, [x, q] = st[k + j]; return [x, y + q * Math.cos(a), o + q * Math.sin(a)]; }));
  // a cone's own slope at each point; the grid's differences are right but for the poles
  return merge(out.map((g, k) => { const n = g.attributes.normal, p = g.attributes.position, dx = st[k + 1][0] - st[k][0], dr = st[k + 1][1] - st[k][1], l = Math.hypot(dx, dr); for (let i = 0; i < p.count; i++) { const a = 2 * Math.PI * Math.floor(i / 2) / segs; n.setXYZ(i, -dr / l, dx / l * Math.cos(a), dx / l * Math.sin(a)); } const ix = g.index.array; fixWinding(p.array, n.array, ix); return g; }));
}
function fixWinding(p, n, ix) {
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (f[0] * (n[a] + n[b] + n[c]) + f[1] * (n[a + 1] + n[b + 1] + n[c + 1]) + f[2] * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
}
/** A coil about the x axis through (y, o). */
function coil(x0, x1, y, o, r, wire, turns, segs = 26) {
  const n = Math.round(turns * segs), m = 8, pitch = (x1 - x0) / turns;
  const g = grid(n + 1, m + 1, (i, j) => { const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * j / m, q = r + wire * Math.cos(b); return [x0 + pitch * i / segs + wire * Math.sin(b), y + q * Math.cos(a), o + q * Math.sin(a)]; });
  const p = g.attributes.position, nn = g.attributes.normal;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * j / m; nn.setXYZ(i * (m + 1) + j, Math.sin(b), Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)); }
  fixWinding(p.array, nn.array, g.index.array);
  return g;
}
/** A pin's end in a side wall: a dark ring, then the polished end, facing `side`. */
function pinEnd(side, x, y, o, r0, r1) {
  const ring = (a, b, at, lean, seg = 28) => { const P = [], N = [], idx = []; for (let i = 0; i <= seg; i++) for (const q of [a, b]) { const t = 2 * Math.PI * i / seg, l = Math.hypot(1, q === b ? lean : 0), k = q === b ? lean / l : 0; P.push(x + side * at, y + q * Math.cos(t), o + q * Math.sin(t)); N.push(side / l, k * Math.cos(t), k * Math.sin(t)); } for (let i = 0; i < seg; i++) { const k = 2 * i; idx.push(k, k + 1, k + 3, k, k + 3, k + 2); } const g = raw(P, N, idx); fixWinding(P, N, g.index.array); return g; };
  return { dark: ring(r1, r0, 0.03, 0), bright: merge([ring(0, r1 - 0.09, 0.045, 0.1), ring(r1 - 0.09, r1, 0.045, 0.9), ring(r0, r0 + 0.05, 0.03, -0.8)]) };
}

// ---------------------------------------------------------------------------------------------------------------
// The two bodies of the clasp's own section

/** x stations of the outer face: even steps, and each step in height taken as a pair with a neighbour close by. */
function stations(from, to, steps, max) {
  const set = [from, to];
  for (const s of steps) set.push(s - 0.07, s - 0.012, s + 0.012, s + 0.07);
  const all = set.filter((v) => v >= from && v <= to).sort((a, b) => a - b), out = [all[0]];
  for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i], n = Math.ceil((b - a) / max); if (b - a < 1e-6) continue; for (let k = 1; k <= n; k++) out.push(a + (b - a) * k / n); }
  return out;
}

/**
 * A length of the clasp from y0 to y1. `under` is the floor of its channel (open to the wrist) or, with solid, its flat
 * underside; dip(y) brings that floor nearer the wrist, under the pocket. lift(x, y) is added to the outer face; panel(x, y) says which of its cells are polished.
 * A step in the outer face is a wall of its own, not a fold in the skin, so that it shades as one.
 * Returns { satin, polished, inside, floor }: lists of geometries, straight (not yet bowed).
 */
function body(y0, y1, { solid = false, under = C.roof, dip = () => 0, lift = () => 0, panel = () => false, xSteps = [], ySteps = [] }) {
  const e = C.ease, X = W - C.chamfer, xi = W - C.wall, b = 0.07;
  // the section, clockwise from the foot of the left wall: [x, o] by strips
  const wall = [];
  for (let k = 0; k <= 8; k++) { const f = k / 8; wall.push([-W + b * (2 * f - 1) ** 2, C.lip + 0.24 + (C.top - C.chamfer - C.lip - 0.24) * f]); }
  const wt = wall[8], left = [
    { to: 'polished', pts: wall },
    { to: 'polished', pts: [wt, [-X + b, C.top]] },
  ];
  const mirror = (s) => ({ ...s, pts: s.pts.map(([x, o]) => [-x, o]).reverse() });
  const foot = [[W - b, C.lip + 0.24], [W - b - 0.07, C.lip + 0.08], [W - b - 0.24, C.lip]];
  const inner = solid
    ? [{ to: 'polished', pts: foot }, { to: 'satin', pts: [foot[2], [-foot[2][0], C.lip]] }, mirror({ to: 'polished', pts: foot })]
    : [{ to: 'polished', pts: [...foot, [xi + 0.34, C.lip]] }, { to: 'polished', pts: [[xi + 0.34, C.lip], [xi, C.lip + 0.36]] },
      { to: 'inside', grey: [0.8, 0.45], pts: [[xi, C.lip + 0.36], [xi, under]] }, { to: 'floor', grey: [0.7, 0.7], pts: [[xi, under], [0, under], [-xi, under]] }, { to: 'inside', grey: [0.45, 0.8], pts: [[-xi, under], [-xi, C.lip + 0.36]] },
      { to: 'polished', pts: [[-xi, C.lip + 0.36], [-xi - 0.34, C.lip]] }, mirror({ to: 'polished', pts: [...foot, [xi + 0.34, C.lip]] })];
  const strips = [...left, { top: true, pts: [[-X + b, C.top], [X - b, C.top]] }, ...left.map(mirror).reverse(), ...inner];
  const ring = [];
  for (const s of strips) { s.at = []; for (const p of s.pts) { const l = ring[ring.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 1e-6) ring.push(p); s.at.push(ring.length - 1); } }
  if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) { const n = ring.length - 1; ring.pop(); for (const s of strips) s.at = s.at.map((k) => k % n); }
  const drawn = insetPoly(ring.slice().reverse(), e).reverse(), ys = [[y0, 1], ...stations(y0 + e, y1 - e, ySteps, 1.2).map((y) => [y, 0]), [y1, 1]];
  const point = (k, t) => [ring[k][0] + (drawn[k][0] - ring[k][0]) * t, ring[k][1] + (drawn[k][1] - ring[k][1]) * t];
  const floored = ([x, o], y) => (!solid && Math.abs(x) < xi + 0.1 && Math.abs(o - under) < 0.15 ? [x, o - dip(y)] : [x, o]);
  const out = { satin: [], polished: [], inside: [], floor: [] };
  let xs = null, kL = 0, kR = 0;
  for (const s of strips) {
    if (!s.top) {
      const n = s.at.length, g = grid(n, ys.length, (i, j) => { const [x, o] = floored(point(s.at[i], ys[j][1]), ys[j][0]); return [x, ys[j][0], o]; });
      paint(g, 1);
      if (s.grey) { const c = g.attributes.color; for (let i = 0; i < n; i++) for (let j = 0; j < ys.length; j++) { const v = s.grey[0] + (s.grey[1] - s.grey[0]) * i / (n - 1); c.setXYZ(i * ys.length + j, v, v, v); } }
      out[s.to].push(g);
      continue;
    }
    [kL, kR] = s.at;
    xs = stations(ring[kL][0], ring[kR][0], xSteps.flatMap((x) => [-x, x]), 0.7);
    const m = ys.length, high = (x, y, t) => { const f = (x - ring[kL][0]) / (ring[kR][0] - ring[kL][0]), l = point(kL, t), r = point(kR, t); return [l[0] + (r[0] - l[0]) * f, y, l[1] + lift(x, Math.min(y1 - e, Math.max(y0 + e, y)))]; };
    const g = paint(grid(xs.length, m, (i, j) => high(xs[i], ys[j][0], ys[j][1])), (x, y, o) => (o < C.top - 0.4 ? 0.1 : 1)), lists = { satin: [], polished: [] };
    const pos = g.attributes.position, steps = { satin: [], polished: [] };
    for (let q = 0; q < g.index.count; q += 6) {   // cell by cell, two triangles each
      const v = [0, 1, 2, 3, 4, 5].map((k) => g.index.getX(q + k)), of = (c) => v.map((k) => pos.getComponent(k, c)), [x, y, o] = [0, 1, 2].map(of);
      const span = (l) => Math.max(...l) - Math.min(...l), mid = (l) => l.reduce((t, w) => t + w, 0) / 6, to = panel(mid(x), mid(y)) ? 'polished' : 'satin';
      if (span(o) > 0.05 && Math.min(span(x), span(y)) < 0.03) steps[to].push(...v.map((k) => [pos.getX(k), pos.getY(k), pos.getZ(k)]));
      else lists[to].push(...v);
    }
    for (const [to, pts] of Object.entries(steps)) if (pts.length) {
      const w = raw(pts.flat(), new Array(pts.length * 3).fill(0), pts.map((_, i) => i));
      w.computeVertexNormals();
      out[to].push(paint(w, (x, y, o) => (o < C.top - 0.4 ? 0.1 : 1)));
    }
    for (const [to, idx] of Object.entries(lists)) if (idx.length) { const part = g.clone(); part.setIndex(idx); out[to].push(part); }
    s.high = high;
  }
  // the two end faces
  const topStrip = strips.find((s) => s.top);
  for (const [y, plus] of [[y0, false], [y1, true]]) {
    const poly = [];
    for (let k = 0; k < ring.length; k++) { if (k === kL) for (const x of xs) { const p = topStrip.high(x, y, 1); poly.push([p[0], p[2]]); } else if (k !== kR) poly.push(floored(point(k, 1), y)); }
    const P = [], N = [], idx = [];
    for (const [x, o] of poly) { P.push(x, y, o); N.push(0, plus ? 1 : -1, 0); }
    for (const f of THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(...p)), [])) idx.push(...f);
    fixWinding(P, N, idx);
    out.satin.push(paint(raw(P, N, idx), 0.9));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------

/** gold: the gold metals of finish.js. The catch then carries a gold shield. */
export async function buildClasp({ M, gold, report } = {}) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand(), pin = L.pins[BAND.segments], rows = rowsAt(BAND.widthClasp), warn = [];
  const made = { satin: [], polished: [], ...(gold && { gold: [] }) }, casts = [];   // casts: plain solids inside the parts, which throw the clasp's shadow for them
  torn.length = 0;
  const isBowed = (x, y, o) => [x, y, o - bow(y)];
  /** Take geometries in: finish, grey, grain, and the map that lays them in place. */
  const add = (finish, geos, { grey = null, along = 'y', fine = 1, to = isBowed } = {}) => {
    for (const g of [geos].flat(Infinity)) {
      if (grey !== null || !g.attributes.color) paint(g, grey ?? 1);
      if (along) grain(g, along, fine);
      if (to) warp(g, to);
      made[finish].push(g);
    }
  };
  /**
   * A profile of [y, o] pushed from x0 to x1 (those not `bowed` are already where they belong). Its long edges are rounded by
   * ra and rb and polished, like its two ends; the outer face takes `finish` and falls by `crown` to both sides.
   */
  const swept = (prof, x0, x1, { finish = 'satin', ra = 0.08, rb = ra, crown = 0, nTop = 2, grey = 1, max = 0.5, bowed = false, near = 0.05 } = {}) => {
    const p = near ? densify(ccw(prof), max, near, 0.3) : ccw(prof), n = p.length, nor = normals2(p), cols = [], half = (x1 - x0) / 2, mid = (x0 + x1) / 2, K = 3;
    for (let k = 0; k <= K; k++) { const a = Q * k / K; cols.push([x0 + ra * (1 - Math.cos(a)), ra * (1 - Math.sin(a))]); }
    const first = cols.length - 1, xs = [x0 + ra + 0.04, x1 - rb - 0.04];
    for (let k = 0; k <= nTop; k++) cols.push([xs[0] + (xs[1] - xs[0]) * k / nTop, 0]);
    const last = cols.length;
    for (let k = K; k >= 0; k--) { const a = Q * k / K; cols.push([x1 - rb * (1 - Math.cos(a)), rb * (1 - Math.sin(a))]); }
    const m = cols.length, sink = cols.map(([x, d]) => d + crown * ((x - mid) / half) ** 2), at = (i, j) => [cols[j][0], p[i % n][0] - nor[i % n][0] * sink[j], p[i % n][1] - nor[i % n][1] * sink[j]];
    const g = paint(grid(n + 1, m, at, true), grey), idx = { skin: [], edge: [] };
    for (let q = 0; q < g.index.count; q += 3) { const v = [0, 1, 2].map((k) => g.index.getX(q + k)), j = Math.min(...v.map((w) => w % m)); idx[j >= first - 1 && j <= last ? 'skin' : 'edge'].push(...v); }
    const opt = { grey: null, to: bowed ? isBowed : null };
    for (const [to, list] of [[finish, idx.skin], ['polished', idx.edge]]) { const part = g.clone(); part.setIndex(list); add(to, part, opt); }
    for (const [j, side] of [[0, -1], [m - 1, 1]]) {
      const ring = p.map((_, i) => at(i, j)), P = [], N = [], ix = [];
      const cy = ring.reduce((t, q) => t + q[1], 0) / n, co = ring.reduce((t, q) => t + q[2], 0) / n;
      for (const q of ring) { const a = 0.008 * (q[1] - cy), b = 0.03 * (q[2] - co), l = Math.hypot(1, a, b); P.push(...q); N.push(side / l, a / l, b / l); }
      for (const f of THREE.ShapeUtils.triangulateShape(ring.map((q) => new THREE.Vector2(q[1], q[2])), [])) ix.push(...f);
      fixWinding(P, N, ix);
      add('polished', paint(raw(P, N, ix), Math.min(1, grey)), opt);
    }
  };

  // --- the cover ---
  const inPanel = (x, y) => Math.abs(x) < C.panel + 0.005 && y > C.panelY - 0.005;   // the step round it is polished with it
  const cover = body(C.y0, C.y1, {
    xSteps: [C.panel], ySteps: [C.panelY, -5.2], dip: (y) => (y < -5.2 ? C.roof - C.pocket + 0.25 : 0),   // the bar across hides that step
    lift: (x, y) => (Math.abs(x) >= C.panel ? 0 : y > C.panelY ? C.raise + C.crown * (1 - (x / C.panel) ** 2) : C.pocket - C.top),
    panel: inPanel,
  });
  // the walls lean back where the links enter
  const slanted = (x, y, o) => isBowed(x, y - C.slant * Math.min(1, Math.max(0, (C.top - o) / (C.top - C.lip))) * Math.max(0, (y - 13) / (C.y1 - 13)), o);
  add('satin', cover.satin, { to: slanted });
  add('polished', cover.polished, { to: slanted });
  add('polished', cover.inside, { to: slanted });
  add('satin', cover.floor, { to: slanted });

  const bowed = (list) => list.map(([y, o]) => [y, o - bow(y)]), run2 = (y0, y1, o, n = 12) => Array.from({ length: n + 1 }, (_, i) => [y0 + (y1 - y0) * i / n, o]);
  casts.push(prism(bowed([...run2(C.y0 + 0.08, C.y1 - C.slant - 0.1, C.lip + 0.08), ...run2(C.y1 - 0.1, C.y0 + 0.08, C.top - 0.08)]), 0.15 - W, W - 0.15));

  // --- the end piece's block, with the bed of the catch down its middle ---
  const block = body(C.endY[0], C.endY[1], { solid: true, xSteps: [C.plate + 0.08], lift: (x) => (Math.abs(x) < C.plate + 0.08 ? C.bed - C.top : 0) });
  add('satin', [block.satin, block.inside]);
  add('polished', block.polished);
  casts.push(prism(bowed([...run2(C.endY[0] + 0.08, C.endY[1] - 0.08, C.lip + 0.08, 4), ...run2(C.endY[1] - 0.08, C.endY[0] + 0.08, C.top - 0.08, 4)]), 0.15 - W, W - 0.15));
  // steel in the dark behind the gap between the two
  add('satin', Object.values(plate(box(-7.8, 7.8, -9.2, -7.4), 1.3, C.pocket - 0.3, { bevel: 0 })), { grey: 0.06 });

  // --- the catch: the shield's lower half is the plate's own edge, its fields and its upper outline are cut in ---
  const apex = C.plateY[1] + C.point, h = C.shieldH, S = shield(h), flip = (p) => p.map(([x, y]) => [x, apex - (y + h / 2)]);
  const rise = (p) => (p[1] + h / 2) / h, share = C.point / h, half = S.outer.slice(0, S.outer.findIndex((p) => rise(p) < 1e-6) + 1);   // from the top's middle down the right side to the point
  const cutAt = (list, f) => { const i = list.findIndex((p) => rise(p) < f), a = list[i - 1], b = list[i], t = (rise(a) - f) / (rise(a) - rise(b)); return { i, p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }; };
  const low = cutAt(half, share), nose = [low.p, ...half.slice(low.i)];
  const mirrored = (p) => p.map(([x, y]) => [-x, y]).reverse();
  const tip = flip([...nose, ...mirrored(nose).slice(1)]), P = C.plate, [b0, b1] = C.plateY;
  const plateLine = roundPoly([[-P, b0, 0.16], [P, b0, 0.16], [P, b1, 0.16], [tip[0][0] + 0.25, b1], ...tip, [-tip[0][0] - 0.25, b1], [-P, b1, 0.16]], 0, 5);
  const upTo = cutAt(half, 0.45), upper = [...half.slice(0, upTo.i), upTo.p], run = [...mirrored(upper), ...upper.slice(1)];
  const line = flip([...run, ...within(run, C.line).reverse()]);
  const plateTop = C.top + 0.07, cut = plate(plateLine, C.bed + 0.05, plateTop, { bevel: 0.09, cuts: [line, ...S.holes.map(flip)], sink: C.cut, dome: 0.012 });
  add('polished', [cut.face, cut.rim]);
  add('satin', [cut.back], { grey: 0.2 });
  add('satin', cut.floor[0], { grey: 0.12 });
  add('satin', cut.floor.slice(1), { grey: 0.5, fine: 6 });   // blasted, not brushed: grain too fine to see
  // On steel and gold the shield is a piece of gold laid over the cut one: its outline a line's width in, its three fields let into it.
  if (gold) {
    // no points beside a sharp corner, where the bevel would make the outline cross itself
    const bend = S.outer.map((p, i, all) => { const o = all[(i + all.length - 1) % all.length], q = all[(i + 1) % all.length], t = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.atan2(p[1] - o[1], p[0] - o[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); });
    const sharp = S.outer.filter((_, i) => bend[i] > 0.6), body = S.outer.filter((p) => sharp.every((c) => c === p || Math.hypot(p[0] - c[0], p[1] - c[1]) > SHIELD.clear));
    const lay = plate(flip(insetPoly(ccw(body), SHIELD.in)), plateTop - 0.05, plateTop + SHIELD.high, { bevel: SHIELD.bevel, cuts: shield(h, 0, 0, SHIELD.fields).holes.map(flip), sink: SHIELD.sink });
    add('gold', [lay.face, lay.rim]);
    add('gold', lay.floor, { grey: 0.7 });       // or the fields could not be told from the lines
  }
  // the strip in the cover's pocket, with a notch round the point
  const gap = 0.62, notch = tip.map(([x, y], i) => { const a = tip[Math.max(0, i - 1)], b = tip[Math.min(tip.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * -gap, y + (b[0] - a[0]) / l * -gap]; }).filter((p) => p[1] > C.stripY[0] + 0.02);
  const strip = plate(roundPoly([[P, C.stripY[0], 0.12], [P, C.stripY[1], 0.12], [-P, C.stripY[1], 0.12], [-P, C.stripY[0], 0.12], [Math.min(...notch.map((p) => p[0])), C.stripY[0]], ...notch.slice().sort((a, b) => a[0] - b[0]), [Math.max(...notch.map((p) => p[0])), C.stripY[0]]], 0, 4), C.pocket - 0.12, C.top - 0.05, { bevel: 0.035, dome: 0.015, soft: true });
  add('polished', [strip.face, strip.rim]);
  // the lip, a rolled bar a little proud at its free end
  const [l0, l1] = C.lipY;
  swept(roundPoly([[l0 + 0.15, 4.5, 0.2], [l1, 4.15, 0.08], [l1, 5.12, 0.1], [l0 + 1.3, 5.44, 1.2], [l0, 5.3, 0.38]], 0.1, 7), -P, P, { finish: 'polished', ra: 0.14, crown: 0.13, nTop: 10, max: 0.3, bowed: true });

  // --- the end piece round pin 13, in the pins' own line: outlines from the side picture ---
  const at = (list) => list.map(([a, o, r]) => [a - PIN, o, r]);
  const cheek = (d) => roundPoly(at([[-1.55, -0.4, 0.6], [-1.15, -1.55, 0.7], [0.3, -1.8, 1.5], [5.0, -0.85, 0], [5.0, 3.35 + d, 0], [3.1, 2.9 + d, 1.5], [0.8, 2.2 + d, 2], [-0.7, 1.45 + d, 1.0], [-1.45, 0.45, 0.8]]), 0, 7);
  const shy = (poly, d = 0.08) => insetPoly(ccw(poly), d).filter((_, i) => i % 2 === 0);
  for (const s of [-1, 1]) {
    casts.push(prism(shy(cheek(-0.08)), ...(s < 0 ? [0.15 - W, rows[0].x1 - 0.1] : [rows[4].x0 + 0.1, W - 0.15])));
    const x = s < 0 ? [-W + 0.07, -8.07] : [8.07, W - 0.07], r = s < 0 ? [-8.02, rows[0].x1] : [rows[4].x0, 8.02];
    swept(cheek(-0.08), ...x, { ra: s < 0 ? 0.13 : 0.05, rb: s < 0 ? 0.05 : 0.13 });
    swept(cheek(0.05), ...r, { ra: 0.05, crown: 0.02, nTop: 3 });
  }
  swept(roundPoly(at([[-1.6, -0.3, 0.5], [-1.0, -1.25, 0.8], [0.6, -1.62, 1.5], [4.0, -1.1, 0], [4.0, 2.7, 0], [1.9, 1.95, 1.5], [0.4, 1.55, 1.5], [-0.8, 0.95, 0.8], [-1.6, 0.25, 0.5]]), 0, 7), rows[2].x0, rows[2].x1, { finish: 'polished', ra: 0.22, crown: 0.05, nTop: 6 });
  swept(at([[2.02, -1.3], [5.0, -0.85], [5.0, 2.7], [2.35, 1.85], [2.02, 1.6]]), -5.1, 5.1, { grey: 0.35 });   // the body under the lip, clear of the last links

  // --- inside: the T-fit ---
  const F = 0.95, back = C.roof - 0.08;     // the wrist face of block and yoke, before the bow
  // the yoke: a bar across, two arms round the spring, three fingers on the pin
  const yoke = plate(roundPoly([[-7.8, 14.1, 0.5], [-3.55, 14.1, 0.14], [-3.55, 10.3, 0.15], [-1.6, 10.3, 0.15], [-1.6, 14.55, 0.14], [1.6, 14.55, 0.14], [1.6, 10.3, 0.15], [3.55, 10.3, 0.15], [3.55, 14.1, 0.14], [7.8, 14.1, 0.5], [7.8, 16.28, 0.14], [-7.8, 16.28, 0.14]], 0.14, 4), F, back - 0.2, { down: true, bevel: 0.1 });
  add('satin', [yoke.face, yoke.back]);
  add('polished', yoke.rim, { grey: 0.6 });
  const crest = PIN + RHO - HALF, finger = [];
  for (let i = 0; i <= 14; i++) { const y = 15.9 + (17.7 - 15.9) * i / 14; if (i % 3 === 0) finger.push([y, F + 0.08 - bow(y)]); }
  for (let i = 0; i <= 12; i++) { const y = PIN + RHO - 1.75 * (1 - Math.sin(Q * i / 12)); finger.push([y, -face(y - crest)]); }
  for (let i = 11; i >= 0; i--) { const y = PIN + RHO - 2.6 * (1 - Math.sin(Q * i / 12)); finger.push([y, face(y - crest)]); }
  finger.push([15.9, 1.55]);
  for (const [x0, x1] of [[-7.8, rows[0].x1], [rows[2].x0, rows[2].x1], [rows[4].x0, 7.8]]) { swept(finger, x0, x1, { ra: 0.12, crown: 0.02 }); casts.push(prism(shy(finger), x0 + 0.1, x1 - 0.1)); }
  // the sliding block, with two slots in each side, each with its roller, and one round hole
  const slotY = [11.7, 6.3], sw = 0.65, X = 7.6, deep = 1.95;
  const slotR = (y) => [[X, y - sw], ...arc(X - deep + sw, y, sw, -Q, -3 * Q, 8), [X, y + sw]];
  const right = [[X, 2.6], ...slotY.slice().reverse().flatMap(slotR), [X, 12.5], ...arc(X - 0.5, 12.5, 0.5, 0, Q, 4, true)];
  const outline = [...right, [3.95, 13.0], [3.95, 9.8], ...mirrored([...right, [3.95, 13.0], [3.95, 9.8]])];
  const sled = plate(outline, F, back - 0.1, { down: true, bevel: 0.1, holes: [arc(0, 4.25, 0.6, 0, 2 * Math.PI, 24, true)] });
  add('satin', sled.face);
  add('satin', sled.back, { grey: 0.3 });
  add('polished', sled.rim, { grey: 0.65 });
  add('satin', flat(arc(0, 4.25, 0.7, 0, 2 * Math.PI, 16, true), [], F + 1.2, false), { grey: 0.04 });
  for (const s of [-1, 1]) for (const y of slotY) {
    const r = (a, b, rr) => rod(Math.min(s * a, s * b), Math.max(s * a, s * b), y, 2.3, rr, 16);
    add('polished', [r(5.8, 7.7, 0.24), r(6.15, 6.4, 0.46), r(6.75, 7.0, 0.46)]);
    add('polished', r(7.05, 7.75, 0.5), { grey: 0.75 });
  }
  // the spring on its rod, and the wire's two ends in their notches (crown side at the links' end)
  add('polished', rod(-1.75, 1.75, 12.15, 2.55, 0.62, 18));
  add('polished', coil(-1.32, 1.32, 12.15, 2.55, 1.2, 0.25, 5));
  add('polished', [[-1.25, 14.45], [1.25, 9.75]].map(([x, y]) => warp(rod(-0.5, 0.5, 0, 0, 0.23, 12), (u, v, o) => [x + v, y + o, F + 0.75 + u])));
  // two oval recesses in the floor beyond the block
  for (const y of [1.15, -0.95]) {
    const oval = (a) => { const r = 0.74 + a, l = 0.55; return [...arc(-1.3 + l, y, r, -Q, Q, 10), ...arc(-1.3 - l, y, r, Q, 3 * Q, 10)]; };
    add('polished', rimDown(oval(0.06), oval(-0.12), C.roof + 0.04, C.roof - 0.12));
    add('polished', flat(oval(-0.12), [], C.roof - 0.06, false, 0.05), { grey: 0.8 });
  }
  // the satin bar across the catch's end, its grain across
  const bar = plate(box(-7.88, 7.88, -7.94, -1.6), F + 0.1, C.pocket - 0.32, { down: true, bevel: 0.08 }), heel = plate(box(-7.88, 7.88, -5.0, -1.6), C.pocket - 0.32, back, { bevel: 0 });
  add('satin', [bar.face, bar.back, bar.rim, heel.rim], { along: 'x' });

  // --- the folded blades. [E] in this pose: on the side picture they are 41 and 32 long, which folds them 5 mm beyond the cover;
  // here the loop turns up more sharply there, so they fold just past the cover's end, under the first links ---
  const oA = (y) => -0.2 - 0.0082 * (y - 1) ** 2, oB = (y) => 0.42 - 0.0087 * (y - 1.5) ** 2, FOLD = [19.55, -2.74], HB = [-6.3, 0.38], HA = [-16.0, -2.5];
  const blade = (f, y0, y1, t, w) => {
    // even steps along the bend and a point just inside each rounded end, so that a mirror's picture runs through unbroken
    const n = 40, r = 0.45 * t, ys = [y0, y0 + 2.1 * r, ...Array.from({ length: n - 1 }, (_, i) => y0 + (y1 - y0) * (i + 1) / n), y1 - 2.1 * r, y1], lo = [], hi = [];
    for (const y of ys) { const e = y === y0 || y === y1 ? r : 0; lo.push([y, f(y) - t / 2, e]); hi.unshift([y, f(y) + t / 2, e]); }
    swept(roundPoly([...lo, ...hi], 0, 5), -w, w, { finish: 'polished', ra: 0.13, crown: 0.05, nTop: 6, max: 2, near: 0 });
    casts.push(prism([...lo, ...hi].map(([y, o]) => [y, o]), 0.1 - w, w - 0.1));
  };
  blade(oB, HB[0], FOLD[0] - 0.4, 0.46, 2.5);
  blade(oA, HA[0], FOLD[0] - 0.4, 0.6, 3.2);
  const flatly = { to: null }, knuckles = (y, o, r, l) => [rod(-l, -l * 0.42, y, o, r), rod(-l * 0.4, l * 0.4, y, o, r * 0.94), rod(l * 0.42, l, y, o, r)];
  add('polished', [knuckles(...FOLD, 0.62, 2.9), knuckles(...HB, 0.5, 2.9), knuckles(...HA, 0.6, 3.15)], flatly);
  // the end piece's two ears that carry the wide blade
  const ear = roundPoly(at([[0.3, -3.15, 0.5], [6.6, -2.55, 0.6], [7.0, -0.9, 0.14], [2.4, -0.9, 0.14], [2.0, -2.05, 0.15], [0.3, -2.1, 0.4]]), 0.14, 6);
  for (const s of [-1, 1]) { const x = s < 0 ? [-4.25, -3.3] : [3.3, 4.25]; swept(ear, ...x, { finish: 'polished', ra: 0.1 }); casts.push(prism(shy(ear), x[0] + 0.08, x[1] - 0.08)); }

  // --- pins seen in the side walls, and the two pins 13 ---
  for (const s of [-1, 1]) {
    const y = C.pinHead[0], g = [pinEnd(s, s * W, y, C.pinHead[1] - bow(y), 0.55, 0.38), pinEnd(s, s * (W - 0.07 + 0.02), -PIN, 0, 0.55, 0.38), pinEnd(s, s * 4.25, ...HA, 0.5, 0.36)];
    add('satin', g.map((q) => q.dark), { grey: 0.05, to: null });
    add('polished', g.map((q) => q.bright), flatly);
  }
  add('polished', [-1, 1].map((s) => rod(-7.7, 7.7, s * PIN, 0, 0.42, 16)), flatly);

  // --- the checks, in the clasp's own frame: nothing of it may stand where the last links are ---
  const link = lensPoly(), own = (k) => placed(link, L.pins[k], L.heading[k]).map(([y, z]) => [y, pin[1] - z]).reverse();
  const N = BAND.segments, last = [[own(N - 1), [1, 3]], [own(N - 2), [0, 2, 4]]], air = [Infinity, Infinity];
  let oMin = Infinity, oMax = -Infinity, triangles = 0;
  for (const g of Object.values(made).flat()) {
    const p = g.attributes.position, seen = new Set();
    triangles += g.index.count / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
      if (o < oMin) oMin = o; if (o > oMax) oMax = o;
      if (Math.abs(y) < 15.5) continue;
      last.forEach(([poly, which], q) => {
        if (!which.some((r) => x > rows[r].x0 - 0.03 && x < rows[r].x1 + 0.03)) return;
        if (q === 0 && Math.abs(Math.abs(y) - PIN) < 0.43 && Math.abs(o) < 0.43) return;   // the pin itself
        const key = `${q},${Math.round(y * 100)},${Math.round(o * 100)}`; if (seen.has(key)) return; seen.add(key);
        const d = polyGap([[Math.abs(y), o], [Math.abs(y) + 1e-4, o], [Math.abs(y), o + 1e-4]], poly);
        if (d < air[q]) { air[q] = d; air[`at${q}`] = [x, y, o].map((v) => +v.toFixed(2)); }
      });
    }
  }
  if (Math.abs(pin[0] - PIN) > 1e-6) warn.push(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
  if (!(air[0] >= 0.05)) warn.push(`it comes within ${air[0].toFixed(3)} mm of the last links of rows 2 and 4, at ${air.at0}`);
  if (!(air[1] >= 0.05)) warn.push(`it comes within ${air[1].toFixed(3)} mm of the last links of rows 1, 3 and 5, at ${air.at1}`);
  warn.push(...torn);
  if (triangles > 110000) warn.push(`${triangles} triangles, over the budget of 110,000`);
  if (oMax > 5.7 || oMin < -3.6) warn.push(`it reaches from ${oMin.toFixed(2)} to ${oMax.toFixed(2)} about the pins' line, outside -3.6 to 5.7`);

  // --- into the watch's frame ---
  const plain = new THREE.MeshBasicMaterial(), mats = { satin: (M && M.brushedAO) || plain, polished: (M && M.polishedAO) || plain, gold: gold && gold.polishedAO };
  const place = (g) => g.rotateY(Math.PI).translate(0, 0, pin[1]);
  for (const [finish, geos] of Object.entries(made)) {
    const m = new THREE.Mesh(place(merge(geos.map(tidy))), mats[finish]);
    m.name = `clasp, ${finish}`;
    m.receiveShadow = finish === 'satin';   // a mirror shows the room, not the shade on it
    group.add(m);
  }
  // the shadow is thrown by the plain solids, a few hundred triangles; they are never seen themselves
  const dull = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), caster = new THREE.Mesh(place(merge(casts)), dull);
  caster.name = 'clasp, shadow';
  caster.castShadow = true;
  group.add(caster);
  triangles += caster.geometry.index.count / 3;
  if (report) {
    report.clasp = { triangles, outside: +oMax.toFixed(2), wristSide: +oMin.toFixed(2), airToRows24: +air[0].toFixed(3), airToRows135: +air[1].toFixed(3) };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...warn.map((t) => `clasp: ${t}`));
  }
  return { group, dispose: () => { dull.dispose(); plain.dispose(); } };
}

/** Ready for merge(): the same four attributes on every piece, no triangles without area and no points without a triangle. */
function tidy(g) {
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
  const p = g.attributes.position.array, ix = g.index.array, now = new Map(), keep = [];
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) < 1e-9) continue;
    for (let k = 0; k < 3; k++) { const w = ix[i + k]; if (!now.has(w)) now.set(w, now.size); keep.push(now.get(w)); }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const q = new Float32Array(now.size * a.itemSize); for (const [w, i] of now) for (let k = 0; k < a.itemSize; k++) q[i * a.itemSize + k] = a.array[w * a.itemSize + k]; out.setAttribute(name, new THREE.BufferAttribute(q, a.itemSize)); }
  out.setIndex(keep);
  return out;
}
