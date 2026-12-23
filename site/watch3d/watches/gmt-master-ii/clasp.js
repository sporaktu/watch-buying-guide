// The Oysterlock folding clasp: ONE rigid body across the seam at the bottom of the bracelet's loop, from one half's
// pin 17 to the other's. It owns both of those rods and the knuckles (rows 1, 3 and 5) that hold them, so the
// bracelet's last pieces (rows 2 and 4) mesh with it.
//
// Layers, from the outside in:
//   the cover         a thick curved plate with a shallow channel underneath, chamfered long edges and side walls
//   the safety catch  a cap folded over the cover's stepped-down end (the y < 0 end), hinged on that end's rod by two
//                     arms, with the coronet in relief and a lip to lift it
//   the blades        two satin blades under the cover, the one nearer the wrist narrower, with hinge barrels at
//                     their ends and the short Easylink link at one end
// No wording anywhere.
//
// Everything is drawn in the clasp's own frame: x across, y along the bracelet as in the watch, and `o` outward from the
// pin line (the outside of the bracelet). Here the outside faces -Z, so each geometry is turned half a turn about Y and
// set down on the pin line at the end: the meshes are in the watch's frame.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, extrude, roundPoly, bevelPlate, insetPoly, gridGeo, merge } from '../../kit/geo.js';
import { BAND, RHO, ROW_FINISH, rowsAt, solveBand } from './band.js';
import { coronetShapes } from './coronet.js';

/** The clasp's own figures, mm. Its length and width are band.js's; the rest are estimates from picture W1. */
export const CLASP = {
  // W1 shows the cover and the catch finished like the bracelet's rows: brushed outer bands and a polished centre band.
  // false gives the plainer reading: a cover brushed right across and a catch polished right across.
  centreBand: true,
  sag: 0.7,            // how far the clasp's curve has fallen away at the pins (it is level; its faces are bowed)
  coverTop: 2.25,      // outer face of the cover above the pin line, at the middle
  coverUnder: 0.6,     // floor of the channel on its wrist side
  lip: -0.8,           // lower edge of the cover's and the catch's side walls: the walls are about 2.9 tall, as in W1
  coverWall: 0.85,
  bulge: 0.22,         // the side walls are bowed out by this much so they do not mirror one patch of the room
  chamfer: 0.42,       // polished chamfer along the long edges
  coverY0: -6.6,       // the cover's full section runs from here...
  coverY1: 14.2,       // ...to here; beyond are its three knuckles
  tongueTop: 1.3,      // the cover's stepped-down end, under the catch
  catchTop: 2.48,      // the catch stands 0.23 proud of the cover
  catchUnder: 1.45,
  catchWall: 1.0,
  catchY0: -12.4,
  catchY1: -6.9,       // 0.3 of air between the catch and the cover's full section
  bandHalf: 4.5,       // half the centre band: the three centre rows
  bandRaise: 0.05,
  bandCrown: 0.26,     // the polished band is bowed across so it does not mirror one patch of the room
  coronet: 4.7,        // height of the emblem on the catch
  relief: 0.36,
  // LOCAL: differs from coronet.js because its prongs are drawn slim (for print on the dial); on W1 the clasp's emblem
  // has stout fingers in high relief, so its outlines are grown by this much here.
  embolden: 0.08,
  tilt: 0.05,          // the emblem leans this much (radians) so its faces do not mirror what the band under it mirrors
  // The cover is hinged to blade A under the catch; A runs to the fold at the far end; B comes back over it and ends
  // in the Easylink link, which reaches the end block at the catch's hinge (where the other half of the bracelet leaves).
  bladeA: { y0: -10.6, y1: 12.3, o0: -0.35, o1: 0.2, w: 9 },
  bladeB: { y0: -4.6, y1: 12.3, o0: -1.2, o1: -0.65, w: 7 },
  easylink: { y0: -9.8, y1: -4.6, o0: -1.22, o1: -0.72, w: 5.6 },
  knuckleUp: 1.5,      // top of a knuckle above the pin line (a link's is BAND.thicknessUp)
  wristMax: 1.95,      // the folded blades may reach this far below the pin line (a link's wrist side is at 1.0)
  rodR: 0.4,
};

const C = CLASP;
const PIN = BAND.head;                       // |y| of the two rods
const bend = (y) => -C.sag * (y / PIN) ** 2;
const slope = (y) => -2 * C.sag * y / (PIN * PIN);
const Q = Math.PI / 2;

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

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
const bowed = (poly) => poly.map(([y, o]) => [y, o + bend(y)]);

