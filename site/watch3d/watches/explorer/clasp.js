// The folding Oysterlock clasp with its Easylink link: ONE rigid body across the seam at the bottom of the loop, from
// the 6 o'clock half's last screw (y = -BAND.head) to the 12 o'clock half's (y = +BAND.head). It owns both screws and
// the knuckles in the two OUTER rows that hold them; the last link's centre bar arrives between those knuckles
// (band.js). Nothing here moves: the clasp is drawn closed, as worn.
//
// Which end the safety catch is on: the 6 o'clock end (y < 0). Two photographs agree. In the one with the inch rule the
// bracelet is laid out straight from the lugs beside the dial's 12 triangle, and going along it from the head the order
// is five links, the cover's hinge end, the cover, then the coronet and the catch, then the 6 o'clock half. In the
// photograph of the back the crown (3 o'clock) is at the top, which puts 12 o'clock on the right, and the catch is on
// the left.
//
// Layers, from the outside in:
//   the cover         a channel 16.2 wide, wider than the links: a brushed face with a raised centre band, polished
//                     chamfers and tall polished walls; a thumb scoop is cut in the band's end under the coronet
//   the safety catch  a cap of the same section folded over the cover's stepped-down end, with the coronet plate in its
//                     middle and two thin rails that run on to the screw it turns on; the coronet's base overhangs the
//                     cover's end as the lip that lifts it
//   the knuckles      in the outer rows at each end. At the catch end they belong to the cover and sit in the corner
//                     between the catch's rails and the link's centre bar; at the other end they are the Easylink link
//   the blades        ESTIMATE, no photograph of the inside was found. Drawn after how a Rolex folding clasp works: the
//                     cover is hinged at the 12 o'clock end to a middle blade, which folds at the catch end onto an
//                     inner blade, which ends at the 12 o'clock end in the Easylink link. Left plain: no wording.
//
// Everything is drawn in the clasp's own frame: x across, y along the bracelet as in the watch, and `o` outward from the
// pin line (the outside of the bracelet). The outside faces -Z, so each geometry is turned half a turn about Y and set
// down on the pin line at the end. That turn also flips x: the clasp's +x is the watch's 9 o'clock side.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, extrude, roundPoly, bevelPlate, insetPoly, gridGeo } from '../../kit/geo.js';
import { BAND, rowsAt, barsOf, solveBand } from './band.js';
import { coronetShapes } from './coronet.js';

/** The clasp's own figures, mm. Its length pin to pin and the rows are band.js's. */
export const CLASP = {
  width: 16.2,         // across the cover: stated, "a little over 16 mm"
  coverY0: -9.8,       // the cover runs from here (the catch end)...
  coverY1: 15.1,       // ...to here: 24.9 long, measured against the rule. It stops short of the centre bar's tip
  catchY0: -20.4,      // the far end of the catch's rails, level with the knuckles' noses
  catchSplit: -15.0,   // towards the cover from here the catch is a full cap; beyond, only its two rails
  catchY1: -10.05,     // 0.25 of air between the catch and the cover. The catch comes to 10.35 long (measured: about 10.6)
  // Heights outward from the pin line. ESTIMATES: the photographs show the walls tall, and the clasp may only go 0.5
  // deeper into the wrist side than a link does, so the height is taken outward.
  face: 2.0,           // the cover's and the catch's brushed side strips (a link's top is BAND.thicknessUp, 1.6)
  band: 2.3,           // the raised centre band and the coronet plate: 0.3 proud of the strips
  bandHalf: 3.85,      // half the band: the centre row's width, 7.7, as measured on the photograph on the wrist
  coverUnder: 1.2,     // floor of the cover's channel
  catchUnder: 1.55,
  lip: -0.8,           // lower edge of the walls: 2.8 tall, so the inner blade and the fold's hinge show under them
  wall: 0.75,          // wall thickness: the walls stand outside the links' flanks
  bulge: 0.15,         // the walls are bowed out by this much so they do not mirror one patch of the room
  chamfer: 0.3,        // the polished chamfer along the long edges
  bow: 0.3,            // the cover is very slightly arched along its length; zero from bowSpan outwards
  bowSpan: 15.2,
  scoopHalf: 2.15,     // the thumb scoop in the band's end: 4.3 wide and 1.5 deep, from the photograph on the wrist
  scoopDepth: 1.5,
  coronet: 4.4,        // size of the emblem on the catch: about 4.5 across its balls on the photograph
  coronetY: -11.6,     // its centre: its base overhangs the cover's end by about 0.5
  relief: 0.36,
  // LOCAL: differs from coronet.js because its prongs are drawn slim (for print on the dial); the clasp's emblem has
  // stout fingers in high relief, so its outlines are grown by this much here.
  embolden: 0.15,
  // Knuckles (outer rows). ESTIMATES.
  padTopCatch: 2.15,   // at the catch end they stand a little proud of the catch's strips, as photographed
  padTopHinge: BAND.thicknessUp, // at the hinge end they are link-shaped and lower than the cover
  padUnder: -1.72,     // just below a link's inside face, so they bite into the plates that tie them together
  padClear: 0.3,       // air between a knuckle's nose and the end of the last link's outer bar
  pinR: 0.45,
  // The wrist side. ALL ESTIMATES.
  tongue: [0.7, 1.45],            // the cover's stepped-down end under the catch
  blade1: { y0: -12.6, y1: 13.2, o0: -0.75, o1: -0.05, w: 9.0 },   // middle blade
  blade2: { y0: -12.6, y1: 13.0, o0: -2.0, o1: -1.3, w: 11.0 },    // inner blade, against the wrist
  plate: [-2.05, -1.68],          // the thin plates under the centre bars' tips: the Easylink link and the end bridge
  plateEnd: 17.0,                 // |y| where those plates stop, short of the centre bar where it dips at the screw
  maxWrist: BAND.thicknessDown + 0.5,
};

