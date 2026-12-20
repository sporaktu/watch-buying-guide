// Rolex Oyster Perpetual 41 (ref. 124300-0005) Oyster bracelet: 12 solid 3-piece links (6 per half) + 2 solid end links.
// The loop itself is band.js's (solveBand); the folding Oysterclasp, from pin N of one half to pin N of the other, is clasp.js's.
//
// All three rows are brushed along the bracelet on top and underside (M.brushedAO) with polished domed/pill outer flanks
// (M.polishedAO) using true curved normals (flankGeo). Fixed links nearest the lugs (links 1–3, indices k = 0,1,2) have
// smooth polished outer flanks with NO screws; removable links nearest the clasp (links 4–6, indices k = 3,4,5) carry
// slotted screw heads on the 3 o'clock flank and plain round stub ends on the 9 o'clock flank, matching
// hodinkee_124300_bracelet_clasp_profile.jpg and bucherer_124300_0005_bracelet.png.
//
// Geometries across all links and both halves are merged by material (brushedAO, polishedAO, dark) into 3 draw calls.
// The 6 o'clock half is placed via a pure rotation of Math.PI around Z (determinant +1, never negative scale).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, merge, polyArea, polyNormals, roundPoly } from '../../kit/geo.js';
import { BAND, barsOf, bandWidth, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;
const DEG = Math.PI / 180;

// Local constants (not in band.js or dims.js), measured/informed by bucherer_124300_0005_bracelet.png & hodinkee profile:
const ROLL_TOP = 1.36;      // [R] nearly full semicircular end roll (radius ~ half of 2.84 mm link height)
const ROLL_UNDER = 1.36;    // [R] matching rounded wrist-side roll so joints read as thin curved shadows, not slots
const LONG_CROWN = 0.38;    // [R] continuous sleek convex outer arch along link length (flowing curve, no flat plate)
const INNER_ARCH = 0.14;    // [R] gentle concave wrist-side arch matching bucherer_124300_0005_bracelet.png
const EDGE_OUT = 0.36;      // [R] smooth polished quarter-round shoulder wrapping brushed top into mirror flank
const EDGE_IN = 0.16;       // [R] crisp soft edge between neighbouring brushed rows
const CROSS_CROWN_OUT = 0.13; // [R] pillow dome across outer link width (soft curved transition, not squared)
const CROSS_CROWN_MID = 0.08; // [R] gentle pillow dome across centre link width
const FLANK_BULGE = 0.075;  // [R] rounded pill bulge of polished outer flanks for smooth curved reflections
const HEAD_R = 0.48;        // [R] small slotted screw head (0.96 mm dia. = ~34% of 2.84 mm link height)
const SLOT_HALF = 0.09;     // NOT IN DIMS: half-width of small screw slot
const STUB_R = 0.40;        // NOT IN DIMS: plain round stub end radius on 9 o'clock flank
const PROUD = 0.016;        // NOT IN DIMS: slight proudness of screw head / stub past flank surface
const WASHER_R = 1.25;      // NOT IN DIMS: dark occlusion disc about each screw in the row hairline
const END_IN = 14.6;        // NOT IN DIMS: end link runs in to |y| = 14.6 (0.2 mm into case wall at lugRootY = 14.8)
const END_FLOOR = 0.14;     // NOT IN DIMS: end link underside sits above lug underside
const END_SIDE = 0.03;      // NOT IN DIMS: end link overlaps inner lug faces slightly to prevent light slits
const Y_BLEND = 17.9;       // NOT IN DIMS: where end link centre tab transitions down to full link thickness
const HANG_MAX = 1.1;       // NOT IN DIMS: max allowed tab hang below lug tip (3.4 mm lug tip vs 3.2 mm link at 42 deg)
const CLEAR_MIN = 0.1;      // NOT IN DIMS: minimum bar-to-bar clearance at solved joints
const SCREW_FIRST_K = 4;    // NOT IN DIMS: only last 2 removable links k = 4,5 (links 5–6 near clasp) show side screws

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Give a geometry a grey vertex colour from fn(vertex index). */
function paint(g, fn) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const v = fn(k);
    c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Flat-triangle geometry matching extrude()'s attribute set (indexed, position, normal, uv, color). */
function flat(tris, grey = 1) {
  const n = tris.length, pos = new Float32Array(n * 3);
  tris.forEach((p, i) => {
    pos[3 * i] = p[0];
    pos[3 * i + 1] = p[1];
    pos[3 * i + 2] = p[2];
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: n }, (_, i) => i));
  return paint(g, () => grey);
}

