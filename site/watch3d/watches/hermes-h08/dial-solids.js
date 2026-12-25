// Flat solids with holes, made of outlines in mm: walls, a small polished slope, flat tops, channels. For the H08's numerals, bars and hands.
// Every loop has its solid on the left of its way, so a solid runs anticlockwise and a hole clockwise.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { inset, eased, corners, area } from './numerals.js';

/** Gathers triangles; U runs along y when `along` is set (the hands' grain), else along x. */
export class Mould {
  constructor(along = false) { this.P = []; this.N = []; this.U = []; this.along = along; }
  put(x, y, z, n) { this.P.push(x, y, z); this.N.push(n[0], n[1], n[2]); this.U.push((this.along ? y : x) / BRUSH_TILE, (this.along ? x : y) / BRUSH_TILE); }
  /** The strip between two loops of as many points, the lower one first. It faces away from the solid, and up where it leans in. */
  strip(A, za, B, zb) {
    const n = A.length, sharp = corners(A), F = A.map((p, i) => {
      const q = A[(i + 1) % n], b = B[i], u = [q[0] - p[0], q[1] - p[1], 0], v = [b[0] - p[0], b[1] - p[1], zb - za];
      const c = [u[1] * v[2], -u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1; return c.map((x) => x / l);
    });
    const at = (i, side) => { if (sharp[i]) return F[side]; const a = F[(i + n - 1) % n], b = F[i], m = [a[0] + b[0], a[1] + b[1], a[2] + b[2]], l = Math.hypot(...m) || 1; return m.map((x) => x / l); };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ni = at(i, i), nj = at(j, i);
      this.put(...A[i].slice(0, 2), za, ni); this.put(...A[j].slice(0, 2), za, nj); this.put(...B[j].slice(0, 2), zb, nj);
      this.put(...A[i].slice(0, 2), za, ni); this.put(...B[j].slice(0, 2), zb, nj); this.put(...B[i].slice(0, 2), zb, ni);
    }
    return this;
  }
  /** A flat face with holes. Returns how much of its area is missing (a triangulation can drop a hole in silence). */
  cap(outer, holes, z, up = true) {
    const all = [outer, ...holes].flat(), V = (l) => l.map((p) => new THREE.Vector2(p[0], p[1])); let got = 0;
    for (const t of THREE.ShapeUtils.triangulateShape(V(outer), holes.map(V))) {
      const [a, b, c] = t.map((i) => all[i]), s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); got += Math.abs(s) / 2;
      for (const p of (s > 0) === up ? [a, b, c] : [a, c, b]) this.put(p[0], p[1], z, [0, 0, up ? 1 : -1]);
    }
    return Math.abs(Math.abs(area(outer)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0) - got);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    return g;
  }
}
export const back = (l) => [...l].reverse();
/** A numeral: its loops become a metal body with a slope e wide, a frame, and lume lying `low` under the frame's top. */
export function framed(metal, top, lume, loops, { z0, z1, e, frame, low }) {
  let lost = 0;
  const fields = loops.map((raw) => {
    const wall = eased(raw), lip = inset(wall, e), inner = inset(raw, frame), sharp = corners(inner), field = eased(inner, (p, i) => (sharp[i] ? 0.035 : 0));
    metal.strip(wall, z0, wall, z1 - e).strip(wall, z1 - e, lip, z1);
    metal.strip(back(field), z1 - low, back(field), z1);
    lost += area(raw) > 0 ? top.cap(lip, [field], z1) : top.cap(field, [lip], z1);
    return field;
  });
  return lost + lume.cap(fields[0], fields.slice(1), z1 - low);
}
