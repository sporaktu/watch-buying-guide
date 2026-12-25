// The straps of the Santos: calfskin and alligator sewn along the edge, with two bars of thread laid round each edge below the lugs, and the
// rubber strap molded like the bracelet's links. strapOf() also makes the Santos-Dumont's, which has its own figures, loops and ends.
// Where a strap runs is strapline.js's, what it is made of leather.js's, what closes it buckle.js's.
//
// A half ('short' at 12, 'long' at 6) is swept along its line. p runs along the leather from the bar, below 0 under the bezel; x runs across; h stands
// off the line, away from the wrist. The end at the case is cut upright, so that it closes against the case whatever its slope.
import * as THREE from '../../vendor/three.module.js';
import { rng } from '../../kit/geo.js';
import { Skin, screw, stand, groupOf, freeing } from './case.js';
import { makeLeather, ROW } from './leather.js';
import makeLine, { smooth } from './strapline.js';
import makeBand from './band.js';
import makeEnd from './endlink.js';
import { bag } from './solid.js';
import { STRAPS } from './models.js';

const RT = 0.4, RB = 0.28;               // [E] the rounded edges of hide and lining
const C = 1.5, SIDE = 6;                 // the square a hole is cut in, half its side, and its steps
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** The Santos's own figures. [R] the maker's pictures of the straps beside the bezel, and WSSA0039's from the side; [E] estimate. */
const SANTOS = {
  pad: [0.55, 0.25],                     // [R] how far the outside falls from its middle to its edges, at the lugs and at the end
  wraps: [7.2, 9.5], row: 9.6, inset: 2.4, pitch: 2.4, thread: 0.3,        // [R] the bars of thread, where the row begins, how far in, hole to hole; [E] half the cord's width
  rowEnd: 5, apex: 3.2,                  // [E]
  creases: {                             // [R] WGSA0029-03, less the slope
    short: [{ at: -6, splits: [] }, { at: 12.4, splits: [[3.2, -0.01], [-5.9, 0.08]] }, { at: 25.5, splits: [[1.6, 0.05], [-6.2, 0.02]] }],
    long: [{ at: -6, splits: [] }, { at: 12.6, splits: [[0.6, 0.03], [-8.2, 0.01]] }, { at: 26, splits: [[2.2, -0.05], [-5.8, 0.04]] }],
  },
};