// ---------------------------------------------------------------------------------------------------------------------
// Side profiles, as closed anticlockwise polygons of [y, z]
// ---------------------------------------------------------------------------------------------------------------------

function arcPts(cy, cz, r, a0, a1, n, out) {
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    out.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
}

/** A sleek curved Oyster bar from y0 to y1 in its link's frame, screw line at z = 0. */
function barProfile(y0, y1, nArc = 16) {
  const q = Math.PI / 2, pts = [], mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
  const nU = 12, nT = 24;
  for (let i = 1; i < nU; i++) pts.push([y0 + ROLL_UNDER + (y1 - y0 - 2 * ROLL_UNDER) * i / nU, -DOWN]);
  arcPts(y1 - ROLL_UNDER, -DOWN + ROLL_UNDER, ROLL_UNDER, -q, 0, nArc, pts);
  arcPts(y1 - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, nArc, pts);
  for (let i = 1; i < nT; i++) pts.push([y1 - ROLL_TOP - (y1 - y0 - 2 * ROLL_TOP) * i / nT, UP]);
  arcPts(y0 + ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, q, 2 * q, nArc, pts);
  arcPts(y0 + ROLL_UNDER, -DOWN + ROLL_UNDER, ROLL_UNDER, 2 * q, 3 * q, nArc, pts);
  for (const p of pts) {
    const u = Math.min(1, Math.abs((p[0] - mid) / half));
    if (p[1] > 0) {
      // Continuous convex arc across the full outer length (no flat plate plateau in the middle).
      p[1] -= LONG_CROWN * u * u * (p[1] / UP);
    } else if (p[1] < 0) {
      // Gentle wrist-side concave bow mirroring the sleek crescent profile in bucherer_124300_0005_bracelet.png.
      p[1] += INNER_ARCH * (1 - u * u) * (-p[1] / DOWN);
    }
  }
  return pts;
}

/** Grey occlusion value in the valleys between consecutive bar ends. */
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
// Pieces
// ---------------------------------------------------------------------------------------------------------------------

/** Pill-shaped outer flank surface x(y, z) following tapering edge xOf(y). */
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

/** Polished outer flank built as concentric rings with true analytic normals. */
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

/** Orient a flat inner cap's normals perpendicular to the tapering side edge xOf(y). */
function squareCap(cap, xOf, side) {
  const p = cap.attributes.position, nrm = cap.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), slope = (xOf(y + 0.05) - xOf(y - 0.05)) / 0.1, l = Math.hypot(1, slope);
    nrm.setXYZ(i, side / l, -side * slope / l, 0);
  }
  return cap;
}

/**
 * Build a bar's brushed skin and seamless mirror-polished outer shoulder strip sharing exact boundary
 * positions and continuous vertex normals, so outer links curve softly down into mirror-polished flanks
 * with NO brushed halo around the side or screw heads (matching chk_ref_links_side.png).
 */
