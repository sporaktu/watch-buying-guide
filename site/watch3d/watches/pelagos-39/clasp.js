// The folding clasp with the T-fit adjustment, closed: one part across the seam at the bottom of the bracelet's loop,
// from one half's last pin to the other's. It owns the OUTER knuckles at both of those pins (the last link of each half
// is an ordinary link), so the last centre link of each half lies between two of the clasp's.
//
// Which end is which: the long cover belongs to the 12 o'clock half, whose last link hangs in the two prongs of the
// T-fit link that comes out from under the cover's far end. The side blocks and the safety catch are at 6 o'clock.
//
// Pieces, from the 6 o'clock end:
//   the end block   two knuckles with a thin cheek beside each, two side blocks, a channel between them
//   the catch       the rolled bar one lifts with a nail, and the plate with the engraved shield, its point reaching
//                   over a matt recess in the cover's end
//   the cover       two side rails (each a strip of roof and a tall wall in one section) and the raised centre panel
//   the T-fit link  two prongs with a pair of barrels and the PUSH tab between them
//   underneath      the narrow blade hinged at the cover's catch end, the fold, and the wide blade back to the end block
//
// Everything is drawn flat in the clasp's own frame: x across, s along the band (+ towards 12 o'clock), o outward from
// the pin line. Seen from outside that frame is right-handed, x to the right and s up. `bend` then rolls it round a
// cylinder of radius CLASP.radius that passes through both pins, straight into the watch's frame.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, extrude, roundPoly, insetPoly, polyArea, gridGeo, merge, rng } from '../../kit/geo.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { CLASP } from './dims.js';
import { BAND, solveBand } from './band.js';

const Q = Math.PI / 2;
const R = CLASP.radius;
// The figures below are where things lie on the flat press picture, which shows the T-fit pulled out 4 mm (two of its
// steps) and 49.6 from pin to pin, so the two pins at s = +-PIN. The band may ask for a shorter clasp: then the cover,
// the catch and the blades go with the 6 o'clock pin, the T-fit link with the other, and the link slides into the cover.
const PIN = R * Math.asin(24.8 / R);
const SLIDE = PIN - R * Math.asin(BAND.head / R);          // how far each end moves in towards the middle
const KR = BAND.thicknessUp;                  // a knuckle is as round as a link's end...
const ROUND = PIN + BAND.reach;               // ...and like a link's bars it runs a little past its pin
const LOW = 1.9 - KR;       // the heights below were read against a link 1.9 above its pins: all but the knuckles sit this much lower
const HW = CLASP.width / 2;

// This file's own figures, mm. [R] read off a photograph (the flat press picture unless another is named), [E] estimate.
const COVER0 = -16.4;       // [R] the cover's catch end
const COVER1 = COVER0 + CLASP.cover;          // its 12 o'clock end
const PANEL0 = COVER0 + 2.23;                 // [R] the raised panel starts behind the recess and the dark slot...
const PANEL1 = COVER1 + 0.28;                 // [R] ...and ends just beyond the rails
const TOP = 2.85;           // [R] outer face of the rails and side blocks above the pin line: about 0.95 proud of a link
const PANEL_UP = 0.28;      // [R] the panel stands this far above the rails
const ROOF = 2.05;          // [E] underside of the cover
const LIP = -1.1;           // [R] wrist edge of the walls at the catch end (3.95 tall there, side photograph)...
const LIP_RISE = 0.5;       // [R] ...and this much shorter at 12 o'clock
const SLANT = 1.5;          // [R] the 12 o'clock end of a wall is cut back this much at the wrist edge
const WALL = 0.7;           // [E] thickness of a wall
const CORNER = 0.6;         // [R] round of a wall's wrist corner beside the catch (macro)
const RECESS = 1.75;        // [E] floor of the matt recess
const RECESS1 = COVER0 + 1.6;                 // [R] and its end
const BLOCK0 = -21.7;       // [R] the side blocks run from here...
const BLOCK1 = COVER0 - 0.14;                 // [R] ...to a hairline short of the cover
const CHEEK_R = KR - 0.35;  // [R] the thin cheeks beside the knuckles are rounded about the same centre, a little smaller
const KNUCKLE = [5.11, 7.76];                 // [R] the 6 o'clock knuckles, |x|
const PRONG = [5.11, 7.8];  // NOT IN DIMS: dims has 4.7 to 7.6, which would cut the 10.02 wide centre link between them
const PLATE = [-20.4, -16.7];                 // [R] the shield plate, along the band, without its point
const PLATE_TOP = TOP + 0.1;                  // [R] a hair proud of the side blocks
const BAR = [-23.85, -20.78];                 // [R] the rolled bar, which all but touches the last centre link
const TAB = [18.9, 22.65];  // [R] the PUSH tab, which starts under the cover
const SUNK = 0.12;          // [E] depth of the shield's matt fields

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------------------------------------------------------------
// Solids, drawn flat
// ---------------------------------------------------------------------------------------------------------------------

