// The Rolex GMT-Master II 126720VTNR ("Sprite") three-piece solid Oyster bracelet (m126720vtnr-0001):
// articulated links and two solid end links. The loop is band.js's (solveBand); the Oysterlock clasp from pin N of one
// half to pin N of the other is clasp.js's.
//
// Finish contrast (ref. 126720VTNR Oyster bracelet — verified on front.png, three-quarter.jpg, bracelet.jpg, back.jpg):
//   - Outer rows (and end-link outer shoulders): satin-brushed along the bracelet (M.brushedAO)
//   - Centre row (and end-link centre tab):      mirror-polished top & rounded ends (M.polishedAO), SATIN-BRUSHED
//                                                wrist-facing underside (M.brushedAO) matching ref/back.jpg!
//   - Outer flanks and screw heads/stubs:        mirror-polished (M.polishedAO), true curved normals via gridGeo
//   - Internal joint fillers (tongues/webs/washers): matte dark steel shadow so zero daylight shows through any seam
//
// Pure Three.js geometry (synchronous, no DOM/canvas, safe when M is undefined) so tools/watch3d-loopcheck.mjs can run
// buildBracelet directly in Node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { BAND, ROW_FINISH, barsOf, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const DEG = Math.PI / 180;

// Local shape constants of this file (estimates read from front.png, three-quarter.jpg, bracelet.jpg, side.jpg, back.jpg):
// NOT IN DIMS:
const ROLL_TOP = 0.56;      // [E] tighter roll from bar top into end face so links read as a sleek continuous Oyster
const ROLL_UNDER = 0.84;    // [E] underside end roll radius; clears neighbouring bar ends cleanly at 28.9 deg max turn
const LONG_CROWN = 0.09;    // [E] subtle longitudinal crown along each bar's top face
const EDGE = 0.14;          // [E] crisp eased long-edge chamfer between brushed outer and polished centre rows
const CROSS_CROWN = 0.032;  // [E] slight pillow crown across each bar's width (multi-tone mirror sweep on centre row)
const FLANK_BULGE = 0.045;  // [E] outward crown on polished flanks so they reflect multiple studio tones
const HEAD_R = 0.86;        // [E] slotted screw head radius (~1.72 mm dia on 3.00 mm flank, clasp-open.jpg)
const SLOT_HALF = 0.14;     // [E] half-width of screw head slot (0.28 mm slot)
const STUB_R = 0.72;        // [E] plain round screw stub radius on opposite flank (clasp-open.jpg)
const PROUD = 0.02;         // [E] screw head & stub stand this far proud of the flank
const WASHER_R = 1.10;      // [E] dark shadow disc around each screw inside the 0.07 mm row hairline
const END_IN = 15.8;        // [E] NOT IN DIMS: inner |y| of solid end link (overlaps >= 0.2 mm into case wall under bezelBaseR=19.45)
const END_FLOOR = 0.14;     // [E] end link underside offset above lugUnder(y), keeping underside > 0 at END_IN
const END_SIDE = 0.03;      // [E] end link outer shoulders run this far into lug inner faces (x = +-10.0) for zero slit
const END_BLEND_Y = 20.0;   // [E] |y| where the end-link centre tab underside begins blending down to full link thickness
const HANG_MAX = 1.0;       // [E] max allowed projection of end-link centre tab below lug tips under screw 0
const CLEAR_MIN = 0.1;      // [E] minimum allowed clearance between consecutive bars in the same row at solved joints
const UNDERSIDE_NZ = -0.72; // [E] normal.z threshold separating wrist-facing brushed underside from polished ends/top

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Paint a grey vertex colour from fn(vertexIndex) onto geometry g. */
function paint(g, fn) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const v = fn(k);
    c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Build a flat-shaded geometry from [x, y, z] vertex triples with position, normal, uv, index, and grey vertex color. */
function flat(tris, grey = 1) {
  const n = tris.length;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[3 * i] = tris[i][0];
    pos[3 * i + 1] = tris[i][1];
    pos[3 * i + 2] = tris[i][2];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return paint(g, () => grey);
}

// ---------------------------------------------------------------------------------------------------------------------
// Side profiles in (y, z), closed anticlockwise polygons
// ---------------------------------------------------------------------------------------------------------------------

function arcPts(cy, cz, r, a0, a1, n, out) {
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    out.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
}

