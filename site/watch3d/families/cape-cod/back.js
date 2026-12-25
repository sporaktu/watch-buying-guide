// The back of the Cape Cod: a brushed plate held by four slotted screws, and in it, sunk, the maker's round picture inside a ribbed
// border (medallion.js). Nothing lies below z 0, where the wrist begins.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, rng, BRUSH_TILE } from '../../kit/geo.js';
import { brightSteel } from './finish.js';
import { FIELD, paintRelief, spread } from './medallion.js';
import { fromCorners, mix, roundRect, shaded } from './case-parts.js';

// NOT IN DIMS. What the plate measures beside dims.js [R] back pictures 044312 and 055548, laid square by the screws
const RIM = 0.24;        // the polished foot of the body shows this wide beyond the plate at 12 and 6
const BEVEL = 0.09;      // [E] the fine polished edge of the plate
const RIBS = 118;        // counted round the border
const SUNK = { rib: 0.05, valley: 0.15, field: 0.25 };   // [E] how deep the ribs' backs, their valleys and the grained field lie
const SLOTS = [-35, 12, 55, -52];                        // [R] degrees, seen from behind: upper left, upper right, lower left, lower right
const N = 1024;          // points of the relief across, for the textures
const CELLS = 210;       // and for the mesh

export default (size) => ({
  buildBack({ M, metals, model, rooms, report }) {
    const steel = metals.of(model);
    const { D } = size, k = D.half / 11.5, own = (name, value) => size.own('back', name, value);
    const group = new THREE.Group(); group.name = 'back';
    const made = [], add = (name, g, m) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
    // Seen as a square the plate cannot be larger than the body it lies on: what dims.js gives beyond that is taken off all round
    const fit = Math.min(1, (D.bodyY - own('RIM', RIM * k)) / D.plateHalfY), hx = D.plateHalfX * fit, hy = D.plateHalfY * fit, sx = D.screwX * fit, sy = D.screwY * fit;
    const r0 = D.medalR * fit, r1 = (D.medalR + D.medalBorder) * fit, bevel = own('BEVEL', BEVEL * k), rs = D.screwR, sunk = own('SUNK', SUNK);

    // --- the plate. Everything here is thought from behind (u = -x to the right, v = y up, w = z into the watch) and turned at the end
    const turn = (g) => {
      for (const name of ['position', 'normal']) { const a = g.attributes[name]; for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); a.setZ(i, -a.getZ(i)); } }
      return g;
    };
    const uv = (x, y, o) => { o[0] = y / BRUSH_TILE; o[1] = x / BRUSH_TILE; };
    const edge = roundRect(hx, hy, Math.max(D.plateR, bevel + 0.05), 8, 2), m = edge.pts.length;
    const wall = (prof) => gridGeo(prof.length, m, (i, j, o) => { const p = edge.pts[j], q = edge.nor[j]; o[0] = p[0] - q[0] * prof[i][0]; o[1] = p[1] - q[1] * prof[i][0]; o[2] = prof[i][1]; }, (i, j, o) => uv(edge.pts[j % m][0], edge.pts[j % m][1], o), { closedJ: true });
    const face = (() => {
      const outer = edge.pts.map((p, j) => new THREE.Vector2(p[0] - edge.nor[j][0] * bevel, p[1] - edge.nor[j][1] * bevel)).filter((p, j, a) => p.distanceTo(a[(j + 1) % a.length]) > 1e-4);
      const circle = (u, v, r, n) => Array.from({ length: n }, (_, i) => new THREE.Vector2(u + r * Math.cos(-2 * Math.PI * i / n), v + r * Math.sin(-2 * Math.PI * i / n)));
      const holes = [circle(0, 0, r1, 240), ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => circle(a * sx, b * sy, rs, 40))];
      const pts = [...outer, ...holes.flat()], list = []; let area = 0;
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(outer, holes)) {
        const [A, B, C] = [pts[a], pts[b], pts[c]], s = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y); area += Math.abs(s) / 2;
        for (const q of s > 0 ? [A, B, C] : [A, C, B]) list.push([[q.x, q.y, 0], [0, 0, 1]]);
      }
      const want = [outer, ...holes].reduce((t, c, i) => t + (i ? -1 : 1) * Math.abs(THREE.ShapeUtils.area(c)), 0);
      if (Math.abs(area - want) > 0.01 * want) report.warnings.push(`back: the plate's holes are lost (${area.toFixed(1)} mm2, not ${want.toFixed(1)})`);
      return fromCorners(list);
    })();
    // the hidden inner face, so that the plate is closed
    const inside = fromCorners(edge.pts.flatMap((p, j) => { const q = edge.pts[(j + 1) % m]; return [[0, 0], q, p].map((c) => [[c[0], c[1], -D.plateThick], [0, 0, -1], 0.3]); }));
    add('plate', turn(merge([face, inside])), steel.satin);
    // its edge is polished, a thin bright rim on every picture from the side
    const bright = [shaded(wall([[0, -bevel], [0, -D.plateThick]])), shaded(wall([[bevel, 0], [bevel * 0.45, -bevel * 0.16], [bevel * 0.12, -bevel * 0.5], [0, -bevel]]))];

    // --- the ribbed border, its walls towards the plate and the field, all of it below the plate
    const per = 10, nj = RIBS * per, back = (j) => { const t = (j % per) / per, c = Math.min(1, Math.abs(t - 0.5) / 0.5); return mix(-sunk.valley, -sunk.rib, 1 - Math.max(0, (c - 0.45) / 0.55) ** 1.6); };
    const rows = [[r1, 0], [r1 - 0.015, -0.03], [r1 - 0.035, null], [r1 - 0.06, null], [mix(r0, r1, 0.5), null], [r0 + 0.05, null], [r0 + 0.02, null], [r0, -sunk.field - 0.02]];
    const grey = rows.map((r, i) => (i < 2 ? 0.25 : i === rows.length - 1 ? 0.2 : 1));
    const border = gridGeo(rows.length, nj, (i, j, o) => { const a = 2 * Math.PI * j / nj, [r, z] = rows[i]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z === null ? back(j) - (i === 2 || i === 6 ? 0.025 : 0) : z; },
      (i, j, o) => uv(j / 40, rows[i][0], o), { closedJ: true, flip: true, color: (i, j, o) => { const z = back(j); o[0] = o[1] = o[2] = grey[i] * mix(0.22, 1, (z + sunk.valley) / (sunk.valley - sunk.rib)); } });

    // --- the screws: two halves of a flat head with the slot between them, sunk in their holes
    const heads = [], dark = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => {
      const turnBy = SLOTS[i] * Math.PI / 180, c = Math.cos(turnBy), s = Math.sin(turnBy), R = rs - 0.045 * k, w = 0.13 * R, q = 0.035 * k, place = (x, y, z) => [a * sx + c * x - s * y, b * sy + s * x + c * y, z];
      for (const side of [1, -1]) {
        const a0 = Math.asin(w / R), arc = Array.from({ length: 25 }, (_, n) => { const t = a0 + (Math.PI - 2 * a0) * n / 24; return [R * Math.cos(t), R * Math.sin(t)]; });
        const ring = (d, z) => arc.map(([x, y], n) => { const f = 1 - d / R, X = x * f, Y = Math.max(y * f, w + d); return [side * (n === 0 || n === 24 ? Math.sign(x) * Math.sqrt(Math.max(0, (R * f) ** 2 - (w + d) ** 2)) : X), side * Y, z]; });
        const top = ring(q, -0.012), low = ring(0, -0.012 - q), foot = ring(0, -0.2), tri = [];
        const flat = (A, B, C, n) => { const g = [place(...A), place(...B), place(...C)]; const [e, f] = [new THREE.Vector3(...g[1]).sub(new THREE.Vector3(...g[0])), new THREE.Vector3(...g[2]).sub(new THREE.Vector3(...g[0]))], N3 = n || e.cross(f).normalize().toArray(); for (const p of g) tri.push([p, N3]); };
        for (let n = 1; n < 24; n++) flat(top[0], top[n], top[n + 1], [0, 0, 1]);
        for (let n = 0; n < 25; n++) { const e = (n + 1) % 25; flat(low[n], low[e], top[e]); flat(low[n], top[e], top[n]); flat(foot[n], foot[e], low[e]); flat(foot[n], low[e], low[n]); }
        heads.push(fromCorners(tri));
      }
      const hole = (z0, z1, r) => gridGeo(2, 40, (n, j, o) => { const t = 2 * Math.PI * j / 40; o[0] = a * sx + r * Math.cos(t); o[1] = b * sy + r * Math.sin(t); o[2] = n ? z1 : z0; }, (n, j, o) => uv(0, 0, o), { closedJ: true, flip: true });
      const floor = Array.from({ length: 40 }, (_, j) => [[0, 0], [Math.cos(j * Math.PI / 20), Math.sin(j * Math.PI / 20)], [Math.cos((j + 1) * Math.PI / 20), Math.sin((j + 1) * Math.PI / 20)]].map(([x, y]) => [[a * sx + rs * x, b * sy + rs * y, -0.17], [0, 0, 1]])).flat();
      dark.push(shaded(hole(0, -0.17, rs)), fromCorners(floor));
    });
    add('screws', turn(merge([...heads, ...bright, border])), steel.polishAO);
    add('screws-gap', turn(merge(dark)), steel.dark);

    // --- the picture: heights painted once, then a mesh and three textures from the same numbers
    const scale = own('EMBLEM', 1) * r0 / FIELD, half = (r0 + 0.12) / scale, H = paintRelief(N, half), S = spread(H, N, 9), px = N / (2 * half), grain = rng(20);
    const at = (F, x, y) => { const i = Math.max(0, Math.min(N - 2, (x / scale + half) * px - 0.5)), j = Math.max(0, Math.min(N - 2, (y / scale + half) * px - 0.5)), a = i | 0, b = j | 0, f = i - a, g = j - b, o = b * N + a; return (F[o] * (1 - f) + F[o + 1] * f) * (1 - g) + (F[o + N] * (1 - f) + F[o + N + 1] * f) * g; };
    const full = r0 + 0.12, step = 2 * full / CELLS, rows1 = CELLS + 1, id = new Int32Array(rows1 * rows1).fill(-1), P = [], Q = [], U = [], I = [], slope = new Float32Array(rows1 * rows1 * 2);
    const soft = spread(H, N, 2);
    for (let j = 0; j < rows1; j++) for (let i = 0; i < rows1; i++) {
      const x = i * step - full, y = j * step - full, e = step / 2, o = (j * rows1 + i) * 2;
      slope[o] = (at(soft, x + e, y) - at(soft, x - e, y)) * scale / step; slope[o + 1] = (at(soft, x, y + e) - at(soft, x, y - e)) * scale / step;
    }
    const point = (i, j) => {
      const o = j * rows1 + i; if (id[o] >= 0) return id[o];
      const x = i * step - full, y = j * step - full, a = slope[o * 2], b = slope[o * 2 + 1], l = Math.hypot(1, a, b);
      P.push(x, y, -sunk.field + Math.min(sunk.field - 0.015, at(soft, x, y) * scale)); Q.push(-a / l, -b / l, 1 / l); U.push(i / CELLS, j / CELLS);
      return (id[o] = P.length / 3 - 1);
    };
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const x = (i + 0.5) * step - full, y = (j + 0.5) * step - full; if (Math.hypot(x, y) > r0 + 0.09) continue;
      const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1); I.push(a, b, c, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    // The mesh's own normals already lean with the relief, coarsely: the texture holds what is missing to the true slope, and the grain
    const bumps = new Uint8Array(N * N * 4), tone = new Uint8Array(N * N * 4), rough = new Uint8Array(N * N * 4), noise = new Float32Array(N * N);
    for (let o = 0; o < noise.length; o++) noise[o] = H[o] < 0.03 ? grain() ** 3 * 0.02 : 0;
    const fine = spread(noise, N, 1);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = j * N + i, l = i ? o - 1 : o, r = i < N - 1 ? o + 1 : o, d = j ? o - N : o, u = j < N - 1 ? o + N : o;
      const tx = (H[r] + fine[r] - H[l] - fine[l]) * px / 2, ty = (H[u] + fine[u] - H[d] - fine[d]) * px / 2;
      const a = (i + 0.5) / N * CELLS, b = (j + 0.5) / N * CELLS, ia = Math.min(CELLS - 1, a | 0), ib = Math.min(CELLS - 1, b | 0), f = a - ia, e = b - ib, q = (ib * rows1 + ia) * 2, w = rows1 * 2;
      const mx = (slope[q] * (1 - f) + slope[q + 2] * f) * (1 - e) + (slope[q + w] * (1 - f) + slope[q + w + 2] * f) * e, my = (slope[q + 1] * (1 - f) + slope[q + 3] * f) * (1 - e) + (slope[q + w + 1] * (1 - f) + slope[q + w + 3] * f) * e;
      const X = (mx - tx) / Math.hypot(1, mx), Y = (my - ty) / Math.hypot(1, my), Z = (1 + tx * mx + ty * my) / Math.hypot(1, mx, my), L = Math.hypot(X, Y, Z) * 1.0001, t = o * 4;
      bumps[t] = 127.5 + 127.5 * X / L; bumps[t + 1] = 127.5 + 127.5 * Y / L; bumps[t + 2] = 127.5 + 127.5 * Math.max(0, Z / L); bumps[t + 3] = 255;
      // dark at the foot of the relief, light on its top; the field is matt, the raised parts are polished
      const over = Math.min(1, H[o] / 0.09), shade = Math.max(0.3, Math.min(1, 1 - Math.max(0, S[o] - H[o]) * 7)) * mix(0.8, 1, over);
      tone[t] = tone[t + 1] = tone[t + 2] = 255 * shade; tone[t + 3] = 255;
      rough[t] = rough[t + 2] = 255; rough[t + 1] = 255 * mix(1, 0.5, over); rough[t + 3] = 255;
    }
    const texture = (data) => { const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso || 1; t.needsUpdate = true; made.push(t); return t; };
    const relief = brightSteel(M.polished, rooms, { rough: 0.5, floor: 0.12 });
    relief.color.copy(steel.polish.color); relief.emissive.copy(steel.polish.emissive);
    relief.normalMap = texture(bumps); relief.map = texture(tone); relief.roughnessMap = texture(rough); relief.normalScale = new THREE.Vector2(1, 1);
    made.push(relief);
    add('medallion', turn(g), relief);
    return { group, dispose() { for (const x of made) x.dispose(); } };
  },
});
