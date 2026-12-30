// Independent mesh, printability, self-intersection (BVH Möller), and assembled kinematic clearance checker.
// Reads the actual exported binary .stl and .3mf files back from disk and cross-checks with BOTH:
//   1. Independent half-edge watertight + BVH Möller triangle-triangle self-intersection checker
//   2. manifold-3d 4.0.0 C++/WASM Manifold.status() + rayCast wall thickness + minGap clearance checker
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { getCAD } from './cad.mjs';
import { PRINTER } from './config.mjs';

/** Parse a binary STL file from disk into { verts: Float32Array, tris: Uint32Array } with deduplicated vertices. */
export function readSTL(filepath) {
  const buf = readFileSync(filepath);
  if (buf.length < 84) throw new Error(`STL too small: ${filepath}`);
  const nTri = buf.readUInt32LE(80);
  if (buf.length !== 84 + nTri * 50) throw new Error(`STL byte length mismatch: ${filepath}`);
  const vMap = new Map();
  const verts = [];
  const tris = new Uint32Array(nTri * 3);
  const keyOf = (x, y, z) => `${x.toFixed(6)},${y.toFixed(6)},${z.toFixed(6)}`;
  const getIdx = (x, y, z) => {
    const k = keyOf(x, y, z);
    let idx = vMap.get(k);
    if (idx === undefined) {
      idx = verts.length / 3;
      verts.push(x, y, z);
      vMap.set(k, idx);
    }
    return idx;
  };
  let off = 84;
  for (let i = 0; i < nTri; i++) {
    off += 12; // skip facet normal
    for (let k = 0; k < 3; k++) {
      const x = buf.readFloatLE(off); off += 4;
      const y = buf.readFloatLE(off); off += 4;
      const z = buf.readFloatLE(off); off += 4;
      tris[i * 3 + k] = getIdx(x, y, z);
    }
    off += 2; // attribute byte count
  }
  return { verts: new Float32Array(verts), tris };
}

/** Exact Möller 1997 triangle-triangle intersection test for non-adjacent 3D triangles (strict interior crossing). */
function triTriIntersect(a0, a1, a2, b0, b1, b2) {
  const eps = 1e-4; // 0.1 micron in mm (above Float32 STL rounding noise)
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const norm = (u) => { const l = Math.hypot(u[0], u[1], u[2]); return l > 1e-12 ? [u[0] / l, u[1] / l, u[2] / l] : null; };

  // Unit plane of B (signed Euclidean distances in mm)
  const nB = norm(cross(sub(b1, b0), sub(b2, b0)));
  if (!nB) return false;
  const dB = -dot(nB, b0);
  const da0 = dot(nB, a0) + dB, da1 = dot(nB, a1) + dB, da2 = dot(nB, a2) + dB;
  // Require strict crossing: if all vertices are on one side (within eps), no strict piercing
  if ((da0 >= -eps && da1 >= -eps && da2 >= -eps) || (da0 <= eps && da1 <= eps && da2 <= eps)) return false;

  // Unit plane of A (signed Euclidean distances in mm)
  const nA = norm(cross(sub(a1, a0), sub(a2, a0)));
  if (!nA) return false;
  const dA = -dot(nA, a0);
  const db0 = dot(nA, b0) + dA, db1 = dot(nA, b1) + dA, db2 = dot(nA, b2) + dA;
  if ((db0 >= -eps && db1 >= -eps && db2 >= -eps) || (db0 <= eps && db1 <= eps && db2 <= eps)) return false;

  const dir = cross(nA, nB);
  const dirLen = Math.hypot(dir[0], dir[1], dir[2]);
  if (dirLen < 1e-6) return false; // nearly parallel / coplanar

  // Project intersection points along the normalized intersection line direction
  const uDir = [dir[0] / dirLen, dir[1] / dirLen, dir[2] / dirLen];
  const proj = (p) => dot(p, uDir);
  const interval = (p0, p1, p2, d0, d1, d2) => {
    const P = [p0, p1, p2];
    const D = [d0, d1, d2];
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (Math.abs(D[i]) <= eps) pts.push(proj(P[i]));
      if ((D[i] > eps && D[j] < -eps) || (D[i] < -eps && D[j] > eps)) {
        const t = D[i] / (D[i] - D[j]);
        const q = [
          P[i][0] + (P[j][0] - P[i][0]) * t,
          P[i][1] + (P[j][1] - P[i][1]) * t,
          P[i][2] + (P[j][2] - P[i][2]) * t,
        ];
        pts.push(proj(q));
      }
    }
    if (pts.length < 2) return null;
    return [Math.min(...pts), Math.max(...pts)];
  };

  const ia = interval(a0, a1, a2, da0, da1, da2);
  const ib = interval(b0, b1, b2, db0, db1, db2);
  if (!ia || !ib) return false;
  return Math.min(ia[1], ib[1]) - Math.max(ia[0], ib[0]) > 2e-3;
}