/** One link bar from y0 to y1 in its link frame (screw line at z = 0, +Z outward). */
function barProfile(y0, y1, o = BAND, nArc = 12) {
  const up = o.thicknessUp, down = o.thicknessDown;
  const q = Math.PI / 2, pts = [], mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
  const nU = 10, nT = 22;
  for (let i = 1; i < nU; i++) pts.push([y0 + ROLL_UNDER + (y1 - y0 - 2 * ROLL_UNDER) * i / nU, -down]);
  arcPts(y1 - ROLL_UNDER, -down + ROLL_UNDER, ROLL_UNDER, -q, 0, nArc, pts);
  arcPts(y1 - ROLL_TOP, up - ROLL_TOP, ROLL_TOP, 0, q, nArc, pts);
  for (let i = 1; i < nT; i++) pts.push([y1 - ROLL_TOP - (y1 - y0 - 2 * ROLL_TOP) * i / nT, up]);
  arcPts(y0 + ROLL_TOP, up - ROLL_TOP, ROLL_TOP, q, 2 * q, nArc, pts);
  arcPts(y0 + ROLL_UNDER, -down + ROLL_UNDER, ROLL_UNDER, 2 * q, 3 * q, nArc, pts);
  // Slight longitudinal crown on the outer top face; wrist underside stays flat.
  for (const p of pts) {
    if (p[1] > 0) {
      const u = (p[0] - mid) / half;
      p[1] -= LONG_CROWN * u * u * (p[1] / up);
    }
  }
  return pts;
}

/**
 * Ambient-occlusion grey for a profile point: 1 in the open, smoothly darkened down inside the valley between bar ends.
 * `ends` lists each end face as { e: [y, z] on the screw line, d: unit outward normal of the end }.
 */
function valleyShade(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1];
    const h = Math.abs(-(p[0] - e[0]) * d[1] + (p[1] - e[1]) * d[0]);
    if (a < -0.9 || a > 0.3) continue;
    v = Math.min(v, 1 - smooth((a + 0.9) / 0.7) * 0.72 * (1 - smooth((h - 0.35) / 1.0)));
  }
  return v;
}

// ---------------------------------------------------------------------------------------------------------------------
// Bar, flank, filler, and screw geometry builders
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Polished outer flank surface x(y, z): tracks tapering edge xOf(y) and bows outward by FLANK_BULGE in the middle of
 * the bar's length so it reflects multiple studio tones, while staying nearly flat across z so screw heads sit flush.
 */
function flankSurface(ring, xOf, side) {
  let y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of ring) {
    y0 = Math.min(y0, p[0]); y1 = Math.max(y1, p[0]);
    z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]);
  }
  return (y, z) => {
    const u = Math.min(1, Math.abs((y - (y0 + y1) / 2) / ((y1 - y0) / 2)));
    const v = Math.min(1, Math.abs((z - (z0 + z1) / 2) / ((z1 - z0) / 2)));
    return xOf(y) + side * FLANK_BULGE * (1 - u * u) * (1 - v ** 6);
  };
}

/** True curved-normal grid for a bar's polished outer flank (side = -1 or +1). */
function flankGeo(poly, inset, xOf, side, rings = 8) {
  const n = poly.length, nor = polyNormals(poly);
  const ring = poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]);
  let cy = 0, cz = 0;
  for (const p of ring) { cy += p[0] / n; cz += p[1] / n; }
  const surf = flankSurface(ring, xOf, side);
  const pos = (i, j, out) => {
    const f = 1 - j / rings;
    out[1] = cy + (ring[i][0] - cy) * f;
    out[2] = cz + (ring[i][1] - cz) * f;
    out[0] = surf(out[1], out[2]);
  };
  const t3 = [0, 0, 0];
  const uv = (i, j, out) => {
    pos(i % n, j, t3);
    out[0] = t3[1] / BRUSH_TILE;
    out[1] = t3[2] / BRUSH_TILE;
  };
  const g = gridGeo(n, rings + 1, pos, uv, { closedI: true, flip: side < 0 });
  // Analytical surface normals so the collapsed centre of the ring grid mirrors cleanly without pinching.
  const nrm = g.attributes.normal, p = g.attributes.position, h = 0.02;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const dy = (surf(y + h, z) - surf(y - h, z)) / (2 * h);
    const dz = (surf(y, z + h) - surf(y, z - h)) / (2 * h);
    const l = Math.hypot(1, dy, dz);
    nrm.setXYZ(i, side / l, -side * dy / l, -side * dz / l);
  }
  return paint(g, () => 1);
}

/** Align a flat side cap's normals perpendicular to a tapering edge x = xOf(y). */
function squareCap(cap, xOf, side) {
  const p = cap.attributes.position, nrm = cap.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const slope = (xOf(y + 0.05) - xOf(y - 0.05)) / 0.1;
    const l = Math.hypot(1, slope);
    nrm.setXYZ(i, side / l, -side * slope / l, 0);
  }
  return cap;
}