function roundedBarSkin(poly, shade, x0, x1, { edgeL, edgeR, arcL, arcR, crown, nx = 8, open = 0 }) {
  const n = poly.length, nor = polyNormals(poly);
  const len = [0];
  for (let i = 1; i <= n; i++) {
    const a = poly[i - 1], b = poly[i % n];
    len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const mid = poly[0][0], half = Math.max(0.1, (x1(mid) - x0(mid)) / 2);
  const eL = Math.min(edgeL, half * 0.45), eR = Math.min(edgeR, half * 0.45);
  const cols = [];
  for (let k = 0; k <= arcL; k++) {
    const a = (Math.PI / 2) * (k / arcL);
    const f = -1 + (eL / half) * (1 - Math.cos(a));
    const d = eL * (1 - Math.sin(a)) + crown * f * f;
    cols.push([f, d]);
  }
  const fA = -1 + eL / half, fB = 1 - eR / half;
  for (let k = 1; k < nx; k++) {
    const f = fA + (fB - fA) * (k / nx);
    cols.push([f, crown * f * f]);
  }
  for (let k = 0; k <= arcR; k++) {
    const a = (Math.PI / 2) * (1 - k / arcR);
    const f = 1 - (eR / half) * (1 - Math.cos(a));
    const d = eR * (1 - Math.sin(a)) + crown * f * f;
    cols.push([f, d]);
  }
  const makeStrip = (c0, c1, fullNrm, greyFn) => {
    const sub = cols.slice(c0, c1 + 1);
    const pos = (i, j, out) => {
      const [f, d] = sub[j];
      const A = x0(poly[i][0]), Bq = x1(poly[i][0]);
      out[0] = A + (Bq - A) * (f + 1) / 2;
      out[1] = poly[i][0] - nor[i][0] * d;
      out[2] = poly[i][1] - nor[i][1] * d;
    };
    const uv = (i, j, out) => {
      out[0] = len[i] / BRUSH_TILE;
      out[1] = (sub[j][0] * half) / BRUSH_TILE;
    };
    const g = gridGeo(n, sub.length, pos, uv, { closedI: true });
    if (fullNrm) {
      const N = g.attributes.normal;
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j < sub.length; j++) {
          const src = (i * cols.length + c0 + j) * 3;
          const dst = i * sub.length + j;
          N.setXYZ(dst, fullNrm[src], fullNrm[src + 1], fullNrm[src + 2]);
        }
      }
    }
    return paint(g, (k) => greyFn(Math.floor(k / sub.length) % n));
  };
  // Compute continuous normals across the full width so the brushed/polished split has zero crease.
  const full = gridGeo(n, cols.length, (i, j, out) => {
    const [f, d] = cols[j];
    const A = x0(poly[i][0]), Bq = x1(poly[i][0]);
    out[0] = A + (Bq - A) * (f + 1) / 2;
    out[1] = poly[i][0] - nor[i][0] * d;
    out[2] = poly[i][1] - nor[i][1] * d;
  }, (i, j, out) => { out[0] = 0; out[1] = 0; }, { closedI: true });
  const fullNrm = full.attributes.normal.array;
  const brushed = [], polished = [];
  if (open < 0) {
    polished.push(makeStrip(0, arcL, fullNrm, (r) => shade[r]));
    brushed.push(makeStrip(arcL, cols.length - 1, fullNrm, (r) => shade[r]));
  } else if (open > 0) {
    const cut = cols.length - 1 - arcR;
    brushed.push(makeStrip(0, cut, fullNrm, (r) => shade[r]));
    polished.push(makeStrip(cut, cols.length - 1, fullNrm, (r) => shade[r]));
  } else {
    brushed.push(makeStrip(0, cols.length - 1, fullNrm, (r) => shade[r]));
  }
  return { brushed, polished, insetLeft: eL + crown, insetRight: eR + crown };
}

/**
 * One solid bar across x0(y)..x1(y). Top and underside are brushed (braceletBrushedAO); open outer edge
 * (-1 or +1) rolls via a polished quarter-round shoulder seamlessly into the mirror-polished pill flank.
 */
