// The Tsuyosa's half-moon link and the small things that go with it: used by bracelet.js, endlink.js and clasp.js. No canvas and no
// materials here, so all of it runs in node. A piece lives in its link's own frame: x across the band, y along it, z out of it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, bevelPlate, merge, rng } from '../../kit/geo.js';
import { sweep, strip, normals2 } from '../../kit/link.js';

export const HOLE = { r: 0.6, pin: 0.4, deep: 0.36 };                 // [R] a pin's hole in a link's side, 1.1 to 1.4 across, the pin's end 0.8 (Profile, 23.2 px/mm)
export const SCREW = { r: 0.62, ring: 0.74, head: 0.48, slot: 0.11 }; // [R] the slotted heads by the clasp: hole 1.3 with its bevelled ring 1.45, head 0.96
const BOW = Math.tan(2.4 * Math.PI / 180);   // [E] polishing leaves no face quite flat: only the normals lean, by this at a side's rim
const rand = rng(151);

/** Collects geometries by finish, placed by the matrix set last, and gives one mesh for each finish. */
export function mesher() {
  const bins = {};
  let at = new THREE.Matrix4();
  return {
    set(m) { at = m; },
    add(name, g, grey = null) {
      const n = g.attributes.position.count;
      if (grey != null || !g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey ?? 1), 3));
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
      (bins[name] = bins[name] || []).push(g.applyMatrix4(at));
    },
    meshes(F, label) {
      return Object.entries(bins).map(([name, list]) => { const m = new THREE.Mesh(merge(list), F[name]); m.name = `${label} ${name}`; return m; });
    },
  };
}

/** A grid of points with the normals given: at(i, j) returns [x, y, z, nx, ny, nz, u, v, grey]. Each triangle is wound to face its normals. */
export function surf(ni, nj, at) {
  const P = [], N = [], U = [], C = [], idx = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const q = at(i, j), l = Math.hypot(q[3], q[4], q[5]) || 1, c = q[8] ?? 1;
    P.push(q[0], q[1], q[2]); N.push(q[3] / l, q[4] / l, q[5] / l); U.push(q[6] ?? 0, q[7] ?? 0); C.push(c, c, c);
  }
  const tri = (a, b, c) => {
    const v = (k, o) => P[k * 3 + o], e = [0, 1, 2].map(o => v(b, o) - v(a, o)), f = [0, 1, 2].map(o => v(c, o) - v(a, o));
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...n) < 1e-10) return;
    const s = [0, 1, 2].reduce((t, o) => t + n[o] * (N[a * 3 + o] + N[b * 3 + o] + N[c * 3 + o]), 0);
    if (s < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(idx);
  return g;
}

/** gridGeo with its faces turned toward `out`, a direction or a function of the point. uv: mm, taken over BRUSH_TILE here. */
export function sheet(ni, nj, pos, uv, out, { closedI = false, closedJ = false, grey = null } = {}) {
  const color = grey == null ? null : (i, j, c) => { c[0] = c[1] = c[2] = typeof grey === 'function' ? grey(i, j) : grey; };
  const map = (i, j, t) => { uv(i, j, t); t[0] /= BRUSH_TILE; t[1] /= BRUSH_TILE; };
  const g = gridGeo(ni, nj, pos, map, { closedI, closedJ, color }), P = g.attributes.position, N = g.attributes.normal;
  let s = 0;
  for (let k = 0; k < P.count; k++) { const d = typeof out === 'function' ? out(P.getX(k), P.getY(k), P.getZ(k)) : out; s += N.getX(k) * d[0] + N.getY(k) * d[1] + N.getZ(k) * d[2]; }
  return s >= 0 ? g : gridGeo(ni, nj, pos, map, { closedI, closedJ, color, flip: true });
}

/** A polygon of [y, z] as a flat face at x, facing sign, any shape. */
export function plate(poly, x, sign, grey = 1) {
  const f = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []), P = [], N = [], U = [], idx = [];
  for (const p of poly) { P.push(x, p[0], p[1]); N.push(sign, 0, 0); U.push(p[0] / BRUSH_TILE, p[1] / BRUSH_TILE); }
  for (const [a, b, c] of f) {
    const s = (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[c][0] - poly[a][0]) * (poly[b][1] - poly[a][1]);
    if (s * sign > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', new Array(P.length).fill(grey), 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(idx);
  return g;
}

/** An open line of [y, z] swept from x0 to x1 (with sharp corners where a point is given twice). out: the side it faces. */
export function ribbon(line, x0, x1, out, grey = 1, nx = 1) {
  const list = [];
  let from = 0;
  for (let i = 1; i <= line.length; i++) {
    if (i < line.length && Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) > 1e-6) continue;
    const run = line.slice(from, i), len = [0]; from = i;
    if (run.length < 2) continue;
    for (let k = 1; k < run.length; k++) len.push(len[k - 1] + Math.hypot(run[k][0] - run[k - 1][0], run[k][1] - run[k - 1][1]));
    list.push(sheet(run.length, nx + 1, (a, b, o) => { o[0] = x0 + (x1 - x0) * b / nx; o[1] = run[a][0]; o[2] = run[a][1]; }, (a, b, t) => { t[0] = len[a]; t[1] = x0 + (x1 - x0) * b / nx; }, out, { grey }));
  }
  return merge(list);
}