/**
 * Split a painted bar skin into wrist-facing underside triangles (brushed) and top/end triangles (polished)
 * using the vertex normal z component (-Z is wrist-facing in both link and end-link frames).
 * Preserves exact positions, curved normals, longitudinal brush UVs, and valley AO vertex colours with zero seams.
 */
function splitUnderside(skinGeo) {
  const src = skinGeo.index ? skinGeo.toNonIndexed() : skinGeo;
  const P = src.attributes.position, N = src.attributes.normal;
  const U = src.attributes.uv, C = src.attributes.color;
  const makeBucket = () => ({ pos: [], nor: [], uv: [], col: [] });
  const under = makeBucket(), over = makeBucket();
  for (let i = 0; i < P.count; i += 3) {
    const nz = (N.getZ(i) + N.getZ(i + 1) + N.getZ(i + 2)) / 3;
    const dst = nz < UNDERSIDE_NZ ? under : over;
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      dst.pos.push(P.getX(idx), P.getY(idx), P.getZ(idx));
      dst.nor.push(N.getX(idx), N.getY(idx), N.getZ(idx));
      dst.uv.push(U.getX(idx), U.getY(idx));
      dst.col.push(C.getX(idx), C.getY(idx), C.getZ(idx));
    }
  }
  const toGeo = (b) => {
    if (!b.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setIndex(Array.from({ length: b.pos.length / 3 }, (_, k) => k));
    return g;
  };
  return { brushed: toGeo(under), polished: toGeo(over) };
}

/**
 * One extruded bar spanning x0(y)..x1(y).
 *   skinFinish - 'brushed' (outer rows/shoulders) or 'polished' (centre row/tab; underside automatically brushed)
 *   open       - -1 or +1 when that side is the bracelet's outer polished flank; 0 when both sides face hairlines
 * Returns { brushed: [...], polished: [...], surface }.
 */
function bar(poly, shade, x0, x1, {
  open = 0,
  skinFinish = 'brushed',
  capGrey = 0.42,
  edge = EDGE,
  crown = CROSS_CROWN,
  nx = null,
  caps = [true, true],
} = {}) {
  const n = poly.length, mid = poly[0][0];
  const width = x1(mid) - x0(mid);
  const colsInner = nx ?? (skinFinish === 'polished' ? 8 : 6);
  const e = extrude(poly, width, { edge, crown, nx: colsInner, x0, x1 });
  const cols = e.skin.attributes.position.count / (n + 1);
  const skinGeo = paint(e.skin, (k) => shade[Math.floor(k / cols) % n]);
  const brushed = [], polished = [];
  if (skinFinish === 'polished') {
    const split = splitUnderside(skinGeo);
    if (split.brushed) brushed.push(split.brushed);
    if (split.polished) polished.push(split.polished);
  } else {
    brushed.push(skinGeo);
  }

  const inset = Math.min(edge, (width / 2) * 0.45) + crown;
  const nor = polyNormals(poly);
  const rim = poly.map((p, i) => [p[0] - nor[i][0] * inset, p[1] - nor[i][1] * inset]);
  const surface = open ? flankSurface(rim, open < 0 ? x0 : x1, open) : null;

  if (open < 0) polished.push(flankGeo(poly, inset, x0, -1));
  else if (caps[0]) polished.push(paint(squareCap(e.capA, x0, -1), () => capGrey));

  if (open > 0) polished.push(flankGeo(poly, inset, x1, 1));
  else if (caps[1]) polished.push(paint(squareCap(e.capB, x1, 1), () => capGrey));

  return { brushed, polished, surface };
}

/** Flat-shaded prism of a closed (y, z) polygon extruded from xa to xb, used for internal dark joint fillers. */
function prism(poly, xa, xb, grey = 1) {
  let q = poly;
  if (polyArea(q) < 0) q = q.slice().reverse();
  const t = [], n = q.length;
  for (let i = 0; i < n; i++) {
    const a = q[i], b = q[(i + 1) % n];
    t.push([xa, a[0], a[1]], [xb, a[0], a[1]], [xb, b[0], b[1]], [xa, a[0], a[1]], [xb, b[0], b[1]], [xa, b[0], b[1]]);
  }
  for (let i = 1; i < n - 1; i++) {
    t.push([xb, q[0][0], q[0][1]], [xb, q[i][0], q[i][1]], [xb, q[i + 1][0], q[i + 1][1]]);
    t.push([xa, q[0][0], q[0][1]], [xa, q[i + 1][0], q[i + 1][1]], [xa, q[i][0], q[i][1]]);
  }
  return flat(t, grey);
}