/** The straps of a watch. K: figures as SANTOS; straps: name -> look; ends({ metals, metal, model, M }) -> meshes of what holds the halves to the case, with their own materials as `.own`; cut: |y| of the leather's end; foot: how deep it is there. */
export function strapOf(size, K, { straps, ends, cut, foot }) {
  const { S } = size.part(makeLine), o = S.o, pin = o.kind === 'pin', double = o.kind === 'double';

  function buildStrap({ M, metals, model, renderer, report }) {
    const look = straps[model.band === 'rubber' ? 'rubber' : model.leather || model.strap], rubber = look.kind === 'rubber', t0 = performance.now();
    if (report) { report.warnings?.push(...S.failures.map((f) => `strap: ${f}`)); report.strap = { ...S.summary }; }
    const skins = {}, into = (name) => (skins[name] ||= new Skin());

    // ---- the two halves: line, faces, outline
    const HALF = {};
    for (const name of ['short', 'long']) {
      const H = S[name], had = new Map(), way = name === 'short' ? 1 : -1, v0 = name === 'long' ? ROW : 0;
      const line = (p) => { let q = had.get(p); if (!q) had.set(p, q = H.path(p)); return q; };
      const first = line(0), cutAt = (h) => (way * cut - first.P[0] - first.N[0] * h) / first.T[0], bends = name === 'short' && !double, length = H.length;
      const near = (p) => (bends ? smooth((p - length + 4.5) / 4.5) : 0);
      // [R] WSSA0039-03: the rubber is molded in steps like the links, a groove 6.7 on from groove to groove; [E] where that ends on its way into the buckle
      const PITCH = 6.7, rows0 = 2.6, last = bends ? length - 8 : S.sP - 34, relief = (p) => {
        if (!rubber || p > last) return 0; const f = (((p - rows0) % PITCH) + PITCH) % PITCH, fade = smooth((last - p) / 3);
        return fade * (-0.8 * Math.exp(-((f / 0.45) ** 2)) - 0.55 * Math.exp(-(((PITCH - f) / 0.75) ** 2)) + 0.22 * (1 - (2 * f / PITCH - 1) ** 2));
      };
      const top = (p) => mix(S.faces(p).top + relief(p), o.foldR, near(p)), under = (p) => { const u = S.faces(p).under; return mix(u + (foot - u) * (1 - smooth((p + 1) / 5.5)), o.foldR, near(p)); };
      const p0 = cutAt(top(cutAt(S.faces(0).top))), half = (p) => H.half(p) - (rubber && p < last ? 0.18 * Math.exp(-((((((p - rows0) % PITCH) + PITCH) % PITCH) / 0.5) ** 2)) : 0);
      /** The point at p, h off the line; its frame. The first 3 mm are sheared, to end upright at the case. */
      const at = (p, x, h) => { let q; if (p < 3) { const e = cutAt(h), f = (p - p0) / (3 - p0); q = line(e + (3 - e) * f); } else q = line(p); return [x, q.P[0] + q.N[0] * h, q.P[1] + q.N[1] * h]; };
      const pad = (p) => mix(0.12, 1, smooth((p + 0.5) / 5)) * mix(K.pad[0], K.pad[1], smooth((p - 6) / 40)) * (1 - near(p)) * (rubber ? 0.5 : 1), fall = (p, x) => { const w = S.width(Math.min(p, S.uP)) / 2; return pad(p) * Math.min(1, Math.abs(x) / w) ** 4; };
      const high = (side, p, x) => (side > 0 ? top(p) - fall(p, x) : -under(p)), normals = new Map();
      const normal = (side, p, x) => {
        const key = side * (p + 1000); let k = normals.get(key);
        if (!k) { const a = Math.max(p0, p - 0.06), b = Math.min(length, p + 0.06), u = at(a, 0, high(side, a, 0)), v = at(b, 0, high(side, b, 0)), t = unit([0, v[1] - u[1], v[2] - u[2]]), N = line(p).N, n = [0, -t[2], t[1]], s = (n[1] * N[0] + n[2] * N[1]) * side < 0 ? -1 : 1; normals.set(key, k = { n: n.map((c) => c * s) }); }
        if (side < 0) return k.n; const d = (fall(p, x + 0.05) - fall(p, x - 0.05)) / 0.1; return unit([d, k.n[1], k.n[2]]);
      };
      HALF[name] = { H, line, top, under, half, at, fall, high, normal, p0, length, near, v0, bends, last, relief, PITCH, rows0, tip0: H.half(length) < 1 ? length - o.tip : length, name };
    }

    /** Where a half is cut across: close together where it bends, at the squares round its holes and on the way to its tip. */
    const slot0 = S.uP - 1.7, SLOT = 1.05, slotAt = (p) => { const d = p - slot0; return !pin || d <= 0 ? 0 : d >= SLOT ? SLOT : Math.sqrt(SLOT ** 2 - (SLOT - d) ** 2); };      // [R] the slit the tongue stands in
    function stations(A) {
      const { H, line, p0, length, tip0 } = A, must = [p0, 3, ...H.holes.flatMap((h) => range(h - C, h + C, SIDE)), tip0].sort((a, b) => a - b), out = [p0], step = rubber ? 0.35 : 1.3;
      const inHole = (p) => H.holes.some((h) => Math.abs(p - h) < C - 1e-6), slit = pin && A.bends ? slot0 : 1e9;
      for (let i = 1; i < must.length; i++) {
        const a = must[i - 1], b = must[i]; if (b - a < 1e-6) continue;
        if (!inHole((a + b) / 2)) for (let p = a; p < b - 1e-6;) {
          const e = Math.min(b, p + 2), u = line(p).T, m = line((p + e) / 2).T, v = line(e).T, turn = (s, t) => Math.acos(clamp(s[0] * t[0] + s[1] * t[1], -1, 1)), n = Math.max(1, Math.ceil((e - p) / (p < A.last || !rubber ? step : 1.3)), Math.ceil((turn(u, m) + turn(m, v)) / 0.14));
          for (let k = 1; k <= n; k++) { const q = p + (e - p) * k / n; if (q < b - 1e-6 && q < slit) out.push(q); } p = e;
        }
        if (b < slit) out.push(b);
      }
      if (slit < 1e8) out.push(...range(0, 1, 9).map((t) => slot0 + (length - slot0) * t * t));
      if (tip0 < length) out.push(...range(0, 1, 26).slice(1).map((t) => tip0 + (length - tip0) * (1 - (1 - t) ** 2)));
      return out;
    }

    const COLS = range(0, 1, 7).map((t) => 1 - (1 - t) ** 1.4), marks = { furrows: [], holes: [] };
    for (const A of Object.values(HALF)) {
      const { H, name, at, high, normal, top, under, half, fall, line, length, tip0, v0 } = A, P = stations(A), last = P.length - 1;
      const hide = into(`strap-${name}, hide`), lining = into(`strap-${name}, lining`), edge = into(`strap-${name}, edge`), raw = into(`strap-${name}, holes`);
      const O = P.map((p, i) => {
        if (p <= tip0) return { p, h: half(p), np: 0, nx: 1 }; if (i === last) return { p, h: 0, np: 1, nx: 0 };
        const a = P[i - 1], b = P[i + 1], d = half(b) - half(a), l = Math.hypot(b - a, d); return { p, h: half(p), np: -d / l, nx: (b - a) / l };
      });
      const inset = (q, d) => [q.p - q.np * d, Math.max(0.004, q.h - q.nx * d)], over = H.holes.length > 0, middle = (h) => (over ? Math.min(C, 0.3 * h) : 0);
      const skinRow = O.map((q) => inset(q, RT)), backRow = O.map((q) => inset(q, RB));
      const point = (side, p, x) => ({ p: at(p, x, high(side, p, x)), n: normal(side, p, x), u: [p, x + v0] });
      for (const [skin, rows, side] of [[hide, skinRow, 1], [lining, backRow, -1]]) {
        for (const s of [1, -1]) skin.grid(P.length, COLS.length, (i, j) => { const [p, h] = rows[i]; return point(side, p, s * mix(over ? middle(h) : slotAt(p), h, COLS[j])); });
        if (over) {      // the middle strip, whole between the holes and cut round each of them
          let from = 0; const strip = (a, b) => { if (b > a) skin.grid(b - a + 1, 7, (i, j) => { const [p, h] = rows[a + i]; return point(side, p, middle(h) * (j / 3 - 1)); }); };
          for (const h of H.holes) {
            const i = P.findIndex((p) => Math.abs(p - h + C) < 1e-6); strip(from, i); from = i + SIDE;
            const RINGS = [[1, 0], [0.5, 0], [0, 0, 0.3], [0, -0.04, 0.15], [0, -0.12, 0.04], [0, -0.22, 0]];      // [towards the square's rim, height] or [0, height, distance from the lip]
            skin.grid(4 * SIDE + 1, RINGS.length, (a, j) => {
              const k = a % (4 * SIDE), e = Math.floor(k / SIDE), t = (k % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], [f, z, ring = 0] = RINGS[j], c = C * f + (o.holeR + ring) * (1 - f) / Math.hypot(u, v), p = h + u * c, x = v * c, q = point(side, p, x);
              if (z) { const N = line(p).N, w = side * z; q.p = [q.p[0], q.p[1] + N[0] * w, q.p[2] + N[1] * w]; const l = Math.hypot(u, v), T = line(p).T, g = Math.min(1, -4 * z); q.n = unit([q.n[0] - g * v / l, q.n[1] - g * T[0] * u / l, q.n[2] - g * T[1] * u / l]); }
              return q;
            });
          }
          strip(from, last);
        }
      }
      for (const h of H.holes) raw.grid(25, 2, (a, j) => { const b = 2 * Math.PI * a / 24, p = h + o.holeR * Math.cos(b), T = line(p).T; return { p: at(p, o.holeR * Math.sin(b), j ? top(p) - 0.2 : 0.2 - under(p)), n: [-Math.sin(b), -Math.cos(b) * T[0], -Math.cos(b) * T[1]], u: [p, v0] }; });
      // the painted edge: a rounded corner, the wall, a smaller corner
      const Q = range(0, Math.PI / 2, 5), prof = [...Q.map((a) => [RT * (1 - Math.sin(a)), 1, RT * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]), ...Q.slice().reverse().map((a) => [RB * (1 - Math.sin(a)), -1, RB * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a)])];
      for (const s of [1, -1]) edge.grid(P.length, prof.length, (i, j) => {
        const [d, side, drop, out, up] = prof[j], [p, h] = inset(O[i], d), [pc, hc] = inset(O[i], side > 0 ? RT : RB), { N, T } = line(p), q = O[i], z = side > 0 ? top(pc) - fall(pc, hc) - drop : drop - under(pc);
        return { p: at(p, s * h, z), n: unit([s * out * q.nx, N[0] * up + T[0] * out * q.np, N[1] * up + T[1] * out * q.np]), u: [p, z + v0 + 5] };
      });
      // the upright end at the case
      { const p = P[0], T = line(p).T, h = half(p) - 0.02; edge.grid(9, 2, (i, j) => { const x = h * (i / 4 - 1); return { p: at(p, x, j ? top(p) - fall(p, x) : -under(p)), n: [0, -Math.sign(T[0]), 0], u: [x, j + v0] }; }); }
      if (A.bends) {     // round the bar of the buckle, with the slit for its tongue
        const { P: B, N, T } = line(length), h = half(length), r = o.foldR, x0 = pin ? SLOT : 0, F = range(0, Math.PI, 16);
        const put = (f, x, k, side, tilt, u) => { const c = Math.cos(f), s = Math.sin(f), n = [N[0] * c + T[0] * s, N[1] * c + T[1] * s]; return { p: [x, B[0] + n[0] * k, B[1] + n[1] * k], n: unit([side, n[0] * tilt, n[1] * tilt]), u }; };
        for (const s of [1, -1]) {
          hide.grid(17, 6, (i, j) => { const x = s * mix(x0, h - RT, j / 5); return put(F[i], x, r, 0, 1, [length + r * F[i], x + v0]); });
          edge.grid(17, 7, (i, j) => { const a = Math.min(j, 5) / 5 * Math.PI / 2; return put(F[i], s * (h - RT + RT * Math.sin(a)), j > 5 ? 0.02 : r - RT * (1 - Math.cos(a)), s * Math.sin(a), Math.cos(a), [F[i], j + v0]); });
          if (x0) { raw.grid(17, 2, (i, j) => put(F[i], s * x0, j ? r : 0.02, -s, 0, [F[i], j + v0])); const W = P.filter((p) => p >= slot0 - 1e-6); raw.grid(W.length, 2, (i, j) => { const p = W[i]; return { p: at(p, s * slotAt(p), j ? top(p) : -under(p)), n: [-s, 0, 0], u: [p, j + v0] }; }); }
        }
      }

      if (rubber) {      // its screws, one pair a link
        const R = 1.05, one = screw({ r: R, wide: 0.3, deep: 0.2, high: 0.1, edge: 0.07 }), heads = into('strap screws'), slots = into('strap screw slots'), r = rng(name === 'short' ? 39 : 93), sunk = into(`strap-${name}, screw holes`);
        for (let p = A.rows0 + A.PITCH * 0.42 - A.PITCH; p < A.last - 2; p += A.PITCH) if (p > A.p0 + R) for (const s of [1, -1]) {
          const x = s * 0.76 * half(p), n = normal(1, p, x), q = at(p, x, high(1, p, x)), m = stand(...q, n, 180 * r()); heads.add(one.head, m); slots.add(one.slot, m);
          const ring = new Skin(); ring.grid(25, 2, (i, j) => { const a = i / 12 * Math.PI, k = R + (j ? 0.12 : -0.02); return { p: [k * Math.cos(a), k * Math.sin(a), 0.035], n: [0, 0, 1], u: [0, v0] }; }); sunk.add(ring, m);
        }
        continue;
      }
      // ---- the thread, on both faces, each stitch slanting a little across the row from hole to hole
      const thread = into(`strap-${name}, thread`), sewn = look.under ? into(`strap-${name}, sewn`) : thread, R = K.thread;
      const sew = (path, pitch) => {
        const acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
        const total = acc[acc.length - 1], n = Math.max(1, Math.round(total / pitch)), on = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); };
        for (let k = 0; k <= n; k++) { const a = on(Math.max(0, total * k / n - 0.1)), b = on(Math.min(total, total * k / n + 0.1)); marks.holes.push([name, ...on(total * k / n), Math.atan2(b[1] - a[1], b[0] - a[0])]); }
        for (let d = 0; d <= total; d += 0.25) marks.furrows.push([name, ...on(d)]);
        for (let k = 0; k < n; k++) for (const face of [1, -1]) {
          const a = on(total * k / n), b = on(total * (k + 1) / n), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], lean = 0.14;
          (face > 0 ? thread : sewn).grid(9, 8, (i, j) => {
            const t = 0.5 - 0.5 * Math.cos(Math.PI * i / 8), f = (j / 7 * 260 - 40) * Math.PI / 180, r = R * (0.78 + 0.22 * Math.sin(Math.PI * t)) * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.15, y = lean * (1 - 2 * t) + r * Math.cos(f), g = -0.02 + 1.04 * t;
            const p = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y, z = -0.36 + 0.34 * Math.sin(Math.PI * t) ** 0.35 + 0.85 * r * Math.sin(f), q = line(p), c = Math.cos(f), s = Math.sin(f) * face;
            return { p: at(p, x, high(face, p, x) + face * z), n: unit([e[1] * c + 0, e[0] * c * q.T[0] + q.N[0] * s, e[0] * c * q.T[1] + q.N[1] * s]), u: [t * l / 1.5, j / 7] };
          });
        }
      };
      const side = (from, to, s) => range(from, to, 40).map((p) => [p, s * (half(p) - K.inset)]);
      if (tip0 >= length) {
        for (const s of [1, -1]) sew(side(K.row, length - K.rowEnd, s), K.pitch);
        if (K.crossRow) { const p = length - K.rowEnd, h = half(p) - K.inset; sew(range(-h, h, 8).map((x) => [p, x]), K.pitch); }
      } else {
        const row = [[K.row, half(K.row) - K.inset], ...O.filter((q) => q.p > K.row + 0.2 && q.p < length - K.apex - 0.4).map((q) => inset(q, K.inset)), [length - K.apex, 0]].filter((q, i, l) => i === 0 || i === l.length - 1 || (q[1] > 0.15 && q[0] < length - K.apex - 0.2));
        sew([...row, ...row.slice(0, -1).reverse().map(([p, x]) => [p, -x])], K.pitch);
      }
      // the bars: a cord laid twice round the edge
      for (const p of K.wraps) for (const s of [1, -1]) {
        const h = half(p), T = top(p) - fall(p, h), U = under(p), r = 0.27, k = h - K.inset, way = [[k, top(p) - 0.35], [k + 0.18, top(p) + 0.05], [k + 0.8, top(p) - fall(p, k + 0.8) + 0.2], [h - 0.45, T + 0.2], [h + 0.02, T - 0.02], [h + 0.2, T - 0.5], [h + 0.2, 0.4 - U], [h - 0.05, 0.02 - U], [h - 0.5, -U - 0.18], [k + 0.8, -U - 0.18], [k + 0.18, -U - 0.03], [k, 0.3 - U]];
        const curve = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, z, 0)), false, 'centripetal'), n = 30, pts = curve.getPoints(n), { N, T: dir } = line(p), long = curve.getLength();
        for (const lay of [-0.25, 0.25]) thread.grid(n + 1, 8, (i, j) => {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], t = unit([b.x - a.x, b.y - a.y, 0]), out = [-t[1], t[0]], f = 2 * Math.PI * j / 7, c = Math.cos(f), g = Math.sin(f), off = lay + 0.12 * Math.sin(i / n * 5 + lay) + r * g, q = pts[i], R2 = r * Math.min(1, 0.6 + 0.1 * Math.min(i, n - i));
          const w = at(p + off, s * (q.x + out[0] * c * R2), q.y + out[1] * c * R2); return { p: w, n: unit([s * out[0] * c, N[0] * out[1] * c + dir[0] * g, N[1] * out[1] * c + dir[1] * g]), u: [i / n * long / 1.5, j / 7] };
        });
        for (const x of [k]) marks.holes.push([name, p - 0.3, s * x, 0], [name, p + 0.3, s * x, 0]);
      }
    }

    // ---- the loops: the first is sewn into the short half, the second slides on it
    const PLAIN = S.uP + 5;
    o.loops.forEach((back, nth) => {
      const A = HALF.short, u = S.uP - back - o.loopW / 2, q = S.base(u), s = 2 * S.half - u, w = o.loopW / 2, hx = A.half(u) + 0.3, R = 1.7, low = -A.under(u) - 0.05, hi = S.lift(s) + S.faces(s).top + 0.08, path = [], skin = into('strap loops, hide'), rim = into('strap loops, edge');
      const corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 7)) { const c = Math.cos(a * Math.PI / 180), d = Math.sin(a * Math.PI / 180); path.push([cx + R * c, cy + R * d, c, d]); } };
      path.push([0, low, 0, -1]); corner(hx - R, low + R, 270); corner(hx - R, hi - R, 0); for (const x of range(hx - R, R - hx, 10).slice(1, -1)) { const t = x / (hx - R), n = unit([0.5 * t, 1]); path.push([x, hi + 0.25 * (1 - t * t), ...n]); } corner(R - hx, hi - R, 90); corner(R - hx, low + R, 180); path.push([0, low, 0, -1]);
      const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
      // [R] WSSA0046-06: a raised band in the middle, a bead along each side
      const thick = (a) => { const d = Math.abs(a); return 0.95 + 0.42 * (1 - smooth((d - 1.55) / 0.35)) + 0.3 * Math.exp(-(((d - w + 0.62) / 0.42) ** 2)); }, less = (p) => (p[3] < -0.5 ? 0.62 : 1);
      const at = (p, a, t) => { const y = p[1] + p[3] * t; return [p[0] + p[2] * t, q.P[0] + q.N[0] * y + q.T[0] * a, q.P[1] + q.N[1] * y + q.T[1] * a]; }, cols = range(-w, w, 26), n = path.length;
      skin.grid(n, 27, (i, j) => { const p = path[i], a = cols[j], round = 0.35 * Math.max(0, 1 - (w - Math.abs(a)) / 0.35) ** 2, d = (thick(a + 0.02) - thick(a - 0.02)) / 0.04 - (Math.abs(a) > w - 0.3 ? Math.sign(a) * 2 : 0), m = unit([1, -d]); return { p: at(p, a, (thick(a) - round) * less(p)), n: unit([p[2] * m[0], q.N[0] * p[3] * m[0] + q.T[0] * m[1], q.N[1] * p[3] * m[0] + q.T[1] * m[1]]), u: [PLAIN + 4 + nth * 8 + a, clamp(run[n - 1] / 2 - run[i], -10, 10)] }; });
      for (const s2 of [1, -1]) rim.grid(n, 2, (i, j) => { const p = path[i]; return { p: at(p, s2 * w, j ? (thick(w) - 0.35) * less(p) : 0), n: [0, q.T[0] * s2, q.T[1] * s2], u: [run[i], j] }; });
      rim.grid(n, 2, (i, j) => { const p = path[i]; return { p: at(p, w * (2 * j - 1), 0), n: [-p[2], -q.N[0] * p[3], -q.N[1] * p[3]], u: [run[i], j] }; });
    });

    const p0 = Math.min(HALF.short.p0, HALF.long.p0) - 0.5, leather = makeLeather({ M, renderer, look, marks, creases: K.creases, plainFrom: double ? 1e3 : PLAIN, box: { p0, len: Math.max(HALF.long.length, HALF.short.length, PLAIN + 16) + 1 - p0, half: o.width / 2 + 0.6 } });
    const metal = metals.of(model.metal), of = { hide: leather.hide, lining: leather.lining, edge: leather.edge, thread: leather.thread, sewn: leather.sewn, holes: leather.hole, 'screw holes': leather.hole };
    const parts = Object.entries(skins).filter(([, k]) => k.I.length).map(([name, k]) => k.mesh(name, name === 'strap screws' ? metals.steel.screw : name === 'strap screw slots' ? metals.steel.slot : of[name.split(', ')[1]]));
    const held = ends({ metals, metal, model, M }), group = groupOf('strap', ...parts, ...held);
    if (report) report.strap.paintMs = Math.round(performance.now() - t0);
    return freeing(group, [leather, ...(held.own || [])]);
  }
  return { buildStrap };
}

export default function (size) {
  const { D } = size, end = size.part(makeEnd), band = size.part(makeBand);
  /** The steel piece in the end of each half, the same as under the bracelet: the plate with its hooks and the slot for the QuickSwitch bar (endlink.js). */
  const ends = ({ metal, M }) => {
    const B = { satin: bag(), polished: bag(), dark: bag() }, q = end.lay(band.line());
    for (const mirror of [1, -1]) { for (const b of Object.values(B)) b.at(0, 0, 0, { mirror }); end.under(B, q, mirror, true); }
    return [['strap ends', B.satin, metal.satinAO], ['strap end edges', B.polished, metal.polishedAO], ['strap end gaps', B.dark, M.dark]].filter(([, b]) => b.count).map(([name, b, m]) => { const o = new THREE.Mesh(b.geometry(name !== 'strap end gaps'), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; });
  };
  return strapOf(size, SANTOS, { straps: { ...STRAPS, rubber: { kind: 'rubber', color: '#2c2c2d', edge: '#242425', stitch: '#2c2c2d' } }, ends, cut: D.bezel.at(-1)[1] + 0.05, foot: 2.35 });
}
