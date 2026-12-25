// How the skins of the Cape Cod's case are drawn: helpers for case.js and back.js. Everything is closed and wound outward, and parts
// meet by running into one another, so that the creases between them stay as sharp as on the watch.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, BRUSH_TILE } from '../../kit/geo.js';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

/** A quarter of a rounded corner from p to q: it leaves p along `from`'s axis ('x' or 'z') and comes into q along the other.
 *  n above 2 makes it squarer. The first point is left out. */
export function quarter(p, q, axis, steps, n = 2) {
  const out = [], k = 2 / n;
  for (let i = 1; i <= steps; i++) {
    const a = Math.PI / 2 * i / steps, s = Math.sin(a) ** k, c = 1 - Math.cos(a) ** k;
    out.push(axis === 'x' ? [mix(p[0], q[0], s), mix(p[1], q[1], c)] : [mix(p[0], q[0], c), mix(p[1], q[1], s)]);
  }
  return out;
}
/** A cubic from p to q with the handles h and g; the first point is left out. */
export function bend(p, h, g, q, steps) {
  const out = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    out.push([a * p[0] + b * h[0] + c * g[0] + d * q[0], a * p[1] + b * h[1] + c * g[1] + d * q[1]]);
  }
  return out;
}
export const line = (p, q, steps) => Array.from({ length: steps }, (_, i) => [mix(p[0], q[0], (i + 1) / steps), mix(p[1], q[1], (i + 1) / steps)]);

/** A table of rows [y, a, b, ...] read as smooth curves of the row's place t (0 is the first row, 1 the second ...): so a column, y
 *  too, may stop dead at the end, as the nose of a lug does. Monotone between rows, so no curve swings past its own figures. */
export function rows(table) {
  const n = table.length, w = table[0].length, slope = [];
  for (let c = 0; c < w; c++) {
    const m = [];
    for (let i = 0; i < n; i++) {
      const a = i ? table[i][c] - table[i - 1][c] : 0, b = i < n - 1 ? table[i + 1][c] - table[i][c] : 0;
      m.push(i === 0 ? b : i === n - 1 ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b));
    }
    slope.push(m);
  }
  return (t) => {
    const i = Math.min(n - 2, Math.max(0, Math.floor(t))), f = t - i, u = 1 - f, out = [];
    for (let c = 0; c < w; c++) {
      out.push((1 + 2 * f) * u * u * table[i][c] + f * u * u * slope[c][i] + f * f * (3 - 2 * f) * table[i + 1][c] - f * f * u * slope[c][i + 1]);
    }
    return out;
  };
}

/** A skin through sections: sections[i] is a list of [x, z] at ys[i], every list as long as the others, listed so that the outside is
 *  on the right going along it (seen from +y... anticlockwise with x to the right and z up). shade(i, j, x, y, z): grey, 0 to 1. */
export function loft(ys, sections, shade = () => 1) {
  const len = [0], mid = sections[sections.length >> 1];
  for (let j = 1; j < mid.length; j++) len.push(len[j - 1] + Math.hypot(mid[j][0] - mid[j - 1][0], mid[j][1] - mid[j - 1][1]));
  return gridGeo(ys.length, mid.length,
    (i, j, o) => { o[0] = sections[i][j][0]; o[1] = ys[i]; o[2] = sections[i][j][1]; },
    (i, j, o) => { o[0] = ys[i] / BRUSH_TILE; o[1] = len[j] / BRUSH_TILE; },
    { color: (i, j, o) => { o[0] = o[1] = o[2] = shade(i, j, sections[i][j][0], ys[i], sections[i][j][1]); } });
}

/** The same shape on the other side of a mirror across x (axis 0) or y (axis 1), still wound outward. */
export function mirrored(g, axis = 0) {
  const m = g.clone();
  for (const name of ['position', 'normal']) { const a = m.attributes[name]; for (let i = 0; i < a.count; i++) a.setComponent(i, axis, -a.getComponent(i, axis)); }
  const ix = m.index.array;
  for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  return m;
}