/** Points just inside the ends of long straight runs, and along them, so a flat face shades flat and can be bent. */
function relieve(poly, long = 0.5, inset = 0.08) {
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    out.push(a);
    if (d <= long) return;
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    out.push(at(inset / d));
    const mid = Math.floor(d / 1.4);
    for (let j = 1; j <= mid; j++) out.push(at(j / (mid + 1)));
    out.push(at(1 - inset / d));
  });
  return out;
}

const swapUV = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i)); return g; };

/** A cross-section [x, o] pushed along the band from s0 to s1, the grain along it. */
function along(section, s0, s1, { r = 0.08, edge = 0.1 } = {}) {
  const prof = relieve(roundPoly(section, r, 4)).map(([x, o]) => [-x, o]);
  const e = extrude(prof, s1 - s0, { edge, nx: Math.max(1, Math.ceil((s1 - s0) / 1.3)), center: (s0 + s1) / 2 });
  return [e.skin, e.capA, e.capB].map(g => swapUV(g.rotateZ(Q)));
}
const box = (x0, x1, s0, s1, o0, o1, opts) => along([[x0, o0], [x1, o0], [x1, o1], [x0, o1]], s0, s1, opts);

/** Geometry from loose triangles: P, N are flat lists of numbers, the UVs [u, v] already in tiles. */
function loose(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i));
  return g;
}

/**
 * Cut the triangles of a flat face across the band every `step`, so that the face can be bent. Left long, each triangle
 * would take the light at an angle of its own.
 */
function dice(g, step = 1.3) {
  const { position: p, normal: n, uv } = g.attributes, P = [], N = [], U = [];
  const at = (i) => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv.getX(i), uv.getY(i)];
  for (let t = 0; t < g.index.count; t += 3) {
    const tri = [0, 1, 2].map(k => at(g.index.getX(t + k))), ss = tri.map(v => v[1]);
    const last = Math.max(...ss);
    for (let k = Math.floor(Math.min(...ss) / step); k * step < last; k++) {
      let piece = tri;
      for (const [sign, cut] of [[1, k * step], [-1, (k + 1) * step]]) {
        const next = [];
        piece.forEach((a, i) => {
          const b = piece[(i + 1) % piece.length], da = sign * (a[1] - cut), db = sign * (b[1] - cut);
          if (da >= 0) next.push(a);
          if ((da > 0 && db < 0) || (da < 0 && db > 0)) next.push(a.map((v, c) => v + (b[c] - v) * da / (da - db)));
        });
        piece = next;
      }
      for (let i = 1; i + 1 < piece.length; i++) for (const v of [piece[0], piece[i], piece[i + 1]]) {
        P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); U.push(v[6], v[7]);
      }
    }
  }
  return loose(P, N, U);
}

/** A side profile [s, o] pushed across the band from x0 to x1, the grain round it. */
function across(profile, x0, x1, { edge = 0.1 } = {}) {
  const e = extrude(profile, x1 - x0, { edge, center: (x0 + x1) / 2 });
  const caps = [dice(e.capA), dice(e.capB)];
  return { skin: e.skin, caps, all: [e.skin, ...caps] };
}

/** A round bar across the band at (s, o), with eased ends. */
const barrel = (s, o, r, x0, x1, edge = 0.1) => across(arc(s, o, r, 0, 2 * Math.PI, 32, true), x0, x1, { edge }).all;

/** A hinge: three barrels end to end with a hair of air between them. */
const hinge = (s, o, r, half) => [barrel(s, o, r, -half, -half * 0.42), barrel(s, o, r * 0.94, -half * 0.4, half * 0.4), barrel(s, o, r, half * 0.42, half)].flat();

const mirrored = (make) => [1, -1].flatMap(m => make((a, b) => (m > 0 ? [a, b] : [-b, -a]), m));