/** A profile [y, o] pushed across a width: the three geometries of kit extrude, as a list. */
function across(profile, width, { center = 0, edge = 0.1, crown = 0, nx = 1 } = {}) {
  const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : nx, center });
  return [e.skin, e.capA, e.capB];
}

/** A plate from y0 to y1 and o0 to o1, following the clasp's curve. */
function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0 } = {}) {
  const prof = bowed(relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4)));
  return across(prof, width, { center, edge, crown });
}

/** A barrel across the clasp at (y, o) on the curve. */
function barrel(y, o, r, length) {
  return new THREE.CylinderGeometry(r, r, length, 28).rotateZ(Q).translate(0, y, o + bend(y));
}

/** A hinge: a barrel in three knuckles with a hair of air between them, the middle one a little slimmer. */
function hinge(y, o, r, length) {
  const side = length * 0.3 - 0.04, mid = length * 0.4 - 0.04;
  return [
    barrel(y, o, r, side).translate(-(length - side) / 2, 0, 0),
    barrel(y, o, r * 0.93, mid),
    barrel(y, o, r, side).translate((length - side) / 2, 0, 0),
  ];
}

/**
 * Side profile of a knuckle: it wraps the rod at (s * PIN, 0) with a half-round of radius RHO on the wrist side and a
 * rounded shoulder on the outside, as a link does, and runs `back` towards the middle of the clasp. s is -1 or 1.
 */
function knuckleProfile(s, back, tail = null) {
  const up = C.knuckleUp, corner = 1.0;
  const pts = [
    ...(tail || [[-back, -RHO, 0.3]]),
    ...arc(0, 0, RHO, -Q, 0, 9).map(p => [p[0], p[1], 0]),
    ...arc(RHO - corner, up - corner, corner, 0, Q, 7).map(p => [p[0], p[1], 0]),
    [-back, up, 0.12],
  ];
  return relieve(roundPoly(pts, 0, 5)).map(([y, o]) => [s * (PIN + y), o]);
}

/**
 * Cross-section of the cover or the catch in (x, o), as strips listed clockwise (left wall up, face left to right,
 * right wall down, then the inside), each point [x, o, ix, io] with the direction it is drawn in at a rounded end.
 */
function capSection({ top, under, wall, banded }) {
  const hw = BAND.widthClasp / 2, lip = C.lip, ch = C.chamfer, bulge = C.bulge, bh = C.bandHalf, bev = 0.07;
  const left = [];
  const w = [];
  // the wall is nearly flat in the middle and rolls in towards the lip and the chamfer, so it bands the light
  for (let k = 0; k <= 16; k++) { const s = k / 16, u = 2 * s - 1; w.push([-hw + bulge * (0.45 * u ** 2 + 0.55 * u ** 6), lip + (top - ch - lip) * s, 1, k === 16 ? -0.41 : 0]); }
  left.push({ name: 'wall', pts: w });
  const x1 = -hw + bulge + ch;
  left.push({ name: 'chamfer', pts: [[-hw + bulge, top - ch, 1, -0.41], [x1, top, 0.41, -1]] });
  let centre;
  if (banded) {
    left.push({ name: 'band', pts: [[x1, top, 0.41, -1], [x1 + 0.1, top, 0, -1], [-bh - 0.1, top, 0, -1], [-bh, top, 0, -1]] });
    left.push({ name: 'bevel', pts: [[-bh, top, 0, -1], [-bh + bev, top + C.bandRaise, 0, -1]] });
    const half = bh - bev, pts = [];
    for (let k = 0; k <= 16; k++) { const x = -half + 2 * half * k / 16; pts.push([x, top + C.bandRaise + C.bandCrown * (1 - (x / half) ** 2), 0, -1]); }
    centre = { name: 'centre', pts };
  } else {
    const pts = [];
    for (let k = 0; k <= 12; k++) { const x = x1 - 2 * x1 * k / 12; pts.push([x, top + 0.05 * (1 - (x / x1) ** 2), k === 0 ? 0.41 : k === 12 ? -0.41 : 0, -1]); }
    centre = { name: 'face', pts };
  }
  const mirror = (s) => ({ name: s.name, pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse() });
  const xi = hw - wall, xo = hw - bulge;
  return [
    ...left, centre, ...left.map(mirror).reverse(),
    // the channel on the wrist side is shaded towards its floor, which sits in the blades' shadow
    { name: 'lip', shade: [1, 1], pts: [[xo, lip, -1, 0], [xi, lip, 0, 0]] },
    { name: 'inside', shade: [1, 0.8, 0.5], pts: [[xi, lip, 0, 0], [xi, lip + 0.3, 0, 0], [xi, under, 0, 0]] },
    { name: 'under', shade: [0.5, 0.45, 0.45, 0.5], pts: [[xi, under, 0, 0], [xi - 0.1, under, 0, 0], [-xi + 0.1, under, 0, 0], [-xi, under, 0, 0]] },
    { name: 'inside', shade: [0.5, 0.8, 1], pts: [[-xi, under, 0, 0], [-xi, lip + 0.3, 0, 0], [-xi, lip, 0, 0]] },
    { name: 'lip', shade: [1, 1], pts: [[-xi, lip, 0, 0], [-xo, lip, 1, 0]] },
  ];
}

