// Cartier's pin buckle, in the case's own metal: a C whose front bar swells to a point in the middle, two tall arms with a small curl at
// their ends, the bar's screws in their flanks, and a slim tang. [R] WSTA0138-6 and WGTA0211-4 (front, about 29.7 px a mm at the buckle),
// WSTA0138-5 (side, 51 px a mm in the crop): good to about 0.3 mm. No picture shows its inside from close by, so it carries no engraving.
//
// Worked in the buckle's own millimetres from its bar, which lies in the fold of the short piece at S.uP: x across, a along the strap
// towards 6 o'clock, h out from the wrist.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, merge } from '../../kit/geo.js';
import { smooth } from './band.js';
import { sheet } from './strap.js';

// one half from the end of an arm to the point: [outer x, a, inner x, a], for a strap 16.2 wide at the buckle
const EDGES = [[9.7, -2.05, 8.75, -2.05], [9.78, -1.5, 8.6, -1.6], [9.5, -0.6, 8.42, -0.6], [9.5, 0.8, 8.4, 0.8], [9.85, 3, 8.4, 2.8], [10.2, 5, 8.4, 4.6], [10.2, 6.6, 8.3, 5.9], [9.6, 8.3, 7.7, 7], [8.2, 9.7, 6.6, 7.8],
  [6.2, 10.5, 5, 8.4], [4, 11, 3.2, 8.75], [2, 11.5, 1.6, 8.9], [0.9, 12, 0.7, 8.95], [0, 12.6, 0, 8.95]];
const FOOT = -1.45, HEAD = 3.05, BAR = 1.5, DOME = 0.6;      // the arms' lower edge and their top; the bar's thickness; how far its top is rounded
const TANG = [0.62, 0.36];                                   // half its width and half its height

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), mix = (a, b, t) => a + (b - a) * t;
const spline = (K, t) => { const i = Math.min(K.length - 2, Math.floor(t)), f = t - i, at = (k) => K[Math.min(K.length - 1, Math.max(0, k))]; return K[0].map((_, c) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => at(i + k)[c]); return 0.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3); }); };