/** Side profile of a knuckle at `end` * PIN: a half-round just past the pin, running back to |s| = `back`. */
function knuckle(end, back, { under = -KR, step = null } = {}) {
  const pts = [
    ...arc(ROUND, 0, KR, -Q, Q, 22).map(p => [p[0], p[1], 0]),
    [back, KR, 0.1],
    [back, under, 0.1],
    ...(step ? [[step[0], under, 1.2], [step[1], -KR, 1.6]] : []),
  ];
  return relieve(roundPoly(pts, 0.1, 6)).map(([s, o]) => [end * s, o]);
}

const wind = (poly, sign) => (polyArea(poly) * sign < 0 ? poly.slice().reverse() : poly);

/** A flat face at height o with holes in it, facing out (up) or to the wrist. */
function face(outline, holes, o, up = true) {
  const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  const pts = [outline, ...holes].flat(), P = [], N = [], U = [];
  for (const t of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) {
    let tri = t.map(i => pts[i]);
    if ((polyArea(tri) > 0) !== up) tri = tri.reverse();
    for (const [x, s] of tri) { P.push(x, s, o); N.push(0, 0, up ? 1 : -1); U.push(s / BRUSH_TILE, x / BRUSH_TILE); }
  }
  return dice(loose(P, N, U));
}

/** The wall between two outlines of the same number of points, at heights oa < ob, the solid to the left of travel. Grain along it, or `upright`. */
function rim(A, oa, B, ob, upright = false) {
  const n = A.length, P = [], N = [], U = [];
  const tilt = 0.7071 * Math.sign(Math.round(1e6 * (polyArea(A) - polyArea(B))));    // an eased edge: outward, or to the wrist
  const dir = A.map((a, i) => { const b = A[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  // round corners shade round, sharp ones stay sharp
  const nor = (i, j) => { const a = dir[i], b = dir[j]; if (a[0] * b[0] + a[1] * b[1] < 0.8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  let run = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, d = Math.hypot(A[j][0] - A[i][0], A[j][1] - A[i][1]);
    const na = nor(i, (i + n - 1) % n), nb = nor(i, j), k = Math.sqrt(1 - tilt * tilt);
    const put = (p, o, m, u) => { P.push(p[0], p[1], o); N.push(m[0] * k, m[1] * k, tilt); U.push(...(upright ? [o, u] : [u, o]).map(v => v / BRUSH_TILE)); };
    put(A[i], oa, na, run); put(A[j], oa, nb, run + d); put(B[j], ob, nb, run + d);
    put(A[i], oa, na, run); put(B[j], ob, nb, run + d); put(B[i], ob, na, run);
    run += d;
  }
  return loose(P, N, U);
}

/**
 * A flat part cut from plate, drawn in plan [x, s], from o0 to o1 with both faces' edges eased. `holes` go right
 * through; `sunk` ones are `depth` deep from the outer face, and their sides and floors come back separately.
 */
function plate(outer, o0, o1, { holes = [], sunk = [], depth = SUNK, bevel = 0.08, upright = false } = {}) {
  const out = wind(outer, 1), H = holes.map(h => wind(h, -1)), S = sunk.map(h => wind(h, -1));
  const inn = insetPoly(out, bevel);
  return {
    body: [
      face(inn, [...H, ...S], o1, true), face(inn, H, o0, false),
      rim(inn, o0, out, o0 + bevel), rim(out, o0 + bevel, out, o1 - bevel, upright), rim(out, o1 - bevel, inn, o1),
      ...H.map(h => rim(h, o0, h, o1)), 
    ],
    sides: S.map(h => rim(h, o1 - depth, h, o1)),
    floors: S.map(h => face(h, [], o1 - depth, true)),
  };
}

/** An open line [x, s] drawn with a pen of width w, as a closed outline. */
function stroke(line, w) {
  const side = (sign) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    let u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]];
    if (i === 0) u = v; if (i === line.length - 1) v = u;
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    const m = [-(u[1] / lu + v[1] / lv), u[0] / lu + v[0] / lv], l = m[0] * m[0] + m[1] * m[1];
    const k = sign * w / Math.max(l, 0.9);           // mitred, but never a long spike
    return [p[0] + m[0] * k, p[1] + m[1] * k];
  });
  return [...side(1), ...side(-1).reverse()];
}
const curve = (a, c, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });

// ---------------------------------------------------------------------------------------------------------------------
// Placing
// ---------------------------------------------------------------------------------------------------------------------

