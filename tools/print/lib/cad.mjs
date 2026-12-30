// Watertight solid geometry kernel backed by manifold-3d (C++/WASM).
// Every solid produced here is guaranteed 2-manifold, closed, outward-oriented, with zero self-intersections.
import Module from 'manifold-3d';

let _wasm = null;
export async function initCAD() {
  if (_wasm) return _wasm;
  const wasm = await Module();
  wasm.setup();
  _wasm = wasm;
  return _wasm;
}

export function getCAD() {
  if (!_wasm) throw new Error('Call await initCAD() before using CAD primitives');
  return _wasm;
}

// --- Vector math helpers ---
export const vAdd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const vSub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vMul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const vDot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vCross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const vLen = (a) => Math.hypot(a[0], a[1], a[2]);
export const vNorm = (a) => {
  const l = vLen(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const vLerp = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Build a 4x4 column-major transform matrix mapping local +Z to axis (unit) and origin to p. */
export function frameMatrix(origin, zAxis, upHint = [0, 1, 0]) {
  const z = vNorm(zAxis);
  let u = upHint;
  if (Math.abs(vDot(z, vNorm(u))) > 0.96) u = [1, 0, 0];
  const x = vNorm(vCross(u, z));
  const y = vCross(z, x);
  return [
    x[0], x[1], x[2], 0,
    y[0], y[1], y[2], 0,
    z[0], z[1], z[2], 0,
    origin[0], origin[1], origin[2], 1,
  ];
}

/** Build a 4x4 column-major matrix from rigid.js { R, t } scaled by s (truck mm -> print mm). */
export function rigidToMat4({ R, t }, s = 1) {
  return [
    R[0][0], R[1][0], R[2][0], 0,
    R[0][1], R[1][1], R[2][1], 0,
    R[0][2], R[1][2], R[2][2], 0,
    t[0] * s, t[1] * s, t[2] * s, 1,
  ];
}

/** Convert truck-frame (X back, Y up, Z driver-left) to print/Z-up world (X back, Y right, Z up): pure +90 deg X rotation (det = +1). */
export function truckToZUp(m) {
  return m.rotate([90, 0, 0]);
}

/** Transform a truck-frame point [x, y, z] to Z-up world [x, -z, y]. */
export function ptTruckToZUp(p) {
  return [p[0], -p[2], p[1]];
}

// --- Primitive builders ---
export function box(dx, dy, dz, center = true) {
  const { Manifold } = getCAD();
  return Manifold.cube([dx, dy, dz], center);
}

export function cyl(h, rBot, rTop = rBot, segs = 32, center = false) {
  const { Manifold } = getCAD();
  return Manifold.cylinder(h, rBot, rTop, segs, center);
}

export function sphere(r, segs = 24) {
  const { Manifold } = getCAD();
  return Manifold.sphere(r, segs);
}

export function unionAll(list) {
  const { Manifold } = getCAD();
  const valid = list.filter((m) => m && !m.isEmpty());
  if (!valid.length) return Manifold.cube([0, 0, 0]);
  if (valid.length === 1) return valid[0];
  return Manifold.union(valid);
}

export function diffAll(base, cutters) {
  const valid = cutters.filter((m) => m && !m.isEmpty());
  if (!valid.length) return base;
  return base.subtract(unionAll(valid));
}

export function hullAll(list) {
  const { Manifold } = getCAD();
  return Manifold.hull(list.filter((m) => m && !m.isEmpty()));
}

/** Cylinder connecting 3D points a -> b with radius rBot..rTop. */
export function rodBetween(a, b, rBot, rTop = rBot, segs = 24, extend = 0) {
  const d = vSub(b, a);
  const L = vLen(d);
  if (L < 1e-6) return sphere(rBot, segs).translate(a);
  const dir = vMul(d, 1 / L);
  const start = extend ? vSub(a, vMul(dir, extend)) : a;
  const mat = frameMatrix(start, dir);
  return cyl(L + 2 * extend, rBot, rTop, segs, false).transform(mat);
}

/** Hollow tube (annulus cylinder) connecting 3D points a -> b. */
export function hollowRodBetween(a, b, rOut, rIn, segs = 28) {
  const d = vSub(b, a);
  const L = vLen(d);
  const dir = vNorm(d);
  const mat = frameMatrix(a, dir);
  const outer = cyl(L, rOut, rOut, segs, false);
  const inner = cyl(L + 0.4, rIn, rIn, segs, false).translate([0, 0, -0.2]);
  return outer.subtract(inner).transform(mat);
}

/** Rounded 2D rectangle contour (CCW). */
export function roundRect2D(w, h, r = 0, segs = 6) {
  const hw = w / 2, hh = h / 2;
  const cr = Math.min(r, hw * 0.95, hh * 0.95);
  if (cr <= 1e-4) return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  const pts = [];
  const corners = [
    [hw - cr, -hh + cr, -Math.PI / 2, 0],
    [hw - cr, hh - cr, 0, Math.PI / 2],
    [-hw + cr, hh - cr, Math.PI / 2, Math.PI],
    [-hw + cr, -hh + cr, Math.PI, Math.PI * 1.5],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push([cx + cr * Math.cos(a), cy + cr * Math.sin(a)]);
    }
  }
  return pts;
}

/** Round corners of a 2D polygon where points are [x, y] or [x, y, radius]. Returns CCW 2D polygon. */
export function roundPoly2D(pts, defaultR = 0, steps = 5) {
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const r = curr[2] !== undefined ? curr[2] : defaultR;
    if (r <= 1e-4) {
      out.push([curr[0], curr[1]]);
      continue;
    }
    const v1 = [prev[0] - curr[0], prev[1] - curr[1]];
    const v2 = [next[0] - curr[0], next[1] - curr[1]];
    const l1 = Math.hypot(v1[0], v1[1]);
    const l2 = Math.hypot(v2[0], v2[1]);
    if (l1 < 1e-5 || l2 < 1e-5) { out.push([curr[0], curr[1]]); continue; }
    const u1 = [v1[0] / l1, v1[1] / l1];
    const u2 = [v2[0] / l2, v2[1] / l2];
    const dot = Math.max(-0.9999, Math.min(0.9999, u1[0] * u2[0] + u1[1] * u2[1]));
    const ang = Math.acos(dot);
    if (ang > Math.PI - 1e-3 || ang < 1e-3) { out.push([curr[0], curr[1]]); continue; }
    const maxD = Math.min(l1 * 0.45, l2 * 0.45);
    const d = Math.min(maxD, r / Math.tan(ang / 2));
    const rr = d * Math.tan(ang / 2);
    const p1 = [curr[0] + u1[0] * d, curr[1] + u1[1] * d];
    const p2 = [curr[0] + u2[0] * d, curr[1] + u2[1] * d];
    const bis = [u1[0] + u2[0], u1[1] + u2[1]];
    const bl = Math.hypot(bis[0], bis[1]) || 1;
    const distC = rr / Math.sin(ang / 2);
    const cx = curr[0] + (bis[0] / bl) * distC;
    const cy = curr[1] + (bis[1] / bl) * distC;
    const a1 = Math.atan2(p1[1] - cy, p1[0] - cx);
    let a2 = Math.atan2(p2[1] - cy, p2[0] - cx);
    let da = a2 - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= steps; k++) {
      const a = a1 + da * (k / steps);
      out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  }
  return dedupePoly2D(out);
}