/** The light a side profile gets, point by point: how much of the half circle over each point its neighbours (closed polygons) leave open. */
export function openness(poly, nor, blockers, far = 7) {
  const seg = [];
  for (const B of blockers) for (let i = 0; i < B.length; i++) seg.push([B[i], B[(i + 1) % B.length]]);
  return poly.map((p, i) => {
    const a0 = Math.atan2(nor[i][1], nor[i][0]);
    let open = 0, all = 0;
    for (let k = -4; k <= 4; k++) {
      const a = a0 + k * 0.36, w = Math.cos(k * 0.36), d = [Math.cos(a), Math.sin(a)], o = [p[0] + nor[i][0] * 0.02, p[1] + nor[i][1] * 0.02];
      let hit = false;
      for (const [s, e] of seg) {
        const vx = e[0] - s[0], vy = e[1] - s[1], den = d[0] * vy - d[1] * vx;
        if (Math.abs(den) < 1e-9) continue;
        const wx = s[0] - o[0], wy = s[1] - o[1], t = (wx * vy - wy * vx) / den, u = (wx * d[1] - wy * d[0]) / den;
        if (t > 0 && t < far && u >= 0 && u <= 1) { hit = true; break; }
      }
      all += w; if (!hit) open += w;
    }
    return open / all;
  });
}

/** What two convex polygons share (Sutherland and Hodgman). */
export function shared(P, Q) {
  let out = P;
  for (let i = 0; i < Q.length && out.length; i++) {
    const a = Q[i], b = Q[(i + 1) % Q.length], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), inp = out;
    out = [];
    for (let k = 0; k < inp.length; k++) {
      const p = inp[k], q = inp[(k + 1) % inp.length], sp = side(p), sq = side(q);
      if (sp >= 0) out.push(p);
      if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    }
  }
  return out;
}

/** Something dark inside the steel: the rim of a polygon of [y, z] from x0 to x1, and its two ends. */
export function dark(K, poly, x0, x1, ends = true) {
  if (poly.length < 3) return;
  const n = poly.length, nor = normals2(poly);
  K.add('shadow', surf(n + 1, 2, (i, j) => [j ? x1 : x0, ...poly[i % n], 0, ...nor[i % n]]));
  if (ends) { K.add('shadow', plate(poly, x0, -1)); K.add('shadow', plate(poly, x1, 1)); }
}
/** A dark bar `thick` high between two points: closes the gap between two pieces of one row without filling it. */
export function darkBar(K, p, q, x0, x1, thick = 0.34) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * thick / 2, (q[0] - p[0]) / l * thick / 2];
  dark(K, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], x0, x1);
}

/** The end of a plain pin, or a slotted screw head, in its hole at (y, z) in a side face at x: the hole's wall, its dark floor, and the pin. */
export function pinEnd(K, x, y, z, sign, kind) {
  const big = kind === 'screw', r = big ? SCREW.r : HOLE.r, t = HOLE.deep, list = [];
  const put = (name, g, grey) => { g.rotateY(sign * Math.PI / 2); g.translate(x, y, z); K.add(name, g, grey); };
  put('polishedAO', surf(29, 2, (i, j) => { const a = i / 28 * 2 * Math.PI; return [r * Math.cos(a), r * Math.sin(a), -j * t, -Math.cos(a), -Math.sin(a), 0.25, 0, 0, j ? 0.12 : 0.6]; }));
  put('shadow', surf(29, 2, (i, j) => { const a = i / 28 * 2 * Math.PI; return [j * r * Math.cos(a), j * r * Math.sin(a), -t, 0, 0, 1]; }));
  if (!big) { put('polishedAO', lathe([[[HOLE.pin, -t], [HOLE.pin, -0.16]], [[HOLE.pin, -0.16], [HOLE.pin - 0.07, -0.09], [HOLE.pin * 0.5, -0.05], [0.001, -0.04]]], { segs: 24 }), 0.82); return; }
  const turn = rand() * Math.PI, h = SCREW.head, s = SCREW.slot / 2, a0 = Math.asin(s / h);
  for (const k of [0, 1]) {
    const half = Array.from({ length: 15 }, (_, i) => { const a = a0 + (Math.PI - 2 * a0) * i / 14 + k * Math.PI; return [h * Math.cos(a), h * Math.sin(a)]; });
    list.push(bevelPlate(half, -t, -0.05, 0.05).rotateZ(turn));
  }
  put('polishedAO', merge(list), 0.9);
}