const C = CLASP;
const PIN = BAND.head;                       // |y| of the two screws
const HW = C.width / 2;
const XI = HW - C.wall;                      // inside of the walls
const Q = Math.PI / 2;

/** The cover's arch: how far a point at y is lifted outward. Smooth, and zero from bowSpan to the ends. */
const bow = (y) => { const u = y / C.bowSpan; return Math.abs(u) >= 1 ? 0 : C.bow * (1 - u * u) ** 2; };
const bowSlope = (y) => { const u = y / C.bowSpan; return Math.abs(u) >= 1 ? 0 : -4 * C.bow * u * (1 - u * u) / C.bowSpan; };

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** Join geometries of mixed kinds: all are unindexed and keep position, normal and uv (and colour when asked). */
function join(geos, withColor = false) {
  const list = geos.flat(Infinity).map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(withColor && k === 'color')) g.deleteAttribute(k);
    if (withColor && !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    return g;
  });
  return list.length === 1 ? list[0] : mergeGeometries(list, false);
}

/** Lift a finished geometry onto the cover's arch, and lean its normals to match so the arch shows in reflections. */
function arch(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = bowSlope(y);
    p.setZ(i, p.getZ(i) + bow(y));
    if (k !== 0) {
      const nx = n.getX(i), ny = n.getY(i) - k * n.getZ(i), nz = n.getZ(i), l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  return g;
}

/** Add points just inside the ends of long straight runs, and along them, so flat faces shade flat. */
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

/** A side profile [y, o] pushed across a width: { skin, flanks }. The skin's grain runs along the profile. */
function across(profile, width, { center = 0, edge = 0.1, crown = 0 } = {}) {
  const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : 1, center });
  return { skin: e.skin, flanks: [e.capA, e.capB] };
}

/** A plate from y0 to y1 and o0 to o1, all one finish. */
function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0 } = {}) {
  const a = across(relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4)), width, { center, edge, crown });
  return [a.skin, ...a.flanks];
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

/** The outer wall of the cover or catch, bottom to top, and its chamfer: strips of [x, o, ix, io] on the left side. */
function wallStrips(top) {
  const w = [];
  // the wall is nearly flat in the middle and rolls in towards the lip and the chamfer, so it bands the light
  for (let k = 0; k <= 16; k++) {
    const s = k / 16, u = 2 * s - 1;
    w.push([-HW + C.bulge * (0.45 * u ** 2 + 0.55 * u ** 6), C.lip + (top - C.chamfer - C.lip) * s, 1, k === 16 ? -0.41 : 0]);
  }
  const x1 = -HW + C.bulge + C.chamfer;
  return { x1, strips: [{ name: 'wall', pts: w }, { name: 'chamfer', pts: [[-HW + C.bulge, top - C.chamfer, 1, -0.41], [x1, top, 0.41, -1]] }] };
}
const mirror = (s) => ({ name: s.name, shade: s.shade && [...s.shade].reverse(), pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse() });