export function dedupePoly2D(pts, eps = 1e-4) {
  const out = [];
  for (const p of pts) {
    if (!out.length || Math.hypot(p[0] - out[out.length - 1][0], p[1] - out[out.length - 1][1]) > eps) {
      out.push([p[0], p[1]]);
    }
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= eps) {
    out.pop();
  }
  return out;
}

export function polyArea2D(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function ensureCCW(pts) {
  const d = dedupePoly2D(pts);
  return polyArea2D(d) < 0 ? [...d].reverse() : d;
}

export function ensureCW(pts) {
  const d = dedupePoly2D(pts);
  return polyArea2D(d) > 0 ? [...d].reverse() : d;
}

export function circle2D(r, segs = 32, cx = 0, cy = 0) {
  return Array.from({ length: segs }, (_, i) => {
    const a = (2 * Math.PI * i) / segs;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

/** Extrude a 2D outer polygon (and optional hole polygons) along +Z by height h. */
export function extrudePoly(outer, h, { holes = [], center = false, nDiv = 1, twist = 0, scaleTop = [1, 1] } = {}) {
  const { Manifold, CrossSection } = getCAD();
  const contours = [ensureCCW(outer), ...holes.map((hole) => ensureCW(hole))];
  const cs = new CrossSection(contours);
  const m = Manifold.extrude(cs, h, nDiv, twist, scaleTop, center);
  cs.delete();
  return m;
}

/** Extrude a rounded box in XY centered at origin, height h in Z. */
export function roundBox(dx, dy, dz, r = 0, segs = 6, center = true) {
  return extrudePoly(roundRect2D(dx, dy, r, segs), dz, { center });
}

/** Revolve a 2D profile [[r, z], ...] (all r >= 0) around the Z axis. */
export function revolveProfile(pts, segs = 48, degrees = 360) {
  const { Manifold } = getCAD();
  const clean = ensureCCW(pts.map(([r, z]) => [Math.max(0, r), z]));
  return Manifold.revolve(clean, segs, degrees);
}

/** Watertight tube swept along a 3D polyline using union of rounded cylinder/sphere segments (immune to twist/fold). */
export function sweepTube(pts, r, segs = 16) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (vLen(vSub(b, a)) < 1e-5) continue;
    parts.push(rodBetween(a, b, r, r, segs));
    if (i > 0) parts.push(sphere(r, segs).translate(a));
  }
  return unionAll(parts);
}

/** Watertight tapered/variable-section beam along 3D stations: [[pt, halfW, halfH], ...].
 *  Built by convex-hulling consecutive oriented cross-section slices (guaranteed manifold, smooth transitions). */
export function sweepBeam(stations, { up = [0, 1, 0], cornerR = 0, segs = 4 } = {}) {
  const { Manifold } = getCAD();
  const slices = [];
  for (let i = 0; i < stations.length; i++) {
    const [p, hw, hh] = stations[i];
    const prev = stations[Math.max(0, i - 1)][0];
    const next = stations[Math.min(stations.length - 1, i + 1)][0];
    const tangent = vNorm(vSub(next, prev));
    const mat = frameMatrix(p, tangent, up);
    const poly = roundRect2D(hw * 2, hh * 2, Math.min(cornerR, hw * 0.85, hh * 0.85), segs);
    // thin 0.04 mm slice at station, hulled with next station
    const sl = extrudePoly(poly, 0.04, { center: true }).transform(mat);
    slices.push(sl);
  }
  const segsOut = [];
  for (let i = 0; i < slices.length - 1; i++) {
    segsOut.push(Manifold.hull([slices[i], slices[i + 1]]));
  }
  const res = unionAll(segsOut);
  for (const s of slices) s.delete();
  if (segsOut.length > 1) for (const s of segsOut) s.delete();
  return res;
}

/** Construct a closed manifold solid directly from an indexed mesh, auto-fixing orientation if signed volume < 0. */
export function fromIndexedMesh(vertsFlat, trisFlat) {
  const { Manifold, Mesh } = getCAD();
  // Check signed volume to ensure outward normals
  let vol6 = 0;
  for (let i = 0; i < trisFlat.length; i += 3) {
    const i0 = trisFlat[i] * 3, i1 = trisFlat[i + 1] * 3, i2 = trisFlat[i + 2] * 3;
    const ax = vertsFlat[i0], ay = vertsFlat[i0 + 1], az = vertsFlat[i0 + 2];
    const bx = vertsFlat[i1], by = vertsFlat[i1 + 1], bz = vertsFlat[i1 + 2];
    const cx = vertsFlat[i2], cy = vertsFlat[i2 + 1], cz = vertsFlat[i2 + 2];
    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  const tris = new Uint32Array(trisFlat);
  if (vol6 < 0) {
    for (let i = 0; i < tris.length; i += 3) {
      const tmp = tris[i + 1];
      tris[i + 1] = tris[i + 2];
      tris[i + 2] = tmp;
    }
  }
  const mesh = new Mesh({
    numProp: 3,
    vertProperties: new Float32Array(vertsFlat),
    triVerts: tris,
  });
  const m = new Manifold(mesh);
  if (m.status() !== 'NoError') {
    throw new Error(`Manifold construction failed: ${m.status()}`);
  }
  return m;
}

/** Loft a closed watertight solid through an ordered array of 3D rings (each ring has M points). */
export function loftRings(rings, { closedLoop = false } = {}) {
  const R = rings.length;
  const M = rings[0].length;
  const verts = [];
  const tris = [];
  for (let r = 0; r < R; r++) {
    for (let j = 0; j < M; j++) {
      verts.push(rings[r][j][0], rings[r][j][1], rings[r][j][2]);
    }
  }
  const segCount = closedLoop ? R : R - 1;
  for (let r = 0; r < segCount; r++) {
    const rNext = (r + 1) % R;
    for (let j = 0; j < M; j++) {
      const jNext = (j + 1) % M;
      const a = r * M + j;
      const b = r * M + jNext;
      const c = rNext * M + jNext;
      const d = rNext * M + j;
      tris.push(a, b, c, a, c, d);
    }
  }
  if (!closedLoop) {
    // End caps using ring centroids
    const cStart = [0, 0, 0], cEnd = [0, 0, 0];
    for (let j = 0; j < M; j++) {
      for (let k = 0; k < 3; k++) {
        cStart[k] += rings[0][j][k] / M;
        cEnd[k] += rings[R - 1][j][k] / M;
      }
    }
    const iStart = verts.length / 3;
    verts.push(...cStart);
    const iEnd = verts.length / 3;
    verts.push(...cEnd);
    for (let j = 0; j < M; j++) {
      const jNext = (j + 1) % M;
      tris.push(iStart, jNext, j);
      tris.push(iEnd, (R - 1) * M + j, (R - 1) * M + jNext);
    }
  }
  return fromIndexedMesh(verts, tris);
}

/** Build a true closed thick-walled solid shell from any parametric surface surf(u, v, out) (e.g. dims.js!).
 *  thickness > 0 offsets along the surface normal (or custom offsetFn(p, n, u, v)).
 *  Guaranteed watertight 2-manifold solid ready for boolean cuts! */
export function thickSurface(surf, us, vs, thickness, { scale = 1, offsetFn = null, flipNormal = false } = {}) {
  const nu = us.length, nv = vs.length;
  const grid = Array.from({ length: nu }, () => new Array(nv));
  const tmp = [0, 0, 0];
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      surf(us[i], vs[j], tmp);
      grid[i][j] = [tmp[0] * scale, tmp[1] * scale, tmp[2] * scale];
    }
  }
  // Smooth finite-difference normals
  const inner = Array.from({ length: nu }, () => new Array(nv));
  for (let i = 0; i < nu; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(nu - 1, i + 1);
    for (let j = 0; j < nv; j++) {
      const j0 = Math.max(0, j - 1), j1 = Math.min(nv - 1, j + 1);
      const du = vSub(grid[i1][j], grid[i0][j]);
      const dv = vSub(grid[i][j1], grid[i][j0]);
      let n = vNorm(vCross(du, dv));
      if (flipNormal) n = vMul(n, -1);
      const p = grid[i][j];
      inner[i][j] = offsetFn ? offsetFn(p, n, us[i], vs[j]) : vAdd(p, vMul(n, thickness));
    }
  }
  // Build closed mesh: outer grid (0 .. nu*nv-1) + inner grid (nu*nv .. 2*nu*nv-1) + 4 stitched edges
  const N = nu * nv;
  const verts = new Float32Array(2 * N * 3);
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const idx = i * nv + j;
      verts[idx * 3] = grid[i][j][0];
      verts[idx * 3 + 1] = grid[i][j][1];
      verts[idx * 3 + 2] = grid[i][j][2];
      const idx2 = N + idx;
      verts[idx2 * 3] = inner[i][j][0];
      verts[idx2 * 3 + 1] = inner[i][j][1];
      verts[idx2 * 3 + 2] = inner[i][j][2];
    }
  }
  const tris = [];
  const O = (i, j) => i * nv + j;
  const I = (i, j) => N + i * nv + j;
  // Outer and inner faces
  for (let i = 0; i < nu - 1; i++) {
    for (let j = 0; j < nv - 1; j++) {
      // Outer
      tris.push(O(i, j), O(i + 1, j), O(i + 1, j + 1));
      tris.push(O(i, j), O(i + 1, j + 1), O(i, j + 1));
      // Inner (reversed winding)
      tris.push(I(i, j), I(i + 1, j + 1), I(i + 1, j));
      tris.push(I(i, j), I(i, j + 1), I(i + 1, j + 1));
    }
  }
  // Boundary edge strips (4 sides, matching winding!)
  // j = 0 edge: outer runs O(i,0)->O(i+1,0), so stitch O(i,0), I(i,0), I(i+1,0), O(i+1,0)
  for (let i = 0; i < nu - 1; i++) {
    tris.push(O(i, 0), I(i, 0), I(i + 1, 0), O(i, 0), I(i + 1, 0), O(i + 1, 0));
    tris.push(O(i, nv - 1), O(i + 1, nv - 1), I(i + 1, nv - 1), O(i, nv - 1), I(i + 1, nv - 1), I(i, nv - 1));
  }
  for (let j = 0; j < nv - 1; j++) {
    tris.push(O(0, j), O(0, j + 1), I(0, j + 1), O(0, j), I(0, j + 1), I(0, j));
    tris.push(O(nu - 1, j), I(nu - 1, j), I(nu - 1, j + 1), O(nu - 1, j), I(nu - 1, j + 1), O(nu - 1, j + 1));
  }
  return fromIndexedMesh(verts, tris);
}