function bar(poly, shade, x0, x1, { open = 0, capGrey = 0.42, crown = open ? CROSS_CROWN_OUT : CROSS_CROWN_MID, nx = 8, caps = [true, true] } = {}) {
  const q = polyArea(poly) < 0 ? poly.slice().reverse() : poly;
  const sh = polyArea(poly) < 0 ? shade.slice().reverse() : shade;
  const edgeL = open < 0 ? EDGE_OUT : EDGE_IN;
  const edgeR = open > 0 ? EDGE_OUT : EDGE_IN;
  const arcL = open < 0 ? 6 : 3;
  const arcR = open > 0 ? 6 : 3;
  const { brushed, polished, insetLeft, insetRight } = roundedBarSkin(q, sh, x0, x1, { edgeL, edgeR, arcL, arcR, crown, nx, open });
  const nor = polyNormals(q);
  const openInset = open < 0 ? insetLeft : insetRight;
  const rim = q.map((p, i) => [p[0] - nor[i][0] * openInset, p[1] - nor[i][1] * openInset]);
  const surface = open ? flankSurface(rim, open < 0 ? x0 : x1, open) : null;
  if (open < 0) polished.push(flankGeo(q, insetLeft, x0, -1));
  else if (caps[0]) polished.push(paint(squareCap(extrude(q, x1(q[0][0]) - x0(q[0][0]), { edge: edgeL, crown, nx: 1, x0, x1 }).capA, x0, -1), () => capGrey));
  if (open > 0) polished.push(flankGeo(q, insetRight, x1, 1));
  else if (caps[1]) polished.push(paint(squareCap(extrude(q, x1(q[0][0]) - x0(q[0][0]), { edge: edgeR, crown, nx: 1, x0, x1 }).capB, x1, 1), () => capGrey));
  return { brushed, polished, surface };
}

/** Closed flat-faced prism for dark joint fillers, washers, and inner webs. */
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

/** Slotted screw head on the plane x = 0 facing +X. */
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
      const A = at(ra * Math.cos(a), ra * Math.sin(a), xa), Bq = at(ra * Math.cos(b), ra * Math.sin(b), xa);
      const C = at(rb * Math.cos(b), rb * Math.sin(b), xb), Dq = at(rb * Math.cos(a), rb * Math.sin(a), xb);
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

/** Plain round screw stub end on the opposite flank, facing +X at x = 0. */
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

/** Seat a screw head or stub flush against the tapering outer flank. */
function onFlank(g, side, surface) {
  const slope = (surface(0.3, 0) - surface(-0.3, 0)) / 0.6;
  g.rotateZ((side < 0 ? Math.PI : 0) + Math.atan(-slope));
  return g.translate(surface(0, 0), 0, 0);
}

/** Both faces of a thin dark occlusion disc about the screw axis, in the plane x. */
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
// Joint clearance checks & dark tongue fillers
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
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inb = !inb;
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
// Solid end link
// ---------------------------------------------------------------------------------------------------------------------

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (xs[m] <= x) lo = m; else hi = m;
  }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

