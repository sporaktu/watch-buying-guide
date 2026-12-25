// The Heure H's pin buckle: a rounded frame that lies on the strap, with the name cut into its front rail, a middle bar, a short tang that
// reaches down into a hole, and two arms that run on beside the strap and end round [R]. What holds the short piece is hidden under the
// leather: a bar right below the middle one, and an ear on each side down to it [E].
//
// Worked in the buckle's own mm from the hidden bar: x across, a along the strap towards the front rail, h away from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, merge } from '../../kit/geo.js';
import { solveStrap } from './band.js';
import { slab } from './lettering.js';
import { twin } from '../datejust/finish.js';

const SHARE = { arm: 0.143, rail: 0.124, bar: 0.118, hub: 0.17, corner: 0.15, tip: 0.55 };   // [R] thicknesses and the corner, as shares of the strap's width
const FLAT = 0.84, AIR = 0.12, DROP = 1.5;                                                  // [E] height over width of the metal; its clearance; how far the arms fall
const NAME = { cap: 0.062, wide: 0.66 };                                                    // [R]

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** A rounded bar along points [x, a, h, half width, half height]; up: which way its height points. Both ends are closed. */
function rod(put, line, up, sides = 20) {
  const at = line.map((p, i) => {
    const q = line[Math.max(0, i - 1)], r = line[Math.min(line.length - 1, i + 1)], t = [r[0] - q[0], r[1] - q[1], r[2] - q[2]], s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], l = Math.hypot(...s);
    const side = s.map((v) => v / l), n = [side[1] * t[2] - side[2] * t[1], side[2] * t[0] - side[0] * t[2], side[0] * t[1] - side[1] * t[0]], m = Math.hypot(...n);
    return { p, side, n: n.map((v) => v / m) };
  });
  const rings = [{ ...at[0], p: [...at[0].p.slice(0, 3), 1e-4, 1e-4] }, ...at, { ...at[at.length - 1], p: [...at[at.length - 1].p.slice(0, 3), 1e-4, 1e-4] }];
  const pos = (i, j, t) => { const { p, side, n } = rings[i], w = (TAU * (j % sides)) / sides, c = Math.cos(w) * p[3], s = Math.sin(w) * p[4]; put(p[0] + side[0] * c + n[0] * s, p[1] + side[1] * c + n[1] * s, p[2] + side[2] * c + n[2] * s, t); };
  const uv = (i, j, t) => { t[0] = i / 8; t[1] = j / sides; }, g = gridGeo(rings.length, sides + 1, pos, uv), k = rings.length >> 1, a = [], b = [], c = 3 * (k * (sides + 1));
  pos(k, 0, a); put(...rings[k].p.slice(0, 3), b); const q = g.attributes.normal.array;
  return q[c] * (a[0] - b[0]) + q[c + 1] * (a[1] - b[1]) + q[c + 2] * (a[2] - b[2]) < 0 ? gridGeo(rings.length, sides + 1, pos, uv, { flip: true }) : g;
}
/** Rounds the end of a list of rod points: the last `n` steps shrink as a ball does. */
const roundEnd = (last, dir, r, w, h, n = 7) => range(0, 1, n).slice(1).map((v) => { const e = v * 0.995, k = Math.sqrt(1 - e * e); return [last[0] + dir[0] * r * e, last[1] + dir[1] * r * e, last[2] + dir[2] * r * e, w * k, h * k]; });