/** Spatial-grid / BVH triangle-triangle self-intersection checker (independent of manifold-3d). */
function countSelfIntersections(verts, tris) {
  const nTri = tris.length / 3;
  // Build AABB per triangle
  const minX = new Float32Array(nTri), minY = new Float32Array(nTri), minZ = new Float32Array(nTri);
  const maxX = new Float32Array(nTri), maxY = new Float32Array(nTri), maxZ = new Float32Array(nTri);
  let gMinX = Infinity, gMinY = Infinity, gMinZ = Infinity;
  let gMaxX = -Infinity, gMaxY = -Infinity, gMaxZ = -Infinity;
  for (let i = 0; i < nTri; i++) {
    const a = tris[i * 3] * 3, b = tris[i * 3 + 1] * 3, c = tris[i * 3 + 2] * 3;
    const x0 = Math.min(verts[a], verts[b], verts[c]), x1 = Math.max(verts[a], verts[b], verts[c]);
    const y0 = Math.min(verts[a + 1], verts[b + 1], verts[c + 1]), y1 = Math.max(verts[a + 1], verts[b + 1], verts[c + 1]);
    const z0 = Math.min(verts[a + 2], verts[b + 2], verts[c + 2]), z1 = Math.max(verts[a + 2], verts[b + 2], verts[c + 2]);
    minX[i] = x0; maxX[i] = x1; minY[i] = y0; maxY[i] = y1; minZ[i] = z0; maxZ[i] = z1;
    if (x0 < gMinX) gMinX = x0; if (x1 > gMaxX) gMaxX = x1;
    if (y0 < gMinY) gMinY = y0; if (y1 > gMaxY) gMaxY = y1;
    if (z0 < gMinZ) gMinZ = z0; if (z1 > gMaxZ) gMaxZ = z1;
  }

  // Recursive median-split BVH
  const indices = new Uint32Array(nTri);
  for (let i = 0; i < nTri; i++) indices[i] = i;
  const nodes = [];
  function build(start, end) {
    let bx0 = Infinity, by0 = Infinity, bz0 = Infinity;
    let bx1 = -Infinity, by1 = -Infinity, bz1 = -Infinity;
    for (let k = start; k < end; k++) {
      const i = indices[k];
      if (minX[i] < bx0) bx0 = minX[i]; if (maxX[i] > bx1) bx1 = maxX[i];
      if (minY[i] < by0) by0 = minY[i]; if (maxY[i] > by1) by1 = maxY[i];
      if (minZ[i] < bz0) bz0 = minZ[i]; if (maxZ[i] > bz1) bz1 = maxZ[i];
    }
    const id = nodes.length;
    const count = end - start;
    if (count <= 12) {
      nodes.push({ bx0, by0, bz0, bx1, by1, bz1, start, end, left: -1, right: -1 });
      return id;
    }
    const dx = bx1 - bx0, dy = by1 - by0, dz = bz1 - bz0;
    const splitVal = dx >= dy && dx >= dz ? (bx0 + bx1) / 2 : dy >= dz ? (by0 + by1) / 2 : (bz0 + bz1) / 2;
    const midArr = dx >= dy && dx >= dz ? minX : dy >= dz ? minY : minZ;
    const maxArr = dx >= dy && dx >= dz ? maxX : dy >= dz ? maxY : maxZ;
    let l = start, r = end - 1;
    while (l <= r) {
      const i = indices[l];
      if ((midArr[i] + maxArr[i]) * 0.5 < splitVal) l++;
      else { const tmp = indices[l]; indices[l] = indices[r]; indices[r] = tmp; r--; }
    }
    const mid = (l > start && l < end) ? l : (start + end) >> 1;
    nodes.push({ bx0, by0, bz0, bx1, by1, bz1, start: -1, end: -1, left: -1, right: -1 });
    nodes[id].left = build(start, mid);
    nodes[id].right = build(mid, end);
    return id;
  }
  const root = build(0, nTri);

  const overlapBox = (a, b) =>
    a.bx0 <= b.bx1 && a.bx1 >= b.bx0 && a.by0 <= b.by1 && a.by1 >= b.by0 && a.bz0 <= b.bz1 && a.bz1 >= b.bz0;
  const pt = (vi) => [verts[vi * 3], verts[vi * 3 + 1], verts[vi * 3 + 2]];

  let hits = 0;
  function testPair(i, j) {
    if (minX[i] > maxX[j] || maxX[i] < minX[j] || minY[i] > maxY[j] || maxY[i] < minY[j] || minZ[i] > maxZ[j] || maxZ[i] < minZ[j]) return;
    const ia0 = tris[i * 3], ia1 = tris[i * 3 + 1], ia2 = tris[i * 3 + 2];
    const ib0 = tris[j * 3], ib1 = tris[j * 3 + 1], ib2 = tris[j * 3 + 2];
    // Skip triangles sharing any vertex
    if (ia0 === ib0 || ia0 === ib1 || ia0 === ib2 || ia1 === ib0 || ia1 === ib1 || ia1 === ib2 || ia2 === ib0 || ia2 === ib1 || ia2 === ib2) return;
    if (triTriIntersect(pt(ia0), pt(ia1), pt(ia2), pt(ib0), pt(ib1), pt(ib2))) hits++;
  }

  function traversePair(na, nb) {
    if (hits > 50) return; // cap work once failure detected
    const A = nodes[na], B = nodes[nb];
    if (!overlapBox(A, B)) return;
    if (na === nb) {
      if (A.left < 0) {
        for (let p = A.start; p < A.end; p++) {
          for (let q = p + 1; q < A.end; q++) testPair(indices[p], indices[q]);
        }
      } else {
        traversePair(A.left, A.left);
        traversePair(A.right, A.right);
        traversePair(A.left, A.right);
      }
    } else if (A.left < 0 && B.left < 0) {
      for (let p = A.start; p < A.end; p++) {
        for (let q = B.start; q < B.end; q++) testPair(indices[p], indices[q]);
      }
    } else if (A.left < 0) {
      traversePair(na, B.left);
      traversePair(na, B.right);
    } else if (B.left < 0) {
      traversePair(A.left, nb);
      traversePair(A.right, nb);
    } else {
      traversePair(A.left, B.left);
      traversePair(A.left, B.right);
      traversePair(A.right, B.left);
      traversePair(A.right, B.right);
    }
  }
  traversePair(root, root);
  return hits;
}

