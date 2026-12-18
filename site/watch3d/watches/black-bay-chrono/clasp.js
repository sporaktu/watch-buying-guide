// The folding clasp with the "T-fit" adjustment, closed: ONE rigid body across the seam at the bottom of the bracelet's
// loop, from one half's pin 17 to the other's. It owns both of those rods and the knuckles (rows 1, 3 and 5) that hold
// them, so the bracelet's last pieces (rows 2 and 4) mesh with it.
//
// Which end is which (from the photographs that show the head and the clasp together): the long cover belongs to the
// 12 o'clock half, whose last link enters under its far end on the T-fit's sliding carriage; the end piece that the
// safety catch folds over belongs to the 6 o'clock half. So the catch is at the y < 0 end.
//
// Pieces, from the outside in:
//   the cover       a long curved shell, satin, with a raised mirror-polished centre panel, chamfered long edges, tall
//                   side walls, and a notch in its y < 0 end where the catch is hinged
//   the end piece   a short block of the same section with a channel down its middle, in which the catch lies
//   the catch       its own flat piece: a plate that ends in a shield's point at its hinge, the shield cut into it, and
//                   a polished lip at its free end
//   under the cover the T-fit's carriage (it carries the knuckles of the 12 o'clock end out through the cover's open
//                   end), then the narrow blade, then the wide blade with its two windows, with their hinge barrels
// No wording: the only wording on the real clasp is on a blade face that is folded out of sight when it is closed.
//
// Everything is drawn in the clasp's own frame: x across, y along the bracelet as in the watch, and `o` outward from the
// pin line (the outside of the bracelet). It is drawn flat and then bowed (the cover, the end piece and all that lies
// in them follow one gentle curve); the knuckles and rods stay on the pin line. Here the outside faces -Z, so each
// geometry is turned half a turn about Y and set down on the pin line at the end: the meshes are in the watch's frame.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, extrude, roundPoly, insetPoly, polyArea, polyNormals, gridGeo, merge } from '../../kit/geo.js';
import { BAND, RHO, ROW_FINISH, rowsAt, solveBand } from './band.js';
import { shield } from './emblem.js';

/** The clasp's own figures, mm. Its length and width are band.js's; the rest are estimates from the photographs. */
export const CLASP = {
  sag: 0.6,            // how far the clasp's curve has fallen away at the pins
  top: 2.45,           // outer face of the cover above the pin line, at the middle (1.94 where it meets the links)
  under: 1.4,          // floor of the cover's channel, on its wrist side
  lip: -2.2,           // lower edge of the side walls: the walls are about 4.3 tall
  wall: 1.1,
  bulge: 0.1,          // the side walls are bowed out by this much
  chamfer: 0.35,       // polished chamfer along the long edges
  round: 0.22,         // the ends' outer edges are rounded over by this much
  coverY0: -10.75,     // the cover runs from here...
  coverY1: 19.4,       // ...to here, where the bracelet enters under it
  notchHalf: 3.85,     // the notch in the cover's end, and the channel in the end piece: half its width...
  notchY: -7.3,        // ...where it ends in the cover...
  notchFloor: 1.5,     // ...and its floor
  panelHalf: 4.3,      // the polished centre panel: half its width
  panelY0: -6.7,
  panelY1: 18.9,
  panelBevel: 0.1,
  panelRaise: 0.1,
  panelCrown: 0.14,    // the panel is bowed across so it does not mirror one patch of the room
  endY0: -16.95,       // the end piece (the catch lies in it)
  endY1: -10.85,
  endUnder: -1.6,
  catchHalf: 3.7,
  catchY0: -17.0,      // free end of the catch's lip
  catchLip: -14.6,     // the lip ends and the plate starts
  catchTip: -8.3,      // the point of the plate, at its hinge
  catchShoulder: -10.9, // the plate's sides run straight to here, then curve to the point
  catchUnder: 1.6,
  catchTop: 2.55,      // 0.1 proud of the end piece either side
  lipTop: 2.9,
  shield: 5.0,         // height of the shield cut into the catch
  shieldLine: 0.2,     // width of its engraved outline
  shieldBar: 0.3,      // width of the bars left standing between its three sunk fields
  shieldCut: 0.12,
  catchPivot: [-7.9, 2.0, 0.5],   // y, o, radius of the catch's hinge barrel
  carriage: { y0: 7.5, y1: 19.3, o0: -0.9, o1: 1.0, w: 15.4 },
  track: { y0: -6, y1: 7.2, o0: 0.7, o1: 1.5, w: 11 },
  slim: { y0: -9.4, y1: 16.1, o0: -1.6, o1: -1.1, half: 2.6, flare: 4.3 },   // the narrow blade, hinged in the cover
  wide: { y0: -13.2, y1: 16.1, o0: -2.45, o1: -1.95, half: 5.0 },             // the wide blade, hinged in the end piece
  knuckleUp: 1.6,      // top of a knuckle above the pin line (a link's is BAND.thicknessUp)
  rodR: 0.4,
};