/** Slotted screw head facing +X at x = 0: chamfered polished half-moons + dark slot floor & counterbore ring. */
function screwHead(turn, segs = 40) {
  const steel = [], dark = [];
  const r1 = HEAD_R - 0.09, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
  const a0 = Math.asin(SLOT_HALF / r1);
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= segs / 2; i++) {
      const a = a0 + (Math.PI - 2 * a0) * i / (segs / 2);
      pts.push([r1 * Math.cos(a), sg * r1 * Math.sin(a)]);
    }
    const m = [0, sg * SLOT_HALF];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      if (sg > 0) steel.push(at(m[0], m[1], PROUD), at(p[0], p[1], PROUD), at(q[0], q[1], PROUD));
      else steel.push(at(m[0], m[1], PROUD), at(q[0], q[1], PROUD), at(p[0], p[1], PROUD));
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const ring = (ra, xa, rb, xb, list) => {
      const A = at(ra * Math.cos(a), ra * Math.sin(a), xa);
      const Bq = at(ra * Math.cos(b), ra * Math.sin(b), xa);
      const C = at(rb * Math.cos(b), rb * Math.sin(b), xb);
      const Dq = at(rb * Math.cos(a), rb * Math.sin(a), xb);
      list.push(A, Bq, C, A, C, Dq);
    };
    ring(HEAD_R, 0.004, r1, PROUD, steel);
    ring(HEAD_R + 0.08, 0.006, HEAD_R, 0.006, dark);
  }
  const f = 0.007, L = r1 * Math.cos(a0);
  dark.push(
    at(-L, -SLOT_HALF, f), at(L, -SLOT_HALF, f), at(L, SLOT_HALF, f),
    at(-L, -SLOT_HALF, f), at(L, SLOT_HALF, f), at(-L, SLOT_HALF, f),
  );
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** Plain circular screw stub on the opposite flank, facing +X at x = 0. */
function screwStub(segs = 32) {
  const steel = [], dark = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const p = (r, t, x) => [x, r * Math.cos(t), r * Math.sin(t)];
    steel.push([PROUD, 0, 0], p(STUB_R - 0.07, a, PROUD), p(STUB_R - 0.07, b, PROUD));
    steel.push(
      p(STUB_R, a, 0.004), p(STUB_R, b, 0.004), p(STUB_R - 0.07, b, PROUD),
      p(STUB_R, a, 0.004), p(STUB_R - 0.07, b, PROUD), p(STUB_R - 0.07, a, PROUD),
    );
    dark.push(
      p(STUB_R + 0.07, a, 0.006), p(STUB_R + 0.07, b, 0.006), p(STUB_R, b, 0.006),
      p(STUB_R + 0.07, a, 0.006), p(STUB_R, b, 0.006), p(STUB_R, a, 0.006),
    );
  }
  return { steel: flat(steel), dark: flat(dark, 0.06) };
}

/** Seat a +X-facing screw part flush on a tapering flank at screw axis (y = 0, z = 0). */
function onFlank(g, side, surface) {
  const slope = (surface(0.3, 0) - surface(-0.3, 0)) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(0, 0), 0, 0);
}

/** Both faces of a thin dark shadow washer around the screw axis inside a row hairline. */
function washer(x, segs = 20) {
  const t = [];
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const A = [x, WASHER_R * Math.cos(a), WASHER_R * Math.sin(a)];
    const Bq = [x, WASHER_R * Math.cos(b), WASHER_R * Math.sin(b)];
    t.push([x + 0.012, 0, 0], [A[0] + 0.012, A[1], A[2]], [Bq[0] + 0.012, Bq[1], Bq[2]]);
    t.push([x - 0.012, 0, 0], [Bq[0] - 0.012, Bq[1], Bq[2]], [A[0] - 0.012, A[1], A[2]]);
  }
  return t;
}

// ---------------------------------------------------------------------------------------------------------------------
// Planar clearance & dark-tongue checks in the (y, z) side plane
// ---------------------------------------------------------------------------------------------------------------------

function segDist(a, b, c, d) {
  const best = [Infinity, null, null];
  const toSeg = (p, s0, s1) => {
    const vx = s1[0] - s0[0], vy = s1[1] - s0[1], l2 = vx * vx + vy * vy || 1;
    const t = Math.min(1, Math.max(0, ((p[0] - s0[0]) * vx + (p[1] - s0[1]) * vy) / l2));
    return [s0[0] + vx * t, s0[1] + vy * t];
  };
  for (const [p, s0, s1, swap] of [[a, c, d, false], [b, c, d, false], [c, a, b, true], [d, a, b, true]]) {
    const q = toSeg(p, s0, s1), dd = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (dd < best[0]) { best[0] = dd; best[1] = swap ? q : p; best[2] = swap ? p : q; }
  }
  return best;
}