/**
 * Cross-section of the cover or the catch's cap in (x, o): a channel, open to the wrist. Strips are listed clockwise
 * (left wall up, face left to right, right wall down, then the inside), each point [x, o, ix, io] with the direction it
 * is drawn in at a rounded end.
 */
function capSection(top, under) {
  const { x1, strips: left } = wallStrips(top);
  const face = [];
  for (let k = 0; k <= 14; k++) { const x = x1 - 2 * x1 * k / 14; face.push([x, top + 0.03 * (1 - (x / x1) ** 2), k === 0 ? 0.41 : k === 14 ? -0.41 : 0, -1]); }
  const xo = HW - C.bulge, lip = C.lip;
  return [
    ...left, { name: 'face', pts: face }, ...left.map(mirror).reverse(),
    // the channel is shaded towards its floor, which sits in the blades' shadow
    { name: 'lip', shade: [1, 1], pts: [[xo, lip, -1, 0], [XI, lip, 0, 0]] },
    { name: 'inside', shade: [1, 0.8, 0.5], pts: [[XI, lip, 0, 0], [XI, lip + 0.3, 0, 0], [XI, under, 0, 0]] },
    { name: 'under', shade: [0.5, 0.45, 0.45, 0.5], pts: [[XI, under, 0, 0], [XI - 0.1, under, 0, 0], [-XI + 0.1, under, 0, 0], [-XI, under, 0, 0]] },
    { name: 'inside', shade: [0.5, 0.8, 1], pts: [[-XI, under, 0, 0], [-XI, lip + 0.3, 0, 0], [-XI, lip, 0, 0]] },
    { name: 'lip', shade: [1, 1], pts: [[-XI, lip, 0, 0], [-xo, lip, 1, 0]] },
  ];
}

/** Cross-section of one of the catch's rails: the cap's wall and chamfer with nothing between. side is -1 or 1. */
function railSection(top, side) {
  const { x1, strips: left } = wallStrips(top);
  const all = [
    ...left,
    { name: 'face', pts: [[x1, top, 0.41, -1], [-XI, top, 0, -1]] },
    { name: 'inside', shade: [1, 1, 0.8, 0.7], pts: [[-XI, top, 0, -1], [-XI, top - 0.1, 0, 0], [-XI, C.lip + 0.1, 0, 0], [-XI, C.lip, 0, 0]] },
    { name: 'lip', shade: [1, 1], pts: [[-XI, C.lip, 0, 0], [-HW + C.bulge, C.lip, 1, 0]] },
  ];
  return side < 0 ? all : all.map(mirror).reverse();
}

/**
 * Sweep a cross-section along y from y0 to y1, with the outer edges of the ends rounded over by r0 and r1 (0 leaves an
 * end square, to butt on the next piece). Returns { name: [geometry, ...] } with the two flat end faces under 'end'.
 * Brushed strips get U along y, so the grain runs along the bracelet.
 */
