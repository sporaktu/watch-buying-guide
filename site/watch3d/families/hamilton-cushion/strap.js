// The Hamilton Cushion's leather strap: a short piece from 12 o'clock to the buckle's bar, a long one with eight holes from 6 o'clock, two
// loops. Where it runs, how wide and how thick it is comes from band.js; the leather is leather.js; the pin buckle is buckle.js.
// [R] The middle is padded and stands over two flat edges, with a row of stitches at its foot that goes round the point of the long piece.
// Inside, the hide comes round the case's bar and lies over the nubuck for 10 mm, with the slot of the quick-release pin in it; at the
// buckle it does so for 22 mm, sewn down across. Hamilton's straight front at 32 px/mm, Time+Tide's and Fratello's pictures of the inside.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, merge } from '../../kit/geo.js';
import { smooth, solveStrap } from './band.js';
import { TILE, makeLeather } from './leather.js';
import { stamp } from './strap-stamp.js';

const RT = 0.55, RB = 0.35, LIP = 0.5, LINED = 0.05;     // [E] the rounds of the edge; how far the hide comes round under it; how proud the lining lies
const TURN = 10.4, BACK = 22;                            // [R] the hide on the inside: from the case's bar, and before the buckle's
const CELL = 1.7, SIDE = 8;                              // half the square worked round a hole, and the steps along one side of it
const SLOT = { half: 1.05, back: 1.7 };                  // [R] the slot for the tang
const PIN = { in: 1.5, s: 0.75, r: 0.55, long: 4.6 };    // [R] the quick-release knob, this far in from the edge: towards the crown at 12, away from it at 6
const GROOVE = 0.17;                                     // [E] how deep the thread has drawn the leather in

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n), mix = (a, b, t) => a + (b - a) * t;

/** A grid of ni by nj corners, each given whole by vert(i, j, v): position p, normal n, uv, shade. Its faces are turned to agree with n. */
export function sheet(ni, nj, vert, tile = TILE) {
  const c = ni * nj, P = new Float32Array(3 * c), N = new Float32Array(3 * c), U = new Float32Array(2 * c), C = new Float32Array(3 * c), I = [], v = { p: [0, 0, 0], n: [0, 0, 1], uv: [0, 0], shade: 1 };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const k = i * nj + j; v.shade = 1; vert(i, j, v); const l = Math.hypot(...v.n) || 1; P.set(v.p, 3 * k); N.set(v.n.map((q) => q / l), 3 * k); U.set([v.uv[0] / tile, v.uv[1] / tile], 2 * k); C.fill(v.shade, 3 * k, 3 * k + 3); }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + 1, d = a + nj, e = d + 1; I.push(a, d, b, b, d, e); }
  let vote = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, d] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[d] - P[a], y2 = P[d + 1] - P[a + 1], z2 = P[d + 2] - P[a + 2];
    vote += (y1 * z2 - z1 * y2) * N[a] + (z1 * x2 - x1 * z2) * N[a + 1] + (x1 * y2 - y1 * x2) * N[a + 2];
  }
  if (vote < 0) for (let t = 0; t < I.length; t += 3) [I[t + 1], I[t + 2]] = [I[t + 2], I[t + 1]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I);
  return g;
}