function inside(p, poly) {
  let inb = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inb = !inb;
  }
  return inb;
}

function polyClear(A, Bp) {
  let best = [Infinity, null, null];
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < Bp.length; j++) {
      const r = segDist(A[i], A[(i + 1) % A.length], Bp[j], Bp[(j + 1) % Bp.length]);
      if (r[0] < best[0]) best = r;
    }
  }
  const overlap = A.some(p => inside(p, Bp)) || Bp.some(p => inside(p, A));
  return { d: overlap ? 0 : best[0], a: best[1], b: best[2] };
}

const place = (poly, at, turn) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return poly.map(([y, z]) => [at[0] + y * c - z * s, at[1] + y * s + z * c]);
};

/** Thin dark tongue bridging the narrowest slit between two facing bar ends, buried cleanly inside both bars. */
function tongue(A, Bp, near) {
  let nx = near.b[0] - near.a[0], ny = near.b[1] - near.a[1];
  const l = Math.hypot(nx, ny);
  if (l < 1e-6) return null;
  nx /= l; ny /= l;
  const m = [(near.a[0] + near.b[0]) / 2, (near.a[1] + near.b[1]) / 2];
  const h = l / 2 + 0.4, w = 0.2;
  const pt = (u, v) => [m[0] + nx * u - ny * v, m[1] + ny * u + nx * v];
  const poly = [pt(-h, -w), pt(h, -w), pt(h, w), pt(-h, w)];
  return { poly, hidden: inside(poly[0], A) && inside(poly[3], A) && inside(poly[1], Bp) && inside(poly[2], Bp) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Solid end link (12 o'clock half in watch (y, z); mirrored 180 deg around Z for 6 o'clock)
// ---------------------------------------------------------------------------------------------------------------------

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m; else hi = m;
  }
  return ys[lo] + ((ys[hi] - ys[lo]) * (x - xs[lo])) / (xs[hi] - xs[lo]);
}

function endLinkProfiles(o = BAND) {
  const up = o.thicknessUp, down = o.thicknessDown, p = o.pitch, gap = o.endGap;
  const depth = o.topGap + up;
  const ys = [], ss = [];
  let prev = null, acc = 0;
  for (let y = END_IN - 0.4; y <= o.pinBaseY + 5; y += 0.02) {
    const q = underLugTop(y, depth);
    if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    ys.push(y); ss.push(acc); prev = q;
  }
  const sPin = interp(ys, ss, o.pinBaseY);
  const baseY = (s) => interp(ss, ys, s + sPin);
  const pt = (s, v) => underLugTop(baseY(s), depth - v);
  const dir = (s) => {
    const a = pt(s - 0.01, 0), b = pt(s + 0.01, 0);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const q = Math.PI / 2, nArc = 12;
  const arcSV = (sc, vc, r, a0, a1, out) => {
    for (let i = 0; i <= nArc; i++) {
      const a = a0 + ((a1 - a0) * i) / nArc;
      out.push(pt(sc + r * Math.cos(a), vc + r * Math.sin(a)));
    }
  };
  const topIn = (sFrom, out) => {
    const n = Math.ceil((sFrom - sIn) / 0.22);
    for (let i = 1; i <= n; i++) out.push(pt(sFrom + ((sIn - sFrom) * i) / n, up));
  };
  const yIn = pt(sIn, up)[0];

  // --- Mirror-polished centre tab: extends past lug tips to P/4 past screw 0 ---
  const sT = p / 4 - gap / 2, tab = [];
  const yBlend = END_BLEND_Y, sUnder = -0.6;
  for (let y = yIn; y < yBlend - 0.01; y += (yBlend - yIn) / 10) tab.push([y, floor(y)]);
  const p1 = [yBlend, floor(yBlend)], p2 = pt(sUnder, -down), d2 = dir(sUnder);
  const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [chord, ((floor(yBlend + 0.05) - floor(yBlend - 0.05)) / 0.1) * chord];
  const t2 = [d2[0] * chord, d2[1] * chord];
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const h1 = 2 * t ** 3 - 3 * t * t + 1;
    const h2 = t ** 3 - 2 * t * t + t;
    const h3 = -2 * t ** 3 + 3 * t * t;
    const h4 = t ** 3 - t * t;
    tab.push([
      h1 * p1[0] + h2 * t1[0] + h3 * p2[0] + h4 * t2[0],
      h1 * p1[1] + h2 * t1[1] + h3 * p2[1] + h4 * t2[1],
    ]);
  }
  for (let i = 0; i < 4; i++) tab.push(pt(sUnder + ((sT - ROLL_UNDER - sUnder) * i) / 4, -down));
  arcSV(sT - ROLL_UNDER, -down + ROLL_UNDER, ROLL_UNDER, -q, 0, tab);
  arcSV(sT - ROLL_TOP, up - ROLL_TOP, ROLL_TOP, 0, q, tab);
  topIn(sT - ROLL_TOP, tab);

  // --- Brushed outer shoulders: stop P/4 behind screw 0, facing link 0's outer bars ---
  const sO = -p / 4 - gap / 2;
  let vB = -down;
  while (vB > -4 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), raw = [];
  for (let y = yIn; y < corner[0] - 1.0; y += (corner[0] - 1.0 - yIn) / 10) raw.push([y, floor(y), 0]);
  raw.push([corner[0], corner[1], 0.4]);
  const top = [];
  arcSV(sO - ROLL_TOP, up - ROLL_TOP, ROLL_TOP, 0, q, top);
  topIn(sO - ROLL_TOP, top);
  for (const p0 of top) raw.push([p0[0], p0[1], 0]);
  const shoulder = roundPoly(raw, 0, 8);

  return {
    tab: { poly: tab, ends: [{ e: pt(sT, 0), d: dir(sT) }] },
    shoulder: { poly: shoulder, ends: [{ e: pt(sO, 0), d: dir(sO) }] },
    pin: pt(0, 0),
  };
}