const C = CLASP;
const PIN = BAND.head;                       // |y| of the two rods
const W = BAND.widthClasp;
const Q = Math.PI / 2;
const bend = (y) => -C.sag * (y / PIN) ** 2;
const slope = (y) => -2 * C.sag * y / (PIN * PIN);
const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/** Add points just inside the ends of long straight runs, and along them, so flat faces shade flat and can bow. */
function relieve(poly, long = 0.7, inset = 0.1) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > long) {
      const k = inset / d;
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      const mid = Math.floor(d / 1.4);
      for (let j = 1; j <= mid; j++) { const f = j / (mid + 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
      out.push([b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]);
    }
  }
  return out;
}

/** A profile [y, o] pushed across a width: the three geometries of kit extrude, as a list. */
function across(profile, width, { center = 0, edge = 0.1, crown = 0, x0 = null, x1 = null } = {}) {
  const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : 1, center, x0, x1 });
  return [e.skin, e.capA, e.capB];
}

/** A plate from y0 to y1 and o0 to o1. */
function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0, x0 = null, x1 = null } = {}) {
  const prof = relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4));
  return across(prof, width, { center, edge, crown, x0, x1 });
}

/** A barrel across the clasp at (y, o). */
function barrel(y, o, r, length, x = 0) {
  return new THREE.CylinderGeometry(r, r, length, 32).rotateZ(Q).translate(x, y, o);
}

/** A hinge: a barrel in three knuckles with a hair of air between them, the middle one a little slimmer. */
function hinge(y, o, r, length) {
  const side = length * 0.3 - 0.04, mid = length * 0.4 - 0.04;
  return [barrel(y, o, r, side, -(length - side) / 2), barrel(y, o, r * 0.93, mid), barrel(y, o, r, side, (length - side) / 2)];
}

/**
 * Side profile of a knuckle: it wraps the rod at (s * PIN, 0) with a half-round of radius RHO on the wrist side and a
 * rounded shoulder on the outside, as a link does, and runs `back` towards the middle of the clasp, where its top is
 * at `upBack`. s is -1 or 1.
 */
function knuckleProfile(s, back, up = C.knuckleUp, upBack = up) {
  const corner = 1.0;
  const pts = [
    [-back, -RHO, 0.25],
    ...arc(0, 0, RHO, -Q, 0, 12).map(p => [p[0], p[1], 0]),
    ...arc(RHO - corner, up - corner, corner, 0, Q, 9).map(p => [p[0], p[1], 0]),
    [-back, upBack, 0.12],
  ];
  return relieve(roundPoly(pts, 0, 5)).map(([y, o]) => [s * (PIN + y), o]);
}

/** A sorted list of the x at which the outer face has a column: even spacing, plus the listed ones and their mirrors. */
function columns(x1, extra = [], step = 0.8) {
  const set = [x1, x1 - 0.1, 0, ...extra];
  for (let x = step; x < x1 - 0.2; x += step) set.push(x);
  const all = [...set, ...set.map(x => -x)].sort((a, b) => a - b);
  return all.filter((x, i) => i === 0 || x - all[i - 1] > 0.015);
}
/** The four places a step needs a column or a station: just before it, its two edges, just after it. */
const step4 = (a, b) => [a - 0.05, a, b, b + 0.05];

