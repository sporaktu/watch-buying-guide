// How the bracelet's pieces are built: a side outline with its own true normals, pushed across a width with rounded edges, and
// a collector that gathers pieces by material. Used by endlink.js, bracelet.js and clasp.js.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, BRUSH_TILE } from '../../kit/geo.js';

const DEG = Math.PI / 180;

// ---- outlines: lists of runs, anticlockwise in (y, z) seen from +x. A run is { mat, edgeMat?, pts: [[y, z, ny, nz]...] }.
/** Part of an ellipse about (cy, cz): degrees from +y. */
export const arcRun = (mat, cy, cz, ry, rz, a0, a1, steps) => ({
  mat, pts: Array.from({ length: steps + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / steps) * DEG, c = Math.cos(a), s = Math.sin(a), n = Math.hypot(c / ry, s / rz); return [cy + ry * c, cz + rz * s, c / ry / n, s / rz / n]; }),
});
/** A straight face. bow: its normals lean out by this many degrees at the ends, as a hand-polished flat does, so light slides over it. */
export function lineRun(mat, a, b, { bow = 0, steps = 4, edgeMat } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(-(b[0] - a[0]) / l, (b[1] - a[1]) / l), pts = [];
  for (let i = 0; i <= steps; i++) { const f = i / steps, q = t + bow * DEG * (2 * f - 1); pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.cos(q), Math.sin(q)]); }
  return { mat, edgeMat, pts };
}
/** A run through points on a curve, normals from the curve itself. */
export function curveRun(mat, line, { edgeMat } = {}) {
  return { mat, edgeMat, pts: line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0], p[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }) };
}
/** Move an outline onto the bracelet: turned by heading, its (0, 0) at origin. */
export function placeRuns(runs, origin, heading) {
  const c = Math.cos(heading), s = Math.sin(heading);
  return runs.map(r => ({ ...r, pts: r.pts.map(([y, z, ny, nz]) => [origin[0] + y * c - z * s, origin[1] + y * s + z * c, ny * c - nz * s, ny * s + nz * c]) }));
}

const buffer = (P, N, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };

/**
 * Push an outline across x from xa to xb (numbers, or functions of the outline's own point index fraction and point).
 *   edge   the edges' round, mm (one number, or [at xa, at xb])
 *   cap    the material of the two ends, or [at xa, at xb]; null leaves an end open
 *   bow    degrees the ends' normals lean out at their rim; bowX the same for the faces, across the width
 * Returns [[material, geometry]...].
 */
export function push(runs, xa, xb, { edge = 0.12, cap = 'bright', bow = 2, bowX = 0, steps = 3, tile = BRUSH_TILE, jitter = 0 } = {}) {
  const out = [], [ea, eb] = [edge].flat().length === 2 ? edge : [edge, edge], caps = Array.isArray(cap) ? cap : [cap, cap];
  const at = (f, p) => (typeof f === 'function' ? f(p) : f);
  // One column: how far in from the end, how far down from the face, and the normal's share of face and end.
  const fillet = (e, side) => Array.from({ length: steps + 1 }, (_, i) => { const t = 90 * i / steps * DEG; return { side, dx: e * (1 - Math.sin(t)), dn: e * (1 - Math.cos(t)), face: Math.cos(t), end: Math.sin(t) }; });
  const A = fillet(ea, 0).reverse(), B = fillet(eb, 1);
  let run = 0;
  for (const r of runs) {
    const len = [0]; r.pts.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1])); });
    for (const [mat, cols] of [[r.edgeMat || r.mat, A], [r.mat, [A.at(-1), B[0]]], [r.edgeMat || r.mat, B]]) {
      if (cols === A && !ea || cols === B && !eb) continue;
      const P = [], N = [], U = [], I = [], n = cols.length;
      r.pts.forEach((p, i) => cols.forEach((c, j) => {
        const x = c.side ? at(xb, p) - c.dx : at(xa, p) + c.dx, lean = c.face === 1 ? Math.sin(bowX * DEG) : c.end, sx = (c.side ? 1 : -1) * lean, k = Math.sqrt(1 - sx * sx);
        P.push(x, p[0] - p[2] * c.dn, p[1] - p[3] * c.dn); N.push(sx, p[2] * k, p[3] * k); U.push((run + len[i]) / tile + jitter, x / tile + jitter * 1.7);
        if (i && j) { const a = (i - 1) * n + j - 1, b = i * n + j - 1; I.push(a, b + 1, a + 1, a, b, b + 1); }
      }));
      out.push([mat, buffer(P, N, U, I)]);
    }
    run += len.at(-1);
  }
  const all = runs.flatMap(r => r.pts), cy = all.reduce((a, p) => a + p[0], 0) / all.length, cz = all.reduce((a, p) => a + p[1], 0) / all.length;
  for (const [mat, e, side] of [[caps[0], ea, -1], [caps[1], eb, 1]]) {
    if (!mat) continue;
    const f = side < 0 ? xa : xb, P = [at(f, [cy, cz])], N = [side, 0, 0], U = [cy / tile, cz / tile], I = [], n = all.length, b = Math.sin(bow * DEG), k = Math.cos(bow * DEG);
    P.push(cy, cz);
    all.forEach((p, i) => { P.push(at(f, p), p[0] - p[2] * e, p[1] - p[3] * e); N.push(side * k, p[2] * b, p[3] * b); U.push(p[0] / tile, p[1] / tile); });
    const V = all.map((_, i) => new THREE.Vector2(P[3 * i + 4], P[3 * i + 5])), m = new THREE.Vector2(cy, cz), turn = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const fan = V.map((v, i) => [0, 1 + i, 1 + (i + 1) % n]), star = V.every((v, i) => turn(m, v, V[(i + 1) % n]) > -1e-6);
    for (const [a, b, c] of star ? fan : THREE.ShapeUtils.triangulateShape(V, []).map(t => t.map(i => i + 1))) I.push(...(side > 0 ? [a, b, c] : [a, c, b]));
    out.push([mat, buffer(P, N, U, I)]);
  }
  return out;
}