/** Move every point of a geometry by f(x, s, o) and turn its normals to suit (by the cofactors of f's slopes). */
function warp(g, f) {
  const p = g.attributes.position, n = g.attributes.normal, h = 1e-3;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(), m = new THREE.Vector3();
  const diff = (v, x, s, o, i) => {
    const d = [0, 0, 0]; d[i] = h;
    const q = f(x + d[0], s + d[1], o + d[2]), r = f(x - d[0], s - d[1], o - d[2]);
    return v.set(q[0] - r[0], q[1] - r[1], q[2] - r[2]).multiplyScalar(0.5 / h);
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = p.getY(i), o = p.getZ(i);
    diff(a, x, s, o, 0); diff(b, x, s, o, 1); diff(c, x, s, o, 2);
    m.set(0, 0, 0)
      .addScaledVector(t.crossVectors(b, c), n.getX(i))
      .addScaledVector(t.crossVectors(c, a), n.getY(i))
      .addScaledVector(t.crossVectors(a, b), n.getZ(i)).normalize();
    n.setXYZ(i, m.x, m.y, m.z);
    p.setXYZ(i, ...f(x, s, o));
  }
  return g;
}

/**
 * Shape a rail or block, given as `along` returns it, with f. The grain's u follows the metal as it is slanted, or each
 * triangle of the slanted part takes the light at an angle of its own.
 */
function shaped([skin, ...caps], f) {
  const p = skin.attributes.position, uv = skin.attributes.uv, was = Array.from({ length: p.count }, (_, i) => p.getY(i));
  warp(skin, f);
  was.forEach((s, i) => uv.setX(i, uv.getX(i) + (p.getY(i) - s) / BRUSH_TILE));
  return [skin, ...caps.map(g => warp(g, f))];
}

/** How a wall's wrist corner is rounded beside the catch: how far the end face is cut back at height o. */
const cornerCut = (o, lip) => { const d = clamp(o - lip, 0.02, CORNER); return CORNER - Math.sqrt(CORNER ** 2 - (CORNER - d) ** 2); };

/** The cover's walls: shorter towards 12 o'clock, cut on a slant there, and rounded at the wrist corner by the catch. */
function shapeRail(x, s, o) {
  const cut = cornerCut(o, LIP) * (1 - clamp((s - COVER0) / 2));
  const back = SLANT * clamp((TOP - 0.4 - o) / (TOP - 0.4 - LIP)) * smooth((s - COVER1 + 5) / 5);
  const rise = LIP_RISE * clamp((s - COVER0) / CLASP.cover) * clamp((1.5 - o) / (1.5 - LIP));
  return [x, s + cut - back, o + rise];
}
/** The side blocks have the same round at the corner that faces the cover. */
const shapeBlock = (x, s, o) => [x, s - cornerCut(o, LIP) * (1 - clamp((BLOCK1 - s) / 2)), o];

/** Side rail or block section: a strip of roof and a wall, or solid, with the outer bevel. m is +1 at +x, -1 at -x. */
function railSection(x0, solid, m) {
  const b = CLASP.bevel, foot = [0.12, 0.25, 0.42, CORNER].map(d => [HW, LIP + d, 0]);
  const outside = [[HW, LIP, 0.1], ...foot, [HW, TOP - b * 1.15, 0.12], [HW - b, TOP, 0.08], [x0 + 0.3, TOP, 0], [x0 + 0.08, TOP, 0], [x0, TOP, 0.02]];
  const inside = solid ? [[x0, LIP, 0.1]] : [[x0, ROOF, 0.05], [HW - WALL, ROOF, 0.15], ...foot.map(p => [HW - WALL, p[1], 0]).reverse(), [HW - WALL, LIP, 0.1]];
  const pts = [...outside, ...inside];
  return m > 0 ? pts : pts.map(([x, o, r]) => [-x, o, r]).reverse();
}