/**
 * Cross-section of the cover or the end piece in (x, o), as strips listed clockwise (left wall up, face left to right,
 * right wall down, then the inside), each point [x, o, ix, io] with the direction it is drawn in at a rounded end.
 * `lift(x, y)` is added to the height of the outer face; `split(x, y)` names the finish of each of its cells.
 */
function section({ under, cols, lift, split }) {
  const hw = W / 2, top = C.top, lip = C.lip, ch = C.chamfer, bulge = C.bulge, wall = C.wall;
  const w = [];
  // the wall is nearly flat in the middle and rolls in towards the lip and the chamfer
  for (let k = 0; k <= 12; k++) { const s = k / 12, u = 2 * s - 1; w.push([-hw + bulge * (0.45 * u ** 2 + 0.55 * u ** 6), lip + (top - ch - lip) * s, 1, k === 12 ? -0.41 : 0]); }
  const x1 = hw - bulge - ch;
  const left = [
    { name: 'wall', pts: w },
    { name: 'chamfer', pts: [[-hw + bulge, top - ch, 1, -0.41], [-x1, top, 0.41, -1]] },
  ];
  const mirror = (s) => ({ name: s.name, pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse() });
  const xi = hw - wall, xo = hw - bulge;
  return [
    ...left,
    { name: 'top', lift, split, pts: cols.map((x, i) => [x, top, i === 0 ? 0.41 : i === cols.length - 1 ? -0.41 : 0, -1]) },
    ...left.map(mirror).reverse(),
    // the channel on the wrist side is shaded towards its floor, which sits in the blades' shadow
    { name: 'lip', shade: [1, 1], pts: [[xo, lip, -1, 0], [xi, lip, 0, 0]] },
    { name: 'inside', shade: [1, 0.8, 0.55], pts: [[xi, lip, 0, 0], [xi, lip + 0.3, 0, 0], [xi, under, 0, 0]] },
    { name: 'under', shade: [0.55, 0.5, 0.5, 0.55], pts: [[xi, under, 0, 0], [xi - 0.1, under, 0, 0], [-xi + 0.1, under, 0, 0], [-xi, under, 0, 0]] },
    { name: 'inside', shade: [0.55, 0.8, 1], pts: [[-xi, under, 0, 0], [-xi, lip + 0.3, 0, 0], [-xi, lip, 0, 0]] },
    { name: 'lip', shade: [1, 1], pts: [[-xi, lip, 0, 0], [-xo, lip, 1, 0]] },
  ];
}
/** x of the outside of the right-hand side wall at height o. */
function wallX(o) {
  const u = 2 * (o - C.lip) / (C.top - C.chamfer - C.lip) - 1;
  return W / 2 - C.bulge * (0.45 * u ** 2 + 0.55 * u ** 6);
}

/**
 * Sweep a cross-section along y from y0 to y1, with the outer edges of both ends rounded over. `ys` lists stations
 * that must exist (the edges of steps in the outer face). Returns { name: [geometry, ...] } with the two flat end
 * faces under 'end'. Brushed strips get U along y, so the grain runs the length of the clasp.
 */
