// The folding Oysterlock safety clasp with Easylink 5 mm comfort extension link for the Rolex GMT-Master II
// ref. 126720VTNR (m126720vtnr-0001): ONE rigid body across solveBand()'s seam at the bottom of the bracelet loop,
// spanning from the 6 o'clock half's last screw (y = -BAND.head = -18.6) to the 12 o'clock half's (y = +18.6).
// Drawn closed, as worn; owns both end screws and the outer-row knuckles that hold them.
//
// Orientation (verified on ref/clasp-closed.jpg, ref/clasp-open.jpg, ref/clasp-closed-detail.jpg):
//   - Safety catch with raised Rolex coronet sits at the 6 o'clock end (y < 0).
//   - Cover hinge & Easylink 5 mm extension link sit at the 12 o'clock end (y > 0).
//   - Signature GMT-Master II Oyster finish: mirror-POLISHED raised centre band running down BOTH the clasp cover
//     (including its dished crescent thumb scoop) AND the safety catch coronet plate, continuing the Oyster bracelet's
//     polished centre row; BRUSHED outer strips on the cover, catch, and outer knuckles; POLISHED curved walls,
//     chamfers, raised coronet, hinges, Easylink arms, and screw ends; SATIN inner folding blades and tongue.
//
// Everything is constructed in the clasp's local frame: x across, y along the bracelet as in the watch, and `o` (+z)
// outward from the pin line (away from the wrist). At the end every geometry is arched along the wrist curve, turned
// half a turn about Y so +o faces -Z (outward), and translated to the pin line height (pin[1]). That half-turn flips x:
// clasp +x maps to watch -X (9 o'clock), clasp -x maps to watch +X (3 o'clock).
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, extrude, roundPoly, bevelPlate, insetPoly, gridGeo } from '../../kit/geo.js';
import { BAND, rowsAt, barsOf, solveBand } from './band.js';
import { coronetShapes } from './coronet.js';

/** Clasp dimensions, mm. Pin-to-pin span (2 * BAND.head = 37.2) and row splits come from band.js. */
export const CLASP = {
  // NOT IN DIMS: clasp dimensions live locally here; source marks match research/watch3d/gmt-master-ii-126720vtnr.md.
  width: 17.2,          // [R] across the cover (15.6 / 17.2 = 0.907 vs 0.898 on clasp-closed.jpg)
  coverY0: -9.8,        // [R] catch end of cover
  coverY1: 15.6,        // [R] hinge end of cover -> 25.4 mm long (25.4 / 17.2 = 1.477 vs 1.475 on clasp-closed.jpg)
  catchY0: -21.05,      // [E] far end of catch rails, flush with catch-end knuckles' noses
  catchSplit: -15.65,   // [R] split between safety catch cap (5.60 mm) and rails (5.40 mm) on clasp-closed.jpg
  catchY1: -10.05,      // [R] 0.25 mm seam gap to cover -> 11.00 mm total safety catch length
  // Heights outward from the pin line (+o). Estimates proportioned from clasp-open.jpg and side.jpg.
  face: 2.05,           // [E] brushed outer side strips of cover and catch (0.40 proud of BAND.thicknessUp = 1.65)
  band: 2.35,           // [E] mirror-polished raised centre band and coronet plate (0.30 proud of face)
  bandHalf: 3.93,       // [R] half-width of polished centre band (7.86 mm = 0.457 of 17.2 vs 0.464 on clasp-closed.jpg)
  bandCamber: 0.035,    // [E] subtle transverse crown across polished centre band so studio light rolls smoothly
  bandBevel: 0.10,      // [E] crisp polished bevel along the edges of the raised centre band & coronet plate
  coverUnder: 1.25,     // [E] floor of the cover's interior channel
  catchUnder: 1.60,     // [E] floor of the safety catch cap
  lip: -0.85,           // [E] lower rim of the tall curved polished walls (2.90 mm tall; blades read below it)
  wall: 0.76,           // [E] wall thickness (inside XI = 7.84 mm, 0.08 mm clear of 7.76 mm outer knuckles)
  bulge: 0.16,          // [E] subtle outward bow of the polished walls so they band reflections cleanly
  chamfer: 0.30,        // [E] polished chamfer along the top outer edges
  bow: 0.32,            // [E] gentle longitudinal wrist arch along the clasp (side.jpg)
  bowSpan: 15.8,        // [E] longitudinal arch falls smoothly to zero by +-bowSpan
  scoopHalf: 2.30,      // [R] half-width of polished thumb scoop (4.60 mm across 7.86 mm band, clasp-closed.jpg)
  scoopDepth: 1.65,     // [R] depth of dished polished thumb scoop into the cover's centre band
  coronet: 4.8,         // [R] height of raised Rolex coronet on the safety catch (clasp-closed.jpg)
  coronetY: -12.25,     // [R] centre of coronet along y; base oval sits at catch edge overhanging thumb scoop
  relief: 0.44,         // [E] coronet relief above the polished coronet plate
  // NOT IN DIMS: local thickening so slim print-drawn coronet.js prongs read as stout 3D cast relief fingers.
  embolden: 0.15,       // [E] outward offset applied to coronet prong & ball outlines
  // Outer-row knuckles at both ends. Estimates verified against clasp-closed.jpg and trespass check.
  padTopCatch: 2.20,    // [E] catch-end outer knuckles stand slightly proud of catch strips (clasp-closed.jpg)
  padTopHinge: BAND.thicknessUp, // [E] hinge-end Easylink outer knuckles match link height, lower than cover
  padUnder: -1.78,      // [E] knuckle underside, biting into the wrist-side tie plates
  padClear: 0.30,       // [E] air between knuckle nose and last link's outer bar
  pinR: 0.45,           // [E] screw shaft radius
  // Wrist-side folding mechanism (estimated from clasp-open.jpg and side.jpg).
  tongue: [0.75, 1.50],                                       // [E] stepped-down cover tongue tucked under catch
  blade1: { y0: -13.0, y1: 13.6, o0: -0.78, o1: -0.05, w: 9.6 },  // [E] middle folding blade (M.satin)
  blade2: { y0: -13.0, y1: 13.4, o0: -2.06, o1: -1.34, w: 11.8 }, // [E] inner folding blade against wrist (M.satin)
  plate: [-2.10, -1.72],                                      // [E] Easylink tie plate & catch-end bridge
  plateEnd: 17.5,                                             // [E] |y| where plates stop, clearing centre bar dip
  maxWrist: BAND.thicknessDown + 0.5,                         // [E] wrist-side clearance ceiling (2.15 mm)
};