/** A surface point(u, v) over 0..1 squared, facing the way `out` points at its middle. grain 'u' or 'v': which way the brushing runs. */
export function sheet(nu, nv, point, out, { grain = 'u', size = [1, 1], us = null, vs = null, jitter = 0 } = {}) {
  const u = (i) => (us ? us[i] : i / (nu - 1)), v = (j) => (vs ? vs[j] : j / (nv - 1)); if (us) nu = us.length; if (vs) nv = vs.length;
  const make = (flip) => gridGeo(nu, nv, (i, j, t) => { const p = point(u(i), v(j)); t[0] = p[0]; t[1] = p[1]; t[2] = p[2]; }, (i, j, t) => { const a = u(i) * size[0] / BRUSH_TILE + jitter, b = v(j) * size[1] / BRUSH_TILE + jitter; t[0] = grain === 'u' ? a : b; t[1] = grain === 'u' ? b : a; }, { flip });
  const g = make(false), k = 3 * (Math.floor(nu / 2) * nv + Math.floor(nv / 2)), n = g.attributes.normal.array;
  return n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] < 0 ? make(true) : g;
}

/** Cut a flat shape's triangles until no side is longer than `max`, then bend it: f([x, y]) -> [x, y, z]. Normals from `normal([x, y])`. */
export function bendShape(shapes, max, f, normal) {
  const P = [], N = [], U = [], I = [];
  const tri = (a, b, c) => {
    const l = [[a, b, c], [b, c, a], [c, a, b]].sort((p, q) => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) - Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]))[0];
    if (Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) > max) { const m = [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]; tri(l[0], m, l[2]); tri(m, l[1], l[2]); return; }
    const n = normal(a), q = [a, b, c].map(f), e = [0, 1, 2].map(i => q[1][i] - q[0][i]), g = [0, 1, 2].map(i => q[2][i] - q[0][i]);
    const w = (e[1] * g[2] - e[2] * g[1]) * n[0] + (e[2] * g[0] - e[0] * g[2]) * n[1] + (e[0] * g[1] - e[1] * g[0]) * n[2], o = w < 0 ? [a, c, b] : [a, b, c];
    for (const p of o) { I.push(P.length / 3); P.push(...f(p)); N.push(...normal(p)); U.push(p[0], p[1]); }
  };
  const g = new THREE.ShapeGeometry(shapes), p = g.attributes.position, ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) tri(...[0, 1, 2].map(k => [p.getX(ix[i + k]), p.getY(ix[i + k])]));
  g.dispose();
  return buffer(P, N, U, I);
}

/** Gathers pieces by material name; meshes(F, name) gives one mesh a material. */
export function gather() {
  const bins = {};
  return {
    add(list) { for (const [mat, g] of list) (bins[mat] ||= []).push(g); return this; },
    put(mat, g, matrix) { (bins[mat] ||= []).push(matrix ? g.applyMatrix4(matrix) : g); return this; },
    meshes(F, name) { return Object.entries(bins).map(([mat, list]) => { const m = new THREE.Mesh(merge(list), F[mat]); m.name = `${name} ${mat}`; return m; }); },
  };
}
/** Both halves of the bracelet from one: the 6 o'clock half is the 12 o'clock one turned half a turn about Z. */
export function bothHalves(group, meshes) {
  for (const turn of [0, Math.PI]) { const half = new THREE.Group(); half.rotation.z = turn; half.name = turn ? 'six o\'clock half' : 'twelve o\'clock half'; for (const m of meshes) { const k = turn ? new THREE.Mesh(m.geometry, m.material) : m; k.name = m.name; half.add(k); } group.add(half); }
}