function sweep(strips, y0, y1, ys = []) {
  const round = C.round, K = 4, st = [];
  for (let k = 0; k <= K; k++) { const a = Q * k / K; st.push([y0 + round * (1 - Math.cos(a)), round * (1 - Math.sin(a))]); }
  const marks = [y0 + round, ...ys.filter(y => y > y0 + round + 0.02 && y < y1 - round - 0.02).sort((a, b) => a - b), y1 - round];
  for (let m = 1; m < marks.length; m++) {
    const a = marks[m - 1], b = marks[m], n = Math.max(1, Math.ceil((b - a) / 1.1));
    for (let k = 1; k <= n; k++) if (m < marks.length - 1 || k < n) st.push([a + (b - a) * k / n, 0]);
  }
  for (let k = K; k >= 0; k--) { const a = Q * k / K; st.push([y1 - round * (1 - Math.cos(a)), round * (1 - Math.sin(a))]); }
  const out = {};
  const put = (name, g) => { (out[name] = out[name] || []).push(g); };
  let run = 0;
  for (const s of strips) {
    const n = s.pts.length, len = [run];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]));
    run = len[n - 1];
    const pos = (i, j, o) => {
      const p = s.pts[i], [y, d] = st[j];
      o[0] = p[0] + p[2] * d; o[1] = y; o[2] = p[1] + p[3] * d + (s.lift ? s.lift(p[0], y) : 0);
    };
    const uv = (i, j, o) => { o[0] = st[j][0] / BRUSH_TILE; o[1] = len[i] / BRUSH_TILE; };
    const color = s.shade ? (i, j, o) => { o[0] = o[1] = o[2] = s.shade[i]; } : null;
    const g = gridGeo(n, st.length, pos, uv, { color });
    if (!s.split) { put(s.name, g); continue; }
    // one grid, so the normals run on across the finishes; its cells are shared out by finish
    const cols = st.length, lists = {};
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const name = s.split((s.pts[i][0] + s.pts[i + 1][0]) / 2, (st[j][0] + st[j + 1][0]) / 2);
      const a = i * cols + j, b = (i + 1) * cols + j, c = (i + 1) * cols + j + 1, d = i * cols + j + 1;
      (lists[name] = lists[name] || []).push(a, b, d, b, c, d);
    }
    for (const [name, idx] of Object.entries(lists)) {
      const part = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv']) part.setAttribute(k, g.attributes[k].clone());   // each is bowed on its own later
      part.setIndex(idx);
      put(name, part);
    }
  }
  // the two end faces: the section as it stands at the last station, triangulated
  for (const [y, plusY] of [[y0, false], [y1, true]]) {
    const ring = [];
    for (const s of strips) for (const p of s.pts) {
      const q = [p[0] + p[2] * round, p[1] + p[3] * round + (s.lift ? s.lift(p[0], y) : 0)];
      const last = ring[ring.length - 1];
      if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) ring.push(q);
    }
    if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring.pop();
    const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
    const P = new Float32Array(ring.length * 3), N = new Float32Array(ring.length * 3), U = new Float32Array(ring.length * 2);
    ring.forEach((p, i) => {
      P[i * 3] = p[0]; P[i * 3 + 1] = y; P[i * 3 + 2] = p[1];
      N[i * 3 + 1] = plusY ? 1 : -1;
      U[i * 2] = p[1] / BRUSH_TILE; U[i * 2 + 1] = p[0] / BRUSH_TILE;
    });
    const idx = [];
    for (const [a, b, c] of faces) {
      // anticlockwise in (x, o) faces -y
      const ccw = (ring[b][0] - ring[a][0]) * (ring[c][1] - ring[a][1]) - (ring[c][0] - ring[a][0]) * (ring[b][1] - ring[a][1]) > 0;
      if (ccw !== plusY) idx.push(a, b, c); else idx.push(a, c, b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setIndex(idx);
    put('end', g);
  }
  return out;
}

const ccw = (poly) => (polyArea(poly) < 0 ? poly.slice().reverse() : poly);

/** Geometry from flat lists of positions, normals and an index; UVs put the grain along y. */
function rawGeo(P, N, idx, vAxis = 0) {
  const U = new Float32Array(P.length / 3 * 2);
  for (let i = 0; i < P.length / 3; i++) { U[i * 2] = P[i * 3 + 1] / BRUSH_TILE; U[i * 2 + 1] = P[i * 3 + vAxis] / BRUSH_TILE; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

/** A band between two closed outlines of the same number of points, with the given normals; `inward` faces a hole. */
function band(A, zA, B, zB, nor, inward = false) {
  const n = A.length, P = [], N = [], idx = [];
  for (let i = 0; i < n; i++) {
    P.push(A[i][0], A[i][1], zA, B[i][0], B[i][1], zB);
    N.push(nor[i][0], nor[i][1], nor[i][2], nor[i][0], nor[i][1], nor[i][2]);
    const a = i * 2, b = ((i + 1) % n) * 2;
    if (inward) idx.push(a, b + 1, b, a, a + 1, b + 1); else idx.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return rawGeo(P, N, idx, 2);
}

/** A flat face at height z with holes in it, facing +o (up) or -o. */
function face(outline, holes, z, up = true) {
  const pts = outline.concat(...holes);
  const tris = THREE.ShapeUtils.triangulateShape(outline.map(p => new THREE.Vector2(p[0], p[1])), holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1]))));
  const P = [], N = [], idx = [];
  for (const p of pts) { P.push(p[0], p[1], z); N.push(0, 0, up ? 1 : -1); }
  for (const [a, b, c] of tris) {
    const A = pts[a], B = pts[b], Cc = pts[c];
    const left = (B[0] - A[0]) * (Cc[1] - A[1]) - (Cc[0] - A[0]) * (B[1] - A[1]) > 0;
    if (left === up) idx.push(a, b, c); else idx.push(a, c, b);
  }
  return rawGeo(P, N, idx);
}