/** Run full independent mesh + printability checks on a binary STL file on disk. */
export function checkSTLFile(filepath, { checkSelfIntersect = true, minWallTarget = 0.85 } = {}) {
  const { verts, tris } = readSTL(filepath);
  const nVert = verts.length / 3;
  const nTri = tris.length / 3;

  // 1. Half-edge manifold & watertight check + signed volume + overhang + min edge length + 4-decimal weld check
  const halfEdges = new Map();
  const halfEdges4 = new Map();
  let degenerate = 0;
  let shortEdges = 0;
  let minEdgeMm = Infinity;
  let vol6 = 0;
  let totalArea = 0;
  let overhangArea = 0;
  let bx0 = Infinity, by0 = Infinity, bz0 = Infinity;
  let bx1 = -Infinity, by1 = -Infinity, bz1 = -Infinity;
  const vKey4 = new Array(nVert);
  for (let i = 0; i < nVert; i++) {
    const x = verts[i * 3], y = verts[i * 3 + 1], z = verts[i * 3 + 2];
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x;
    if (y < by0) by0 = y; if (y > by1) by1 = y;
    if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
    vKey4[i] = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
  }

  for (let i = 0; i < nTri; i++) {
    const a = tris[i * 3], b = tris[i * 3 + 1], c = tris[i * 3 + 2];
    if (a === b || b === c || c === a) { degenerate++; continue; }
    const ax = verts[a * 3], ay = verts[a * 3 + 1], az = verts[a * 3 + 2];
    const bx = verts[b * 3], by = verts[b * 3 + 1], bz = verts[b * 3 + 2];
    const cx = verts[c * 3], cy = verts[c * 3 + 1], cz = verts[c * 3 + 2];
    const e0 = Math.hypot(bx - ax, by - ay, bz - az);
    const e1 = Math.hypot(cx - bx, cy - by, cz - bz);
    const e2 = Math.hypot(ax - cx, ay - cy, az - cz);
    const eMin = Math.min(e0, e1, e2);
    if (eMin < minEdgeMm) minEdgeMm = eMin;
    if (e0 < 0.001) shortEdges++;
    if (e1 < 0.001) shortEdges++;
    if (e2 < 0.001) shortEdges++;
    vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const area2 = Math.hypot(nx, ny, nz);
    if (area2 < 1e-10) { degenerate++; continue; }
    const area = area2 * 0.5;
    totalArea += area;
    const minTriZ = Math.min(az, bz, cz);
    if (minTriZ > bz0 + 0.45 && (nz / area2) < -0.7071) {
      overhangArea += area;
    }
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k = `${u}:${v}`;
      halfEdges.set(k, (halfEdges.get(k) || 0) + 1);
    }
    const ka = vKey4[a], kb = vKey4[b], kc = vKey4[c];
    if (ka !== kb && kb !== kc && kc !== ka) {
      for (const [ku, kv] of [[ka, kb], [kb, kc], [kc, ka]]) {
        const k4 = `${ku}|${kv}`;
        halfEdges4.set(k4, (halfEdges4.get(k4) || 0) + 1);
      }
    }
  }

  let boundaryEdges = 0;
  let nonManifoldEdges = 0;
  for (const [k, cnt] of halfEdges) {
    if (cnt > 1) nonManifoldEdges++;
    const [u, v] = k.split(':');
    const twin = halfEdges.get(`${v}:${u}`) || 0;
    if (twin === 0) boundaryEdges++;
    else if (twin > 1) nonManifoldEdges++;
  }
  let weld4BoundaryEdges = 0;
  for (const [k] of halfEdges4) {
    const [u, v] = k.split('|');
    if (!halfEdges4.has(`${v}|${u}`)) weld4BoundaryEdges++;
  }

  // 2. Cross-check with manifold-3d C++ kernel
  const { Manifold, Mesh } = getCAD();
  const cMesh = new Mesh({ numProp: 3, vertProperties: verts, triVerts: tris });
  const man = new Manifold(cMesh);
  const manStatus = man.status();
  const genus = man.genus();
  const manVol = man.volume();

  // 3. Independent BVH Möller self-intersection check
  const selfIntersections = checkSelfIntersect ? countSelfIntersections(verts, tris) : -1;

  // 4. Sampled wall thickness via manifold-3d rayCast along inward normals
  const wallDists = [];
  const step = Math.max(1, Math.floor(nTri / 220));
  for (let i = 0; i < nTri; i += step) {
    const a = tris[i * 3], b = tris[i * 3 + 1], c = tris[i * 3 + 2];
    const ax = verts[a * 3], ay = verts[a * 3 + 1], az = verts[a * 3 + 2];
    const bx = verts[b * 3], by = verts[b * 3 + 1], bz = verts[b * 3 + 2];
    const cx = verts[c * 3], cy = verts[c * 3 + 1], cz = verts[c * 3 + 2];
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-6) continue;
    // Skip tiny fillet bevel faces (<0.5 mm^2)
    if (nl * 0.5 < 0.5) continue;
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, mz = (az + bz + cz) / 3;
    const inX = -nx / nl, inY = -ny / nl, inZ = -nz / nl;
    const origin = [mx + inX * 0.06, my + inY * 0.06, mz + inZ * 0.06];
    const end = [mx + inX * 60, my + inY * 60, mz + inZ * 60];
    const hits = man.rayCast(origin, end);
    if (hits && hits.length > 0) {
      const h = hits[0].position;
      const dist = Math.hypot(h[0] - mx, h[1] - my, h[2] - mz);
      if (dist > 0.20) wallDists.push(dist);
    }
  }
  man.delete();
  wallDists.sort((a, b) => a - b);
  const minWall = wallDists.length ? wallDists[0] : Infinity;
  const p10Wall = wallDists.length ? wallDists[Math.floor(wallDists.length * 0.10)] : Infinity;

  const sizeX = bx1 - bx0, sizeY = by1 - by0, sizeZ = bz1 - bz0;
  const fitsBed = (Math.min(sizeX, sizeY) <= PRINTER.bedY - 2 * PRINTER.margin)
    && (Math.max(sizeX, sizeY) <= PRINTER.bedX - 2 * PRINTER.margin)
    && (sizeZ <= PRINTER.bedZ - 5);

  const ok = (boundaryEdges === 0)
    && (nonManifoldEdges === 0)
    && (degenerate === 0)
    && (shortEdges === 0)
    && (weld4BoundaryEdges === 0)
    && (vol6 > 0)
    && (manStatus === 'NoError')
    && (selfIntersections <= 0)
    && fitsBed;

  return {
    ok,
    filepath,
    vertices: nVert,
    triangles: nTri,
    boundaryEdges,
    nonManifoldEdges,
    degenerateTriangles: degenerate,
    shortEdges,
    minEdgeMm: Number.isFinite(minEdgeMm) ? Number(minEdgeMm.toFixed(5)) : null,
    weld4BoundaryEdges,
    signedVolumeMm3: Number((vol6 / 6).toFixed(2)),
    manifoldStatus: manStatus,
    manifoldVolumeMm3: Number(manVol.toFixed(2)),
    genus,
    selfIntersections,
    sizeMm: [Number(sizeX.toFixed(2)), Number(sizeY.toFixed(2)), Number(sizeZ.toFixed(2))],
    fitsBed,
    overhangPct: Number(((overhangArea / (totalArea || 1)) * 100).toFixed(1)),
    needsSupport: overhangArea > 18, // > 18 mm^2 unsupported downward face
    sampledMinWallMm: Number.isFinite(minWall) ? Number(minWall.toFixed(2)) : null,
    p10WallMm: Number.isFinite(p10Wall) ? Number(p10Wall.toFixed(2)) : null,
    wallOk: !Number.isFinite(p10Wall) || p10Wall >= minWallTarget,
  };
}