function endLinkProfiles(o = B) {
  const depth = o.topGap + UP;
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
    const a = pt(s - 0.01, 0), b = pt(s + 0.01, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const q = Math.PI / 2, nArc = 12;
  const arcSV = (sc, vc, r, a0, a1, out) => {
    for (let i = 0; i <= nArc; i++) {
      const a = a0 + (a1 - a0) * i / nArc;
      out.push(pt(sc + r * Math.cos(a), vc + r * Math.sin(a)));
    }
  };
  const topIn = (sFrom, out) => {
    const n = Math.ceil((sFrom - sIn) / 0.22);
    for (let i = 1; i <= n; i++) out.push(pt(sFrom + (sIn - sFrom) * i / n, UP));
  };
  const yIn = pt(sIn, UP)[0];

  // Centre tab running past lug tips to hold screw 0 (tucked up gently to match link 0's INNER_ARCH).
  const sT = P / 4 - GAP / 2, tab = [];
  const sUnder = -0.6, tabRoll = ROLL_UNDER - INNER_ARCH;
  for (let y = yIn; y < Y_BLEND - 0.01; y += (Y_BLEND - yIn) / 10) tab.push([y, floor(y)]);
  const p1 = [Y_BLEND, floor(Y_BLEND)], p2 = pt(sUnder, -DOWN + INNER_ARCH), d2 = dir(sUnder);
  const chord = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
  const t1 = [chord, (floor(Y_BLEND + 0.05) - floor(Y_BLEND - 0.05)) / 0.1 * chord];
  const t2 = [d2[0] * chord, d2[1] * chord];
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const h1 = 2 * t ** 3 - 3 * t * t + 1, h2 = t ** 3 - 2 * t * t + t;
    const h3 = -2 * t ** 3 + 3 * t * t, h4 = t ** 3 - t * t;
    tab.push([
      h1 * p1[0] + h2 * t1[0] + h3 * p2[0] + h4 * t2[0],
      h1 * p1[1] + h2 * t1[1] + h3 * p2[1] + h4 * t2[1],
    ]);
  }
  for (let i = 0; i < 4; i++) tab.push(pt(sUnder + (sT - tabRoll - sUnder) * i / 4, -DOWN + INNER_ARCH));
  arcSV(sT - tabRoll, -DOWN + INNER_ARCH + tabRoll, tabRoll, -q, 0, tab);
  arcSV(sT - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, tab);
  topIn(sT - ROLL_TOP, tab);

  // Outer shoulders stopping a quarter pitch behind screw 0
  const sO = -P / 4 - GAP / 2;
  let vB = -DOWN;
  while (vB > -4 && pt(sO, vB)[1] > floor(pt(sO, vB)[0])) vB -= 0.005;
  const corner = pt(sO, vB), raw = [];
  for (let y = yIn; y < corner[0] - 1.0; y += (corner[0] - 1.0 - yIn) / 10) raw.push([y, floor(y), 0]);
  raw.push([corner[0], corner[1], 0.4]);
  const top = [];
  arcSV(sO - ROLL_TOP, UP - ROLL_TOP, ROLL_TOP, 0, q, top);
  topIn(sO - ROLL_TOP, top);
  for (const p of top) raw.push([p[0], p[1], 0]);
  const shoulder = roundPoly(raw, 0, 8);

  return {
    tab: { poly: tab, ends: [{ e: pt(sT, 0), d: dir(sT) }] },
    shoulder: { poly: shoulder, ends: [{ e: pt(sO, 0), d: dir(sO) }] },
    pin: pt(0, 0),
  };
}