export default (size) => {
  const S = solveStrap(size), { B, W } = S, wide = Math.min(W, S.o.alongMax), q = S.loop(S.uP);
  const put = (x, a, h, t) => { t[0] = x; t[1] = q.P[0] + q.T[0] * a + q.N[0] * h; t[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
  /** The outside of the long piece at s, in the buckle's own (a, h). */
  const over = (s) => { const l = S.longLine(s), t = S.faces(s).top, p = [l.P[0] + l.N[0] * t - q.P[0], l.P[1] + l.N[1] * t - q.P[1]]; return [p[0] * q.T[0] + p[1] * q.T[1], p[0] * q.N[0] + p[1] * q.N[1]]; };
  const arm = (SHARE.arm * wide) / 2, rail = (SHARE.rail * wide) / 2, bar = (SHARE.bar * wide) / 2, corner = SHARE.corner * wide, X = S.width(S.uP) / 2 + AIR + arm;
  const hBar = over(S.sP)[1] + AIR + bar * FLAT, hRail = Math.max(hBar - 0.7, ...range(-1, 1, 6).map((k) => over(S.sP - B.rail + k * rail)[1] + AIR + rail * FLAT));
  const height = (a) => (a >= 0 ? hBar + (hRail - hBar) * (a / B.rail) ** 2 : hBar - DROP * (a / B.arms) ** 2);
  const hole = S.sP + B.holeAt, inHole = over(hole);

  function frame() {
    const up = [0, 0, 1], side = [], R = arm * 1.02, from = -B.arms + R;
    for (const a of range(from, B.rail - corner, 26)) side.push([X, a, height(a), arm, arm * FLAT]);
    const bend = range(0, 1, 12).slice(1).map((v) => { const w = (v * Math.PI) / 2, a = B.rail - corner + corner * Math.sin(w), t = arm + (rail - arm) * v; return [X - corner + corner * Math.cos(w), a, height(a), t, t * FLAT]; });
    const half = [...roundEnd(side[0], [0, -1, 0], R, arm, arm * FLAT).reverse(), ...side, ...bend], whole = [...half, ...range(X - corner, corner - X, 12).slice(1, -1).map((x) => [x, B.rail, hRail, rail, rail * FLAT]), ...half.map((p) => [-p[0], ...p.slice(1)]).reverse()];
    const list = [rod(put, whole, up)];
    list.push(rod(put, [[-X, 0, hBar, bar, bar * FLAT], [0, 0, hBar, bar, bar * FLAT], [X, 0, hBar, bar, bar * FLAT]], up));
    for (const k of [1, -1]) list.push(rod(put, [[k * X, 0, hBar - 0.2, arm * 1.1, arm * 0.8], [k * X, 0, hBar / 2, arm * 1.1, arm * 0.8], [k * X, 0, 0.3, arm * 1.1, arm * 0.8], ...roundEnd([k * X, 0, 0.3], [0, 0, -1], 1.1, arm * 1.1, arm * 0.8)], [1, 0, 0]));
    return list;
  }
  function tang() {
    const r = bar * FLAT, w = (SHARE.hub * wide) / 2, hub = bar * 1.32, end = inHole[1] - 0.75, tip = inHole[0];
    const line = [[0, 0.1, hBar + 0.12], [0, -0.35 * -tip, hBar + r * 0.75], [0, -0.7 * -tip, hBar + r * 0.35], [0, tip - 0.12, hBar - r * 0.55]].map((p, i) => [...p, w * [0.86, 0.86, 0.78, 0.6][i], [0.72, 0.72, 0.66, 0.6][i] * bar]);
    const curve = new THREE.CatmullRomCurve3([...line.map((p) => new THREE.Vector3(p[0], p[1], p[2])), new THREE.Vector3(0, tip - 0.05, end)], false, 'centripetal'), n = 24, girth = (v) => { const u = Math.min(0.999, v) * line.length, i = Math.min(line.length - 1, u | 0), f = u - i, A = line[i], C = line[i + 1] || [0, 0, 0, B.holeR * 0.8, B.holeR * 0.7]; return [A[3] + (C[3] - A[3]) * f, A[4] + (C[4] - A[4]) * f]; };
    const spine = range(0, 1, n).map((v) => { const p = curve.getPoint(v), [a, b] = girth(v), k = v > 0.92 ? Math.sqrt(1 - ((v - 0.92) / 0.0805) ** 2) : 1; return [0, p.y, p.z, a * k, b * k]; });
    return [rod(put, spine, [0, 0.35, 1]), rod(put, [[-w - 0.12, 0, hBar, bar * 1.05, bar * 1.05 * FLAT], [-w, 0, hBar, hub, hub * FLAT], [w, 0, hBar, hub, hub * FLAT], [w + 0.12, 0, hBar, bar * 1.05, bar * 1.05 * FLAT]], [0, 0, 1])];
  }
  /** The name in the front rail, to be read with the rail at the top [R]: a patch on the metal that shows only the letters. */
  function name() {
    const w = NAME.wide * W, c = document.createElement('canvas'), x = c.getContext('2d'), across = w + 0.4, turn = 0.95, tall = turn * 2 * rail; c.width = 2048; c.height = Math.round((2048 * tall) / across);
    const s = 2048 / across; x.setTransform(s, 0, 0, -s, c.width / 2, c.height / 2); x.fillStyle = x.strokeStyle = '#ffffff'; slab(x, 'HERMÈS', 0, 0, NAME.cap * W, w);
    const map = new THREE.CanvasTexture(c); map.anisotropy = 8;
    const pos = (i, j, t) => { const u = (i / 24 - 0.5) * across, v = (j / 8 - 0.5) * 2 * turn, e = 0.012; put(u, B.rail - Math.sin(v) * (rail + e), hRail + Math.cos(v) * (rail * FLAT + e), t); };
    const uv = (i, j, t) => { t[0] = i / 24; t[1] = 1 - j / 8; }, g = gridGeo(25, 9, pos, uv), k = 3 * (12 * 9 + 4), m = g.attributes.normal.array;
    return { map, g: m[k + 1] * q.N[0] + m[k + 2] * q.N[1] < 0 ? gridGeo(25, 9, pos, uv, { flip: true }) : g };
  }

  async function buildBuckle({ trim, model, report }) {
    const group = new THREE.Group(), T = trim(model); group.name = 'buckle';
    const add = (label, geometry, material) => { const m = new THREE.Mesh(geometry, material); m.name = label; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
    add('buckle frame', merge(frame()), T.round); add('buckle tang', merge(tang()), T.round);
    const b = 0.62, L = X - arm * 0.4; add('buckle bar', rod(put, [[-L, 0, 0, b, b], [0, 0, 0, b, b], [L, 0, 0, b, b]], [0, 0, 1], 14), T.inner);
    if (globalThis.document) { const { map, g } = name(), cut = twin(T.inner); cut.onBeforeRender = T.inner.onBeforeRender; cut.alphaMap = map; cut.transparent = true; cut.depthWrite = false; cut.roughness = 0.62; cut.color.multiplyScalar(0.34); add('buckle name', g, cut).castShadow = false; }
    // the metal must keep off the leather that passes under it
    for (const s of range(S.sP - B.rail - 1.5, S.sP + B.arms, 40)) { const [a, h] = over(s); if (Math.abs(a - B.rail) < rail && h > hRail - rail * FLAT) report.warnings.push('buckle: the rail is in the strap'); if (Math.abs(a) < bar && h > hBar - bar * FLAT) report.warnings.push('buckle: the bar is in the strap'); }
    report.buckle = { wide: +(2 * (X + arm)).toFixed(2), high: +(hBar + bar * FLAT).toFixed(2), rail: +hRail.toFixed(2) };
    return { group };
  }
  return { buildBuckle };
};