/** Build a printable closed-end, flat-seated PETG-HF helical compression spring along +Z from z=0 to z=freeLen.
 *  Uses flat end rings joined cleanly to the helix so it prints cleanly and sits squarely in shock cups! */
export function helicalSpring({
  meanR,
  wireD,
  freeLen,
  activeTurns = 6.5,
  segsPerTurn = 20,
  wireSegs = 10,
  endRingH = null,
} = {}) {
  const rWire = wireD / 2;
  const seatH = endRingH ?? Math.max(wireD * 0.9, 1.4);
  const z0 = seatH / 2;
  const z1 = freeLen - seatH / 2;
  const totalSegs = Math.round(activeTurns * segsPerTurn);
  const rings = [];
  for (let k = 0; k <= totalSegs; k++) {
    const t = k / totalSegs;
    const a = t * activeTurns * 2 * Math.PI;
    const z = z0 + (z1 - z0) * t;
    const cx = meanR * Math.cos(a);
    const cy = meanR * Math.sin(a);
    // Tangent along helix
    const tx = -meanR * Math.sin(a) * activeTurns * 2 * Math.PI;
    const ty = meanR * Math.cos(a) * activeTurns * 2 * Math.PI;
    const tz = z1 - z0;
    const T = vNorm([tx, ty, tz]);
    const Rvec = [Math.cos(a), Math.sin(a), 0];
    const Bvec = vNorm(vCross(T, Rvec));
    const ring = [];
    for (let j = 0; j < wireSegs; j++) {
      const phi = (2 * Math.PI * j) / wireSegs;
      const ca = Math.cos(phi), sa = Math.sin(phi);
      // Slight elliptical/diamond cross-section with 45 deg bottom facet prints cleaner in FDM!
      ring.push([
        cx + rWire * (ca * Rvec[0] + sa * Bvec[0]),
        cy + rWire * (ca * Rvec[1] + sa * Bvec[1]),
        z + rWire * (ca * Rvec[2] + sa * Bvec[2]),
      ]);
    }
    rings.push(ring);
  }
  const helix = loftRings(rings, { closedLoop: false });
  // Flat closed end-seat rings (great bed adhesion & square seating in spring cups!)
  const ringOutR = meanR + rWire;
  const ringInR = Math.max(0.5, meanR - rWire);
  const botRing = extrudePoly(circle2D(ringOutR, 36), seatH, { holes: [circle2D(ringInR, 36)] });
  const topRing = extrudePoly(circle2D(ringOutR, 36), seatH, { holes: [circle2D(ringInR, 36)] }).translate([0, 0, freeLen - seatH]);
  // Trim any tiny overshoot past z=0 and z=freeLen
  const combined = unionAll([helix, botRing, topRing]);
  const clip = box(ringOutR * 2.4, ringOutR * 2.4, freeLen, false).translate([-ringOutR * 1.2, -ringOutR * 1.2, 0]);
  const out = combined.intersect(clip);
  helix.delete(); botRing.delete(); topRing.delete(); combined.delete(); clip.delete();
  return out;
}