const C = CLASP;
const PIN = BAND.head;            // 18.6 mm: |y| of the two end screws
const HW = C.width / 2;           // 8.60 mm
const XI = HW - C.wall;           // 7.84 mm: inner wall face
const Q = Math.PI / 2;

/** Longitudinal arch along the clasp: smooth, zero from bowSpan outwards. */
const bow = (y) => { const u = y / C.bowSpan; return Math.abs(u) >= 1 ? 0 : C.bow * (1 - u * u) ** 2; };
const bowSlope = (y) => { const u = y / C.bowSpan; return Math.abs(u) >= 1 ? 0 : -4 * C.bow * u * (1 - u * u) / C.bowSpan; };

/** Gentle transverse pillow crown across the polished centre band (0 at +-bandHalf, bandCamber at x = 0). */
const bandCrown = (x) => { const u = Math.min(1, Math.abs(x) / C.bandHalf); return C.bandCamber * (1 - u * u); };

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
};

/** Merge mixed indexed/non-indexed geometries while normalizing position, normal, uv (and optional vertex color). */
function join(geos, withColor = false) {
  const list = geos.flat(Infinity).map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(k) && !(withColor && k === 'color')) g.deleteAttribute(k);
    }
    if (withColor && !g.attributes.color) {
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    }
    return g;
  });
  return list.length === 1 ? list[0] : mergeGeometries(list, false);
}

/** Lift a finished geometry onto the cover's longitudinal arch and tilt normals to match. */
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

/** Subdivide long straight runs of a 2D polygon so flat faces shade cleanly under arching and smoothing. */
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
      for (let j = 1; j <= mid; j++) {
        const f = j / (mid + 1);
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
      out.push([b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]);
    }
  }
  return out;
}

/** Extrude a side profile [y, o] across a width along x: { skin, flanks }. */
function across(profile, width, { center = 0, edge = 0.1, crown = 0 } = {}) {
  const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : 1, center });
  return { skin: e.skin, flanks: [e.capA, e.capB] };
}