/**
 * Sweep a cross-section along y from y0 to y1 on the clasp's curve, with the outer edges of both ends rounded over by
 * `round`. Returns { name: [geometry, ...] } with the two flat end faces under 'end'. Brushed strips get U along y.
 */
function sweep(strips, y0, y1, round = 0.22) {
  const K = 4, st = [];
  for (let k = 0; k <= K; k++) { const a = Q * k / K; st.push([y0 + round * (1 - Math.cos(a)), round * (1 - Math.sin(a))]); }
  const inner = Math.max(2, Math.ceil((y1 - y0 - 2 * round) / 1.1));
  for (let k = 1; k < inner; k++) st.push([y0 + round + (y1 - y0 - 2 * round) * k / inner, 0]);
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
      o[0] = p[0] + p[2] * d; o[1] = y; o[2] = p[1] + p[3] * d + bend(y);
    };
    const uv = (i, j, o) => { o[0] = st[j][0] / BRUSH_TILE; o[1] = len[i] / BRUSH_TILE; };
    const color = s.shade ? (i, j, o) => { o[0] = o[1] = o[2] = s.shade[i]; } : null;
    put(s.name, gridGeo(n, st.length, pos, uv, { color }));
  }
  // the two end faces: the section as it stands at the last station, triangulated
  const ring = [];
  for (const s of strips) for (const p of s.pts) {
    const q = [p[0] + p[2] * round, p[1] + p[3] * round];
    const last = ring[ring.length - 1];
    if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) ring.push(q);
  }
  if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring.pop();
  const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (const [y, plusY] of [[y0, false], [y1, true]]) {
    const P = new Float32Array(ring.length * 3), N = new Float32Array(ring.length * 3), U = new Float32Array(ring.length * 2);
    ring.forEach((p, i) => {
      P[i * 3] = p[0]; P[i * 3 + 1] = y; P[i * 3 + 2] = p[1] + bend(y);
      N[i * 3 + 1] = plusY ? 1 : -1;
      U[i * 2] = p[0] / BRUSH_TILE; U[i * 2 + 1] = p[1] / BRUSH_TILE;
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

/** The coronet in relief, lying on the catch with its band towards the cover: flat-shaded facets. */
function coronet(yc, base) {
  const geos = coronetOutlines().map((poly, i) => {
    const ball = i < 10 && i % 2 === 1, band = i === 10, jewel = i === 11;
    const z1 = C.relief + (ball ? 0.06 : band ? -0.03 : jewel ? -0.07 : 0);
    return bevelPlate(poly, -0.26, z1, ball ? 0.15 : band ? 0.1 : jewel ? 0.07 : 0.07, { drop: ball ? 0.17 : band ? 0.14 : jewel ? 0.08 : 0.15 });
  });
  return merge(geos).rotateX(Math.atan(slope(yc)) + C.tilt).translate(0, yc, base + bend(yc));
}
/** The emblem's outlines turned half a turn: prongs towards -y, band towards the cover. */
function coronetOutlines() {
  return coronetShapes(C.coronet, 0, 0, 16).map((poly, i) => insetPoly(poly.map(([x, y]) => [-x, -y]), i === 10 ? -0.05 : i === 11 ? -0.03 : -C.embolden));
}

/** G: the metal of the centre band, the end pieces between its rows and the coronet. */
export function buildClasp({ M, G = M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const pin = L.pins[BAND.segments];           // [16, -38.254]: the other half's is at y = -16
  const rows = rowsAt(BAND.widthClasp);
  const W = BAND.widthClasp;
  const parts = [];                            // [name, material, geometries, rod?]
  const add = (name, mat, geos, rod = false) => parts.push([name, mat, geos.flat(), rod]);

  // --- the cover ---
  const cover = sweep(capSection({ top: C.coverTop, under: C.coverUnder, wall: C.coverWall, banded: C.centreBand }), C.coverY0, C.coverY1);
  const catchCap = sweep(capSection({ top: C.catchTop, under: C.catchUnder, wall: C.catchWall, banded: C.centreBand }), C.catchY0, C.catchY1);
  const pick = (s, ...names) => names.flatMap(n => s[n] || []);
  if (C.centreBand && G !== M) {
    add('clasp cover, brushed bands', M.brushed, [pick(cover, 'band'), pick(catchCap, 'band')]);
    add('clasp cover, polished band', G.lit || G.polished, [pick(cover, 'centre', 'bevel'), pick(catchCap, 'centre', 'bevel')]);
    add('clasp cover, polished edges', M.polished, [pick(cover, 'chamfer', 'wall', 'end'), pick(catchCap, 'chamfer', 'wall', 'end')]);
  } else if (C.centreBand) {
    add('clasp cover, brushed bands', M.brushed, [pick(cover, 'band'), pick(catchCap, 'band')]);
    add('clasp cover, polished band and edges', M.lit || M.polished, [pick(cover, 'centre', 'bevel', 'chamfer', 'wall', 'end'), pick(catchCap, 'centre', 'bevel', 'chamfer', 'wall', 'end')]);
  } else {
    add('clasp cover face', M.brushed, [pick(cover, 'face')]);
    add('clasp cover edges and catch', M.polished, [pick(cover, 'chamfer', 'wall', 'end'), pick(catchCap, 'face', 'chamfer', 'wall', 'end')]);
  }
  add('clasp cover, inside', M.brushedAO, [pick(cover, 'lip', 'inside', 'under'), pick(catchCap, 'lip', 'inside', 'under')]);

  // The cover's stepped-down end under the catch, and the neck that ties it to the end block at the catch's hinge.
  add('clasp tongue', M.satin, [
    slab(-11.85, C.coverY0 + 0.4, 0.45, C.tongueTop, W - 2 * C.catchWall - 0.6),
    slab(-13.0, -11.6, 0.3, C.tongueTop - 0.02, 8.8),
  ]);

  // --- the +y end: three knuckles on the cover's end, in rows 1, 3 and 5 ---
  const brushed = [], polished = [];
  const finger = knuckleProfile(1, PIN - C.coverY1 + 0.7);
  for (const i of [0, 2, 4]) {
    const r = rows[i];
    (ROW_FINISH[i] === 'brushed' ? brushed : polished).push(across(finger, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: r.outer ? 0.03 : 0.16 }));
  }

  // --- the -y end: the catch's two arms wrap the rod in rows 1 and 5; the end block holds it in row 3 ---
  const arm = knuckleProfile(-1, 3.9, [[-3.9, C.lip, 0.1], [-2.7, C.lip, 0.4], [-1.7, -RHO, 0.5]]);
  for (const i of [0, 4]) {
    const r = rows[i];
    brushed.push(across(arm, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: 0.03 }));   // brushed, as the outer rows are
  }
  polished.push(across(knuckleProfile(-1, 1.9), rows[2].x1 - rows[2].x0, { edge: 0.12, crown: 0.16 }));
  // the end block between the arms: with the bracelet's last pieces it reads as one polished centre piece
  polished.push(slab(-14.4, -12.52, -1.25, C.knuckleUp, rows[3].x1 - rows[1].x0, { r: 0.3, edge: 0.14, crown: 0.1 }));
  // the lip that lifts the catch, over the gap and the cover's end
  const crownTop = C.catchTop + C.bandRaise + (C.centreBand ? C.bandCrown : 0.05);
  const bandBox = coronetOutlines()[10].reduce((b, [x, y]) => [Math.min(b[0], x), Math.max(b[1], x), Math.max(b[2], y)], [9, -9, -9]);
  const emblemY = C.catchY1 - 0.15 - bandBox[2];          // the emblem's band ends just short of the catch's edge
  // its underside clears the highest point of the cover's face, so there is air under it where it overhangs
  const coverCrown = C.coverTop + (C.centreBand ? C.bandRaise + C.bandCrown : 0.05);
  polished.push(slab(C.catchY1 - 0.6, C.catchY1 + 0.6, coverCrown + 0.06, crownTop + 0.1, bandBox[1] - bandBox[0] + 0.5, { r: 0.08, edge: 0.08 }));
  add('clasp knuckles and catch arms, brushed', M.brushed, brushed);
  add('clasp knuckles, end block and lip, polished', G.lit || G.polished, polished);
  add('clasp coronet', G.lit || G.polished, [coronet(emblemY, crownTop)]);

  // --- the wrist side: two blades, their hinges and the Easylink link ---
  const A = C.bladeA, Bl = C.bladeB, E = C.easylink;
  add('clasp blade, inner', M.satin, [slab(A.y0, A.y1, A.o0, A.o1, A.w, { r: 0.2 })]);
  add('clasp blade, outer', M.brushed, [slab(Bl.y0, Bl.y1, Bl.o0, Bl.o1, Bl.w, { r: 0.2, crown: 0.04 })]);
  add('clasp easylink', M.polished, [
    slab(E.y0, E.y1, E.o0, E.o1, E.w, { r: 0.2, edge: 0.14, crown: 0.14 }),
    slab(-12.9, E.y0, E.o0 + 0.1, E.o1, 4.2, { r: 0.18, crown: 0.06 }),            // its tail, into the end block
  ]);
  const midA = (A.o0 + A.o1) / 2, midB = (Bl.o0 + Bl.o1) / 2;
  add('clasp hinges', M.polished, [
    hinge(A.y0, midA + 0.05, 0.6, A.w + 0.3),                // the cover (its tongue) to blade A
    hinge(A.y1, (midA + midB) / 2, 0.72, A.w + 0.3),         // the fold between the two blades
    hinge(Bl.y0, midB, 0.56, Bl.w + 0.24),                   // blade B to the Easylink link
    hinge(E.y0, midB - 0.02, 0.56, E.w + 0.24),              // the Easylink link to its tail
  ]);

  // --- the catch's pivot is a screw (W1 shows its slotted head): the head on the 9 o'clock side, a plain end on the other ---
  const headR = 0.66, slot = 0.085, a0 = Math.asin(slot / headR);
  const half = arc(0, 0, headR, a0, Math.PI - a0, 12);
  const head = merge([
    bevelPlate(half, 0, 0.13, 0.05),
    bevelPlate(half.map(([x, y]) => [-x, -y]), 0, 0.13, 0.05),
    bevelPlate(arc(0, 0, headR - 0.02, 0, Math.PI * 2, 24, true), -0.1, 0.05, 0),          // the floor of the slot
  ]).rotateZ(0.5).rotateY(Q).translate(W / 2 - 0.05, -PIN, 0);
  add('clasp catch screw', M.polished, [head]);

  // --- the two rods ---
  add('clasp rods', M.satin, [-1, 1].map(s => new THREE.CylinderGeometry(C.rodR, C.rodR, W + 0.06, 20).rotateZ(Q).translate(0, s * PIN, 0)), true);

  // --- checks, in the clasp's own frame, then into the watch's ---
  let tris = 0, oMin = Infinity, oMax = -Infinity, trespass = 0;
  const keepY = PIN - RHO - BAND.endGap;
  for (const [name, mat, geos, rod] of parts) {
    const g = merge(geos);
    const p = g.attributes.position;
    tris += (g.index ? g.index.count : p.count) / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
      if (o < oMin) oMin = o;
      if (o > oMax) oMax = o;
      // the bracelet's last pieces live in rows 2 and 4 round each rod: nothing of the clasp's but the rods may be there
      if (!rod && Math.abs(y) > keepY && o > -BAND.thicknessDown && o < BAND.thicknessUp) {
        for (const i2 of [1, 3]) if (x > rows[i2].x0 + 0.01 && x < rows[i2].x1 - 0.01) trespass++;
      }
    }
    g.rotateY(Math.PI).translate(0, 0, pin[1]);
    group.add(mesh(g, mat, name));
  }
  if (report) {
    report.clasp = { triangles: tris, depth: +(oMax - oMin).toFixed(2), outside: +oMax.toFixed(2), wristSide: +(-oMin).toFixed(2) };
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
    if (trespass) warn(`${trespass} points sit where the bracelet's last pieces go`);
    if (oMax - oMin > 5) warn(`it is ${(oMax - oMin).toFixed(2)} deep, more than 5`);
    if (-oMin > C.wristMax) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side`);
  }
  return { group };
}