function sweep(strips, y0, y1, r0 = 0.2, r1 = r0) {
  const K = 4, st = [];
  if (r0 > 0) for (let k = 0; k <= K; k++) { const a = Q * k / K; st.push([y0 + r0 * (1 - Math.cos(a)), r0 * (1 - Math.sin(a))]); }
  else st.push([y0, 0]);
  const span = y1 - y0 - r0 - r1, inner = Math.max(2, Math.ceil(span / 1.1));
  for (let k = 1; k < inner; k++) st.push([y0 + r0 + span * k / inner, 0]);
  if (r1 > 0) for (let k = K; k >= 0; k--) { const a = Q * k / K; st.push([y1 - r1 * (1 - Math.cos(a)), r1 * (1 - Math.sin(a))]); }
  else st.push([y1, 0]);
  const out = {};
  const put = (name, g) => { (out[name] = out[name] || []).push(g); };
  let run = 0;
  for (const s of strips) {
    const n = s.pts.length, len = [run];
    for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]));
    run = len[n - 1];
    const pos = (i, j, o) => { const p = s.pts[i], [y, d] = st[j]; o[0] = p[0] + p[2] * d; o[1] = y; o[2] = p[1] + p[3] * d; };
    const uv = (i, j, o) => { o[0] = st[j][0] / BRUSH_TILE; o[1] = len[i] / BRUSH_TILE; };
    const color = s.shade ? (i, j, o) => { o[0] = o[1] = o[2] = s.shade[i]; } : null;
    put(s.name, gridGeo(n, st.length, pos, uv, { color }));
  }
  // the two end faces: the section as it stands at the last station, triangulated
  for (const [y, r, plusY] of [[y0, r0, false], [y1, r1, true]]) {
    const ring = [];
    for (const s of strips) for (const p of s.pts) {
      const q = [p[0] + p[2] * r, p[1] + p[3] * r];
      const last = ring[ring.length - 1];
      if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 1e-6) ring.push(q);
    }
    if (Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 1e-6) ring.pop();
    const faces = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), []);
    const P = new Float32Array(ring.length * 3), N = new Float32Array(ring.length * 3), U = new Float32Array(ring.length * 2);
    ring.forEach((p, i) => {
      P[i * 3] = p[0]; P[i * 3 + 1] = y; P[i * 3 + 2] = p[1];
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

/** Points along the straight runs of an outline in (x, y), so a plate cut from it can follow the cover's arch. */
function densify(poly, step = 1.2) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a);
    const n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let j = 1; j <= n; j++) { const f = j / (n + 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  }
  return out;
}

/** A raised brushed plate cut from an outline in (x, y): kit bevelPlate, with its UVs turned so the grain runs along y. */
function brushedPlate(outline, o0, o1, bevel) {
  const g = bevelPlate(densify(outline), o0, o1, bevel);
  const p = g.attributes.position, uv = g.attributes.uv;
  const n = g.attributes.normal;
  // the faces that look along the bracelet (the plate's ends) take their grain across, or it would be sampled at one point
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);
    else uv.setXY(i, p.getY(i) / BRUSH_TILE, p.getX(i) / BRUSH_TILE);
  }
  return g;
}

/** A screw's end, facing +z at the origin: a slotted head, or the plain polished end of its shank. Sized as the links' screws are (bracelet.js: 1.9 and 1.56 across) times k. */
function screwEnd(slotted, k = 1) {
  if (!slotted) return bevelPlate(arc(0, 0, 0.78 * k, 0, Math.PI * 2, 32, true), -0.1, 0.04, 0.05);
  const headR = 0.95 * k, slot = 0.13 * k, a0 = Math.asin(slot / headR);
  const half = arc(0, 0, headR, a0, Math.PI - a0, 14);
  return join([
    bevelPlate(half, -0.1, 0.05, 0.05),
    bevelPlate(half.map(([x, y]) => [-x, -y]), -0.1, 0.05, 0.05),
    bevelPlate(arc(0, 0, headR - 0.02, 0, Math.PI * 2, 28, true), -0.2, -0.06, 0),          // the floor of the slot
  ]).rotateZ(0.5);
}

/** The emblem's outlines turned half a turn (prongs towards the 6 o'clock link, base towards the cover) and grown. */
function coronetOutlines() {
  return coronetShapes(C.coronet, 0, 0, 16).map((poly, i) => insetPoly(poly.map(([x, y]) => [-x, -y]), i === 10 ? -0.12 : i === 11 ? -0.03 : -C.embolden));
}

/** The coronet in relief on the catch, in polished facets, its five balls as domes. `base` is the plate it stands on. */
function coronet(base) {
  const geos = [];
  coronetOutlines().forEach((poly, i) => {
    const ball = i < 10 && i % 2 === 1, band = i === 10, jewel = i === 11;
    if (ball) {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      const r = Math.hypot(poly[0][0] - cx, poly[0][1] - cy);
      geos.push(new THREE.SphereGeometry(r, 20, 12).rotateX(Q).scale(1, 1, 0.9).translate(cx, cy, C.relief - r * 0.45));
    } else {
      geos.push(bevelPlate(poly, -0.2, band ? C.relief - 0.03 : jewel ? C.relief + 0.05 : C.relief, band ? 0.12 : jewel ? 0.07 : 0.1, { drop: band ? 0.14 : jewel ? 0.07 : 0.14 }));
    }
  });
  // a slight lean, so its faces do not mirror what the plate under it mirrors
  return join(geos).rotateX(0.04).translate(0, C.coronetY, base);
}

