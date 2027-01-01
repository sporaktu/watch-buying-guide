// What plate() in finishes.js leaves out of a thick part: the wall that goes on down below its bevel, as deep as the part really is at each
// place, and the face underneath. For movements seen through a glass back, whose bridges and rotors are a millimetre thick and more.
import * as THREE from '../vendor/three.module.js';
import { polyArea } from './geo.js';

const ccw = (l) => (polyArea(l) < 0 ? l.slice().reverse() : l);
function buffer(p, n, u) {
  const g = new THREE.BufferGeometry();
  for (const [k, d, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s));
  return g;
}

/**
 * The upright wall of an outline from `foot` up to `top`, smooth along curves. foot: a height, or a function of a point [x, y] of the outline,
 * for a bridge that is thinner where it passes over a wheel. inside: the outline is an opening, and the wall faces into it. UVs in millimetres.
 */
export function deepWall(outline, foot, top, { inside = false, step = 0.3 } = {}) {
  const deep = typeof foot === 'function' ? foot : () => foot, l0 = inside ? ccw(outline).slice().reverse() : ccw(outline);
  const l = typeof foot !== 'function' ? l0 : l0.flatMap((a, i) => {
    const b = l0[(i + 1) % l0.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  });
  const n = l.length, p = [], nn = [], u = [];
  const out = l.map((a, i) => { const b = l[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, (a[0] - b[0]) / d]; });
  const soft = (a, b) => { if (a[0] * b[0] + a[1] * b[1] < 0.75) return a; const d = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; };
  let s = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = l[i], b = l[j], z = Math.max(deep(a), deep(b)), len = Math.hypot(b[0] - a[0], b[1] - a[1]), s0 = s; s += len;
    if (len < 1e-9 || top - z < 1e-3) continue;
    const na = soft(out[i], out[(i + n - 1) % n]), nb = soft(out[i], out[j]);
    for (const [q, h, m, t] of [[a, z, na, s0], [b, z, nb, s], [b, top, nb, s], [a, z, na, s0], [b, top, nb, s], [a, top, na, s0]]) { p.push(q[0], q[1], h); nn.push(m[0], m[1], 0); u.push(t, h); }
  }
  return buffer(p, nn, u);
}

/** The face under a part, at height z and looking away from the glass. */
export function underside(outline, z, holes = []) {
  const v = [outline, ...holes], all = v.flat(), p = [], n = [], u = [], shape = v.map(l => l.map(q => new THREE.Vector2(q[0], q[1])));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(shape[0], shape.slice(1))) {
    const A = all[a], B = all[b], C = all[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    for (const q of up ? [A, C, B] : [A, B, C]) { p.push(q[0], q[1], z); n.push(0, 0, -1); u.push(q[0], q[1]); }
  }
  return buffer(p, n, u);
}

/**
 * A bar bent round the axis from angle a0 to a1 (radians, a1 > a0), such as a rotor's heavy rim. profile: its section, [[radius, height], ...] in
 * turn with the metal on the left of each step (out along the foot, up the outer side, in along the top, down the inner side). Returns { faces: one
 * geometry for each step of the section, in order, ends: the two cut ends }. UVs in millimetres: the plan on faces that look up or down, along and
 * up on the others.
 */
export function bentBar(profile, a0, a1, segs = 120) {
  const faces = profile.map((A, i) => {
    const B = profile[(i + 1) % profile.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]), nr = (B[1] - A[1]) / l, nz = (A[0] - B[0]) / l, flat = Math.abs(nz) > 0.5, p = [], n = [], u = [];
    for (let k = 0; k < segs; k++) {
      const s = a0 + (a1 - a0) * k / segs, t = a0 + (a1 - a0) * (k + 1) / segs;
      for (const [q, a] of [[A, s], [A, t], [B, t], [A, s], [B, t], [B, s]]) {
        const c = Math.cos(a), d = Math.sin(a); p.push(q[0] * c, q[0] * d, q[1]); n.push(nr * c, nr * d, nz);
        if (flat) u.push(q[0] * c, q[0] * d); else u.push(a * profile[0][0], q[1]);
      }
    }
    return buffer(p, n, u);
  });
  const p = [], n = [], u = [], shape = profile.map(q => new THREE.Vector2(q[0], q[1]));
  for (const [a, way] of [[a0, -1], [a1, 1]]) {
    const c = Math.cos(a), d = Math.sin(a);
    for (const tri of THREE.ShapeUtils.triangulateShape(shape, [])) {
      const [A, B, C] = tri.map(i => profile[i]), up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      // seen along +a, the radius runs to the right and height up: that face looks back, toward a0
      for (const q of up === (way < 0) ? [A, B, C] : [A, C, B]) { p.push(q[0] * c, q[0] * d, q[1]); n.push(-way * d, way * c, 0); u.push(q[0], q[1]); }
    }
  }
  return { faces, ends: buffer(p, n, u) };
}