function endLinkGeometry(prof, o = BAND) {
  const rows = rowsAt(o.widthLug, o);
  const xc = rows[1].x1, xo = D.lugGap / 2 + END_SIDE;
  const brushed = [], polished = [];
  const add = (g) => { brushed.push(...g.brushed); polished.push(...g.polished); };
  const shT = prof.tab.poly.map(p => valleyShade(p, prof.tab.ends));
  const shS = prof.shoulder.poly.map(p => valleyShade(p, prof.shoulder.ends));
  // Centre tab is mirror-polished (ROW_FINISH[1]); outer shoulders are brushed (ROW_FINISH[0/2]).
  // Meeting edge-to-edge at +-xc with eased long edges gives a tight machined groove with zero open slit behind it.
  add(bar(prof.tab.poly, shT, () => -xc, () => xc, { skinFinish: ROW_FINISH[1], capGrey: 0.5 }));
  add(bar(prof.shoulder.poly, shS, () => -xo, () => -xc, { skinFinish: ROW_FINISH[0], caps: [true, false] }));
  add(bar(prof.shoulder.poly, shS, () => xc, () => xo, { skinFinish: ROW_FINISH[2], caps: [false, true] }));
  return { brushed: merge(brushed), polished: merge(polished) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Articulated links
// ---------------------------------------------------------------------------------------------------------------------

function linkProfiles(o = BAND) {
  const b = barsOf(0, o), gap = o.endGap;
  return {
    outer: barProfile(b.outer[0] + gap / 2, b.outer[1] - gap / 2, o),
    centre: barProfile(b.centre[0] + gap / 2, b.centre[1] - gap / 2, o),
  };
}

/**
 * Geometry of link k in its own frame (+Y along chain, +Z outward, screw k at origin).
 * `headSide = -1` puts the slotted screw head on -X (9 o'clock side on 12h half; 3 o'clock side on 6h half),
 * matching clasp-open.jpg.
 */
function linkGeometry(k, prof, tongues, o = BAND, headSide = -1) {
  const p = o.pitch, s0 = k * p;
  const at = (y) => rowsAt(bandWidth(s0 + y, o), o);
  const brushed = [], polished = [], dark = [], surface = {};
  const ends = (poly) => {
    let lo = Infinity, hi = -Infinity;
    for (const pt of poly) { lo = Math.min(lo, pt[0]); hi = Math.max(hi, pt[0]); }
    return [{ e: [lo, 0], d: [-1, 0] }, { e: [hi, 0], d: [1, 0] }];
  };
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer;
    const e = ends(poly), shade = poly.map(pt => valleyShade(pt, e));
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, {
      open: i === 0 ? -1 : i === 2 ? 1 : 0,
      skinFinish: ROW_FINISH[i],
    });
    brushed.push(...g.brushed);
    polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }

  // Screw k: slotted head on headSide flank, plain circular stub on opposite flank, dark washers in both row hairlines.
  const r0 = at(0);
  const head = screwHead((0.35 + 1.9 * k) % Math.PI), stub = screwStub();
  polished.push(onFlank(head.steel, headSide, surface[headSide]), onFlank(stub.steel, -headSide, surface[-headSide]));
  dark.push(onFlank(head.dark, headSide, surface[headSide]), onFlank(stub.dark, -headSide, surface[-headSide]));

  // Dark washer + strip along screw line inside both 0.08 mm row hairlines (stays buried inside both bars at all bends).
  const strip = [[-2.0, -0.3], [2.0, -0.3], [2.0, 0.3], [-2.0, 0.3]];
  const disc = (x) => merge([flat(washer(x), 0.06), prism(strip, x - 0.012, x + 0.012, 0.06)]);
  dark.push(disc((r0[0].x1 + r0[1].x0) / 2), disc((r0[1].x1 + r0[2].x0) / 2));

  // Internal web where link k's three bars overlap (blocks daylight through both row hairlines inside the link).
  const web = [[p / 4 + 0.65, -0.88], [(3 * p) / 4 - 0.65, -0.88], [(3 * p) / 4 - 0.65, 0.85], [p / 4 + 0.65, 0.85]];
  const rm = at(p / 2);
  dark.push(prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4, 0.06), prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4, 0.06));

  // Dark tongues blocking end-to-end slits to the next link.
  for (const t of tongues) {
    const r = rowsAt(bandWidth(s0 + t.poly[0][0], o), o)[t.row];
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? 0.35 : 0.25), r.x1 - (t.row === 2 ? 0.35 : 0.25), 0.06));
  }
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Joint clearance & dark-tongue solver
// ---------------------------------------------------------------------------------------------------------------------