export default (size) => ({
  buildBuckle({ metal, model, report }) {
    const S = size.strap(model), o = S.o, F = metal(model), group = new THREE.Group(), q = S.loop(S.uP), wide = o.end / 2 - 8.1; group.name = 'buckle';
    // another width of strap moves the arms and draws the front bar out or in between them
    const out = (x) => (x > 8.1 ? x + wide : x * (1 + wide / 8.1));
    const at = (x, a, h, p) => { p[0] = x; p[1] = q.P[0] + q.T[0] * a + q.N[0] * h; p[2] = q.P[1] + q.T[1] * a + q.N[1] * h; };
    const way = (x, a, h) => [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h];
    /** The height of the long piece over the buckle's own level at a: its outside (side 1) or its underside (-1). */
    const lie = (a, side) => { const f = S.longLine(S.sP - a), e = S.faces(S.sP - a), d = side > 0 ? e.top : -e.under; return (f.P[0] + f.N[0] * d - q.P[0]) * q.N[0] + (f.P[1] + f.N[1] * d - q.P[1]) * q.N[1]; };
    const rest = (a) => lie(a, 1) + 0.05, head = Math.max(HEAD, lie(0, 1) + 0.02);

    // ---- the frame: one lofted bar a side, its section a wall outside, a rounded top, a wall inside
    const n = EDGES.length - 1, steps = [...range(0, 5.6, 28), ...range(5.8, 6.2, 4), ...range(6.4, 6.95, 4), ...range(7, 7.3, 4), ...range(7.5, n, 40)], bright = [], small = [];
    const ring = (t) => {
      const [ox, oa, ix, ia] = spline(EDGES, t), mid = (oa + ia) / 2, bar = smooth((t - 4.5) / 4), lowO = mix(FOOT, rest(oa), smooth((t - 7) / 0.3)), lowI = mix(FOOT, rest(ia), smooth((t - 5.8) / 0.4));
      const hi = mix(head - 0.5 * (1 - smooth(t / 1.2)), rest(mid) + BAR, bar), d = Math.min(DOME, 0.45 * Math.hypot(ox - ix, oa - ia) + 0.1), wall = hi - d, pts = [[0.07, lowO], [0, lowO + 0.12], [0, mix(lowO, wall, 0.5)], [0, wall]];
      for (const w of range(0, 180, 10).slice(1, -1)) pts.push([0.5 - 0.5 * Math.cos(w * DEG), wall + d * Math.sin(w * DEG) ** 0.8]);
      pts.push([1, wall], [1, mix(lowI, wall, 0.5)], [1, lowI + 0.12], [0.93, lowI]);
      return pts.map(([e, h]) => [out(mix(ox, ix, e)), mix(oa, ia, e), h]);
    };
    const rings = steps.map(ring); rings[rings.length - 1].forEach((p) => { p[0] = 0; });
    for (const k of [1, -1]) {
      const pos = (i, j, p) => { const [x, a, h] = rings[i][j]; at(k * x, a, h, p); }, make = (flip) => gridGeo(rings.length, rings[0].length, pos, null, { closedJ: true, flip });
      let g = make(false); { const m = 4 * (rings[0].length + 1) + 2, N = g.attributes.normal; if (N.getX(m) * k < 0) g = make(true); }      // on an arm's outer wall: it must look outwards
      bright.push(g);
      const first = rings[0], c = first.reduce((s, p) => s.map((v, i) => v + p[i] / first.length), [0, 0, 0]);
      bright.push(sheet(first.length + 1, 2, (i, j, v) => { const p = j ? c : first[i % first.length]; at(k * p[0], p[1], p[2], v.p); v.n = way(0, -1, 0); }));
      // the bar's screw in the flank
      const x0 = k * (spline(EDGES, 2.45)[0] + wide), disc = (r, out) => sheet(25, 2, (i, j, v) => { const w = TAU * i / 24; at(x0 + k * out, (j ? r : 0) * Math.cos(w), (j ? r : 0) * Math.sin(w), v.p); v.n = way(k, 0, 0); });
      small.push(['buckle, dark', disc(0.6, 0.02), F.dark], ['buckle, screws', disc(0.52, 0.04), F.polished]);
      small.push(['buckle, dark', sheet(2, 2, (i, j, v) => { at(x0 + k * 0.05, (2 * i - 1) * 0.42, (2 * j - 1) * 0.07, v.p); v.n = way(k, 0, 0); }), F.dark]);
    }
    bright.push(sheet(2, 21, (i, j, v) => { const w = TAU * j / 20; at((2 * i - 1) * (8.6 + wide), o.pivotR * Math.cos(w), o.pivotR * Math.sin(w), v.p); v.n = way(0, Math.cos(w), Math.sin(w)); }));

    // ---- the tang: from its eye on the bar, under the long piece, up through the hole in use and over on to the front bar
    const H = S.sP - S.holeS[o.inUse], tip = 9.5, level = rest(10.5) + BAR - 0.08;
    const keys = [[0.3, 0.1], [1.6, 0.05], [H - 1.7, lie(H - 1.7, -1) - 0.5], [H - 0.55, lie(H, -1) - 0.28], [H - 0.05, mix(lie(H, -1), lie(H, 1), 0.55)], [H + 0.35, lie(H, 1) + 0.3], [H + 1.2, Math.max(level, lie(H, 1) + 0.6)], [tip - 0.8, level + 0.06], [tip, level]];
    const line = range(0, keys.length - 1, 64).map((t) => spline(keys, t)), ends = [1, 0.96, 0.82, 0.55, 0.05], all = [...line.map((p) => [...p, 1]), ...ends.slice(1).map((c) => [line[64][0] + TANG[1] * Math.sqrt(1 - c * c), line[64][1], c])];
    bright.push(sheet(all.length, 21, (i, j, v) => {
      const [a, h, c] = all[i], b = all[Math.max(i - 1, 0)], d = all[Math.min(i + 1, all.length - 1)], l = Math.hypot(d[0] - b[0], d[1] - b[1]) || 1, t = i > 63 ? [1, 0] : [(d[0] - b[0]) / l, (d[1] - b[1]) / l], w = TAU * j / 20, s = Math.sin(w), e = Math.cos(w), sq = (z) => Math.sign(z) * Math.abs(z) ** 0.6;
      const u = sq(s) * TANG[1] * c, end = Math.sqrt(1 - c * c); at(sq(e) * TANG[0] * mix(1.15, 0.9, smooth(a / 6)) * Math.sqrt(c), a - t[1] * u, h + t[0] * u, v.p);
      const x = Math.sign(e) * Math.abs(e) ** 1.4 / TANG[0], y = Math.sign(s) * Math.abs(s) ** 1.4 / TANG[1]; v.n = way(x * c, (-t[1] * y + 0) * c + end * 3, t[0] * y * c);
    }));
    for (const [r0, r1, x0, x1] of [[o.pivotR + 0.42, o.pivotR + 0.42, -0.72, 0.72], [o.pivotR + 0.42, o.pivotR, 0.72, 0.72], [o.pivotR, o.pivotR + 0.42, -0.72, -0.72]]) bright.push(sheet(25, 2, (i, j, v) => { const w = TAU * i / 24, r = j ? r1 : r0; at(j ? x1 : x0, r * Math.cos(w), r * Math.sin(w), v.p); v.n = x0 === x1 ? way(Math.sign(x0), 0, 0) : way(0, Math.cos(w), Math.sin(w)); }));

    for (const g of bright) g.deleteAttribute('uv1');
    const add = (name, g, mat) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return g.index.count / 3; };
    let triangles = add('buckle, frame', merge(bright), F.polished);
    for (const name of ['buckle, dark', 'buckle, screws']) { const list = small.filter((x) => x[0] === name); triangles += add(name, merge(list.map((x) => x[1])), list[0][2]); }
    report.buckle = { triangles, wide: +(2 * (10.2 + wide)).toFixed(1), high: +(rest(11) + BAR).toFixed(2) };
    return { group };
  },
});