/**
 * A flat part cut from plate, drawn in plan: `outer` and `holes` are closed outlines [x, y]. It stands from z0 to z1
 * with its show face at z1 and a chamfer of `bevel` round that face. Holes go right through, or `sink` deep with a
 * floor. With `down` the show face is the lower one (z0), towards the wrist.
 * Returns { face, back, rim, floors }, each a list, so the finishes can differ.
 */
function plate(outer, holes, z0, z1, { bevel = 0, sink = 0, down = false, back = true } = {}) {
  const poly = ccw(outer), hs = holes.map(ccw);
  const top = bevel > 0 ? insetPoly(poly, bevel) : poly, zs = z1 - bevel;
  const nor = polyNormals(poly);
  const rim = [band(poly, z0, poly, zs, nor.map(n => [n[0], n[1], 0]))];
  if (bevel > 0) rim.push(band(poly, zs, top, z1, nor.map(n => [n[0] * 0.7071, n[1] * 0.7071, 0.7071])));
  const zh = sink > 0 ? z1 - sink : z0;
  for (const h of hs) rim.push(band(h, zh, h, z1, polyNormals(h).map(n => [-n[0], -n[1], 0]), true));
  const out = {
    face: [face(top, hs, z1, true)],
    back: back ? [face(poly, sink > 0 ? [] : hs, z0, false)] : [],
    rim,
    floors: sink > 0 ? hs.map(h => face(h, [], zh, true)) : [],
  };
  if (down) {
    for (const g of Object.values(out).flat()) {
      const p = g.attributes.position, nn = g.attributes.normal, ix = g.index.array;
      for (let i = 0; i < p.count; i++) { p.setZ(i, z0 + z1 - p.getZ(i)); nn.setZ(i, -nn.getZ(i)); }
      for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    }
  }
  return out;
}

/** UVs that run the grain straight along y, whatever the part's outline. */
function straightGrain(g) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
  return g;
}

/** Give a geometry one grey level in its vertex colours (for the AO finishes). */
function shaded(g, v) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(v);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Keep the part of a closed outline where a * x + b * y + c >= 0. */
function clip(poly, a, b, c) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], dp = a * p[0] + b * p[1] + c, dq = a * q[0] + b * q[1] + c;
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}

/** A round across the clasp's side wall (a pin's end or a hole), on both sides, standing `out` proud of the wall. */
function wallRound(y, o, r, out) {
  const x = wallX(o) + out;
  return [1, -1].map(s => new THREE.CircleGeometry(r, 28).rotateY(s * Q).translate(s * x, y, o));
}