/**
 * One piece of steel, its side profile `prof` (closed, convex, anticlockwise from +x) swept from xa(y) to xb(y).
 *   top, under   finishes of the skin; `flat` = [i0, i1] are the profile's points on the wrist side
 *   shade        the light at each point of the profile, 0 to 1
 *   a, b         the side at xa and at xb: { r: the edge's radius, out: true on the bracelet's own flank, mirror polished with a
 *                polished turn; otherwise a grey satin face against the next row, hole: { y, z, kind } }
 */
export function bar(K, prof, xa, xb, { top, under = top, flat = null, shade = null, a, b, crown = 0, nTop = 3, inner = 0.6 }) {
  const n = prof.length, ea = { r: a.r, n: a.out ? 4 : 2, rings: 0, dome: 0 }, eb = { r: b.r, n: b.out ? 4 : 2, rings: 0, dome: 0 };
  const G = sweep(prof, xa, xb, { a: ea, b: eb, crown, nTop }), jA0 = 1, jA1 = jA0 + ea.n, jB0 = jA1 + nTop + 2, jB1 = jB0 + eb.n;
  const sA = a.out ? jA1 - 1 : jA0, sB = b.out ? jB0 + 1 : jB1, len = [0], u0 = rand() * 40, v0 = rand() * 40;
  for (let i = 1; i <= n; i++) { const p = prof[i - 1], q = prof[i % n]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  // The hairlines run along the band, from 12 to 6: they stand upright on Citizen's front picture and follow the arc on 12&60's.
  const uv = (i, j, x, t) => { t[0] = (u0 + len[i]) / BRUSH_TILE; t[1] = (v0 + x) / BRUSH_TILE; };
  const light = (i) => (shade ? shade[i % n] : 1);
  const grey = (i, j) => { const q = G.kinds[j], e = q.fil < 0 ? a : b; return q.fil && !e.out ? light(i) * (1 - 0.55 * Math.sin(q.phi) ** 2) : light(i); };
  const runs = flat ? [[flat[1], n, top], [0, flat[0], top], [flat[0], flat[1], under]] : [[0, n, top]];
  for (const [i0, i1, name] of runs) if (i1 > i0) K.add(name, strip(G, sA, sB, uv, grey, i0, i1));
  if (a.out) K.add('polishedAO', strip(G, jA0, sA, uv, grey));
  if (b.out) K.add('polishedAO', strip(G, sB, jB1, uv, grey));
  let cy = 0, cz = 0;
  for (const p of prof) { cy += p[0] / n; cz += p[1] / n; }
  for (const [e, sign, j0, xf] of [[a, -1, jA0, xa], [b, 1, jB1, xb]]) {
    const h = e.hole, c = h ? [h.y, h.z] : [cy, cz], r0 = h ? (h.kind === 'screw' ? SCREW.ring : HOLE.r + 0.05) : 0, turn = rand() * 6;
    const ring = Array.from({ length: n + 1 }, (_, i) => { const o = ((i % n) * G.m + j0) * 3; return [G.P[o + 1], G.P[o + 2]]; });
    const at = (i, f, back = 0, lean = 0) => {
      const p = ring[i], d = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1, q = [0, 1].map(k => c[k] + (p[k] - c[k]) * (r0 / d + (1 - r0 / d) * f)), w = [(p[0] - c[0]) / d, (p[1] - c[1]) / d];
      const m = e.out ? 1 : inner;     // grey satin inside, its scratches running all ways: turned at random from piece to piece
      return [xf(q[0]) - sign * back, q[0], q[1], sign, BOW * (q[0] - cy) / 3 - lean * w[0], BOW * (q[1] - cz) / 1.7 - lean * w[1],
        (q[0] * Math.cos(turn) + q[1] * Math.sin(turn)) / BRUSH_TILE, (q[1] * Math.cos(turn) - q[0] * Math.sin(turn)) / BRUSH_TILE, m];
    };
    K.add(e.out ? 'polishedAO' : 'brushedAO', surf(n + 1, 3, (i, j) => at(i, [0, 0.5, 1][j])));
    if (!h) continue;
    const r1 = h.kind === 'screw' ? SCREW.r : HOLE.r;    // the hole's bevelled rim
    K.add('polishedAO', surf(n + 1, 2, (i, j) => { const q = at(i, 0, j ? 0.05 : 0, 0.9), s = j ? r1 / r0 : 1; q[1] = c[0] + (q[1] - c[0]) * s; q[2] = c[1] + (q[2] - c[1]) * s; return q; }));
    pinEnd(K, xf(h.y) - sign * 0.05, h.y, h.z, sign, h.kind);
  }
  return G;
}

/** Normals of a profile turned by `heading`, for openness(). */
export const turned = (nor, heading) => { const c = Math.cos(heading), s = Math.sin(heading); return nor.map(([y, z]) => [y * c - z * s, y * s + z * c]); };
/** Light left at an openness: never quite black, for steel lights its neighbour. */
export const lit = (open, floor) => open.map(v => floor + (1 - floor) * Math.min(1, v * 1.06) ** 1.15);
