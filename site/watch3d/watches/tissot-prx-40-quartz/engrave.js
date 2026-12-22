// The back's lettering as geometry, so it stays crisp at any distance. A STATED TRICK: nothing is really cut out of the plate. Each cut
// is drawn a hundredth of a millimetre over it as narrow strips whose normals lean INTO the cut, so one side falls dark and the
// other catches the light, as in a true groove. grooves() draws lines, sunk() broad letters with a flat floor.
import * as THREE from '../../vendor/three.module.js';
import { insetPoly, polyArea, roundPoly } from '../../kit/geo.js';

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** A normal leaning towards (x, y) by `tilt` radians from straight up. */
const lean = (x, y, tilt) => { const l = Math.hypot(x, y) || 1, s = Math.sin(tilt); return [x / l * s, y / l * s, Math.cos(tilt)]; };

function soup() {
  const P = [], N = [];
  return {
    /** One triangle on the plane z, turned to face +Z whichever way its corners run. */
    tri(z, a, b, c, na, nb = na, nc = na) {
      const s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(s) < 1e-9) return;
      for (const [p, n] of s > 0 ? [[a, na], [b, nb], [c, nc]] : [[a, na], [c, nc], [b, nb]]) { P.push(p[0], p[1], z); N.push(...n); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      return g;
    },
  };
}

/** V-shaped cuts along strokes [[x, y], ...] on the plane z. A stroke that ends where it starts is closed. */
export function grooves(strokes, z, { width = 0.1, tilt = 0.8 } = {}) {
  const S = soup(), h = width / 2;
  strokes.forEach((stroke, k) => {
    const p = stroke.filter((q, i) => !i || far(q, stroke[i - 1]) > 1e-5), n = p.length, closed = n > 3 && far(p[0], p[n - 1]) < 1e-4, Z = z + (k % 5) * 0.002;   // strokes that cross never share a plane
    const dir = (i) => { const l = far(p[i], p[i + 1]); return [(p[i + 1][0] - p[i][0]) / l, (p[i + 1][1] - p[i][1]) / l]; };
    const before = (i) => (i ? dir(i - 1) : closed ? dir(n - 2) : dir(0)), after = (i) => (i < n - 1 ? dir(i) : closed ? dir(0) : dir(n - 2));
    const side = p.map((_, i) => { const a = before(i), b = after(i), u = [-(a[1] + b[1]), a[0] + b[0]], l = Math.hypot(...u) || 1, c = Math.max(0.45, (u[0] * -b[1] + u[1] * b[0]) / l); return [u[0] / l * h / c, u[1] / l * h / c]; });
    const at = (i, f) => [p[i][0] + side[i][0] * f, p[i][1] + side[i][1] * f];
    for (let i = 0; i < n - 1; i++) {
      const d = dir(i), join = (o) => (o[0] * d[0] + o[1] * d[1] > 0.77 ? [o[0] + d[0], o[1] + d[1]] : d), a = join(before(i)), b = join(after(i + 1));   // curves share a normal, corners keep their own
      for (const f of [1, -1]) {
        const na = lean(a[1] * f, -a[0] * f, tilt), nb = lean(b[1] * f, -b[0] * f, tilt);
        S.tri(Z, at(i, 0), at(i + 1, 0), at(i + 1, f), na, nb, nb); S.tri(Z, at(i, 0), at(i + 1, f), at(i, f), na, nb, na);
      }
    }
    if (!closed) for (const [i, d, s] of [[0, dir(0), -1], [n - 1, dir(n - 2), 1]]) for (let j = 0; j < 5; j++) {   // round ends, as a turning cutter leaves them
      const [a, b] = [j, j + 1].map(v => Math.atan2(d[1] * s, d[0] * s) + (v / 5 - 0.5) * Math.PI), e = (v) => [p[i][0] + h * Math.cos(v), p[i][1] + h * Math.sin(v)], m = (a + b) / 2;
      S.tri(Z, p[i], e(a), e(b), lean(-Math.cos(m), -Math.sin(m), tilt));
    }
  });
  return S.geometry();
}

/** Broad letters [{ outline, holes }] in mm, cut to a flat floor: { walls, floor }. `round` eases their sharp corners, as the cutter does. */
export function sunk(letters, z, { wall = 0.06, tilt = 0.85, round = 0 } = {}) {
  const W = soup(), B = soup(), up = [0, 0, 1];
  letters.forEach(({ outline, holes = [] }, k) => {
    const Z = z + (k % 3) * 0.002;
    const ease = (l) => { const n = l.length; return roundPoly(l.map((q, i) => { const a = l[(i + n - 1) % n], b = l[(i + 1) % n], c = ((q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])) / (far(a, q) * far(q, b) || 1); return [q[0], q[1], c < 0.6 ? round : 0]; }), 0, 5); };
    const ring = (raw, into) => {                             // into: 1 the outline, whose wall runs inwards; -1 a hole's, which runs outwards
      let p = raw.filter((q, i) => far(q, raw[(i + 1) % raw.length]) > 1e-5);
      if (polyArea(p) < 0) p = p.slice().reverse();
      if (round) p = ease(p);
      const q = insetPoly(p, wall * into), n = p.length, d = p.map((a, i) => { const b = p[(i + 1) % n], l = far(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, nor = (o) => { const c = o[0] * d[i][0] + o[1] * d[i][1] > 0.77 ? [o[0] + d[i][0], o[1] + d[i][1]] : d[i]; return lean(-c[1] * into, c[0] * into, tilt); };
        const a = nor(d[(i + n - 1) % n]), b = nor(d[j]);
        W.tri(Z + 0.001, p[i], p[j], q[j], a, b, b); W.tri(Z + 0.001, p[i], q[j], q[i], a, b, a);
      }
      return q;
    };
    const body = ring(outline, 1), voids = holes.map(h => ring(h, -1)), v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), all = [...body, ...voids.flat()];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(body), voids.map(v))) B.tri(Z, all[a], all[b], all[c], up);
  });
  return { walls: W.geometry(), floor: B.geometry() };
}