function solveJoints(L, prof, end, o = BAND) {
  const N = L.pins.length - 1, p = o.pitch;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const near = polyClear(A, Bp);
    const t = near.d > 1e-6 ? tongue(A, Bp, near) : null;
    const turnDeg = +((k === 0
      ? L.heading[0] - Math.atan2(end.dir0[1], end.dir0[0])
      : L.heading[k] - L.heading[k - 1]) / DEG).toFixed(1);
    joints.push({
      joint: k,
      row: row === 1 ? 'centre' : 'outer',
      turnDeg,
      clearance: +near.d.toFixed(3),
      shut: !!(t && t.hidden),
    });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  if (N < 1) return { joints, byLink, endTongues };
  // End link vs link 0 in watch (y, z)
  pair(end.shoulder, place(prof.outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(prof.centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  // Link k - 1 vs link k in link k - 1's frame (screw k at [p, 0])
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const before = [];
    pair(prof.outer, place(prof.outer, [p, 0], turn), k, 0, before);
    pair(prof.centre, place(prof.centre, [p, 0], turn), k, 1, before);
    for (const t of before) {
      byLink[k - 1].push(t);
      if (t.row === 0) byLink[k - 1].push({ poly: t.poly, row: 2 });
    }
  }
  return { joints, byLink, endTongues };
}

function triangles(root) {
  let n = 0;
  root.traverse((o) => {
    if (o.isMesh && o.geometry) {
      n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    }
  });
  return Math.round(n);
}

// ---------------------------------------------------------------------------------------------------------------------
// Main synchronous builder (Node-safe for tools/watch3d-loopcheck.mjs)
// ---------------------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, report } = {}) {
  const o = BAND;
  const { L, failures, summary } = solveBand(o);
  const warn = [];
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }

  const group = new THREE.Group();
  group.name = 'bracelet';

  const N = L.pins.length - 1;
  const prof = linkProfiles(o);
  const endProf = endLinkProfiles(o);
  const d0 = endProf.tab.ends[0].d;
  const J = solveJoints(L, prof, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly, dir0: d0 }, o);

  // --- Shape & clearance self-checks ---
  const tight = J.joints.reduce((a, j) => (j.clearance < a.clearance ? j : a), { clearance: Infinity });
  for (const j of J.joints) {
    if (j.clearance < CLEAR_MIN) warn.push(`the ${j.row} bars at joint ${j.joint} are ${j.clearance} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`the slit between the ${j.row} bars at joint ${j.joint} is not shut`);
  }
  if (Math.hypot(endProf.pin[0] - L.pins[0][0], endProf.pin[1] - L.pins[0][1]) > 0.002) {
    warn.push('the end link does not hold screw 0 where the loop starts');
  }
  let hang = 0, hangTab = 0, topMin = Infinity, topMax = -Infinity;
  for (const [y, z] of endProf.shoulder.poly) hang = Math.max(hang, lugUnder(y) - z);
  for (const [y, z] of endProf.tab.poly) if (y < D.lugTipY) hangTab = Math.max(hangTab, lugUnder(y) - z);
  for (let y = END_IN; y <= D.lugTipY - 2.0; y += 0.1) {
    const t = underLugTop(y, o.topGap);
    const dz = lugTop(t[0]) - t[1];
    topMin = Math.min(topMin, dz);
    topMax = Math.max(topMax, dz);
  }
  let hangLink = 0, proud = -Infinity;
  for (const [y, z] of place(prof.outer, L.pins[0], L.heading[0])) {
    if (y < D.lugTipY) {
      hangLink = Math.max(hangLink, lugUnder(y) - z);
      proud = Math.max(proud, z - lugTop(y));
    }
  }
  if (hangTab > HANG_MAX) {
    warn.push(`the end link's centre tab hangs ${hangTab.toFixed(2)} below the lugs under screw 0, more than ${HANG_MAX} (link 0's outer bars hang ${hangLink.toFixed(2)} there)`);
  }
  if (hangTab > hangLink + 0.05) warn.push('the end link\'s centre tab hangs lower than link 0 beside it');
  if (hang > 1e-6) warn.push(`the end link's shoulders hang ${hang.toFixed(3)} below the lugs`);
  if (topMin < 0.02) warn.push('the end link reaches the lug tops');

  const geos = [];
  for (let k = 0; k < N; k++) geos.push(linkGeometry(k, prof, J.byLink[k], o));
  const end = endLinkGeometry(endProf, o);

  const rows0 = rowsAt(o.widthLug, o);
  const endDark = [prism([[END_IN + 0.5, 0.7], [END_IN + 2.8, 0.7], [END_IN + 2.8, 3.4], [END_IN + 0.5, 3.4]], -1, 1, 0.06)];
  for (const t of J.endTongues) {
    const r = rows0[t.row];
    if (t.row === 1) {
      endDark.push(prism(t.poly, r.x0 + 0.25, r.x1 - 0.25, 0.06));
    } else {
      for (const sg of [-1, 1]) {
        const a = sg < 0 ? rows0[0] : rows0[2];
        endDark.push(prism(t.poly, a.x0 + (sg < 0 ? 0.35 : 0.25), a.x1 - (sg > 0 ? 0.35 : 0.25), 0.06));
      }
    }
  }
  const endDarkGeo = merge(endDark);

  const matBrushed = M && M.brushedAO;
  const matPolished = M && M.polishedAO;
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x24262a,
    metalness: 0,
    roughness: 0.95,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  darkMat.envMapIntensity = 0.25;

  const halves = [];
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;

    const el = new THREE.Group();
    el.name = 'end link';
    el.add(
      mesh(end.brushed, matBrushed, 'end link brushed shoulders'),
      mesh(end.polished, matPolished, 'end link polished centre tab'),
      mesh(endDarkGeo, darkMat, 'end link joint shadow'),
    );
    half.add(el);

    const links = [];
    for (let k = 0; k < N; k++) {
      const s = new THREE.Group();
      s.name = `link ${k + 1}`;
      s.add(
        mesh(geos[k].brushed, matBrushed, 'outer brushed bars'),
        mesh(geos[k].polished, matPolished, 'polished centre bar, flanks and screw'),
        mesh(geos[k].dark, darkMat, 'joint shadow'),
      );
      half.add(s);
      links.push(s);
    }
    halves.push({ half, links });
    group.add(half);
  }

  function pose(loop) {
    for (const { links } of halves) {
      links.forEach((s, k) => {
        s.position.set(0, loop.pins[k][0], loop.pins[k][1]);
        s.rotation.x = loop.heading[k];
      });
    }
  }
  pose(L);

  const dispose = () => {
    end.brushed.dispose();
    end.polished.dispose();
    endDarkGeo.dispose();
    for (const g of geos) { g.brushed.dispose(); g.polished.dispose(); g.dark.dispose(); }
    darkMat.dispose();
  };

  if (report) {
    Object.assign(summary, {
      triangles: triangles(group),
      barClearanceMin: tight.clearance === Infinity ? null : tight.clearance,
      barClearanceAt: tight.clearance === Infinity ? null : `joint ${tight.joint}, ${tight.row} row, ${tight.turnDeg} deg`,
      joints: J.joints,
      endLinkTopUnderLugs: { square: o.topGap, plumbMin: +topMin.toFixed(3), plumbMax: +topMax.toFixed(3) },
      endLinkShouldersBelowLugs: +Math.max(0, hang).toFixed(3),
      endLinkTabBelowLugs: +Math.max(0, hangTab).toFixed(3),
      link0BelowLugs: +Math.max(0, hangLink).toFixed(3),
      link0AboveLugTop: +proud.toFixed(3),
      endLinkRunsInTo: END_IN,
      shapeWarnings: warn,
    });
    report.warnings.push(...warn.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L, pose, halves, dispose };
}
