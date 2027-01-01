// The automatic's window and the room behind it, for the back's plate (back-auto.js), the case (case.js) and the movement. It lies round the hands'
// middle; its rim, seat and glass follow the wrist: bent along the watch, straight across. Behind the lip the room widens, and the rotor's rim runs
// on in there, out of sight. mm; heights as in dims.js, where z 0 is the back's flat.  [R] the maker's picture of 103903; the depths [E]
import * as THREE from '../../vendor/three.module.js';

export const WINDOW = { toe: 10.85, crest: 10.32, seat: 9.76, clear: 9.66, low: -0.35, bend: 0.0035, mid: 0.8, glass: 0.5, ledge: 0.62, bore: 10.36, floor: 4.4 };
/** The height of the window's rim at y: its lowest place is the watch's. */
export const rimZ = (y) => WINDOW.low + WINDOW.bend * (y - WINDOW.mid) ** 2;

/** The body (case.js) with the room for the movement bored into it: its underside is trimmed along the bore's edge, everything else is left as it is. */
export function bored(g, r = WINDOW.bore + 0.03, sides = 120) {
  const names = ['position', 'normal', 'uv'], A = names.map((k) => g.getAttribute(k)), size = [3, 3, 2], idx = [], data = A.map((a) => Array.from(a.array));
  const at = (i) => A.flatMap((a, k) => Array.from({ length: size[k] }, (_, c) => a.array[i * size[k] + c]));
  const put = (v) => { let o = 0; size.forEach((n, k) => { for (let c = 0; c < n; c++) data[k].push(v[o++]); }); return data[0].length / 3 - 1; };
  const cut = (poly, nx, ny, c, way) => { const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], p = (a[0] * nx + a[1] * ny - c) * way, q = (b[0] * nx + b[1] * ny - c) * way; if (p >= 0) out.push(a); if (p * q < 0) out.push(a.map((v, k) => v + (b[k] - v) * p / (p - q))); }); return out; };
  for (let i = 0; i < g.index.count; i += 3) {
    const t = [0, 1, 2].map((k) => g.index.getX(i + k)), v = t.map(at), low = v.every((p) => p[2] < WINDOW.floor && p[5] < 0), far = v.map((p) => Math.hypot(p[0], p[1]));
    if (low && far.every((d) => d < r * Math.cos(Math.PI / sides))) continue;
    const box = (k) => [Math.min(...v.map((p) => p[k])), Math.max(...v.map((p) => p[k]))], [x0, x1] = box(0), [y0, y1] = box(1);
    if (!low || Math.hypot(Math.max(x0, Math.min(0, x1)), Math.max(y0, Math.min(0, y1))) > r) { idx.push(...t); continue; }
    let rest = v;
    for (let k = 0; k < sides && rest.length > 2; k++) { const a = 2 * Math.PI * (k + 0.5) / sides, n = [Math.cos(a), Math.sin(a)], c = r * Math.cos(Math.PI / sides), o = cut(rest, ...n, c, 1); if (o.length > 2) { const q = o.map(put); for (let m = 2; m < q.length; m++) idx.push(q[0], q[m - 1], q[m]); } rest = cut(rest, ...n, c, -1); }
  }
  const out = new THREE.BufferGeometry(); names.forEach((k, n) => out.setAttribute(k, new THREE.Float32BufferAttribute(data[n], size[n]))); out.setIndex(idx); return out;
}