export async function buildClasp({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const pin = L.pins[BAND.segments];           // [21, -37.606]: the other half's is at y = -21
  const rows = rowsAt(W);
  const parts = [];                            // [finish, geometries, how it is placed, is a rod]
  const add = (finish, geos, mode = 'bow', rod = false) => parts.push([finish, geos.flat(Infinity), mode, rod]);
  const pick = (s, ...names) => names.flatMap(n => s[n] || []);

  // --- the cover: a shell with the notch for the catch at one end and the polished panel standing on its face ---
  const NX = C.notchHalf, e = 0.03, BH = C.panelHalf, bev = C.panelBevel, half = BH - bev;
  const x1 = W / 2 - C.bulge - C.chamfer;
  const coverLift = (x, y) => {
    const ax = Math.abs(x);
    const notch = (1 - ramp(ax, NX - e, NX + e)) * (1 - ramp(y, C.notchY - e, C.notchY + e));
    const p = Math.min(1 - ramp(ax, half, BH), ramp(y, C.panelY0, C.panelY0 + bev), 1 - ramp(y, C.panelY1 - bev, C.panelY1));
    return -(C.top - C.notchFloor) * notch + p * (C.panelRaise + C.panelCrown * Math.max(0, 1 - (x / half) ** 2));
  };
  const panelCols = [];
  for (let x = 0.6; x < half - 0.3; x += 0.6) panelCols.push(x);
  const cover = sweep(section({
    under: C.under,
    cols: columns(x1, [...step4(NX - e, NX + e), ...step4(half, BH), ...panelCols]),
    lift: coverLift,
    split: (x, y) => (Math.abs(x) < BH && y > C.panelY0 && y < C.panelY1 ? 'panel' : 'top'),
  }), C.coverY0, C.coverY1, [...step4(C.notchY - e, C.notchY + e), ...step4(C.panelY0, C.panelY0 + bev), ...step4(C.panelY1 - bev, C.panelY1)]);

  // --- the end piece: the same section, with the catch's channel down its whole length ---
  const endPiece = sweep(section({
    under: C.endUnder,
    cols: columns(x1, step4(NX - e, NX + e)),
    lift: (x) => -(C.top - C.notchFloor) * (1 - ramp(Math.abs(x), NX - e, NX + e)),
    split: () => 'top',
  }), C.endY0, C.endY1);

  add('brushed', [pick(cover, 'top', 'wall', 'end'), pick(endPiece, 'top', 'wall', 'end')]);
  add('polished', [pick(cover, 'panel', 'chamfer'), pick(endPiece, 'chamfer')]);
  add('brushedAO', [pick(cover, 'lip', 'inside', 'under'), pick(endPiece, 'lip', 'inside', 'under')]);

  // The block that closes the cover's end under the catch's hinge. It reaches into the end piece, so the seam between
  // the two is a groove with steel at its foot, and its two ears do the same higher up, either side of the catch.
  add('satin', [
    slab(-11.3, -10.15, -1.5, C.notchFloor - 0.05, 17.2, { r: 0.1 }),
    ...[-1, 1].map(s => slab(-11.3, -10.15, 1.3, 2.1, 4.65, { r: 0.05, center: s * 6.275 })),
  ]);

  // --- the side walls: the ends of the blades' hinge pins, and two small holes over the T-fit's track ---
  const S = C.slim, Wd = C.wide;
  const slimHinge = [S.y0, (S.o0 + S.o1) / 2], wideHinge = [Wd.y0, -2.0];
  add('dark', [wallRound(slimHinge[0], slimHinge[1], 0.47, 0.02), wallRound(wideHinge[0], -1.45, 0.43, 0.02), wallRound(3, -0.2, 0.24, 0.02), wallRound(15.2, -0.2, 0.24, 0.02)]);
  add('polished', [wallRound(slimHinge[0], slimHinge[1], 0.37, 0.035), wallRound(wideHinge[0], -1.45, 0.33, 0.035)]);

  // --- the catch: one flat piece, laid on the curve at its middle ---
  const ch = C.catchHalf, n = 14;
  const curve = [];
  for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; curve.push([u * u * ch + 2 * u * t * ch, u * u * C.catchShoulder + 2 * u * t * (C.catchShoulder + 1.75) + t * t * C.catchTip]); }
  const plateOutline = [[-ch, C.catchLip - 0.2], [ch, C.catchLip - 0.2], ...curve, ...curve.slice(0, -1).reverse().map(p => [-p[0], p[1]])];
  // the shield: its top towards the lip, its point towards the hinge and the cover
  const sy = C.catchTip - 0.75 - C.shield / 2;
  const place = (poly) => poly.map(([x, y]) => [-x, sy - y]);
  const line = C.shieldLine, bar = C.shieldBar, barY = C.shield * 0.17;
  const inner = shield(C.shield, 0, 0, 20, line + bar);
  const fields = [
    clip(inner, 0, -1, barY - bar / 2),                                        // the large field below the bar
    clip(clip(inner, 0, 1, -(barY + bar / 2)), 1, 0, -bar / 2),                // the two small fields above it
    clip(clip(inner, 0, 1, -(barY + bar / 2)), -1, 0, -bar / 2),
  ].map(place);
  const body = plate(plateOutline, [place(shield(C.shield, 0, 0, 20))], C.catchUnder, C.catchTop, { bevel: 0.12, sink: C.shieldCut });
  const island = plate(place(shield(C.shield, 0, 0, 20, line)), fields, C.catchTop - C.shieldCut, C.catchTop, { sink: C.shieldCut - 0.02, back: false });
  const catchMode = ['rigid', -12];
  add('satin', [body.face, body.back, island.face], catchMode);
  add('polished', [body.rim, island.rim], catchMode);
  add('brushedAO', [...body.floors, ...island.floors].map(g => shaded(g, 0.3)), catchMode);
  // the lip you lift with a nail: a polished bar across the free end, standing proud of the plate
  add('polished', [across(relieve(roundPoly([[C.catchY0, C.catchUnder - 0.05, 0.2], [C.catchLip, C.catchUnder - 0.05, 0.1], [C.catchLip, C.lipTop, 0.22], [C.catchY0, C.lipTop, 0.4]], 0.2, 6)), 2 * ch, { edge: 0.14, crown: 0.07 })], catchMode);
  // its hinge barrel, in the cover's notch
  add('polished', [hinge(C.catchPivot[0], C.catchPivot[1], C.catchPivot[2], 2 * ch)]);

  // --- under the cover: the T-fit's track and carriage, then the two blades ---
  const T = C.track, Ca = C.carriage;
  add('satin', [slab(T.y0, T.y1, T.o0, T.o1, T.w, { r: 0.15 }), slab(Ca.y0, Ca.y1, Ca.o0, Ca.o1, Ca.w, { r: 0.25, edge: 0.14 })]);
  const flare = (y) => S.half + (S.flare - S.half) * (1 - ramp(y, S.y0 + 0.6, S.y0 + 6.5)) ** 2;
  // its sides flare, so its grain is laid again straight along the clasp
  add('satin', [slab(S.y0, S.y1, S.o0, S.o1, 2 * S.half, { r: 0.2, x0: (y) => -flare(y), x1: (y) => flare(y) }).map(straightGrain)]);
  const oval = arc(0, 0, 1, 0, Math.PI * 2, 40, true).map(([x, y]) => [x * 2.7, -8.4 + y * 2.2]);
  const win = roundPoly([[-2.7, 10.4], [2.7, 10.4], [2.7, 13.8], [-2.7, 13.8]], 0.4, 5);
  const wide = plate(relieve(roundPoly([[-Wd.half, Wd.y0], [Wd.half, Wd.y0], [Wd.half, Wd.y1], [-Wd.half, Wd.y1]], 0.5, 6)), [oval, win], Wd.o0, Wd.o1, { bevel: 0.1, down: true });
  add('satin', [wide.face, wide.back]);
  add('polished', [wide.rim]);
  add('polished', [
    hinge(slimHinge[0], slimHinge[1], 0.5, 2 * S.flare + 0.3),                // the cover to the narrow blade
    hinge(S.y1, (S.o0 + Wd.o1) / 2, 0.66, 2 * Wd.half + 0.3),                 // the fold between the two blades
    hinge(wideHinge[0], wideHinge[1], 0.5, 2 * Wd.half + 0.3),                // the wide blade to the end piece
  ]);

  // --- on the pin line, the +y end: the carriage's three knuckles, and the collar that carries them ---
  const flat = { brushed: [], polished: [] };
  const finger = knuckleProfile(1, 1.58);      // their backs stand a hair off the cover's end face
  for (const i of [0, 2, 4]) {
    const r = rows[i];
    flat[ROW_FINISH[i]].push(across(finger, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: r.outer ? 0.03 : 0.14 }));
  }
  // the collar is the carriage's tongue in the cover's open end: narrower than the channel and lower than its roof
  // (0.89 there), so the slot shows as a shadow round it
  add('satin', [slab(18.9, 19.52, -1.3, 0.68, 15.4, { r: 0.08, edge: 0.06 })], 'flat');
  // --- the -y end: the end piece's two outer blocks and its polished centre, round the other rod ---
  const block = knuckleProfile(-1, 3.95, C.knuckleUp, 1.95);
  for (const i of [0, 4]) { const r = rows[i]; flat.brushed.push(across(block, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: 0.03 })); }
  flat.polished.push(across(knuckleProfile(-1, 1.6), rows[2].x1 - rows[2].x0, { edge: 0.12, crown: 0.14 }));
  flat.polished.push(slab(-19.5, -17.1, -1.4, 1.7, 9.8, { r: 0.3, edge: 0.14, crown: 0.1 }));
  add('satin', [slab(-17.3, -16.6, -1.3, 0.9, 17.2, { r: 0.05, edge: 0.05 })], 'flat');   // ties the blocks to the end piece
  add('brushed', flat.brushed, 'flat');
  add('polished', flat.polished, 'flat');
  // --- the two rods ---
  add('satin', [-1, 1].map(s => new THREE.CylinderGeometry(C.rodR, C.rodR, W + 0.06, 24).rotateZ(Q).translate(0, s * PIN, 0)), 'flat', true);

  // --- place each geometry on the curve, check it in the clasp's own frame, then turn it into the watch's ---
  let oMin = Infinity, oMax = -Infinity, yMax = 0, trespass = 0, tris = 0;
  const keepY = PIN - RHO - BAND.endGap;
  const byFinish = {};
  for (const [finish, geos, mode, rod] of parts) {
    for (const g of geos) {
      const p = g.attributes.position, nn = g.attributes.normal;
      if (mode === 'bow') {
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i), s = slope(y), nx = nn.getX(i), nz = nn.getZ(i), ny = nn.getY(i) - s * nz, l = Math.hypot(nx, ny, nz) || 1;
          p.setZ(i, p.getZ(i) + bend(y));
          nn.setXYZ(i, nx / l, ny / l, nz / l);
        }
      } else if (Array.isArray(mode)) {
        const yc = mode[1];
        g.translate(0, -yc, 0).rotateX(Math.atan(slope(yc))).translate(0, yc, bend(yc));
      }
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
        if (o < oMin) oMin = o;
        if (o > oMax) oMax = o;
        if (Math.abs(y) > yMax) yMax = Math.abs(y);
        // the bracelet's last pieces live in rows 2 and 4 round each rod: nothing of the clasp's but the rods may be there
        if (!rod && Math.abs(y) > keepY && o > -BAND.thicknessDown && o < BAND.thicknessUp) {
          for (const i2 of [1, 3]) if (x > rows[i2].x0 + 0.01 && x < rows[i2].x1 - 0.01) trespass++;
        }
      }
      tris += g.index.count / 3;
      (byFinish[finish] = byFinish[finish] || []).push(g);
    }
  }
  const mats = { brushed: M.brushed, polished: M.polished, brushedAO: M.brushedAO, satin: M.satin, dark: M.dark };
  for (const [finish, geos] of Object.entries(byFinish)) {
    const g = merge(geos).rotateY(Math.PI).translate(0, 0, pin[1]);
    const m = new THREE.Mesh(g, mats[finish]);
    m.name = `clasp, ${finish}`; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  if (report) {
    const depth = oMax - oMin;
    report.clasp = { triangles: tris, depth: +depth.toFixed(2), outside: +oMax.toFixed(2), wristSide: +(-oMin).toFixed(2), coverMeetsLinksAt: +(C.top + bend(C.coverY1)).toFixed(2), catchEnd: '6 o\'clock half' };
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
    if (trespass) warn(`${trespass} points sit where the bracelet's last pieces go`);
    if (yMax > PIN + RHO + 0.01) warn(`it reaches ${yMax.toFixed(2)} along the bracelet, past its knuckles' ends at ${(PIN + RHO).toFixed(2)}`);
    if (depth < 5.3 || depth > 6.5) warn(`it is ${depth.toFixed(2)} deep, outside 5.3 to 6.5`);
    if (-oMin > 3.2) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side`);
    if (tris > 90000) warn(`${tris} triangles, over the budget of 90,000`);
  }
  return { group };
}