/** Rounded rectangular plate spanning [y0..y1] x [o0..o1] across width. */
function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0 } = {}) {
  const a = across(relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4)), width, { center, edge, crown });
  return [a.skin, ...a.flanks];
}

/** Horizontal cylinder barrel across x at (y, o). */
function barrel(y, o, r, length, x = 0) {
  return new THREE.CylinderGeometry(r, r, length, 32).rotateZ(Q).translate(x, y, o);
}

/** Three-knuckle hinge barrel with fine air gaps between knuckles. */
function hinge(y, o, r, length) {
  const side = length * 0.3 - 0.04, mid = length * 0.4 - 0.04;
  return [
    barrel(y, o, r, side, -(length - side) / 2),
    barrel(y, o, r * 0.93, mid),
    barrel(y, o, r, side, (length - side) / 2),
  ];
}

/** Curved outer wall and top chamfer on the -x side: strips of [x, o, ix, io]. */
function wallStrips(top) {
  const w = [];
  for (let k = 0; k <= 16; k++) {
    const s = k / 16, u = 2 * s - 1;
    w.push([
      -HW + C.bulge * (0.45 * u ** 2 + 0.55 * u ** 6),
      C.lip + (top - C.chamfer - C.lip) * s,
      1,
      k === 16 ? -0.41 : 0,
    ]);
  }
  const x1 = -HW + C.bulge + C.chamfer;
  return {
    x1,
    strips: [
      { name: 'wall', pts: w },
      { name: 'chamfer', pts: [[-HW + C.bulge, top - C.chamfer, 1, -0.41], [x1, top, 0.41, -1]] },
    ],
  };
}

const mirror = (s) => ({
  name: s.name,
  shade: s.shade && [...s.shade].reverse(),
  pts: s.pts.map(p => [-p[0], p[1], -p[2], p[3]]).reverse(),
});

/** Open-bottom channel cross-section in (x, o) for the cover and the safety catch cap. */
function capSection(top, under) {
  const { x1, strips: left } = wallStrips(top);
  const face = [];
  for (let k = 0; k <= 14; k++) {
    const x = x1 - 2 * x1 * k / 14;
    face.push([x, top + 0.025 * (1 - (x / x1) ** 2), k === 0 ? 0.41 : k === 14 ? -0.41 : 0, -1]);
  }
  const xo = HW - C.bulge, lip = C.lip;
  return [
    ...left, { name: 'face', pts: face }, ...left.map(mirror).reverse(),
    { name: 'lip', shade: [1, 1], pts: [[xo, lip, -1, 0], [XI, lip, 0, 0]] },
    { name: 'inside', shade: [1, 0.8, 0.5], pts: [[XI, lip, 0, 0], [XI, lip + 0.3, 0, 0], [XI, under, 0, 0]] },
    { name: 'under', shade: [0.5, 0.45, 0.45, 0.5], pts: [[XI, under, 0, 0], [XI - 0.1, under, 0, 0], [-XI + 0.1, under, 0, 0], [-XI, under, 0, 0]] },
    { name: 'inside', shade: [0.5, 0.8, 1], pts: [[-XI, under, 0, 0], [-XI, lip + 0.3, 0, 0], [-XI, lip, 0, 0]] },
    { name: 'lip', shade: [1, 1], pts: [[-XI, lip, 0, 0], [-xo, lip, 1, 0]] },
  ];
}

/** Cross-section of one of the safety catch's side rails (side = -1 or +1). */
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
 * Sweep a cross-section along y from y0 to y1, easing the outer edges at the ends by r0 and r1.
 * Brushed strips receive U along y so the grain runs cleanly along the bracelet.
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

/**
 * Build a faceted perimeter wall + 45 deg bevel ribbon connecting outerRing ([x, y] CCW) to topRing ([x, y] CCW),
 * seamlessly meeting a curved gridGeo top surface at oTop(x) = o1 + bandCrown(x).
 */