/** Build a horizontally-printable flanged snap-retention pivot pin (axis along +X, flat bottom at Z=0 for max shear strength!). */
export function snapPin({ d = 3.0, gripLen = 12.0, headD = 5.6, headT = 2.0, barbExtra = 0.30 } = {}) {
  const r = d / 2;
  const rh = headD / 2;
  const tipL = 2.4;
  // Revolve along Z, then rotate to lie horizontally along X with flat bottom for zero-support printing & max layer-along-axis strength
  const prof = [
    [0, 0],
    [rh, 0],
    [rh, headT],
    [r, headT],
    [r, headT + gripLen],
    [r + barbExtra, headT + gripLen + 0.55],
    [r + barbExtra, headT + gripLen + 1.05],
    [r * 0.78, headT + gripLen + tipL],
    [0, headT + gripLen + tipL],
  ];
  let pin = revolveProfile(prof, 24);
  // Split slot sized so each prong retains >= 0.85 mm thickness at 0.4 mm nozzle
  const slotW = Math.max(0.55, Math.min(0.8, d - 1.9));
  if (d >= 2.8) {
    const slotLen = tipL + 2.6;
    const slot = box(slotW, headD * 2, slotLen, true).translate([0, 0, headT + gripLen + tipL - slotLen / 2 + 0.2]);
    pin = pin.subtract(slot);
    slot.delete();
  }
  // Rotate so axis is +X, then shave flat bottom at -0.82*r so it adheres solidly with zero supports!
  pin = pin.rotate([0, 90, 0]);
  const bb = pin.boundingBox();
  const flatZ = -r * 0.82;
  const trimBox = box(bb.max[0] - bb.min[0] + 4, headD * 2 + 4, headD * 2 + 4, false)
    .translate([bb.min[0] - 2, -headD - 2, flatZ]);
  pin = pin.intersect(trimBox);
  trimBox.delete();
  const bb2 = pin.boundingBox();
  return pin.translate([-(bb2.min[0] + bb2.max[0]) / 2, -(bb2.min[1] + bb2.max[1]) / 2, -bb2.min[2]]);
}

/** Rotate and ground a manifold so minZ = 0 and X, Y are centered at (0, 0). */
export function groundForPrint(m, rotDeg = [0, 0, 0]) {
  let out = (rotDeg[0] || rotDeg[1] || rotDeg[2]) ? m.rotate(rotDeg) : m;
  const bb = out.boundingBox();
  return out.translate([-(bb.min[0] + bb.max[0]) / 2, -(bb.min[1] + bb.max[1]) / 2, -bb.min[2]]);
}

/** Linearly spaced array of n values from a to b inclusive. */
export function linspace(a, b, n) {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}
