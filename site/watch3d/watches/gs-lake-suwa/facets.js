// Flat facets with crisp edges, for the diamond-cut markers, hands and date frame: every face has one normal, so each
// flashes on its own as the watch turns.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

/**
 * Collects flat polygons ([x, y, z] corners, convex, either way round) and turns each so that it faces away from `core`,
 * a point inside the body. `turn` is the clock angle the finished shape is set at; the hair of a brushed face runs along
 * the shape's own +Y at any turn.
 */
export class Facets {
  constructor(core = [0, 0, 0], tile = BRUSH_TILE) { this.core = core; this.tile = tile; this.P = []; this.N = []; this.U = []; }   // tile: mm across the hair for one turn of the texture

  /** hint: a direction the face must look towards, for bodies that fold in on themselves (grooves). */
  face(pts, hint = null) {
    const n = [0, 0, 0];
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
    });
    const l = Math.hypot(...n);
    if (l < 1e-9) return this;               // a face that has closed up to a line
    const m = [0, 1, 2].map(k => pts.reduce((s, p) => s + p[k], 0) / pts.length);
    const out = hint || m.map((v, k) => v - this.core[k]);
    const s = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1, q = s < 0 ? pts.slice().reverse() : pts;
    for (let i = 1; i + 1 < q.length; i++) for (const v of [q[0], q[i], q[i + 1]]) {
      this.P.push(...v); this.N.push(s * n[0] / l, s * n[1] / l, s * n[2] / l); this.U.push(v[1] / BRUSH_TILE, v[0] / this.tile);
    }
    return this;
  }

  geometry({ deg = 0, at = [0, 0, 0], shift = 0 } = {}) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U.map((v, i) => v + shift * (i % 2 ? 0.37 : 1)), 2));
    if (deg) g.rotateZ(-deg * Math.PI / 180);
    g.translate(...at);
    return g;
  }
}