export default (size) => {
  const S = solveStrap(size), { D } = size, o = S.o;

  async function buildStrap({ M, model, report, trim }) {
    const group = new THREE.Group(), lists = {}, into = (name, g) => (lists[name] ||= []).push(g), mats = await makeLeather(model.strap, { M }); group.name = 'strap';
    report.warnings.push(...S.failures.map((f) => `strap: ${f}`));

    // ---- the pieces as surfaces
    const lines = { short: S.shortLine, long: S.longLine }, had = new Map(), tip0 = o.long - o.tip, slot0 = S.uP - SLOT.back, end = { short: S.uP, long: o.long };
    const line = (piece, s) => { const key = piece + s; let q = had.get(key); if (!q) had.set(key, (q = lines[piece](s))); return q; };
    const put = (piece, s, x, off, p) => { const q = line(piece, s); p[0] = x; p[1] = q.P[0] + q.N[0] * off; p[2] = q.P[1] + q.N[1] * off; };
    const near = (piece, s) => (piece === 'short' ? smooth((s - S.uP + 4.5) / 4.5) : 0), full = (s) => S.width(s) / 2, halfAt = { short: full, long: S.longHalf };
    const U = (piece, s) => mix(S.faces(s).under, o.foldR, near(piece, s)), F = (piece, s) => mix(S.faces(s).flange, o.foldR, near(piece, s));
    const slotAt = (s) => { const d = s - slot0; return d <= 0 ? 0 : d >= SLOT.half ? SLOT.half : Math.sqrt(SLOT.half ** 2 - (SLOT.half - d) ** 2); };
    const uniq = (list) => list.sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 1e-6);
    const stations = {
      short: uniq([...range(0, 6, 12), ...range(6, S.uP - BACK, 42), ...range(S.uP - BACK, slot0, 16), ...range(0, 1, 7).map((t) => slot0 + SLOT.half * t * t), ...range(slot0 + SLOT.half, S.uP, 3)]),
      long: uniq([...range(0, 6, 12), ...range(6, TURN, 4), ...range(TURN, S.holeS[0] - CELL, 26), ...S.holeS.flatMap((h, i) => [...range(h - CELL, h + CELL, SIDE), ...(S.holeS[i + 1] ? range(h + CELL, S.holeS[i + 1] - CELL, 3) : range(h + CELL, tip0, 3))]), ...range(0, 1, 34).map((t) => tip0 + o.tip * (1 - (1 - t) ** 2))]),
    };
    /** The outline of a piece: s, half width and the way out from it, along s and across. Only the point leans. */
    const outline = (piece) => stations[piece].map((s, i, all) => {
      const h = halfAt[piece](s); if (piece === 'short' || s < tip0) return { s, h, ns: 0, nx: 1 }; if (i === all.length - 1) return { s, h: 0, ns: 1, nx: 0 };
      const a = all[i - 1], b = all[i + 1], dh = halfAt[piece](b) - halfAt[piece](a), l = Math.hypot(b - a, dh); return { s, h, ns: -dh / l, nx: (b - a) / l };
    });
    const inset = (q, d) => [q.s - q.ns * d, Math.max(0.0005, q.h - q.nx * d)], O = { short: outline('short'), long: outline('long') };

    // ---- the rows of stitches: paths of [s, x], and for any spot how far the nearest is and how many stitches along it
    const rowEnd = S.uP - 1.2, right = O.long.map((q) => inset(q, o.stitchIn)).filter((q, i, all) => q[0] > o.stitchAt && q[1] > 0.01 && (!i || q[1] <= all[i - 1][1] + 0.5));
    right.unshift([o.stitchAt, halfAt.long(o.stitchAt) - o.stitchIn]); right.push([o.long - o.stitchIn, 0]);
    const rows = { long: [[...right, ...right.slice(0, -1).reverse().map(([s, x]) => [s, -x])]], short: [1, -1].map((k) => range(o.stitchAt, rowEnd, 40).map((s) => [s, k * (full(s) - o.stitchIn)])) }, runs = new Map();
    const measure = (path) => { const run = [0]; for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); runs.set(path, { run, n: Math.round(run[run.length - 1] / o.stitch) }); };
    for (const list of Object.values(rows)) list.forEach(measure);
    const seam = (piece, s, x) => {
      let best = 81, at = 0;
      for (const path of rows[piece]) { const { run, n } = runs.get(path), all = run[run.length - 1];
        for (let i = 1; i < path.length; i++) {
          const [s0, x0] = path[i - 1]; if (Math.abs(s0 - s) > 6) continue; const ds = path[i][0] - s0, dx = path[i][1] - x0, t = Math.min(1, Math.max(0, ((s - s0) * ds + (x - x0) * dx) / (ds * ds + dx * dx))), d = (s - s0 - t * ds) ** 2 + (x - x0 - t * dx) ** 2;
          if (d < best) { best = d; at = (mix(run[i - 1], run[i], t) / all) * n; }
        } }
      return [Math.sqrt(best), at];
    };
    /** How far a spot lies inside the piece's edge: the padding follows it, so it also goes round the point. */
    const depth = (piece, s, x) => { const h = halfAt[piece](Math.min(s, piece === 'long' ? tip0 : s)) - Math.abs(x); if (piece === 'short' || s < tip0 - 4) return h; return Math.min(h, (halfAt.long(s) - Math.abs(x)) * 0.8 + 0.01, o.long - s); };
    const outside = (piece, s, x) => {
      const rise = smooth((depth(piece, s, x) - o.slope[0]) / (o.slope[1] - o.slope[0])), w = full(s);
      return F(piece, s) + S.pad(s) * (1 - near(piece, s)) * rise * (1 - 0.22 * (x / w) ** 2) - GROOVE * (1 - 0.6 * near(piece, s)) * Math.exp(-((seam(piece, s, x)[0] / 0.42) ** 2));
    };
    const shade = (piece, s, x) => { const [d, k] = seam(piece, s, x), f = k - Math.floor(k), hole = Math.exp(-((Math.min(f, 1 - f) / 0.09) ** 2)); return 1 - Math.exp(-((d / 0.5) ** 2)) * (0.3 + 0.35 * hole); };
    const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0], E = [0, 0, 0];
    /** The way out of the outside at a spot, from its neighbours, so that every sheet of it agrees where two meet. */
    const normal = (piece, s, x, n) => {
      const e = 0.05, s0 = Math.max(0, s - e), s1 = Math.min(end[piece], s + e), q = line(piece, s);
      put(piece, s0, x, outside(piece, s0, x), A); put(piece, s1, x, outside(piece, s1, x), B); put(piece, s, x - e, outside(piece, s, x - e), C); put(piece, s, x + e, outside(piece, s, x + e), E);
      const a = B.map((v, i) => v - A[i]), b = E.map((v, i) => v - C[i]); n[0] = a[1] * b[2] - a[2] * b[1]; n[1] = a[2] * b[0] - a[0] * b[2]; n[2] = a[0] * b[1] - a[1] * b[0];
      if (n[1] * q.N[0] + n[2] * q.N[1] < 0) for (let i = 0; i < 3; i++) n[i] *= -1;
    };
    const down = (piece, s, n) => { const q = line(piece, s); n[0] = 0; n[1] = -q.N[0]; n[2] = -q.N[1]; }, shift = { short: 9, long: 0 };
    const top = (piece, s, x, v) => { put(piece, s, x, outside(piece, s, x), v.p); normal(piece, s, x, v.n); v.uv = [s, x + shift[piece]]; v.shade = shade(piece, s, x); };
    const under = {
      hide: (piece, s, x, v) => { put(piece, s, x, -U(piece, s), v.p); down(piece, s, v.n); v.uv = [s, x + shift[piece]]; },
      lining: (piece, s, x, v) => { put(piece, s, x, -U(piece, s) - LINED, v.p); down(piece, s, v.n); v.uv = [s, x]; },
    };

    const COLS = [1.95, 1.5, 1.1, 0.75, 0.45, 0.22, 0, -0.25, -0.5, -0.85].map((d) => o.stitchIn + d).concat(RT);
    for (const piece of ['short', 'long']) {
      const rim = O[piece], last = rim.length - 1, iTurn = rim.findIndex((q) => q.s > TURN - 1e-6), iBack = piece === 'short' ? rim.findIndex((q) => q.s > S.uP - BACK - 1e-6) : last;
      const hide = `strap-${piece}`, lining = `${hide}, lining`, middle = (x) => Math.min(CELL, 0.3 * x), start = (s, x) => (piece === 'short' ? slotAt(s) : middle(x));
      for (const k of [1, -1]) {
        into(hide, sheet(rim.length, 6 + COLS.length, (i, j, v) => { const [s0, x0] = inset(rim[i], COLS[0]); if (j < 6) top(piece, s0, k * mix(start(s0, x0), x0, j / 6), v); else { const [s, x] = inset(rim[i], COLS[j - 6]); top(piece, s, k * x, v); } }));
        // the edge: round, down, round and in under it
        const prof = [...range(0, 90, 5), 90.001, ...range(90, 180, 4).slice(1), 181];
        into(hide, sheet(rim.length, prof.length, (i, j, v) => {
          const a = Math.min(prof[j], 180) * DEG, low = prof[j] > 90, r = low ? RB : RT, q = rim[i], d = prof[j] > 180 ? LIP + 0.5 : r * (1 - Math.sin(a)), [s, x] = inset(q, d), [st, xt] = inset(q, RT), f = line(piece, s);
          put(piece, s, k * x, low ? -U(piece, s) + r * (1 + Math.cos(a)) : outside(piece, st, k * xt) - r * (1 - Math.cos(a)), v.p);
          if (!j) normal(piece, st, k * xt, v.n); else { const c = Math.cos(a), e = Math.sin(a); v.n[0] = e * q.nx * k; v.n[1] = c * f.N[0] + e * q.ns * f.T[0]; v.n[2] = c * f.N[1] + e * q.ns * f.T[1]; }
          v.uv = [s, k * (x + (low ? RT + 2 + RB * a : RT * a)) + shift[piece]];
        }));
        const flat = (name, how, i0, i1, d) => into(name, sheet(i1 - i0 + 1, 5, (i, j, v) => { const [s, x] = inset(rim[i0 + i], d), from = name === lining && piece === 'short' ? 0 : start(s, x); under[how](piece, s, k * mix(from, x, j / 4), v); }));
        flat(hide, 'hide', 0, iTurn + 1, LIP); flat(lining, 'lining', iTurn, iBack, LIP - 0.04);
        into(lining, sheet(iBack - iTurn + 1, 2, (i, j, v) => { const q = rim[iTurn + i], [s, x] = inset(q, LIP - 0.04), f = line(piece, s); put(piece, s, k * x, -U(piece, s) - (j ? LINED : -0.02), v.p); v.n = [k * q.nx, q.ns * f.T[0], q.ns * f.T[1]]; v.uv = [s, k * x]; v.shade = 0.8; }));      // the lining's own thin edge
        if (piece === 'short') flat(hide, 'hide', iBack - 1, last, LIP);
      }
      if (piece === 'long') {      // the middle, whole between the holes and cut round each
        const R = o.holeR, deep = rim.map((q) => inset(q, COLS[0])), low = rim.map((q) => inset(q, LIP - 0.04));
        for (const [name, how, list, begin] of [[hide, top, deep, 0], [lining, under.lining, low, iTurn]]) {
          let i0 = begin; const strip = (a, b) => { if (b > a) into(name, sheet(b - a + 1, 5, (i, j, v) => { const [s, x] = list[a + i]; how(piece, s, middle(x) * (j / 2 - 1), v); })); };
          for (const h of S.holeS) {
            const i = rim.findIndex((q) => Math.abs(q.s - (h - CELL)) < 1e-6); strip(i0, i); i0 = i + SIDE;
            into(name, sheet(4 * SIDE + 1, 4, (a, j, v) => { const e = Math.floor((a % (4 * SIDE)) / SIDE), t = ((a % SIDE) / SIDE) * 2 - 1, [p, q] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], f = [1, 0.5, 0.15, 0][j], c = CELL * f + (R * (1 - f)) / Math.hypot(p, q); how(piece, h + p * c, q * c, v); }));
          }
          strip(i0, last);
        }
        into(hide, sheet(iTurn + 2, 3, (i, j, v) => under.hide(piece, rim[i].s, middle(low[i][1]) * (j - 1), v)));
        for (const h of S.holeS) into(`${hide}, holes`, sheet(29, 2, (a, j, v) => { const b = (TAU * (a % 28)) / 28, s = h + R * Math.cos(b), x = R * Math.sin(b); put(piece, s, x, j ? outside(piece, s, x) : -U(piece, s) - LINED, v.p); v.n = [-Math.sin(b), 0.001, 0]; }));
      } else for (const k of [1, -1]) into(`${hide}, holes`, sheet(9, 2, (i, j, v) => { const s = mix(slot0, S.uP, (i / 8) ** 2); put(piece, s, k * slotAt(s), j ? outside(piece, s, k * slotAt(s)) : -U(piece, s), v.p); v.n = [-k, 0, 0]; }));

      // round the case's bar, and the short piece round the buckle's
      for (const w of [{ s: 0, dir: -1, y: S.foldY, x0: 0 }, ...(piece === 'short' ? [{ s: S.uP, dir: 1, y: o.foldR, x0: SLOT.half }] : [])]) {
        const q = line(piece, w.s), h = halfAt[piece](w.s), up = F(piece, w.s), dn = U(piece, w.s), cols = [...range(w.x0, h - RT, 6).map((x) => [x, 0]), ...range(0, 90, 4).slice(1).map((a) => [h - RT + RT * Math.sin(a * DEG), a])];
        const spot = (a, x, less, v) => { const c = Math.cos(a), e = Math.sin(a), ry = c > 0 ? up : dn, wy = w.y + (w.s ? 0 : o.sag * (x / 9) ** 2), nl = Math.hypot(c / ry, e / wy), n0 = c / ry / nl, n1 = e / wy / nl, hh = c * ry - n0 * less, y = (e * wy - n1 * less) * w.dir; v.p = [x, q.P[0] + q.N[0] * hh + q.T[0] * y, q.P[1] + q.N[1] * hh + q.T[1] * y]; return [n0, n1 * w.dir, w.s ? 0 : -n1 * e * o.sag * (2 * x) / 81]; };
        for (const k of [1, -1]) {
          into(hide, sheet(17, cols.length, (i, j, v) => { const a = (Math.PI * i) / 16, [x, c] = cols[j], [n0, n1, nx] = spot(a, k * x, RT * (1 - Math.cos(c * DEG)), v), f = Math.cos(c * DEG); v.n = [k * Math.sin(c * DEG) + f * nx, f * (n0 * q.N[0] + n1 * q.T[0]), f * (n0 * q.N[1] + n1 * q.T[1])]; v.uv = [w.s + w.dir * 1.3 * a, k * x + shift[piece]]; }));
          into(hide, sheet(17, 2, (i, j, v) => { spot((Math.PI * i) / 16, k * h, j ? RT : Math.min(up, dn, w.y) - 0.02, v); v.n = [k, 0, 0]; v.uv = [w.s, k * h + shift[piece]]; }));
          if (w.x0) into(`${hide}, holes`, sheet(17, 2, (i, j, v) => { spot((Math.PI * i) / 16, k * w.x0, j ? 0.02 : 1, v); v.n = [-k, 0, 0]; }));
        }
      }
      { // the quick-release pin in its slot on the inside
        const k = piece === 'short' ? 1 : -1, q = line(piece, PIN.s), x1 = k * (full(0) - PIN.in), x0 = x1 - k * PIN.long, off = -U(piece, PIN.s), at = (x, s, h, v) => { v.p = [x, q.P[0] + q.T[0] * s + q.N[0] * h, q.P[1] + q.T[1] * s + q.N[1] * h]; }, out = (v, x, s, h) => { v.n = [x, q.T[0] * s + q.N[0] * h, q.T[1] * s + q.N[1] * h]; };
        into(`${hide}, holes`, sheet(25, 2, (i, j, v) => { const a = (TAU * i) / 24, c = Math.cos(a), e = Math.sin(a); at((c * k > 0 ? x1 : x0) + (j ? 0.55 * c : 0), j ? 0.55 * e : 0, off - 0.02, v); out(v, 0, 0, -1); }));
        into(`${hide}, pin`, sheet(2, 13, (i, j, v) => { const a = (TAU * j) / 12; at(i ? x1 : x0 + k * 0.4, 0.26 * Math.cos(a), off + 0.06 + 0.26 * Math.sin(a), v); out(v, 0, Math.cos(a), Math.sin(a)); }));
        into(`${hide}, pin`, sheet(13, 21, (i, j, v) => { const b = (Math.PI * i) / 12, a = (TAU * j) / 20, n = [Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b)]; at(x1 + PIN.r * n[0], PIN.r * n[1], off + 0.2 + PIN.r * n[2], v); out(v, ...n); }));
      }
    }

    // ---- the stitches: outside almost hole to hole, inside shorter and aslant
    const stitch = (name, piece, a, b, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], r = face > 0 ? 0.24 : 0.2, lean = face > 0 ? 0.07 : 0.24, from = face > 0 ? 0.04 : 0.14;
      into(name, sheet(9, 8, (i, j, v) => {
        const t = i / 8, g = mix(from, 1 - from, t), w = Math.PI * ((j / 7) * 1.2 - 0.1), rr = r * Math.sin(Math.PI * (0.08 + 0.84 * t)) ** 0.35, y = lean * (1 - 2 * t) + rr * Math.cos(w), s = a[0] + d[0] * l * g - d[1] * y, x = a[1] + d[1] * l * g + d[0] * y, f = line(piece, s);
        const lift = (face > 0 ? -0.3 : -0.26) + 0.24 * Math.sin(Math.PI * t) ** 0.35 + rr * Math.sin(w), slope = 0.9 * (0.5 - t) ** 3 * 8;
        put(piece, s, x, face > 0 ? outside(piece, s, x) + 0.05 + lift : -(U(piece, s) + LINED + 0.02 + lift), v.p);
        const c = Math.cos(w), e = Math.sin(w) * face, ns = -d[1] * c - d[0] * slope, nx = d[0] * c - d[1] * slope; v.n = [nx, e * f.N[0] + ns * f.T[0], e * f.N[1] + ns * f.T[1]]; v.uv = [t * l, j / 7]; v.shade = 0.75 + 0.25 * Math.sin(Math.PI * t) - 0.16 * Math.abs(Math.sin((t * l / 0.5 + j / 7) * Math.PI));
      }));
    };
    const sew = (piece, path, n, faces) => { const { run } = runs.get(path), all = run[run.length - 1], spot = (d) => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1]); return path[i - 1].map((q, c) => mix(q, path[i][c], t)); };
      for (let k = 0; k < n; k++) for (const face of faces) stitch(`strap-${piece}, ${face > 0 ? 'thread' : 'sewn'}`, piece, spot((all * k) / n), spot((all * (k + 1)) / n), face); };
    for (const piece of ['short', 'long']) for (const path of rows[piece]) sew(piece, path, runs.get(path).n, [1, -1]);
    { const s = S.uP - BACK + 4.6, h = full(s) - o.stitchIn - 1.2, path = [[s, -h], [s, h]]; measure(path); sew('short', path, runs.get(path).n, [-1]); }      // [R] the row across, where the hide is sewn down inside

    // ---- what is pressed into the lining
    const pressed = stamp(size, S, { TURN, BACK }).map(({ piece, map, make }, i) => {
      const g = make((s, x, v) => { put(piece, s, x, -U(piece, s) - LINED - 0.012, v.p); down(piece, s, v.n); }, sheet), ink = mats.lining.clone(); ink.normalMap = null; ink.vertexColors = false; ink.color.set(0xffffff); ink.map = map; ink.transparent = true; ink.depthWrite = false;
      const m = new THREE.Mesh(g, ink); m.name = `strap-${piece}, stamp ${i + 1}`; m.receiveShadow = true; m.renderOrder = 1; group.add(m); return [map, ink];
    }).flat();

    // ---- the loops: a plain band of the same hide, its edges cut square and rounded off
    o.loops.forEach((back) => {
      const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = full(u) + 0.28, w = o.loopW / 2, R = 0.9, lo = -U('short', u) - LINED - 0.05, hi = S.lift(s) + S.faces(s).top + 0.06, path = [];
      const round = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 6)) path.push([cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)]); };
      path.push([0, lo, 0, -1], [3, lo, 0, -1]); round(hx - R, lo + R, 270); round(hx - R, hi - R, 0); path.push([3, hi, 0, 1], [0, hi, 0, 1], [-3, hi, 0, 1]); round(R - hx, hi - R, 90); round(R - hx, lo + R, 180); path.push([-3, lo, 0, -1], [0, lo, 0, -1]);
      const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
      const thick = (a) => o.loopT * (1 - 0.1 * (a / w) ** 2), prof = [[-w + 0.02, 0], [-w, 0.35], [-w + 0.05, 0.66], [-w + 0.2, thick(w) - 0.03], ...range(-w + 0.45, w - 0.45, 8).map((a) => [a, thick(a)]), [w - 0.2, thick(w) - 0.03], [w - 0.05, 0.66], [w, 0.35], [w - 0.02, 0]];
      into('strap-loops', sheet(path.length, prof.length, (i, j, v) => {
        const [x, y, nx, ny] = path[i], [a, t0] = prof[j], b = prof[Math.max(j - 1, 0)], c = prof[Math.min(j + 1, prof.length - 1)], thin = ny < -0.5 ? 0.55 : 1, t = t0 * thin, da = c[0] - b[0], dt = (c[1] - b[1]) * thin, l = Math.hypot(da, dt), m = da / l, g = -dt / l, h = y + ny * t;
        v.p = [x + nx * t, q.P[0] + q.N[0] * h + q.T[0] * a, q.P[1] + q.N[1] * h + q.T[1] * a]; v.n = [nx * m, ny * m * q.N[0] + g * q.T[0], ny * m * q.N[1] + g * q.T[1]]; v.uv = [a + back * 1.7, run[i]];
      }));
      into('strap-loops', sheet(path.length, 2, (i, j, v) => { const [x, y, nx, ny] = path[i], a = (w - 0.02) * (2 * j - 1); v.p = [x, q.P[0] + q.N[0] * y + q.T[0] * a, q.P[1] + q.N[1] * y + q.T[1] * a]; v.n = [-nx, -ny * q.N[0], -ny * q.N[1]]; v.uv = [a, run[i]]; v.shade = 0.5; }));
    });

    let triangles = 0; const material = { lining: mats.lining, thread: mats.thread, sewn: mats.sewn, holes: mats.hole, pin: trim(model).round };
    for (const [name, list] of Object.entries(lists)) { const m = new THREE.Mesh(merge(list), material[name.split(', ')[1]] || mats.hide); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); triangles += m.geometry.index.count / 3; }
    report.strap = { ...S.summary, triangles };
    return { group, dispose: () => { mats.dispose(); for (const x of pressed) x.dispose(); } };
  }
  return { buildStrap, solved: S };
};
