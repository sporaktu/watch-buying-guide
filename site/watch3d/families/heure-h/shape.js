// Shapes the Heure H's parts share: a rounded square, a wall that stands on a closed line and keeps its sharp corners sharp, and a flat
// face with a hole in it.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, polyArea, roundPoly, BRUSH_TILE } from '../../kit/geo.js';

/** A square of half width x and half height y with corners of radius r, counterclockwise; always the same number of points. */
export const square = (x, y, r, steps = 10) => roundPoly([[x, -y], [x, y], [-x, y], [-x, -y]].map((p) => [...p, r]), r, steps);

/**
 * A wall through rows of closed lines of equal length: rows = [{ line, z }, ...] from the bottom up. It faces out, or in with `inward`.
 * Where the first line turns by more than `sharp` degrees the wall is cut, so that a corner stays a corner.
 */
export function wall(rows, { inward = false, sharp = 28 } = {}) {
  const base = rows[0].line, n = base.length, cuts = [];
  for (let i = 0; i < n; i++) {
    const a = base[(i + n - 1) % n], p = base[i], b = base[(i + 1) % n];
    const t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
    if (Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > (sharp * Math.PI) / 180) cuts.push(i);
  }
  const runs = cuts.length ? cuts.map((c, k) => [c, ((cuts[(k + 1) % cuts.length] - c + n) % n) || n]) : [[0, n]];
  return merge(runs.map(([from, count]) => {
    const closed = !cuts.length, at = (i) => (from + i) % n;
    let run = 0; const len = [0]; for (let i = 1; i <= count; i++) { const a = base[at(i - 1)], b = base[at(i)]; run += Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(run); }
    return gridGeo(closed ? n : count + 1, rows.length, (i, j, out) => { const p = rows[j].line[at(i)]; out[0] = p[0]; out[1] = p[1]; out[2] = rows[j].z; },
      (i, j, uv) => { uv[0] = len[i] / BRUSH_TILE; uv[1] = rows[j].z / BRUSH_TILE; }, { closedI: closed, flip: inward });
  }));
}

/** A flat face at height z inside `line`, with `holes` left open. Its triangles must cover exactly that area, or it throws. */
export function face(line, z, { holes = [], down = false } = {}) {
  const V = (p) => new THREE.Vector2(p[0], p[1]), all = [line, ...holes].flat(), P = [], N = [], U = [], idx = [];
  for (const [x, y] of all) { P.push(x, y, z); N.push(0, 0, down ? -1 : 1); U.push(x / BRUSH_TILE, y / BRUSH_TILE); }
  let area = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(line.map(V), holes.map((h) => h.map(V)))) {
    const s = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[c][0] - all[a][0]) * (all[b][1] - all[a][1]);
    area += Math.abs(s) / 2; idx.push(...((s > 0) === !down ? [a, b, c] : [a, c, b]));
  }
  const want = Math.abs(polyArea(line)) - holes.reduce((s, h) => s + Math.abs(polyArea(h)), 0);
  if (Math.abs(area - want) > 0.01 * want) throw new Error(`a flat face covers ${area.toFixed(2)} of ${want.toFixed(2)} mm2`);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
  return g;
}