function endLinkGeometry(prof) {
  const rows = rowsAt(B.widthLug);
  const xc = rows[1].x1, xo = D.lugGap / 2 + END_SIDE;
  const brushed = [], polished = [];
  const add = (g) => { brushed.push(...g.brushed); polished.push(...g.polished); };
  const shT = prof.tab.poly.map(p => valleyShade(p, prof.tab.ends));
  const shS = prof.shoulder.poly.map(p => valleyShade(p, prof.shoulder.ends));
  add(bar(prof.tab.poly, shT, () => -xc, () => xc, { capGrey: 0.5 }));
  add(bar(prof.shoulder.poly, shS, () => -xo, () => -xc, { caps: [true, false] }));
  add(bar(prof.shoulder.poly, shS, () => xc, () => xo, { caps: [false, true] }));
  return { brushed: merge(brushed), polished: merge(polished) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------------------------------------------------

function linkProfiles() {
  const b = barsOf(0);
  return {
    outer: barProfile(b.outer[0] + GAP / 2, b.outer[1] - GAP / 2),
    centre: barProfile(b.centre[0] + GAP / 2, b.centre[1] - GAP / 2),
  };
}

/**
 * Geometry of link k in its own frame.
 * hasScrews: true for removable links nearest the clasp (k >= SCREW_FIRST_K), false for fixed links near lugs.
 * headSide: +1 (3 o'clock on 12h half) or -1 (3 o'clock on 6h half rotated PI around Z).
 */
function linkGeometry(k, prof, tongues, hasScrews, headSide) {
  const s0 = k * P;
  const at = (y) => rowsAt(bandWidth(s0 + y));
  const brushed = [], polished = [], dark = [], surface = {};
  const ends = (poly) => {
    let lo = Infinity, hi = -Infinity;
    for (const p of poly) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    return [{ e: [lo, 0], d: [-1, 0] }, { e: [hi, 0], d: [1, 0] }];
  };
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? prof.centre : prof.outer;
    const e = ends(poly), shade = poly.map(p => valleyShade(p, e));
    const g = bar(poly, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, { open: i === 0 ? -1 : i === 2 ? 1 : 0 });
    brushed.push(...g.brushed);
    polished.push(...g.polished);
    if (g.surface) surface[i === 0 ? -1 : 1] = g.surface;
  }
  // Only removable links near the clasp show slotted screw heads on 3 o'clock & plain stubs on 9 o'clock.
  if (hasScrews) {
    const head = screwHead((0.35 + 1.9 * k) % Math.PI);
    const stub = screwStub();
    polished.push(onFlank(head.steel, headSide, surface[headSide]), onFlank(stub.steel, -headSide, surface[-headSide]));
    dark.push(onFlank(head.dark, headSide, surface[headSide]), onFlank(stub.dark, -headSide, surface[-headSide]));
  }
  // Dark discs + strips across the hairlines at screw k (hidden inside the bars at all bend angles).
  const r0 = at(0);
  const strip = [[-2, -0.3], [2, -0.3], [2, 0.3], [-2, 0.3]];
  const disc = (x) => merge([flat(washer(x), 0.06), prism(strip, x - 0.012, x + 0.012, 0.06)]);
  dark.push(disc((r0[0].x1 + r0[1].x0) / 2), disc((r0[1].x1 + r0[2].x0) / 2));
  // Dark web inside the link shutting the two longitudinal hairlines between its three bars.
  const web = [[P / 4 + 0.8, -1.0], [3 * P / 4 - 0.8, -1.0], [3 * P / 4 - 0.8, 0.95], [P / 4 + 0.8, 0.95]];
  const rm = at(P / 2);
  dark.push(
    prism(web, rm[0].x1 - 0.4, rm[1].x0 + 0.4, 0.06),
    prism(web, rm[1].x1 - 0.4, rm[2].x0 + 0.4, 0.06),
  );
  for (const t of tongues) {
    const r = rowsAt(bandWidth(s0 + t.poly[0][0]))[t.row];
    dark.push(prism(t.poly, r.x0 + (t.row === 0 ? 0.35 : 0.25), r.x1 - (t.row === 2 ? 0.35 : 0.25), 0.06));
  }
  return { brushed: merge(brushed), polished: merge(polished), dark: merge(dark) };
}

function solveJoints(L, prof, end) {
  const N = L.pins.length - 1;
  const joints = [], byLink = Array.from({ length: N }, () => []), endTongues = [];
  const pair = (A, Bp, k, row, keep) => {
    const near = polyClear(A, Bp);
    const t = near.d > 1e-6 ? tongue(A, Bp, near) : null;
    joints.push({
      joint: k,
      row: row === 1 ? 'centre' : 'outer',
      turnDeg: +((k === 0 ? L.heading[0] - Math.atan2(end.dir0[1], end.dir0[0]) : L.heading[k] - L.heading[k - 1]) / DEG).toFixed(1),
      clearance: +near.d.toFixed(3),
      shut: !!(t && t.hidden),
    });
    if (t && t.hidden) keep.push({ poly: t.poly, row });
  };
  if (N < 1) return { joints, byLink, endTongues };
  pair(end.shoulder, place(prof.outer, L.pins[0], L.heading[0]), 0, 0, endTongues);
  pair(end.tab, place(prof.centre, L.pins[0], L.heading[0]), 0, 1, endTongues);
  for (let k = 1; k < N; k++) {
    const turn = L.heading[k] - L.heading[k - 1];
    const before = [];
    pair(prof.outer, place(prof.outer, [P, 0], turn), k, 0, before);
    pair(prof.centre, place(prof.centre, [P, 0], turn), k, 1, before);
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
    if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
  });
  return Math.round(n);
}