/** Validate a written .3mf ZIP archive on disk for Bambu Studio H3C compliance. */
export function check3MFFile(filepath) {
  const data = unzipSync(readFileSync(filepath));
  const files = Object.keys(data);
  const req = ['[Content_Types].xml', '_rels/.rels', '3D/3dmodel.model', 'Metadata/model_settings.config', 'Metadata/project_settings.config'];
  const missing = req.filter((f) => !files.includes(f));
  const errors = [];
  if (missing.length) errors.push(`Missing files: ${missing.join(', ')}`);

  let settings = null;
  let extruders = [];
  if (data['Metadata/project_settings.config']) {
    settings = JSON.parse(strFromU8(data['Metadata/project_settings.config']));
    const n = settings.filament_colour?.length || 0;
    if (n > 9) errors.push(`Too many filaments: ${n} > 9`);
    if (settings.filament_extruder_variant?.length !== n) errors.push(`filament_extruder_variant length mismatch`);
    if (settings.filament_self_index?.length !== n) errors.push(`filament_self_index length mismatch`);
    if (settings.printer_model !== 'Bambu Lab H3C') errors.push(`Wrong printer_model: ${settings.printer_model}`);
    for (const [k, v] of Object.entries(settings)) {
      if (Array.isArray(v) && v.some((x) => typeof x !== 'string')) {
        errors.push(`Non-string array item in project_settings.${k}`);
      }
    }
  }
  if (data['3D/3dmodel.model']) {
    const xml = strFromU8(data['3D/3dmodel.model']);
    if (!xml.includes('BambuStudio-')) errors.push('Missing BambuStudio- Application metadata');
  }
  if (data['Metadata/model_settings.config']) {
    const xml = strFromU8(data['Metadata/model_settings.config']);
    const matches = [...xml.matchAll(/key="extruder" value="(\d+)"/g)].map((m) => Number(m[1]));
    extruders = [...new Set(matches)].sort((a, b) => a - b);
    if (extruders.some((e) => e < 1 || e > 9)) errors.push(`Invalid extruder slot in model_settings.config: ${extruders}`);
  }
  return {
    ok: errors.length === 0,
    filepath,
    entries: files.length,
    slotsUsed: extruders,
    slotCount: extruders.length,
    errors,
  };
}

/** Measure exact 3D clearance or intersection volume between two positioned Manifold solids!
 *  Returns { colliding, overlapMm3, minGapMm }. */
export function checkPairClearance(nameA, manA, nameB, manB, searchMm = 15) {
  const inter = manA.intersect(manB);
  const overlapMm3 = inter.isEmpty() ? 0 : inter.volume();
  inter.delete();
  const colliding = overlapMm3 > 0.02; // > 0.02 mm^3 is real interference
  const minGapMm = colliding ? 0 : manA.minGap(manB, searchMm);
  return {
    pair: `${nameA} vs ${nameB}`,
    colliding,
    overlapMm3: Number(overlapMm3.toFixed(3)),
    minGapMm: Number(minGapMm.toFixed(3)),
  };
}