function bandSkirt(outerRing, topRing, o0, o1, bevel) {
  const P = [], U = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { P.push(v[0], v[1], v[2]); U.push(v[1] / BRUSH_TILE, v[0] / BRUSH_TILE); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const n = outerRing.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = outerRing[i], q = outerRing[j];
    const s = topRing[i], t = topRing[j];
    const zmP = o1 - bevel + bandCrown(p[0]), zmQ = o1 - bevel + bandCrown(q[0]);
    const ztS = o1 + bandCrown(s[0]), ztT = o1 + bandCrown(t[0]);
    quad([p[0], p[1], o0], [q[0], q[1], o0], [q[0], q[1], zmQ], [p[0], p[1], zmP]);
    quad([p[0], p[1], zmP], [q[0], q[1], zmQ], [t[0], t[1], ztT], [s[0], s[1], ztS]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  return g;
}

/**
 * Mirror-polished raised centre band on the clasp cover, with the crescent thumb scoop cut into its catch end.
 * Built with a true curved gridGeo top (transverse crown + longitudinal arch) and crisp bevelled sides so studio
 * reflections roll smoothly across the mirror-polished steel without flat-plate triangulation seams.
 */
function polishedCoverBand(by0, by1) {
  const bh = C.bandHalf, bev = C.bandBevel;
  const bhTop = bh - bev, by0Top = by0 + bev, by1Top = by1 - bev;
  const sr = (C.scoopHalf ** 2 + C.scoopDepth ** 2) / (2 * C.scoopDepth);
  const sc = by0 + C.scoopDepth - sr;
  const sa = Math.atan2(by0 - sc, C.scoopHalf);
  const srTop = sr + bev;
  const dyTop = by0Top - sc;
  const xCornerTop = Math.sqrt(Math.max(0, srTop * srTop - dyTop * dyTop));
  const saTop = Math.atan2(dyTop, xCornerTop);

  // Build matched x-columns along the front edge: left flat (5), scoop arc (24), right flat (5).
  const nSide = 5, nArc = 24, nY = 28;
  const topCols = [];   // [xTop, yFrontTop]
  const outCols = [];   // [xOut, yFrontOut]
  for (let k = 0; k < nSide; k++) {
    const f = k / nSide;
    topCols.push([-bhTop + (bhTop - xCornerTop) * f, by0Top]);
    outCols.push([-bh + (bh - C.scoopHalf) * f, by0]);
  }
  for (let k = 0; k <= nArc; k++) {
    const f = k / nArc;
    const thT = Math.PI - saTop - (Math.PI - 2 * saTop) * f;
    const thO = Math.PI - sa - (Math.PI - 2 * sa) * f;
    topCols.push([srTop * Math.cos(thT), sc + srTop * Math.sin(thT)]);
    outCols.push([sr * Math.cos(thO), sc + sr * Math.sin(thO)]);
  }
  for (let k = 1; k <= nSide; k++) {
    const f = k / nSide;
    topCols.push([xCornerTop + (bhTop - xCornerTop) * f, by0Top]);
    outCols.push([C.scoopHalf + (bh - C.scoopHalf) * f, by0]);
  }

  const ni = topCols.length;
  const topSurface = gridGeo(ni, nY, (i, j, o) => {
    const [x, yf] = topCols[i], t = j / (nY - 1);
    o[0] = x;
    o[1] = yf + (by1Top - yf) * t;
    o[2] = C.band + bandCrown(x);
  }, (i, j, o) => {
    const [x, yf] = topCols[i], t = j / (nY - 1);
    o[0] = (yf + (by1Top - yf) * t) / BRUSH_TILE;
    o[1] = x / BRUSH_TILE;
  });

  // Closed CCW perimeter rings sharing exact boundary vertices with topSurface.
  const topRing = [], outerRing = [];
  // 1. Front edge: left -> right
  for (let i = 0; i < ni; i++) { topRing.push(topCols[i]); outerRing.push(outCols[i]); }
  // 2. Right edge: front -> back
  for (let j = 1; j < nY; j++) {
    const t = j / (nY - 1);
    topRing.push([bhTop, by0Top + (by1Top - by0Top) * t]);
    outerRing.push([bh, by0 + (by1 - by0) * t]);
  }
  // 3. Back edge: right -> left
  for (let i = ni - 2; i >= 0; i--) {
    topRing.push([topCols[i][0], by1Top]);
    outerRing.push([outCols[i][0], by1]);
  }
  // 4. Left edge: back -> front
  for (let j = nY - 2; j >= 1; j--) {
    const t = j / (nY - 1);
    topRing.push([-bhTop, by0Top + (by1Top - by0Top) * t]);
    outerRing.push([-bh, by0 + (by1 - by0) * t]);
  }
  const skirt = bandSkirt(outerRing, topRing, C.face - 0.05, C.band, bev);

  // Dished mirror-polished thumb scoop floor: sweeps from y = by0 up into the scoop's bevel rim (r = sr).
  const nScoopT = 11;
  const scoopFloor = gridGeo(nArc + 1, nScoopT, (i, j, o) => {
    const th = Math.PI - sa - (Math.PI - 2 * sa) * i / nArc;
    const t = j / (nScoopT - 1);
    const r0 = (by0 - sc) / Math.sin(th), r = r0 + (sr - r0) * t;
    const x = r * Math.cos(th), y = sc + r * Math.sin(th);
    const oBase = C.face + 0.055;
    const oRim = C.band - bev + bandCrown(x);
    o[0] = x; o[1] = y; o[2] = oBase + (oRim - oBase) * t * t;
  }, (i, j, o) => {
    const th = Math.PI - sa - (Math.PI - 2 * sa) * i / nArc;
    const t = j / (nScoopT - 1), r0 = (by0 - sc) / Math.sin(th), r = r0 + (sr - r0) * t;
    o[0] = (sc + r * Math.sin(th)) / BRUSH_TILE; o[1] = r * Math.cos(th) / BRUSH_TILE;
  });

  // Thin vertical front lip closing the 0.03 mm clearance under the scoop's leading edge at y = by0.
  const scoopLip = gridGeo(nArc + 1, 2, (i, j, o) => {
    const th = Math.PI - sa - (Math.PI - 2 * sa) * i / nArc;
    const r0 = (by0 - sc) / Math.sin(th);
    o[0] = r0 * Math.cos(th);
    o[1] = by0;
    o[2] = j === 0 ? C.face - 0.04 : C.face + 0.055;
  }, null, { flip: true });

  return [topSurface, skirt, scoopFloor, scoopLip];
}

/** Mirror-polished raised centre coronet plate on the safety catch cap, matching the cover band's crown & bevel. */
function polishedCatchPlate(y0, y1) {
  const bh = C.bandHalf, bev = C.bandBevel;
  const bhTop = bh - bev, y0Top = y0 + bev, y1Top = y1 - bev;
  const nx = 17, ny = 10;
  const topSurface = gridGeo(nx, ny, (i, j, o) => {
    const x = -bhTop + 2 * bhTop * i / (nx - 1);
    const y = y0Top + (y1Top - y0Top) * j / (ny - 1);
    o[0] = x; o[1] = y; o[2] = C.band + bandCrown(x);
  }, (i, j, o) => {
    const x = -bhTop + 2 * bhTop * i / (nx - 1);
    const y = y0Top + (y1Top - y0Top) * j / (ny - 1);
    o[0] = y / BRUSH_TILE; o[1] = x / BRUSH_TILE;
  });

  const topRing = [], outerRing = [];
  for (let i = 0; i < nx; i++) {
    const f = i / (nx - 1);
    topRing.push([-bhTop + 2 * bhTop * f, y0Top]);
    outerRing.push([-bh + 2 * bh * f, y0]);
  }
  for (let j = 1; j < ny; j++) {
    const f = j / (ny - 1);
    topRing.push([bhTop, y0Top + (y1Top - y0Top) * f]);
    outerRing.push([bh, y0 + (y1 - y0) * f]);
  }
  for (let i = nx - 2; i >= 0; i--) {
    const f = i / (nx - 1);
    topRing.push([-bhTop + 2 * bhTop * f, y1Top]);
    outerRing.push([-bh + 2 * bh * f, y1]);
  }
  for (let j = ny - 2; j >= 1; j--) {
    const f = j / (ny - 1);
    topRing.push([-bhTop, y0Top + (y1Top - y0Top) * f]);
    outerRing.push([-bh, y0 + (y1 - y0) * f]);
  }
  return [topSurface, bandSkirt(outerRing, topRing, C.face - 0.05, C.band, bev)];
}

/** Screw end facing +z at origin: slotted head or plain polished shank end, scaled by k. */
function screwEnd(slotted, k = 1) {
  if (!slotted) return bevelPlate(arc(0, 0, 0.78 * k, 0, Math.PI * 2, 32, true), -0.1, 0.04, 0.05);
  const headR = 0.95 * k, slot = 0.13 * k, a0 = Math.asin(slot / headR);
  const half = arc(0, 0, headR, a0, Math.PI - a0, 14);
  return join([
    bevelPlate(half, -0.1, 0.05, 0.05),
    bevelPlate(half.map(([x, y]) => [-x, -y]), -0.1, 0.05, 0.05),
    bevelPlate(arc(0, 0, headR - 0.02, 0, Math.PI * 2, 28, true), -0.2, -0.06, 0),
  ]).rotateZ(0.5);
}

/** Coronet outlines turned half a turn (5 prongs toward 6 o'clock link, base toward cover) and emboldened for relief. */
function coronetOutlines() {
  return coronetShapes(C.coronet, 0, 0, 16).map((poly, i) =>
    insetPoly(poly.map(([x, y]) => [-x, -y]), i === 10 ? -0.12 : i === 11 ? -0.03 : -C.embolden)
  );
}

/** Raised mirror-polished Rolex coronet in high relief on the safety catch, with domed prong balls and base AO. */
function coronet(base) {
  const geos = [];
  coronetOutlines().forEach((poly, i) => {
    const ball = i < 10 && i % 2 === 1, band = i === 10, jewel = i === 11;
    if (ball) {
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      const r = Math.hypot(poly[0][0] - cx, poly[0][1] - cy);
      geos.push(new THREE.SphereGeometry(r, 20, 12).rotateX(Q).scale(1, 1, 0.92).translate(cx, cy, C.relief - r * 0.35));
    } else {
      geos.push(bevelPlate(
        poly,
        -0.18,
        band ? C.relief - 0.03 : jewel ? C.relief + 0.05 : C.relief,
        band ? 0.13 : jewel ? 0.08 : 0.12,
        { drop: band ? 0.20 : jewel ? 0.12 : 0.20 }
      ));
    }
  });
  // Paint subtle contact AO along the base walls (z <= 0.12) rising to 1.0 on the raised top faces, so the
  // mirror-polished coronet stands out crisply against the mirror-polished catch plate beneath it.
  const g = join(geos, true);
  const pos = g.attributes.position, col = g.attributes.color;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, (z - 0.02) / 0.26));
    const v = 0.24 + 0.76 * (t * t * (3 - 2 * t));
    col.setXYZ(i, v, v, v);
  }
  return g.rotateX(0.02).translate(0, C.coronetY, base);
}

