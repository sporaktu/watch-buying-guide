// The hidden Crownclasp of the smallest Datejust, closed as worn. The links of the bracelet (president.js) run on over it; what this file adds
// is the coronet, a small lever that stands on the band and opens it, the pins under it, and the blades that lie folded under six links [K].
// K a dealer's closed clasps of 279173, 279174 and 279178. What lies between the blades no picture shows, so nothing is built there.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { smooth } from '../../kit/link.js';
import president, { clean, solid, through } from './president.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { kinds, solve } = size.part(president);

  async function buildCrownclasp({ M, F, report, model } = {}) {
    const K = kinds[model?.bracelet === 'president' ? 'president' : 'jubilee'], { C, P, n } = K, band = solve(K), kc = C.coronet;
    const T = size.own('crownclasp', 'CORONET', {}), B = size.own('crownclasp', 'BLADE', {}), bins = { crown: [], edge: [], blade: [], dark: [] };
    const warn = (t) => { if (report) (report.warnings ||= []).push(`clasp: ${t}`); };

    // The pins' line as one curve: a place v (in pieces from pin 0) and a height h over it, in the watch's [y, z].
    const lay = (v, h) => {
      const i = Math.min(n - 1, Math.max(0, Math.floor(v))), t = v - i, p = (k) => band.pins[Math.min(n, Math.max(0, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
      const q = [0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
      const w = [0, 1].map(k => 0.5 * ((c[k] - a[k]) + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t)), l = Math.hypot(...w);
      return [q[0] - h * w[1] / l, q[1] + h * w[0] / l];
    };

    // --- the coronet: a stiff lever that rests on two crests of the band, balls toward 6 ---
    const crest = (k) => { const [y, z] = band.base[k], c = Math.cos(band.heading[k]), s = Math.sin(band.heading[k]); return [y + P / 2 * c - K.crest * s, z + P / 2 * s + K.crest * c]; };
    const c0 = crest(kc), c1 = crest(kc + 2), l = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), e = [(c1[0] - c0[0]) / l, (c1[1] - c0[1]) / l];
    const seat = (x, v, h) => [x, c0[0] + e[0] * v - e[1] * h, c0[1] + e[1] * v + e[0] * h];
    const L = T.long, wide = (v) => T.foot + (T.wide - T.foot) * Math.pow(Math.min(1, Math.max(0, v / L)), 0.9);
    const reach = (s) => L - 0.62 * s * s - 0.5 * (1 - Math.abs(Math.cos(2 * Math.PI * s)) ** 2.2);        // the edge between two balls is scooped out
    const top = (s, t) => {      // height of the lever at s across (-1 to 1) and t along (0 to 1)
      const g = smooth((t - 0.3) / 0.45), ridge = Math.abs(Math.cos(2 * Math.PI * s)) ** 14, foot = Math.sqrt(1 - (1 - Math.min(1, t / 0.12)) ** 2);
      return T.thick * (0.5 + 0.5 * foot) - 0.24 * g * (1 - ridge) - 0.06 * (1 - g) * s * s;
    };
    const ns = 80, nt = 40, at = (i, j) => {
      const s = -1 + 2 * i / ns, t = (j / nt) ** 1.7, r = Math.min(1, t / 0.16), pinch = Math.sqrt(1 - (1 - r) ** 2), v = T.from + (L + (reach(s) - L) * t ** 3) * t;      // the foot is round in plan
      return [s * (t < 0.16 ? wide(0.16 * L) * Math.max(0.02, pinch) : wide(v - T.from)), v, top(s, t)];
    };
    {
      const pos = [], idx = [], add = (p) => { pos.push(...seat(...p)); return pos.length / 3 - 1; }, grid = [];
      for (let i = 0; i <= ns; i++) { grid.push([]); for (let j = 0; j <= nt; j++) grid[i].push(add(at(i, j))); }
      // Outward is e turned a quarter: with x to 3 and v toward 6 the faces wind i, then j the other way.
      for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]; idx.push(a, b, c, a, c, d); }
      const rim = [...Array.from({ length: ns + 1 }, (_, i) => [i, 0]), ...Array.from({ length: nt }, (_, j) => [ns, j + 1]), ...Array.from({ length: ns }, (_, i) => [ns - 1 - i, nt]), ...Array.from({ length: nt }, (_, j) => [0, nt - 1 - j])];
      const base = rim.length, wall = [];
      for (const [i, j] of rim) { const p = at(i, j); wall.push(add(p), add([p[0], p[1], -0.12])); }
      for (let k = 0; k < base - 1; k++) { const a = wall[2 * k], b = wall[2 * k + 1], c = wall[2 * k + 2], d = wall[2 * k + 3]; idx.push(a, b, c, b, d, c); }
      const under = []; for (let i = 0; i <= ns; i++) { under.push([]); for (const j of [0, 6, nt]) { const p = at(i, j); under[i].push(add([p[0], p[1], -0.12])); } }
      for (let i = 0; i < ns; i++) for (let j = 0; j < 2; j++) idx.push(under[i][j], under[i + 1][j + 1], under[i + 1][j], under[i][j], under[i][j + 1], under[i + 1][j + 1]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); bins.crown.push(g);
    }
    const turn = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, e[0], e[1]), new THREE.Vector3(0, -e[1], e[0])).setPosition(0, c0[0], c0[1]);
    for (const s of [-1, -0.5, 0, 0.5, 1]) bins.crown.push(new THREE.SphereGeometry(T.ball, 20, 14).translate(s * (wide(L) + 0.02), T.from + reach(s) - 0.02, T.thick - 0.2).applyMatrix4(turn));
    {   // the ring engraved near its foot [K]
      const g = new THREE.TorusGeometry(1, 0.05, 6, 40); g.scale(0.46, 0.26, 0.3).translate(0, T.from + 0.72, T.thick + 0.0).applyMatrix4(turn); bins.dark.push(g);
    }
    // The pins that show under it.
    for (const k of [kc + 1, kc + 2]) { const [y, z] = band.pins[k], w = C.inner / (K.five ? 3 : 1) - 0.02; bins.edge.push(new THREE.CylinderGeometry(0.42, 0.42, 2 * w, 20).rotateZ(-Math.PI / 2).translate(0, y, z)); }

    // --- the blades ---
    const f = C.low - C.pin, run = (v0, v1, h) => Array.from({ length: Math.ceil(Math.abs(v1 - v0) * 3) + 1 }, (_, i) => { const v = v0 + (v1 - v0) * i / Math.ceil(Math.abs(v1 - v0) * 3); return lay(v, typeof h === 'function' ? h(v) : h); });
    const plate = (pts, half, r = 0.09) => { const s = solid(clean(pts), -half, half, { ra: r, rb: r, ends: [1, 1] }); bins.blade.push(s.skin); bins.edge.push(s.a, s.b); };
    const { from, to, half, head } = B, open = (v) => 1.15 * smooth((to + 3.4 - v) / 3.2), jog = (v) => smooth((v - from + 3.4) / 1.0);
    // The upper one lies against the links, from the hinge to the seam after the coronet's link.
    plate([...run(to + 0.2, from, -f - 0.05), ...run(from, to + 0.2, (v) => -f - 0.36 - 0.25 * jog(v))], half - 0.5);
    // The lower one lies on the wrist's side of it, leaves it before the hinge and ends in the eye of the pin.
    const hi = (v) => -f - 0.40 - 0.25 * jog(v) - open(v) * 0.3, lo = (v) => -f - 0.9 - 0.65 * jog(v) - open(v) * 1.25, back = from - 0.35, eye = lay(to - 0.05, (hi(to) + lo(to)) / 2);
    const round = Array.from({ length: 13 }, (_, i) => lay(to - 0.28 * Math.cos(Math.PI * (i / 12 - 0.5)), (hi(to) + lo(to)) / 2 + (hi(to) - lo(to)) / 2 * Math.sin(Math.PI * (0.5 - i / 12))));
    plate([...run(back, to, hi), ...round.slice(1, -1), ...run(to, back, lo)], half);
    // [E] Under the coronet, where the Jubilee's middle row has no piece, the wrist's side is closed by a thin plate.
    if (K.five) plate([...run(kc + 0.72, kc + 2.28, -f + 0.02), ...run(kc + 2.28, kc + 0.72, -f + 0.3)], C.inner / 3 - 0.02, 0.03);
    // The hinge: a pin through the eye, its heads domed.
    bins.edge.push(new THREE.CylinderGeometry(0.7, 0.7, 2 * half - 0.1, 24).rotateZ(-Math.PI / 2).translate(0, ...eye));
    for (const s of [-1, 1]) bins.edge.push(new THREE.SphereGeometry(head, 28, 10, 0, 2 * Math.PI, 0, Math.PI / 2).scale(1, 0.36, 1).rotateZ(-s * Math.PI / 2).translate(s * half, ...eye));

    if (eye[1] < band.summary.deepest - 3.2) warn('the hinge stands out too far toward the wrist');
    const dark = new THREE.MeshStandardMaterial({ color: 0x585858, metalness: 0, roughness: 0.95, envMapIntensity: 0.25, vertexColors: true });
    const finishes = { crown: [F?.claspTop, 'coronet'], edge: [F?.claspEdge, 'polished edges and pins'], blade: [F?.claspBlade, 'blades'], dark: [dark, 'joint shadows'] };
    const group = new THREE.Group(); group.name = 'clasp';
    let triangles = 0;
    for (const [name, list] of Object.entries(bins)) {
      const geo = merge(list.map((g) => {
        const q = g.index ? g.toNonIndexed() : g, c = q.attributes.position.count;
        if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c * 2), 2));
        if (!q.attributes.color) q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(name === 'dark' ? 0.2 : 1), 3));
        return q;
      }));
      const mesh = new THREE.Mesh(geo, finishes[name][0] || undefined);
      mesh.name = `clasp: ${finishes[name][1]}`; mesh.castShadow = name !== 'dark'; mesh.receiveShadow = true;
      triangles += geo.attributes.position.count / 3; group.add(mesh);
    }
    if (report) report.clasp = { triangles, meshes: group.children.length };
    return { group, dispose() { dark.dispose(); } };
  }

  return { buildCrownclasp };
};