function transformGeo(geo, mat4) {
  const g = geo.clone();
  g.applyMatrix4(mat4);
  return g;
}

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  const warn = [];
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';

  const N = L.pins.length - 1;
  const prof = linkProfiles();
  const endProf = endLinkProfiles();
  const d0 = endProf.tab.ends[0].d;
  const J = solveJoints(L, prof, { tab: endProf.tab.poly, shoulder: endProf.shoulder.poly, dir0: d0 });

  // --- shape & clearance checks ---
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
  for (let y = END_IN; y <= 19.5; y += 0.1) {
    const t = underLugTop(y, B.topGap);
    const dz = lugTop(t[0]) - t[1];
    topMin = Math.min(topMin, dz);
    topMax = Math.max(topMax, dz);
  }
  let hangLink = 0;
  for (const [y, z] of place(prof.outer, L.pins[0], L.heading[0])) {
    if (y < D.lugTipY) hangLink = Math.max(hangLink, lugUnder(y) - z);
  }
  if (hangTab > HANG_MAX) {
    warn.push(`the end link's centre tab hangs ${hangTab.toFixed(2)} below the lugs under screw 0, more than ${HANG_MAX} (link 0's outer bars hang ${hangLink.toFixed(2)} there)`);
  }
  if (hangTab > hangLink + 0.05) warn.push('the end link\'s centre tab hangs lower than link 0 beside it');
  if (hang > 1e-6) warn.push(`the end link's shoulders hang ${hang.toFixed(3)} below the lugs`);
  if (topMin < 0.02) warn.push('the end link reaches the lug tops');

  let proud = -Infinity;
  for (const [y, z] of place(prof.outer, L.pins[0], L.heading[0])) {
    if (y < D.lugTipY) proud = Math.max(proud, z - lugTop(y));
  }

  // --- build geometry once per end link & link, then merge across both halves by material (3 draw calls) ---
  const end = endLinkGeometry(endProf);
  const rows0 = rowsAt(B.widthLug);
  const endDarkParts = [prism([[END_IN + 0.5, 0.6], [17.2, 0.6], [17.2, 3.4], [END_IN + 0.5, 3.4]], -1, 1, 0.06)];
  for (const t of J.endTongues) {
    const r = rows0[t.row];
    if (t.row === 1) {
      endDarkParts.push(prism(t.poly, r.x0 + 0.25, r.x1 - 0.25, 0.06));
    } else {
      for (const sg of [-1, 1]) {
        const a = sg < 0 ? rows0[0] : rows0[2];
        endDarkParts.push(prism(t.poly, a.x0 + (sg < 0 ? 0.35 : 0.25), a.x1 - (sg > 0 ? 0.35 : 0.25), 0.06));
      }
    }
  }
  const endDark = merge(endDarkParts);

  const brushedAll = [], polishedAll = [], darkAll = [];
  const halfMat = new THREE.Matrix4();
  const linkMat = new THREE.Matrix4();
  const rotZ = new THREE.Matrix4();
  const rotX = new THREE.Matrix4();
  const trans = new THREE.Matrix4();

  for (let h = 0; h < 2; h++) {
    // Pure rotation around Z by 0 or Math.PI (determinant +1, normals preserved, never negative scale).
    halfMat.makeRotationZ(h * Math.PI);
    // On 12h half (h=0), local +X is world +X (3 o'clock). On 6h half (h=1), local -X is world +X (3 o'clock).
    const headSide = h === 0 ? 1 : -1;

    brushedAll.push(transformGeo(end.brushed, halfMat));
    polishedAll.push(transformGeo(end.polished, halfMat));
    darkAll.push(transformGeo(endDark, halfMat));

    for (let k = 0; k < N; k++) {
      const hasScrews = k >= SCREW_FIRST_K;
      const lg = linkGeometry(k, prof, J.byLink[k], hasScrews, headSide);
      trans.makeTranslation(0, L.pins[k][0], L.pins[k][1]);
      rotX.makeRotationX(L.heading[k]);
      rotZ.copy(halfMat);
      linkMat.multiplyMatrices(rotZ, trans).multiply(rotX);

      brushedAll.push(transformGeo(lg.brushed, linkMat));
      polishedAll.push(transformGeo(lg.polished, linkMat));
      darkAll.push(transformGeo(lg.dark, linkMat));
    }
  }

  const brushedGeo = merge(brushedAll);
  const polishedGeo = merge(polishedAll);
  const darkGeo = merge(darkAll);

  // Dark occlusion material for slots, counterbores, row webs and joint tongues.
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x24262a,
    metalness: 0,
    roughness: 0.95,
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  darkMat.envMapIntensity = 0.25;

  // Guard M.* for node loopcheck where M is a Proxy returning undefined.
  if (M && M.brushedAO && M.polishedAO) {
    // Clone M.brushedAO (never mutating kit) so the 12 o'clock link reflecting env.js's overhead bank
    // retains crisp visible brushing instead of clipping flat white, while matching gassan's satin tone.
    const brushedMat = M.brushedAO.clone();
    brushedMat.name = 'braceletBrushedAO';
    brushedMat.roughness = 0.42;
    brushedMat.envMapIntensity = 0.80;
    brushedMat.normalScale = new THREE.Vector2(0.95, 0.95);
    group.add(
      mesh(brushedGeo, brushedMat, 'bracelet brushed tops and backs'),
      mesh(polishedGeo, M.polishedAO, 'bracelet polished flanks and screws'),
      mesh(darkGeo, darkMat, 'bracelet joint shadows and screw slots'),
    );
  }

  const triCount = Math.round(
    ((brushedGeo.index ? brushedGeo.index.count : brushedGeo.attributes.position.count)
      + (polishedGeo.index ? polishedGeo.index.count : polishedGeo.attributes.position.count)
      + (darkGeo.index ? darkGeo.index.count : darkGeo.attributes.position.count)) / 3,
  );

  if (report) {
    Object.assign(summary, {
      triangles: triCount,
      drawCalls: M && M.brushedAO && M.polishedAO ? 3 : 0,
      barClearanceMin: tight.clearance === Infinity ? null : tight.clearance,
      barClearanceAt: tight.clearance === Infinity ? null : `joint ${tight.joint}, ${tight.row} row, ${tight.turnDeg} deg`,
      joints: J.joints,
      screwLinks: Array.from({ length: N }, (_, k) => k).filter(k => k >= SCREW_FIRST_K).map(k => k + 1),
      endLinkTopUnderLugs: { square: B.topGap, plumbMin: +topMin.toFixed(3), plumbMax: +topMax.toFixed(3) },
      endLinkShouldersBelowLugs: +Math.max(0, hang).toFixed(3),
      endLinkTabBelowLugs: +Math.max(0, hangTab).toFixed(3),
      link0BelowLugs: +Math.max(0, hangLink).toFixed(3),
      link0AboveLugTop: +proud.toFixed(3),
      endLinkRunsInTo: END_IN,
      shapeWarnings: warn,
    });
    report.warnings.push(...warn.map(f => `bracelet: ${f}`));
  }

  return { group, loop: L };
}