/** Triangles from corners given one by one with their own normals: list.push([[x, y, z], [nx, ny, nz], shade]) three at a time. */
export function fromCorners(list) {
  const P = [], N = [], U = [], C = [], I = [];
  list.forEach(([p, n, s = 1], i) => { P.push(...p); N.push(...n); U.push(p[1] / BRUSH_TILE, p[0] / BRUSH_TILE); C.push(s, s, s); I.push(i); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}

/** Give a shape of the kit the colour attribute the shaded steel wants. */
export function shaded(g, s = 1) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(s), 3));
  return g;
}

/** A closed outline (points [x, y], anticlockwise) as a wall: profile is a list of [inset, z] from the top down; normals follow the
 *  profile and the outline, both smooth. inward: the wall of a hole. */
export function outlineWall(outline, profile, { inward = false, shade = () => 1, normals } = {}) {
  const n = outline.length;
  return gridGeo(profile.length, n, (i, j, o) => {
    const [d, z] = profile[i], p = outline[j], m = normals[j];
    o[0] = p[0] - m[0] * d; o[1] = p[1] - m[1] * d; o[2] = z;
  }, (i, j, o) => { const p = outline[j % n]; o[0] = p[1] / BRUSH_TILE; o[1] = p[0] / BRUSH_TILE; },
  { closedJ: true, flip: inward, color: (i, j, o) => { o[0] = o[1] = o[2] = shade(i, j); } });
}

/** A rectangle with round corners as points and outward normals, anticlockwise from the middle of its right side's lower end. */
export function roundRect(hx, hy, r, steps = 10, side = 1) {
  const pts = [], nor = [], quad = [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]];
  quad.forEach(([sx, sy, a0], q) => {
    for (let i = 0; i <= steps; i++) {
      const a = (a0 + 90 * i / steps) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      pts.push([sx * (hx - r) + r * c, sy * (hy - r) + r * s]); nor.push([c, s]);
    }
    const [nx, ny] = nor[nor.length - 1], p = pts[pts.length - 1], [tx, ty] = [quad[(q + 1) % 4][0] * (hx - r), quad[(q + 1) % 4][1] * (hy - r)];
    const e = [tx + r * nx, ty + r * ny];
    for (let i = 1; i < side; i++) { pts.push([mix(p[0], e[0], i / side), mix(p[1], e[1], i / side)]); nor.push([nx, ny]); }
  });
  return { pts, nor };
}

/** A closed polygon (anticlockwise) with its corners rounded by r (one figure, or one for each corner), as points for a grid: beside
 *  each round stands one more point on the flat, so that the flat keeps its own normal. */
export function softPoly(poly, r, steps = 4) {
  const n = poly.length, out = [], R = (i) => (Array.isArray(r) ? r[i] : r);
  for (let i = 0; i < n; i++) {
    const p = poly[(i + n - 1) % n], c = poly[i], q = poly[(i + 1) % n];
    const lp = Math.hypot(p[0] - c[0], p[1] - c[1]), lq = Math.hypot(q[0] - c[0], q[1] - c[1]);
    const a = [(p[0] - c[0]) / lp, (p[1] - c[1]) / lp], b = [(q[0] - c[0]) / lq, (q[1] - c[1]) / lq];
    const half = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)) / 2, t = Math.min(R(i) / Math.tan(half), 0.45 * lp, 0.45 * lq), rr = t * Math.tan(half);
    const m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(...m) || 1, o = [c[0] + m[0] / ml * rr / Math.sin(half), c[1] + m[1] / ml * rr / Math.sin(half)];
    const s0 = [c[0] + a[0] * t, c[1] + a[1] * t], s1 = [c[0] + b[0] * t, c[1] + b[1] * t];
    const a0 = Math.atan2(s0[1] - o[1], s0[0] - o[0]); let da = Math.atan2(s1[1] - o[1], s1[0] - o[0]) - a0;
    while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    out.push([s0[0] + a[0] * t * 0.08, s0[1] + a[1] * t * 0.08]);
    for (let k = 0; k <= steps; k++) out.push([o[0] + rr * Math.cos(a0 + da * k / steps), o[1] + rr * Math.sin(a0 + da * k / steps)]);
    out.push([s1[0] + b[0] * t * 0.08, s1[1] + b[1] * t * 0.08]);
  }
  return out;
}