export function buildClasp({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const N = BAND.segments;
  const pin = L.pins[N];                       // [18, -40.99]: the other half's is at y = -18
  const rows = rowsAt(BAND.widthClasp);
  const outerRows = rows.filter(r => r.outer);
  const parts = [];                            // [name, material, geometries, exempt from the trespass check]
  const add = (name, mat, geos, exempt = false) => parts.push([name, mat, geos, exempt]);

  // --- how the last link arrives. It is not level: it comes down from the wrist side and its centre bar runs a quarter
  // link past the screw, towards the seam and OUTWARD. In (u, o), u being the distance beyond the screw away from the
  // seam: `along` points along the link towards the seam, `normal` across it towards the outside.
  const h = L.heading[N - 1];                  // this half's last link, in the watch's (y, z)
  const along = [Math.cos(h), -Math.sin(h)], normal = [-Math.sin(h), -Math.cos(h)];
  const bars = barsOf(N - 1), s0 = N * BAND.pitch;
  const centreBar = [bars.centre[0] - s0, bars.centre[1] - s0];   // along the link from the screw: [-7.65, 2.55]
  const outerBar = [bars.outer[0] - s0, bars.outer[1] - s0];      // [-12.75, -2.55]
  // the nose of a knuckle is cut parallel to the end of that link's outer bars, padClear short of it
  const noseA = outerBar[1] + C.padClear;
  const noseU = (o) => { const b = (o - noseA * along[1]) / normal[1]; return noseA * along[0] + b * normal[0]; };
  const kneeO = noseA * along[1] + BAND.thicknessUp * normal[1];   // above here the outer bar is no longer in the way

  /** Side profile of a knuckle at the end `sg` (-1 or 1): from uIn (towards the cover) out round the screw to its nose. */
  const padProfile = (sg, top, uIn, rIn) => {
    const bot = C.padUnder;
    const pts = [[uIn, bot, 0.4], [noseU(bot), bot, 0.45], [noseU(kneeO), kneeO, 0.6], [noseU(kneeO) - 0.25, top, Math.min(0.9, (top - kneeO) * 0.6)], [uIn, top, rIn]];
    return relieve(roundPoly(pts, 0, 6)).map(([u, o]) => [sg * (PIN + u), o]);
  };

  // --- the cover ---
  const cover = sweep(capSection(C.face, C.coverUnder), C.coverY0, C.coverY1);
  // --- the catch: a cap next to the cover, and two rails on to the screw ---
  const cap = sweep(capSection(C.face, C.catchUnder), C.catchSplit, C.catchY1, 0, 0.2);
  const rails = [-1, 1].map(side => sweep(railSection(C.face, side), C.catchY0, C.catchSplit, 0.2, 0));
  const shells = [cover, cap, ...rails];
  const pick = (...names) => shells.flatMap(s => names.flatMap(n => s[n] || []));

  // the raised centre band, with the thumb scoop cut in its catch end, and the coronet plate on the catch
  const bh = C.bandHalf, by0 = C.coverY0 + 0.06, by1 = C.coverY1 - 0.06;
  const sr = (C.scoopHalf ** 2 + C.scoopDepth ** 2) / (2 * C.scoopDepth), sc = by0 + C.scoopDepth - sr;
  const sa = Math.atan2(by0 - sc, C.scoopHalf);
  const bandOutline = [[bh, by0], [bh, by1], [-bh, by1], [-bh, by0], ...arc(0, sc, sr, Math.PI - sa, sa, 28)];
  const plateOutline = [[bh, C.catchSplit + 0.02], [bh, C.catchY1 - 0.06], [-bh, C.catchY1 - 0.06], [-bh, C.catchSplit + 0.02]];
  add('clasp cover and catch, brushed faces', M.brushed, [
    pick('face'),
    brushedPlate(bandOutline, C.face - 0.05, C.band, 0.1),
    brushedPlate(plateOutline, C.face - 0.05, C.band, 0.1),
    // the scoop's floor: a dished ramp from the cover's end up to the band's face at the rim
    gridGeo(25, 9, (i, j, o) => {
      const th = Math.PI - sa - (Math.PI - 2 * sa) * i / 24, t = j / 8;
      const r0 = (by0 - sc) / Math.sin(th), r = r0 + (sr - r0) * t;
      o[0] = r * Math.cos(th); o[1] = sc + r * Math.sin(th); o[2] = C.face + 0.04 + (C.band - C.face - 0.04) * t * t;
    }, (i, j, o) => {
      const th = Math.PI - sa - (Math.PI - 2 * sa) * i / 24, t = j / 8, r0 = (by0 - sc) / Math.sin(th), r = r0 + (sr - r0) * t;
      o[0] = (sc + r * Math.sin(th)) / BRUSH_TILE; o[1] = r * Math.cos(th) / BRUSH_TILE;
    }),
  ]);
  add('clasp cover and catch, polished walls and chamfers', M.polished, [pick('wall', 'chamfer', 'end')]);
  add('clasp cover and catch, inside', M.brushedAO, [pick('lip', 'inside', 'under')]);

  // the coronet, and under its base the lip that lifts the catch, reaching over the scoop
  const tab = roundPoly([[-0.8, C.coronetY + 1.0], [0.8, C.coronetY + 1.0], [0.8, C.coronetY + 2.3], [-0.8, C.coronetY + 2.3]], 0.5, 8);
  add('clasp coronet', M.polished, [coronet(C.band), bevelPlate(tab, C.face + 0.1, C.band + C.relief - 0.06, 0.08, { under: true })]);

  // the cover's stepped-down end under the catch
  add('clasp tongue', M.satin, [slab(C.catchSplit - 0.1, C.coverY0 + 0.4, C.tongue[0], C.tongue[1], 2 * XI - 0.2)]);

  // --- the knuckles in the outer rows ---
  const skins = [], flanks = [];
  const pad = (sg, top, uIn, rIn) => {
    const prof = padProfile(sg, top, uIn, rIn);
    for (const r of outerRows) {
      const a = across(prof, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: 0.03 });
      skins.push(a.skin); flanks.push(a.flanks);
    }
  };
  pad(-1, C.padTopCatch, -C.catchSplit + 0.12 - PIN, 0.15);                       // from just beyond the cap's edge
  pad(1, C.padTopHinge, C.coverY1 + 0.15 - PIN, 0.9);                             // from just beyond the cover's end
  add('clasp knuckles', M.brushed, skins);
  add('clasp knuckles, flanks', M.polished, flanks);

  // --- the wrist side (estimate): two blades, their hinges, the Easylink link and the bridge at the catch end ---
  const A = C.blade1, B = C.blade2, [p0, p1] = C.plate, innerW = 2 * XI - 0.3;
  add('clasp blades', M.satin, [
    slab(A.y0, A.y1, A.o0, A.o1, A.w, { r: 0.2 }),
    slab(B.y0, B.y1, B.o0, B.o1, B.w, { r: 0.2, crown: 0.03 }),
    // the Easylink link: a thin plate from the inner blade's end, under the centre bar's tip, to the hinge-end knuckles
    slab(B.y1, C.plateEnd, p0, p1, innerW, { r: 0.12 }),
    // the bridge that ties the catch-end knuckles together under the other centre bar's tip
    slab(-C.plateEnd, A.y0 - 0.8, p0, p1, innerW, { r: 0.12 }),
  ]);
  const midA = (A.o0 + A.o1) / 2, midB = (B.o0 + B.o1) / 2;
  // the Easylink's two side arms and their ball-headed pin, which show beside the hinge-end knuckles on the wrist side
  const armProfile = relieve(roundPoly([[C.coverY1 - 0.9, p0 + 0.02, 0.2], [PIN - 0.4, p0, 0.33], [PIN - 0.4, p1 + 0.36, 0.33], [C.coverY1 - 0.9, C.lip - 0.08, 0.15]], 0, 6));
  const arms = [-1, 1].map(sd => { const a = across(armProfile, 0.5, { center: sd * (XI + 0.3), edge: 0.08 }); return [a.skin, ...a.flanks]; });
  const balls = [-1, 1].map(sd => new THREE.SphereGeometry(0.34, 20, 12).scale(0.8, 1, 1).translate(sd * (XI + 0.55), PIN - 0.95, (p0 + p1 + 0.36) / 2));
  add('clasp hinges and Easylink arms', M.polished, [
    hinge(A.y1, midA + 0.25, 0.6, innerW),                    // the cover to the middle blade, at the 12 o'clock end
    hinge(A.y0, (midA + midB) / 2, 0.8, B.w + 0.3),           // the fold between the two blades, at the catch end
    hinge(B.y1, midB + 0.1, 0.52, B.w + 0.3),                 // the inner blade to the Easylink link
    arms, balls,
  ]);

  // --- the two screws. The photograph of the back shows the 3 o'clock flank: slotted heads on the 6 o'clock half,
  // plain ends on the 12 o'clock half. The clasp's +x is the watch's 9 o'clock side. At the catch end the screw is also
  // the catch's pivot and its ends sit in the rails' walls; at the other end they sit in the knuckles' flanks.
  const flank = outerRows[1].x1;
  add('clasp screws', M.satin, [barrel(-PIN, 0, C.pinR, 2 * HW - 0.1), barrel(PIN, 0, C.pinR, 2 * flank - 0.02)], true);
  // the catch's rails are lower than a link's flank below the pin line, so its screw's ends are smaller (estimate)
  const end = (slotted, x, y) => screwEnd(slotted, y < 0 ? 0.74 : 1).rotateY(x > 0 ? Q : -Q).translate(x, y, 0);
  add('clasp screw ends', M.polished, [end(true, -HW, -PIN), end(false, HW, -PIN), end(false, -flank, PIN), end(true, flank, PIN)], true);

  // --- checks, in the clasp's own frame, then into the watch's ---
  // The last link's bars as slabs along that link (mirrored for the other half): its centre bar in the centre row and
  // its outer bars in the outer rows, at their full written extents and thickness plus a margin. Nothing of the
  // clasp's but the screws may be inside them.
  const margin = 0.05;
  let tris = 0, oMin = Infinity, oMax = -Infinity, trespass = 0, worst = '';
  for (const [name, mat, geos, exempt] of parts) {
    const g = arch(join(geos, mat === M.brushedAO));
    const p = g.attributes.position;
    tris += p.count / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
      if (o < oMin) oMin = o;
      if (o > oMax) oMax = o;
      if (exempt) continue;
      const u = Math.abs(y) - PIN;
      const a = u * along[0] + o * along[1], b = u * normal[0] + o * normal[1];
      if (b > BAND.thicknessUp + margin || b < -BAND.thicknessDown - margin) continue;
      const inCentre = x > rows[1].x0 + 0.01 && x < rows[1].x1 - 0.01;
      const inOuter = outerRows.some(r => x > r.x0 + 0.01 && x < r.x1 - 0.01);
      if ((inCentre && a > centreBar[0] - margin && a < centreBar[1] + margin) || (inOuter && a > outerBar[0] - margin && a < outerBar[1] + margin)) { trespass++; worst = name; }
    }
    g.rotateY(Math.PI).translate(0, 0, pin[1]);
    group.add(mesh(g, mat, name));
  }
  if (report) {
    const r2 = (v) => +v.toFixed(2);
    const tipOut = centreBar[1] * along[1] + BAND.thicknessUp * normal[1];   // the centre bar's outside corner at its tip
    report.clasp = {
      triangles: tris,
      coverLength: r2(C.coverY1 - C.coverY0),
      coverWidth: C.width,
      catchLength: r2(C.catchY1 - C.catchY0),
      catchEnd: '6 o\'clock (y < 0)',
      thickness: r2(oMax - oMin),                       // with the coronet
      thicknessAtBand: r2(C.band + bow(0) - oMin),      // without it
      outside: r2(oMax),
      wristSide: r2(-oMin),
      beyondLinks: r2(-oMin - BAND.thicknessDown),      // how much deeper into the wrist side than a link
      lastLinkTurnDeg: r2(Math.abs(L.turns[N - 1]) * 180 / Math.PI),
      centreBarTipOutside: r2(tipOut),                  // the last link's centre bar ends this far outside the pin line
      centreBarProudOfBand: r2(tipOut - C.band),
    };
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
    if (Math.abs(L.headHeading + Math.PI) > 1e-9) warn('the loop does not arrive level at the clasp');
    if (trespass) warn(`${trespass} points sit where the last link's bars go (${worst})`);
    if (-oMin > C.maxWrist) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side, more than ${C.maxWrist}`);
    if (Math.abs(C.coverY1 - C.coverY0 - 24.9) > 0.05) warn('the cover is not 24.9 long');
  }
  return { group };
}