export function buildClasp({ M, finish, renderer, frozen, report }) {
  void finish; void renderer; void frozen;
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const N = BAND.segments;
  const pin = L.pins[N]; // [18.6, -38.238]
  const rows = rowsAt(BAND.widthClasp);
  const outerRows = rows.filter(r => r.outer);
  const parts = []; // [name, material, geometries, exemptFromTrespassCheck]
  const add = (name, mat, geos, exempt = false) => parts.push([name, mat, geos, exempt]);

  // Last articulated link arrival frame in clasp (u, o), where u = |y| - PIN:
  const h = L.heading[N - 1];
  const along = [Math.cos(h), -Math.sin(h)], normal = [-Math.sin(h), -Math.cos(h)];
  const bars = barsOf(N - 1), s0 = N * BAND.pitch;
  const centreBar = [bars.centre[0] - s0, bars.centre[1] - s0]; // [-7.80, +2.60]
  const outerBar = [bars.outer[0] - s0, bars.outer[1] - s0];    // [-13.00, -2.60]
  // Knuckle nose cut parallel to the end of the last link's outer bars, padClear short of them.
  const noseA = outerBar[1] + C.padClear;
  const noseU = (o) => { const b = (o - noseA * along[1]) / normal[1]; return noseA * along[0] + b * normal[0]; };
  const kneeO = noseA * along[1] + BAND.thicknessUp * normal[1];

  /** Side profile [y, o] of an outer-row knuckle at end sg (-1 catch, +1 hinge). */
  const padProfile = (sg, top, uIn, rIn) => {
    const bot = C.padUnder;
    const pts = [
      [uIn, bot, 0.4],
      [noseU(bot), bot, 0.45],
      [noseU(kneeO), kneeO, 0.6],
      [noseU(kneeO) - 0.25, top, Math.min(0.9, (top - kneeO) * 0.6)],
      [uIn, top, rIn],
    ];
    return relieve(roundPoly(pts, 0, 6)).map(([u, o]) => [sg * (PIN + u), o]);
  };

  // --- Cover channel and safety catch (cap + two side rails) ---
  const cover = sweep(capSection(C.face, C.coverUnder), C.coverY0, C.coverY1);
  const cap = sweep(capSection(C.face, C.catchUnder), C.catchSplit, C.catchY1, 0, 0.2);
  const rails = [-1, 1].map(side => sweep(railSection(C.face, side), C.catchY0, C.catchSplit, 0.2, 0));
  const shells = [cover, cap, ...rails];
  const pick = (...names) => shells.flatMap(s => names.flatMap(n => s[n] || []));

  // Outer strips of cover, catch cap, and catch rails remain BRUSHED (M.brushed).
  add('clasp cover and catch, brushed outer strips', M.brushed, [pick('face')]);

  // Raised centre band (with dished thumb scoop) and safety catch coronet plate are MIRROR-POLISHED (M.polished),
  // continuing the GMT-Master II Oyster bracelet's polished centre links.
  const by0 = C.coverY0 + 0.06, by1 = C.coverY1 - 0.06;
  add('clasp polished centre band and coronet plate', M.polished, [
    ...polishedCoverBand(by0, by1),
    ...polishedCatchPlate(C.catchSplit + 0.03, C.catchY1 - 0.06),
  ]);

  // Curved tall outer walls, chamfers, and end faces: POLISHED (M.polished).
  add('clasp cover and catch, polished walls and chamfers', M.polished, [pick('wall', 'chamfer', 'end')]);

  // Interior channel: shaded brushed steel (M.brushedAO).
  add('clasp cover and catch, inside', M.brushedAO, [pick('lip', 'inside', 'under')]);

  // Raised Rolex coronet + sleek under-base lifting lip overhanging the thumb scoop: POLISHED (M.polished).
  // Kept tucked beneath and within the coronet's base oval so no extra lump protrudes past the emblem.
  const tab = roundPoly([
    [-0.68, C.coronetY + 1.05],
    [0.68, C.coronetY + 1.05],
    [0.68, C.coronetY + 2.38],
    [-0.68, C.coronetY + 2.38],
  ], 0.42, 8);
  add('clasp coronet', M.polishedAO, [
    coronet(C.band + C.bandCamber),
    bevelPlate(tab, C.face + 0.16, C.band + 0.14, 0.06, { under: true }),
  ]);

  // Stepped-down cover tongue tucked beneath the safety catch: SATIN (M.satin).
  add('clasp tongue', M.satin, [slab(C.catchSplit - 0.1, C.coverY0 + 0.4, C.tongue[0], C.tongue[1], 2 * XI - 0.2)]);

  // --- Outer-row knuckles at both ends: brushed skins, polished flanks ---
  const skins = [], flanks = [];
  const pad = (sg, top, uIn, rIn) => {
    const prof = padProfile(sg, top, uIn, rIn);
    for (const r of outerRows) {
      const a = across(prof, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.12, crown: 0.03 });
      skins.push(a.skin); flanks.push(a.flanks);
    }
  };
  pad(-1, C.padTopCatch, -C.catchSplit + 0.12 - PIN, 0.15);   // catch-end knuckles inside rails
  pad(1, C.padTopHinge, C.coverY1 + 0.15 - PIN, 0.9);         // hinge-end Easylink outer knuckles
  add('clasp knuckles', M.brushed, skins);
  add('clasp knuckles, flanks', M.polished, flanks);

  // --- Wrist-side folding blades, Easylink 5 mm plate, end bridge, hinges, and Easylink side arms ---
  const A = C.blade1, B = C.blade2, [p0, p1] = C.plate, innerW = 2 * XI - 0.3;
  add('clasp blades', M.satin, [
    slab(A.y0, A.y1, A.o0, A.o1, A.w, { r: 0.2 }),
    slab(B.y0, B.y1, B.o0, B.o1, B.w, { r: 0.2, crown: 0.03 }),
    // Easylink link plate tying the inner blade to the 12 o'clock outer knuckles under the centre bar's tip
    slab(B.y1, C.plateEnd, p0, p1, innerW, { r: 0.12 }),
    // Catch-end bridge tying the 6 o'clock outer knuckles under the 6 o'clock centre bar's tip
    slab(-C.plateEnd, A.y0 - 0.8, p0, p1, innerW, { r: 0.12 }),
  ]);

  const midA = (A.o0 + A.o1) / 2, midB = (B.o0 + B.o1) / 2;
  // Easylink 5 mm side arms and ball-headed pivot pins visible beside the 12 o'clock knuckles on the wrist side.
  const armProfile = relieve(roundPoly([
    [C.coverY1 - 0.9, p0 + 0.02, 0.2],
    [PIN - 0.4, p0, 0.33],
    [PIN - 0.4, p1 + 0.36, 0.33],
    [C.coverY1 - 0.9, C.lip - 0.08, 0.15],
  ], 0, 6));
  const arms = [-1, 1].map(sd => {
    const a = across(armProfile, 0.5, { center: sd * (XI + 0.30), edge: 0.08 });
    return [a.skin, ...a.flanks];
  });
  const balls = [-1, 1].map(sd =>
    new THREE.SphereGeometry(0.34, 20, 12).scale(0.8, 1, 1).translate(sd * (XI + 0.55), PIN - 0.95, (p0 + p1 + 0.36) / 2)
  );
  add('clasp hinges and Easylink arms', M.polished, [
    hinge(A.y1, midA + 0.25, 0.60, innerW),              // cover to middle blade (12 o'clock end)
    hinge(A.y0, (midA + midB) / 2, 0.82, B.w + 0.3),     // fold hinge between middle & inner blades (6 o'clock end)
    hinge(B.y1, midB + 0.10, 0.54, B.w + 0.3),           // inner blade to Easylink link (12 o'clock end)
    arms, balls,
  ]);

  // --- Both end screws (verified on ref/clasp-open.jpg: on the 9 o'clock / clasp +x flank, 12 o'clock is slotted,
  // 6 o'clock is plain; reversed on the 3 o'clock / clasp -x flank) ---
  const flank = outerRows[1].x1;
  add('clasp screws', M.satin, [
    barrel(-PIN, 0, C.pinR, 2 * HW - 0.1),
    barrel(PIN, 0, C.pinR, 2 * flank - 0.02),
  ], true);
  const end = (slotted, x, y) => screwEnd(slotted, y < 0 ? 0.74 : 1).rotateY(x > 0 ? Q : -Q).translate(x, y, 0);
  add('clasp screw ends', M.polished, [
    end(true, -HW, -PIN),
    end(false, HW, -PIN),
    end(false, -flank, PIN),
    end(true, flank, PIN),
  ], true);

  // --- Arch, trespass check against the last link's centre & outer bars, and transform into watch coords ---
  const margin = 0.05;
  let tris = 0, oMin = Infinity, oMax = -Infinity, trespass = 0, worst = '';
  for (const [name, mat, geos, exempt] of parts) {
    const g = arch(join(geos, mat === M.brushedAO || mat === M.polishedAO));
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
      if (
        (inCentre && a > centreBar[0] - margin && a < centreBar[1] + margin) ||
        (inOuter && a > outerBar[0] - margin && a < outerBar[1] + margin)
      ) {
        trespass++;
        worst = name;
      }
    }
    g.rotateY(Math.PI).translate(0, 0, pin[1]);
    group.add(mesh(g, mat, name));
  }

  if (report) {
    const r2 = (v) => +v.toFixed(2);
    const tipOut = centreBar[1] * along[1] + BAND.thicknessUp * normal[1];
    report.clasp = {
      triangles: Math.round(tris),
      coverLength: r2(C.coverY1 - C.coverY0),
      coverWidth: C.width,
      catchLength: r2(C.catchY1 - C.catchY0),
      catchEnd: '6 o\'clock (y < 0)',
      polishedCentreBandWidth: r2(2 * C.bandHalf),
      thickness: r2(oMax - oMin),
      thicknessAtBand: r2(C.band + C.bandCamber + bow(0) - oMin),
      outside: r2(oMax),
      wristSide: r2(-oMin),
      beyondLinks: r2(-oMin - BAND.thicknessDown),
      lastLinkTurnDeg: r2(Math.abs(L.turns[N - 1]) * 180 / Math.PI),
      centreBarTipOutside: r2(tipOut),
      centreBarProudOfBand: r2(tipOut - C.band),
      trespass,
    };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
    if (Math.abs(L.headHeading + Math.PI) > 1e-9) warn('the loop does not arrive level at the clasp');
    if (trespass) warn(`${trespass} points sit where the last link's bars go (${worst})`);
    if (-oMin > C.maxWrist) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side, more than ${C.maxWrist}`);
    if (Math.abs(C.coverY1 - C.coverY0 - 25.4) > 0.05) warn('the cover is not 25.4 long');
  }

  return { group };
}