/** The speckle of a blasted ground: grey noise about 0.07 mm fine, 9 mm to the tile like the grain. */
function blastMap() {
  const n = 256, c = document.createElement('canvas'), x = c.getContext('2d'), next = rng(39);
  c.width = c.height = n;
  const d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 205 + 50 * (next() + next()) / 2; d.data.set([v, v, v, 255], 4 * i); }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export async function buildClasp({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const seam = L.seam[1];
  const axis = seam + Math.sqrt(R * R - BAND.head * BAND.head);      // height of the axis the clasp is curved about
  // x is mirrored because the outside faces down here: that keeps the frame right-handed
  const bend = (x, s, o) => [-x, (R + o) * Math.sin(s / R), axis - (R + o) * Math.cos(s / R)];

  const bins = { ti: [], blast: [], dark: [] };
  let slide = SLIDE;                                         // of the pieces being added: + with the 6 o'clock pin
  let sink = LOW;                                            // and how much lower they sit than their figures say
  /** Add geometries to a finish; `shade` is a grey for the vertex colours, or a function of (x, s, o). */
  const add = (finish, geos, shade = 1) => {
    for (const g of geos.flat(Infinity)) {
      const p = g.attributes.position;
      if (finish !== 'dark') {
        const c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) c.fill(typeof shade === 'number' ? shade : shade(p.getX(i), p.getY(i), p.getZ(i)), 3 * i, 3 * i + 3);
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      bins[finish].push(g.translate(0, slide, -sink));
    }
  };

  // --- the cover -----------------------------------------------------------------------------------------------------
  // greys: dark in under the roof, and in the corner where the rail meets the side of the raised panel
  const inside = (x, s, o) => (Math.abs(x) < CLASP.panel + 0.05 && Math.abs(o - TOP) < 0.02 ? 0.6 : Math.abs(x) < HW - WALL + 0.02 && o < ROOF + 0.02 ? 0.35 + 0.45 * clamp((0.4 - o) / 1.5) : 1);
  add('ti', mirrored((_, m) => shaped(along(railSection(CLASP.panel - 0.05, false, m), COVER0, COVER1, { edge: 0.12 }), shapeRail)), inside);
  const P = CLASP.panel;
  add('ti', along([[-P, ROOF + 0.05, 0.05], [P, ROOF + 0.05, 0.05], [P, TOP + PANEL_UP, 0.1], [-P, TOP + PANEL_UP, 0.1]], PANEL0, PANEL1, { edge: 0.12 }), inside);
  // the cross-block under the shield's point: a matt recess, then a dark slot down to the panel's end wall
  const IN = HW - WALL + 0.1;                          // it is as wide as the cover inside, so nothing shows past its ends
  add('blast', box(-IN, IN, COVER0 + 0.02, RECESS1, -0.75, RECESS));
  add('dark', box(-IN, IN, RECESS1 - 0.2, PANEL0 + 0.6, 0.5, 0.9));
  add('ti', box(-P + 0.02, P - 0.02, PANEL0 + 0.01, PANEL0 + 0.8, 0.7, ROOF + 0.3), 0.45);
  // the T-fit's five pressed slots each side, in the cover's underside: a raised lip round a dark floor
  for (let k = 0; k < 5; k++) for (const m of [1, -1]) {
    const s = -12 + 2 * k, slot = (g) => roundPoly([[-1.15 - g, -0.65 - g], [1.15 + g, -0.65 - g], [1.15 + g, 0.65 + g], [-1.15 - g, 0.65 + g]], 0.6 + g, 5).map(p => [p[0] + m * 3.1, p[1] + s]);
    add('ti', plate(slot(0.17), ROOF - 0.12, ROOF + 0.12, { holes: [slot(0)], bevel: 0.04 }).body, 0.6);
    add('dark', [face(slot(0.03), [], ROOF + 0.02, false)]);
  }

  // --- the end block at 6 o'clock ------------------------------------------------------------------------------------
  add('ti', mirrored((_, m) => shaped(along(railSection(4.96, true, m), BLOCK0, BLOCK1, { edge: 0.12 }), shapeBlock)));
  sink = 0;
  add('ti', mirrored(X => across(knuckle(-1, -BLOCK0 - 0.3, { under: LIP + 0.1 - LOW, step: [22.4, 24] }), ...X(...KNUCKLE), { edge: 0.12 }).all));
  const cheek = relieve([...arc(ROUND, 0, CHEEK_R, -Q, Q, 20), [-BLOCK0 + 0.6, CHEEK_R + 0.1], [-BLOCK0 - 0.3, 2.3 - LOW], [-BLOCK0 - 0.3, LIP - LOW], [-BLOCK0 + 1.2, LIP - LOW]].map(([s, o]) => [-s, o]));
  add('ti', mirrored(X => across(cheek, ...X(7.88, HW - 0.02), { edge: 0.18 }).all));
  // behind the hairline between a cheek and its knuckle
  const behind = [...arc(ROUND, 0, CHEEK_R - 0.25, -Q, Q, 12), [-BLOCK0 - 0.2, CHEEK_R - 0.25], [-BLOCK0 - 0.2, 0.25 - CHEEK_R]].map(([s, o]) => [-s, o]);
  add('dark', mirrored(X => across(behind, ...X(7.6, 8.0), { edge: 0.02 }).all));
  sink = LOW;
  // the channel's floor, dark in the gaps round the catch
  add('ti', box(-5.05, 5.05, -23.0, BLOCK1 - 0.02, -0.75, 1.0, { r: 0.25 }), (x, s, o) => (o > 0 ? 0.22 : 0.8));
  // behind the hairline between block and cover
  add('dark', mirrored(X => box(...X(4.9, HW - 0.35), BLOCK1 - 0.5, COVER0 + 0.5, LIP + 0.35, ROOF + 0.35)));
  add('dark', box(-4.95, 4.95, BLOCK1 - 0.6, COVER0 + 0.3, -0.6, 1.5));

  // --- the safety catch ----------------------------------------------------------------------------------------------
  const front = PLATE[1], at = (x, v) => [x, front + v];
  const tip = curve([1.58, 0], [1.35, 1.0], [0, 1.64], 14).map(p => at(...p));
  const outline = roundPoly([
    [-4.9, PLATE[0], 0.12], [4.9, PLATE[0], 0.12], [4.9, front, 0.12], [1.72, front, 0.05], ...tip.map(p => [...p, 0]),
    ...tip.slice(0, -1).reverse().map(p => [-p[0], p[1], 0]), [-1.72, front, 0.05], [-4.9, front, 0.12]], 0.1, 4);
  // the shield, measured from the plate's front edge: an engraved line round the top, three matt fields
  const soft = curve([-1.82, -2.86], [-1.84, -3.2], [-1.58, -2.97], 8), rim0 = [[-1.77, -0.45], ...soft, ...curve([-1.58, -2.97], [-0.85, -2.32], [0, -3.01], 12).slice(1)];   // its top corners are soft
  const line = [...rim0, ...rim0.slice(0, -1).reverse().map(p => [-p[0], p[1]])];
  const small = (m) => roundPoly([
    [0.28, -1.39, 0.08], [1.27, -1.39, 0.08], [1.27, -2.215, 0.05], [1.02, -2.175, 0], [0.775, -2.155, 0], [0.53, -2.175, 0], [0.28, -2.215, 0.05]], 0.05, 3).map(p => at(m * p[0], p[1]));
  const side = curve([1.26, -0.85], [1.15, 0.45], [0, 1.16], 12);
  const large = roundPoly([[-1.26, -0.91, 0.07], [1.26, -0.91, 0.07], ...side.map(p => [...p, 0]), ...side.slice(0, -1).reverse().map(p => [-p[0], p[1], 0])], 0.05, 3).map(p => at(...p));
  const shield = plate(outline, RECESS + 0.08, PLATE_TOP, { sunk: [stroke(line.map(p => at(...p)), 0.085), small(1), small(-1), large], bevel: 0.13, upright: true });
  add('ti', shield.body);
  add('ti', shield.sides, 0.4);
  const [cut, ...fields] = shield.floors;
  add('blast', [cut], 0.12);                                 // the line is a narrow cut, dark at the bottom
  add('blast', fields, 0.5);                                 // [R] the fields are clearly darker than the satin round them
  // the small tab in the gap behind the plate, then the rolled bar with its matt ends
  add('ti', box(-3.28, 3.28, PLATE[0] - 0.22, PLATE[0] + 0.3, 1.5, 2.55, { edge: 0.05 }), 0.8);
  const mid = (BAR[0] + BAR[1]) / 2, half = (BAR[1] - BAR[0]) / 2, rise = 0.42, ARC = (half * half + rise * rise) / (2 * rise), under = half * 1.02;
  const roll = [
    ...arc(mid, 2.8 + rise - ARC, ARC, Q - Math.asin(half / ARC), Q + Math.asin(half / ARC), 12).map((p, i, l) => [...p, i === 0 || i === l.length - 1 ? 0.16 : 0]),
    ...arc(mid, 1.35 + under, under, Math.PI + 0.35, 2 * Math.PI - 0.35, 14).map(p => [...p, 0])];
  const bar = across(relieve(roundPoly(roll, 0.2, 6)), -P, P, { edge: 0.12 });
  add('ti', [bar.skin]);
  add('blast', bar.caps);
  add('ti', box(-3.2, 3.2, mid - 0.4, mid + 0.4, 0.6, 1.8), 0.3);      // the stem that carries it

  // --- the T-fit link at 12 o'clock ----------------------------------------------------------------------------------
  slide = -SLIDE;
  const FOLD = 16.2;                                         // the blades' fold, which goes with the cover
  const prong = knuckle(1, 4.5, { under: -0.5, step: [20.4, 22.4] });
  sink = 0;
  add('ti', mirrored(X => across(prong, ...X(...PRONG), { edge: 0.12 }).all));
  sink = LOW;
  add('ti', box(-5.2, 5.2, 4.5, 19.5, 0.6, 1.7), 0.35);                 // the plate between them, under the cover
  add('ti', box(-5.2, 5.2, Math.max(18.6, FOLD + 0.7 + 2 * SLIDE), 22.95, -1.35, -0.42, { r: 0.15 }), 0.45);
  add('dark', box(-5.2, 5.2, 19.0, 22.7, -0.6, -0.36));
  add('ti', across(relieve(roundPoly([[TAB[0], -0.6, 0.3], [TAB[1], -0.6, 0.5], [TAB[1], 1.5, 0.6], [TAB[0], 1.5, 0.1]], 0.2, 6)), -2.38, 2.38, { edge: 0.12 }).all);
  add('ti', box(-4.75, 4.75, TAB[0], 19.75, 0, 1.4, { r: 0.2 }));      // the bar the tab grows from
  add('blast', mirrored(X => barrel(21.32, 0.1, 1.29, ...X(2.45, 4.75), 0.15)));
  add('ti', mirrored(X => [6, 14].flatMap(s => barrel(s, -0.55, 0.42, ...X(5.9, 7.0)))), 0.8);   // the pins that drop into the slots

  // a dark socket round the near end of each half's last centre link, so that no daylight shows between it and the clasp
  for (const [end, from] of [[1, 22.5], [-1, 22.7]]) {
    slide = -end * SLIDE; sink = 0;
    const cup = arc(PIN - BAND.reach, 0, KR + 0.12, Math.PI - 0.62, Math.PI + 0.62, 12);
    add('dark', across([...cup, [from, cup[cup.length - 1][1]], [from, cup[0][1]]].map(([s, o]) => [end * s, o]), -5.3, 5.3, { edge: 0.02 }).all);
  }

  // --- the blades on the wrist side ----------------------------------------------------------------------------------
  slide = SLIDE; sink = LOW;
  const BACK = -20.9;
  const slim = roundPoly([[-3, -14.4], [3, -14.4], [3, FOLD], [-3, FOLD]], 0.3, 4);
  add('ti', plate(relieve(slim, 1.5), -0.4, 0.05, { bevel: 0.08 }).body, 0.7);
  const wide = roundPoly([[-4.7, BACK, 0.3], [4.7, BACK, 0.3], [4.7, -17.4, 1.2], [6.2, -14.9, 1.2], [6.2, FOLD - 2.9, 1.0], [4.9, FOLD - 1.5, 0.6], [4.9, FOLD, 0.2], [-4.9, FOLD, 0.2], [-4.9, FOLD - 1.5, 0.6], [-6.2, FOLD - 2.9, 1.0], [-6.2, -14.9, 1.2], [-4.7, -17.4, 1.2]], 0.3, 6);
  const oval = arc(0, 0, 1, 0, 2 * Math.PI, 36, true).map(([x, s]) => [2.7 * x, -11.6 + 2.1 * s]);
  const square = roundPoly([[-2.7, 8.4], [2.7, 8.4], [2.7, 12.4], [-2.7, 12.4]], 0.4, 5);
  add('ti', plate(relieve(wide, 1.5), -1.0, -0.5, { holes: [oval, square], bevel: 0.1 }).body);
  add('ti', [hinge(-14.6, -0.2, 0.46, 3.4), hinge(FOLD, -0.5, 0.62, 5.0), hinge(BACK, -0.72, 0.58, 4.85)], 0.9);

  // --- pins in the flanks, each a bright end in a dark hole ----------------------------------------------------------
  for (const [s, o, r] of [[COVER0 + 1.9, 0.9, 0.42], [-18.3, 0.9, 0.36], [-PIN, 0, 0.42], [PIN, 0, 0.5]]) for (const m of [1, -1]) {
    slide = s > 24 ? -SLIDE : SLIDE; sink = Math.abs(s) > 24 ? 0 : LOW;
    const disc = (rr, out) => new THREE.CircleGeometry(rr, 24).rotateZ(Q).rotateY(m * Q).translate(m * ((s > 25 ? PRONG[1] : s < -25 ? HW - 0.02 : HW) + out), s, o);
    add('dark', [disc(r, 0.015)]);
    add('ti', [disc(r - 0.13, 0.03)]);
  }

  // --- bend, check, merge --------------------------------------------------------------------------------------------
  const pin = PIN - SLIDE, mid0 = pin - BAND.reach, keep = mid0 - KR - BAND.endGap;     // the last centre link's round is about |s| = mid0
  let trespass = 0, tris = 0, lo = Infinity, hi = -Infinity, far = 0;
  for (const g of Object.values(bins).flat()) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)), s = Math.abs(p.getY(i)), o = p.getZ(i);
      lo = Math.min(lo, o); hi = Math.max(hi, o); far = Math.max(far, s);
      if (x < BAND.rowCentre / 2 + 0.05 && s > keep + 0.05 && Math.hypot(Math.min(0, s - mid0), o) < KR + 0.1) trespass++;
    }
    tris += g.index.count / 3;
    warp(g, bend);
  }
  const grit = blastMap();
  const blast = F.blast.clone();
  blast.map = grit; blast.vertexColors = true;
  // A dark tongue across the slit between each knuckle and the last outer link, buried in both, as between two links.
  // It lies along that link, not along the clasp, so it is drawn straight in the watch's frame.
  const [far0, last] = L.pins.slice(-2), reach = Math.hypot(far0[0] - last[0], far0[1] - last[1]);
  const dir = [(far0[0] - last[0]) / reach, (far0[1] - last[1]) / reach], from = KR + BAND.reach - 0.5, to = from + BAND.endGap + 0.95;
  const slab = [[from, -0.35], [to, -0.35], [to, 0.35], [from, 0.35]].map(([a, c]) => [last[0] + dir[0] * a - dir[1] * c, last[1] + dir[1] * a + dir[0] * c]);
  for (const x of [5.4, -7.45]) for (const turn of [0, Math.PI]) {
    const e = extrude(slab, 2.05, { edge: 0.02, center: x + 1.025 });
    bins.dark.push(...[e.skin, e.capA, e.capB].map(g => g.rotateZ(turn)));
  }
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d1c1b, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, side: THREE.DoubleSide });
  const mats = { ti: F.tiAO, blast, dark };
  for (const [finish, geos] of Object.entries(bins)) {
    const m = new THREE.Mesh(merge(geos), mats[finish]);
    m.name = `clasp, ${finish}`; m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }

  // --- PUSH, engraved on the tab with its top towards the cover ------------------------------------------------------
  await document.fonts.load('600 40px Jost');
  const HALF = 2.1, { c, x: pen } = mmCanvas(512, HALF);
  pen.fillStyle = '#fff';
  letters(pen, 'PUSH', 0.93, { weight: 600, fit: 3.83 });
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = (M && M.maxAniso) || 8;
  const ink = new THREE.MeshStandardMaterial({ color: 0x6d6a65, metalness: 0.9, roughness: 0.75, alphaMap: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const s0 = COVER1 + 1.2 - SLIDE, w = 2.1, h = 0.62;
  const word = gridGeo(2, 5, (i, j, q) => { q[0] = w * (2 * i - 1); q[1] = s0 + h * (j / 2 - 1); q[2] = 1.515 - LOW; },
    (i, j, q) => { q[0] = 0.5 - w * (2 * i - 1) / (2 * HALF); q[1] = 0.5 - h * (j / 2 - 1) / (2 * HALF); });
  const push = new THREE.Mesh(warp(word, bend), ink);
  push.name = 'clasp, PUSH'; push.receiveShadow = true;
  group.add(push);

  if (report) {
    report.clasp = { triangles: tris, outside: +hi.toFixed(2), wristSide: +(-lo).toFixed(2), pinToPin: +(2 * BAND.head).toFixed(2), axis: +axis.toFixed(2) };
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(L.pins[L.pins.length - 1][0] - BAND.head) > 1e-6) warn(`the loop's last pin is at y ${L.pins[L.pins.length - 1][0]}, not ${BAND.head}`);
    if (trespass) warn(`${trespass} points sit where the last centre links go`);
    if (far > pin + BAND.reach + KR + 0.01) warn(`it reaches ${far.toFixed(2)} along the band, past its knuckles`);
    if (-lo > KR + 0.6) warn(`it reaches ${(-lo).toFixed(2)} into the wrist side`);
    if (tris > 50000) warn(`${tris} triangles, over the budget of 50,000`);
  }
  return { group, dispose() { tex.dispose(); grit.dispose(); } };
}
