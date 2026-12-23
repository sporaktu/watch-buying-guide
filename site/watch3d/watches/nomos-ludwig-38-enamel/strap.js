// The Ludwig's strap: brown shell cordovan over a reddish brown lining, in two pieces, with dark painted edges, one row of brown thread, six
// punched holes and two loops of the same leather. Where it runs and how thick it is come from band.js; the pin buckle is buckle.js.
//
// Each piece is swept along its line. The leather has one coordinate p all along: 0 to the end on the outside, below 0 round the spring bar
// and on along the inside to where the turned-in end is glued down, and on the short piece past its end round the buckle's bar. Two maps:
// a small tile (the faint streaks across the hide) and one plan of both pieces along p (the thread's holes and the furrow it draws, the
// clouding), which the leather's own shader adds to the tile.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, merge, rng } from '../../kit/geo.js';
import { kept as saved } from '../../kit/kept.js';
import { solveStrap, smooth } from './band.js';
import { scattered } from './finish.js';

// "flat" is strap_5836_group_braungray (19.5 px a mm, an 18 mm strap; across the buckle it is 15.87 wide where this one is 16.4, so the buckle's
// figures are times 1.033), "side" 234_235_detail_alt2 at 55.4 px a mm, "worn" tw_11. The buckle's bar lies 47 px behind the leather's end on
// flat: 1003 (the arms' ends) less 1.85 mm (worn: the hole in an arm).
export const NOSE = 2.4;                         // NOT IN DIMS: flat: the fold at the buckle reaches this far past its bar, (967 - 920) px
const RT = 0.3, RB = 0.25;                       // NOT IN DIMS: flat: 0.33 of rounded edge shows from above; the lining's corner [E]
const TURN = 5.5, STEP = 0.16;                   // NOT IN DIMS: side: the leather comes 5.5 back inside and stands 0.16 off the lining
const CROSS = { in: 1.88, stitch: 2.02 };        // NOT IN DIMS: flat: the row across ends this far from the sides; its shorter stitches
const ROW_END = 7.6;                             // NOT IN DIMS: [E] the side rows of the short piece end under the first loop
const TIP = 0.63;                                // NOT IN DIMS: flat: half widths 0.81, 1.99, 3.98, 5.94 and 7.34 at 0.2, 1, 3, 6 and 10 from the point (band.js's power of 0.72 is up to 0.27 slimmer)
const APEX = 2.9;                                // NOT IN DIMS: flat: the row's topmost hole lies this far from the tip's point
const THREAD = 0.25;                             // NOT IN DIMS: flat: a thread 0.46 to 0.5 wide
const TILE = 16, SIDE = 12;                      // mm to a tile of the leather's streaks; steps along one side of the square round a hole

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const mix = (a, b, t) => a + (b - a) * t;

/** gridGeo wound to face the way `out` points at its middle. */
export function sheet(ni, nj, pos, uv, out) {
  const g = gridGeo(ni, nj, pos, uv), k = ((ni >> 1) * nj + (nj >> 1)) * 3, n = g.attributes.normal.array;
  return n[k] * out[0] + n[k + 1] * out[1] + n[k + 2] * out[2] < 0 ? gridGeo(ni, nj, pos, uv, { flip: true }) : g;
}
/** Length of half an ellipse whose halves are `up` and `down` high and which reaches `y` out. */
const halfRound = (w) => { let l = 0, a = null; for (const t of range(0, Math.PI, 60)) { const c = Math.cos(t), b = [w.y * Math.sin(t), c * (c > 0 ? w.up : w.down)]; if (a) l += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } return l; };

export async function buildStrap({ M, F, D, report }) {
  const S = solveStrap(D), o = S.o, group = new THREE.Group(); group.name = 'strap';
  const add = (list, mat, name) => { const m = new THREE.Mesh(merge(list), mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const leather = [], lining = [], edge = [], thread = [], raw = [];

  // ---------------------------------------------------------------- the two pieces: line, faces, outline
  const wraps = { bar: { y: o.wrapY, up: o.wrapUp, down: o.wrapDown }, buckle: { y: NOSE, up: o.foldR, down: o.foldR } };
  for (const w of Object.values(wraps)) w.len = halfRound(w);
  const lines = { short: S.shortLine, long: S.longLine }, kept = new Map();
  const line = (piece, s) => { const key = piece + s; let q = kept.get(key); if (!q) kept.set(key, q = lines[piece](s)); return q; };
  const at = (piece, s, x, off, out) => { const q = line(piece, s); out[0] = x; out[1] = q.P[0] + q.N[0] * off; out[2] = q.P[1] + q.N[1] * off; };
  /** The faces: both swell to the fold round the spring bar and, on the short piece, to the one round the buckle's bar. */
  const nearP = (piece, s) => (piece === 'short' ? smooth((s - S.uP + 4.5) / 4.5) : 0);
  const top = (piece, s) => { const t = S.faces(s).top; return t + (o.wrapUp - t) * (1 - smooth(s / 3.1)) + (o.foldR - t) * nearP(piece, s); };
  const turned = (piece, s) => s <= TURN || (piece === 'short' && s >= S.uP - TURN);
  const under = (piece, s) => { const u = S.faces(s).under + STEP / 2; return turned(piece, s) ? u + (o.foldR - u) * nearP(piece, s) : u - STEP; };
  /** Unit normal of a face, worked out from the curve, so that strips and hole squares meet without a crease. */
  const normals = new Map();
  const normalAt = (piece, s, off, side) => {
    const key = `${piece}${side}${s.toFixed(4)}`; let v = normals.get(key); if (v) return v;
    const a = [0, 0, 0], b = [0, 0, 0], lim = piece === 'short' ? S.uP : o.long, over = (q) => side < 0 && turned(piece, q) !== turned(piece, s), s0 = over(s - 0.12) ? s : Math.max(0, s - 0.12), s1 = over(s + 0.12) ? s : Math.min(lim, s + 0.12); at(piece, s0, 0, side * off(s0), a); at(piece, s1, 0, side * off(s1), b);
    const l = Math.hypot(b[1] - a[1], b[2] - a[2]), N = line(piece, s).N; v = [0, (b[2] - a[2]) / l, (a[1] - b[1]) / l]; if ((v[1] * N[0] + v[2] * N[1]) * side < 0) v = v.map((c) => -c);
    normals.set(key, v); return v;
  };
  const facing = (piece, s, k) => { const q = line(piece, s); return [0, q.N[0] * k, q.N[1] * k]; };
  const slot0 = S.uP - o.slotBack, slotAt = (s) => { const d = s - slot0; return d <= 0 ? 0 : d >= o.slot ? o.slot : Math.sqrt(o.slot ** 2 - (o.slot - d) ** 2); };
  const CELL = 1.6, tip0 = o.long - o.tip;                                 // half the square of leather round a punched hole
  const stations = {
    short: [...range(0, 3.1, 9), ...range(3.1, TURN, 3).slice(1), TURN + 0.01, ...range(TURN + 1, S.uP - TURN - 1, 46), S.uP - TURN - 0.01, ...range(S.uP - TURN, slot0 - 0.2, 8), ...range(0, 1, 14).map((t) => slot0 + o.slotBack * t * t)],
    long: (() => {
      const s = [...range(0, 3.1, 9), ...range(3.1, TURN, 3).slice(1), TURN + 0.01, ...range(TURN + 1, S.holeS[0] - CELL, 44)];
      S.holeS.forEach((h, i) => { s.push(...range(h - CELL, h + CELL, SIDE).slice(i ? 0 : 1)); const n = S.holeS[i + 1]; if (n) s.push(...range(h + CELL, n - CELL, 4).slice(1, -1)); });
      const last = s[s.length - 1]; if (last < tip0 - 1) s.push(...range(last, tip0, Math.ceil(tip0 - last)).slice(1));
      const from = s[s.length - 1]; return [...s, ...range(0, 1, 40).slice(1).map((t) => from + (o.long - from) * (1 - (1 - t) ** 2.2))];
    })(),
  };
  const halfAt = { short: (s) => S.width(s) / 2, long: (s) => { const t = (s - tip0) / o.tip; return t <= 0 ? S.width(s) / 2 : t >= 1 ? 0 : S.width(s) / 2 * (1 - t * t) ** TIP; } };
  /** The outline: s, half width, and the outward normal along s and x. Only the tip leans; the sides count as straight. */
  const outline = (piece) => stations[piece].map((s, i, all) => {
    const h = halfAt[piece](s);
    if (piece === 'short' || s < tip0) return { s, h, ns: 0, nx: 1 };
    if (i === all.length - 1) return { s, h: 0, ns: 1, nx: 0 };
    const a = all[i - 1], b = all[i + 1], dh = halfAt.long(b) - halfAt.long(a), l = Math.hypot(b - a, dh);
    return { s, h, ns: -dh / l, nx: (b - a) / l };
  });
  const inset = (q, d) => [q.s - q.ns * d, Math.max(0.004, q.h - q.nx * d)];

  // ---------------------------------------------------------------- maps' coordinates: the tile's, and the plan's (the long piece's row under the short one's)
  const PLAN = { w: 4096, h: 1024, p0: -(wraps.bar.len + TURN + 0.6), half: o.width / 2 + 0.6 }; PLAN.len = o.long + 1 - PLAN.p0;
  const PLAIN = S.uP + wraps.buckle.len + TURN + 2;                        // nothing is pressed into the short piece's row past this: the loops' leather is taken from there
  const tileUV = (p, x, t) => { t[0] = p / TILE; t[1] = x / TILE; };
  const planUV = (g, piece, of) => { const uv = g.attributes.uv, b = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { const [p, x] = of(uv.getX(i) * TILE, uv.getY(i) * TILE); b[i * 2] = (p - PLAN.p0) / PLAN.len; b[i * 2 + 1] = (piece === 'short' ? 0.75 : 0.25) + x / (4 * PLAN.half); } g.setAttribute('uv1', new THREE.BufferAttribute(b, 2)); return g; };

  // ---------------------------------------------------------------- the pieces
  const C9 = range(0, 1, 9);
  for (const piece of ['short', 'long']) {
    const first = leather.length, O = outline(piece), skinRow = O.map((q) => inset(q, RT)), backRow = O.map((q) => inset(q, RB)), last = O.length - 1;
    const middle = (h) => Math.min(CELL, 0.3 * h), T = (s) => top(piece, s), U = (s) => under(piece, s);
    /** One face of the piece between two rows, `off` out of the line on the `side` it lies; uvp gives the leather's p. */
    const panel = (list, rows, i0, i1, cols, x, off, side, uvp) => { if (i1 <= i0) return;
      const g = sheet(i1 - i0 + 1, cols, (i, j, out) => at(piece, rows[i0 + i][0], x(rows[i0 + i], j), side * off(rows[i0 + i][0]), out),
        (i, j, t) => tileUV(uvp(rows[i0 + i][0]), x(rows[i0 + i], j), t), facing(piece, rows[(i0 + i1) >> 1][0], side));
      for (let i = i0; i <= i1; i++) for (let j = 0; j < cols; j++) g.attributes.normal.setXYZ((i - i0) * cols + j, ...normalAt(piece, rows[i][0], off, side));
      list.push(g); };
    const iTurn = stations[piece].findIndex((s) => s > TURN) - 1, iBack = piece === 'short' ? stations.short.findIndex((s) => s >= S.uP - TURN) : last + 1;
    const inside = (s) => (s <= TURN ? -wraps.bar.len - s : S.uP + wraps.buckle.len + (S.uP - s));      // p on the turned-in leather
    for (const side of [1, -1]) {
      const from = piece === 'short' ? (r) => slotAt(r[0]) : (r) => middle(r[1]), x = (r, j) => side * mix(from(r), r[1], C9[j]);
      panel(leather, skinRow, 0, last, 10, x, T, 1, (s) => s);
      panel(leather, backRow, 0, iTurn, 10, x, U, -1, inside);
      panel(lining, backRow, iTurn + 1, iBack - 1, 10, x, U, -1, (s) => s);
      if (piece === 'short') panel(leather, backRow, iBack, last, 10, x, U, -1, inside);
      // the painted edge: a rounded corner, the wall, a smaller corner
      const A = range(0, 90, 6).map((a) => [Math.cos(a * DEG), Math.sin(a * DEG)]), prof = [...A.map(([c, n]) => [RT * (1 - n), 1, RT * (1 - c)]), ...A.slice().reverse().map(([c, n]) => [RB * (1 - n), -1, RB * (1 - c)])];
      edge.push(sheet(O.length, prof.length, (i, j, out) => { const [d, k, drop] = prof[j], [s, h] = inset(O[i], d); at(piece, s, side * h, k > 0 ? T(s) - drop : drop - U(O[i].s), out); }, null, [side, 0, 0]));
      if (piece === 'short') {     // the raw walls of the tang's slot
        const s = range(0, 1, 16).map((t) => slot0 + o.slotBack * t * t);
        raw.push(sheet(s.length, 2, (i, j, out) => at(piece, s[i], side * slotAt(s[i]), j ? T(s[i]) : -U(s[i]), out), null, [-side, 0, 0]));
      }
    }
    if (piece === 'long') {        // the middle strip, whole between the holes and cut round each of them
      const strip = (r, j) => middle(r[1]) * (j / 4 - 1), R = o.holeR, holeAt = (rows, h) => rows.findIndex((r) => Math.abs(r[0] - (h - CELL)) < 1e-6);
      for (const [list, rows, off, side, begin] of [[leather, skinRow, T, 1, 0], [lining, backRow, U, -1, iTurn + 1]]) {
        let i0 = begin;
        for (const h of S.holeS) {
          const i = holeAt(rows, h); panel(list, rows, i0, i, 9, strip, off, side, (s) => s); i0 = i + SIDE;
          // from the square's rim in to the hole, whose lip is pressed down a little
          const steps = [[1, 0], [0.55, 0], [0, 0, 0.32], [0, -0.02, 0.17], [0, -0.06, 0.05], [0, -0.13, 0]];      // [towards the square's rim, height] or [0, height, distance from the lip]
          const spot = (a, [f, , ring = 0]) => { const q = a % (4 * SIDE), e = Math.floor(q / SIDE), t = (q % SIDE) / SIDE * 2 - 1, [u, v] = [[1, t], [-t, 1], [-1, -t], [t, -1]][e], c = CELL * f + (R + ring) * (1 - f) / Math.hypot(u, v); return [h + u * c, v * c]; };
          const g = sheet(4 * SIDE + 1, steps.length, (a, j, out) => { const [s, y] = spot(a, steps[j]); at(piece, s, y, side * (off(s) + steps[j][1]), out); },
            (a, j, uv) => tileUV(...spot(a, steps[j]), uv), facing(piece, h, side));
          for (let a = 0; a <= 4 * SIDE; a++) for (let j = 0; j < 3; j++) g.attributes.normal.setXYZ(a * steps.length + j, ...normalAt(piece, spot(a, steps[j])[0], off, side));
          list.push(g);
        }
        panel(list, rows, i0, last, 9, strip, off, side, (s) => s);
      }
      panel(leather, backRow, 0, iTurn, 9, strip, U, -1, inside);
      for (const h of S.holeS) raw.push(gridGeo(49, 2, (a, j, out) => { const b = TAU * a / 48, s = h + R * Math.cos(b); at(piece, s, R * Math.sin(b), j ? T(s) - 0.12 : 0.12 - U(s), out); }));
    }
    // round the spring bar, and the short piece round the buckle's bar: half an ellipse with its true normals
    for (const w of [{ s: 0, dir: -1, x0: 0, ...wraps.bar }, ...(piece === 'short' ? [{ s: S.uP, dir: 1, x0: o.slot, ...wraps.buckle }] : [])]) {
      const q = line(piece, w.s), h = halfAt[piece](w.s), A = range(0, Math.PI, 20), n = A.map((a) => { const c = Math.cos(a), v = [c / (c > 0 ? w.up : w.down), Math.sin(a) / w.y], l = Math.hypot(...v); return v.map((k) => k / l); });
      const dirAt = (i) => [0, q.N[0] * n[i][0] + q.T[0] * w.dir * n[i][1], q.N[1] * n[i][0] + q.T[1] * w.dir * n[i][1]];
      const put = (i, e, k, x, out) => { const c = Math.cos(A[i]), up = (c * (c > 0 ? w.up : w.down) - n[i][0] * e) * k, y = (Math.sin(A[i]) * w.y - n[i][1] * e) * k * w.dir; out[0] = x; out[1] = q.P[0] + q.N[0] * up + q.T[0] * y; out[2] = q.P[1] + q.N[1] * up + q.T[1] * y; };
      const outward = [0, q.T[0] * w.dir, q.T[1] * w.dir], inner = (i) => h - mix(RT, RB, i / 20);
      for (const side of [1, -1]) {
        const x = (i, j) => side * mix(w.x0, inner(i), j / 9), g = sheet(A.length, 10, (i, j, out) => put(i, 0, 1, x(i, j), out), (i, j, t) => tileUV(w.s + w.dir * w.len * i / 20, x(i, j), t), outward);
        for (let i = 0; i < A.length; i++) for (let j = 0; j < 10; j++) g.attributes.normal.setXYZ(i * 10 + j, ...dirAt(i));
        leather.push(g);
        const cp = [...range(0, 90, 6).map((a) => [1 - Math.sin(a * DEG), 1 - Math.cos(a * DEG), 1]), [0, 1.5, 1], [0, 1.5, 0.02]];
        edge.push(sheet(A.length, cp.length, (i, j, out) => { const r = h - inner(i), [d, e, k] = cp[j]; put(i, r * e, k, side * (h - r * d), out); }, null, [side, 0, 0]));
        if (w.x0) raw.push(sheet(A.length, 2, (i, j, out) => put(i, 0, j ? 1 : 0.02, side * w.x0, out), null, [-side, 0, 0]));
      }
    }
    // the cut end of the turned-in leather, standing on the lining
    for (const [s, k, on] of [[TURN, 1, true], [S.uP - TURN, -1, piece === 'short']]) if (on) {
      const h = halfAt[piece](s) - RB, q = line(piece, s);
      edge.push(sheet(9, 2, (i, j, out) => at(piece, s, h * (i / 4 - 1), -U(s) + j * (STEP + 0.03), out), null, [0, q.T[0] * k, q.T[1] * k]));
    }
    for (const g of leather.slice(first)) planUV(g, piece, (p, x) => [p, x]);
  }

  // ---------------------------------------------------------------- the stitches, on both faces, each from hole to hole
  const holes = [], furrows = [];
  const sew = (piece, path, pitch, twiceAt) => {
    const acc = [0]; for (let i = 1; i < path.length; i++) acc.push(acc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = acc[acc.length - 1], n = piece === 'long' ? 2 * Math.round(total / pitch / 2) : Math.round(total / pitch);      // flat: a hole lies in the tip's very point
    const point = (d) => { let i = 1; while (i < acc.length - 1 && acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1]); return path[i - 1].map((v, k) => mix(v, path[i][k], t)); };
    const one = (a, b, off, face) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [-d[1], d[0]], NI = face > 0 ? 17 : 13, NJ = face > 0 ? 10 : 9;
      thread.push(sheet(NI, NJ, (i, j, out) => {
        const t = 0.5 - 0.5 * Math.cos(Math.PI * i / (NI - 1)), b0 = TAU * ((j - (NJ >> 1)) / (NJ - 1) + 0.25), r = THREAD * Math.sin(Math.PI * (0.05 + 0.9 * t)) ** 0.1;
        const y = off + 0.08 * (1 - 2 * t) + r * Math.cos(b0), g = 0.05 + 0.9 * t;              // it leaves one hole on one side and enters the next on the other
        const s = a[0] + d[0] * l * g + e[0] * y, x = a[1] + d[1] * l * g + e[1] * y, z = -0.44 + 0.35 * Math.sin(Math.PI * t) ** 0.16 + r * 0.9 * Math.sin(b0);
        at(piece, s, x, face * ((face > 0 ? top : under)(piece, s) + z), out);
      }, (i, j, t) => { t[0] = l * 0.55 * (1 - Math.cos(Math.PI * i / (NI - 1))); t[1] = 4 * j / (NJ - 1); }, facing(piece, a[0], face)));
    };
    for (let k = 0; k <= n; k++) { const a = point(total * k / n), b = point(Math.min(total, total * k / n + 0.1)), c = point(Math.max(0, total * k / n - 0.1)); holes.push([piece, ...a, Math.atan2(b[1] - c[1], b[0] - c[0])]); }
    for (let k = 0; k < n; k++) for (const face of [1, -1]) for (const off of twiceAt(k, n) ? [-0.2, 0.2] : [0]) one(point(total * k / n), point(total * (k + 1) / n), off, face);
    for (const d of range(0, total, Math.ceil(total / 0.16))) furrows.push([piece, ...point(d)]);
  };
  for (const side of [1, -1]) sew('short', range(o.stitchAt, S.uP - ROW_END, 60).map((s) => [s, side * (halfAt.short(s) - o.stitchIn)]), o.stitch, () => false);      // detail_3: one thread at the lugs too
  { const s = S.uP - o.crossAt, h = halfAt.short(s) - CROSS.in; sew('short', range(-h, h, 12).map((x) => [s, x]), CROSS.stitch, (k, n) => k === 0 || k === n - 1); }
  const row = outline('long').map((q) => inset(q, o.stitchIn)).filter((q) => q[0] > o.stitchAt && q[0] < o.long - APEX - 0.7);
  row.unshift([o.stitchAt, halfAt.long(o.stitchAt) - o.stitchIn]); row.push([o.long - APEX, 0]);
  sew('long', [...row, ...row.slice(0, -1).reverse().map(([s, x]) => [s, -x])], o.stitch, () => false);

  // ---------------------------------------------------------------- the loops: the first is sewn into the short piece, the second slides on it
  o.loops.forEach((back, nth) => {
    const u = S.uP - back, q = S.loop(u), s = 2 * S.half - u, hx = halfAt.short(u) + 0.45, R = 1.1, w = o.loopW / 2, bev = 0.2, fixed = nth === 0;
    const low = fixed ? -0.1 : -under('short', u) - 0.06, thin = fixed ? 0.7 : 0.85, hi = S.lift(s) + top('long', s) + 0.08, path = [];        // once round the inside from the middle of the underside, with its outward normal
    const put = (x, y, nx, ny) => path.push([x, y, nx, ny]), corner = (cx, cy, a0) => { for (const a of range(a0, a0 + 90, 14)) put(cx + R * Math.cos(a * DEG), cy + R * Math.sin(a * DEG), Math.cos(a * DEG), Math.sin(a * DEG)); };
    const flat = hx - R, ARCH = 0.45, arch = (x) => ARCH * (1 - (x / flat) ** 2) ** 2, tilt = (x) => 4 * ARCH * (x / flat) * (1 - (x / flat) ** 2) / flat;
    for (const x of range(0, flat, 5).slice(0, -1)) put(x, low, 0, -1);
    corner(flat, low + R, 270); corner(flat, hi - R, 0); for (const x of range(flat, -flat, 14).slice(1, -1)) { const l = Math.hypot(1, tilt(x)); put(x, hi + arch(x), tilt(x) / l, 1 / l); }
    corner(-flat, hi - R, 90); corner(-flat, low + R, 180); for (const x of range(-flat, 0, 5).slice(1)) put(x, low, 0, -1);
    const run = [0]; path.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])); });
    const pos = (i, a, t, out) => { const p = path[i], d = t * mix(1, thin / o.loopT, Math.max(0, -p[3])), y = p[1] + p[3] * d; out[0] = p[0] + p[2] * d; out[1] = q.P[0] + q.N[0] * y + q.T[0] * a; out[2] = q.P[1] + q.N[1] * y + q.T[1] * a; };
    const up = [0, q.N[0], q.N[1]], n = path.length;
    leather.push(planUV(sheet(n, 9, (i, j, out) => pos(i, (w - bev) * (j / 4 - 1), o.loopT, out), (i, j, t) => tileUV((w - bev) * (j / 4 - 1), run[i], t), up), 'short', (a, r) => [PLAIN + 3 + nth * 5 + a, r * 0.25 - 6]));
    edge.push(sheet(n, 2, (i, j, out) => pos(i, (w - 0.12) * (2 * j - 1), 0, out), null, up.map((v) => -v)));
    const e = [...range(0, 90, 5).map((a) => [w - bev * (1 - Math.sin(a * DEG)), o.loopT - bev * (1 - Math.cos(a * DEG))]), [w, 0.12], [w - 0.12, 0]];
    for (const k of [1, -1]) edge.push(sheet(n, e.length, (i, j, out) => pos(i, k * e[j][0], e[j][1], out), null, [0, q.T[0] * k, q.T[1] * k]));
  });

  // ---------------------------------------------------------------- the leather's tile and the plan of both pieces
  const began = performance.now();
  const data = (w, h, fill, srgb) => { const t = new THREE.DataTexture(fill, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const N = 1024, { w: W, h: H } = PLAN;
  const [tileNrm, tileCol, planPic, threadNrm, threadCol] = await saved('nomos-ludwig-38-enamel', 'strap', [], () => {
    const r = rng(1838);
    /** Smooth noise from -1 to 1 on a w by h grid of pixels, with cu by cv cells that close on themselves. */
    const noise = (w, h, cu, cv) => {
      const g = Float32Array.from({ length: cu * cv }, () => r() * 2 - 1), out = new Float32Array(w * h), U = new Int32Array(w), V = new Float32Array(w);
      for (let x = 0; x < w; x++) { const u = x / w * cu; U[x] = Math.floor(u); V[x] = smooth(u - U[x]); }
      for (let y = 0; y < h; y++) { const v = y / h * cv, j = Math.floor(v), b = smooth(v - j), r0 = (j % cv) * cu, r1 = ((j + 1) % cv) * cu;
        for (let x = 0; x < w; x++) { const i = U[x], k = (i + 1) % cu, a = V[x]; out[y * w + x] = (g[r0 + i] * (1 - a) + g[r0 + k] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + k] * a) * b; } }
      return out;
    };
    /** Normal and grey colour bytes from a tiling height field (mm) and a tiling grey one. */
    const mapBytes = (size, mm, ht, grey) => {
      const n = new Uint8Array(size * size * 4), c = new Uint8Array(size * size * 4), k = size / mm / 2, m = size - 1;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const a = -(ht[y * size + ((x + 1) & m)] - ht[y * size + ((x - 1) & m)]) * k, b = -(ht[((y + 1) & m) * size + x] - ht[((y - 1) & m) * size + x]) * k, l = Math.hypot(a, b, 1), e = (y * size + x) * 4;
        n[e] = (a / l * 0.5 + 0.5) * 255 + r() - 0.5; n[e + 1] = (b / l * 0.5 + 0.5) * 255 + r() - 0.5; n[e + 2] = (0.5 / l + 0.5) * 255; n[e + 3] = c[e + 3] = 255; c[e] = c[e + 1] = c[e + 2] = Math.max(0, Math.min(255, grey[y * size + x] * 255));
      }
      return [{ data: n, width: size, height: size }, { data: c, width: size, height: size }];
    };
    /** The valleys between small uneven scales, 0 to 1: `cells` of them across the tile, closing on itself. */
    const crackle = (w, cells) => {
      const px = Float32Array.from({ length: cells * cells }, () => r()), py = Float32Array.from({ length: cells * cells }, () => r()), out = new Float32Array(w * w);
      for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
        const u = x / w * cells, v = y / w * cells, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9;
        for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const k = ((j + q + cells) % cells) * cells + (i + p + cells) % cells, d = Math.hypot(i + p + px[k] - u, j + q + py[k] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
        out[y * w + x] = Math.max(0, 1 - (b - a) / 0.32);
      }
      return out;
    };
    // shell cordovan has no pores: streaks across the hide (flat: about 0.2 by 1 mm), rolls so shallow that only a highlight shows them, and
    // the finest crackle, which breaks a highlight up from close by (detail_2: scales about 0.15 mm across, stronger in some places)
    const streak = noise(N, N, 66, 17), hair = noise(N, N, 150, 60), fleck = noise(N, N, 120, 110), roll = noise(N, N, 9, 6), crack = crackle(N, 104), where = noise(N, N, 14, 11), ht = new Float32Array(N * N), grey = new Float32Array(N * N);
    for (let i = 0; i < ht.length; i++) { const c = crack[i] * (0.65 + 0.35 * where[i]); ht[i] = streak[i] * 0.0005 + hair[i] * 0.0003 + fleck[i] * 0.00035 + roll[i] * 0.011 - c * 0.0028; grey[i] = 0.96 + streak[i] * 0.018 + hair[i] * 0.014 + fleck[i] * 0.018 - c * 0.09; }
    const [tn, tc] = mapBytes(N, TILE, ht, grey);
    // the plan: red is shade, green and blue the slopes of what is pressed into the leather, alpha the clouding
    const kx = W / PLAN.len, ky = H / (4 * PLAN.half), down = new Float32Array(W * H), shade = new Float32Array(W * H);
    /** A soft spot of half widths ru along `turn` and rv across it. The deepest wins, or with `sum` they add up. */
    const spot = (map, piece, p, x, ru, rv, turn, deep, sum) => {
      const cx = (p - PLAN.p0) * kx, cy = (piece === 'short' ? 0.75 : 0.25) * H + x * ky, reach = Math.max(ru, rv), c = Math.cos(turn), s = Math.sin(turn);
      for (let j = Math.max(0, Math.ceil(cy - reach * ky)); j <= Math.min(H - 1, cy + reach * ky); j++) for (let i = Math.max(0, Math.ceil(cx - reach * kx)); i <= Math.min(W - 1, cx + reach * kx); i++) {
        const a = (i - cx) / kx, b = (j - cy) / ky, u = (a * c + b * s) / ru, v = (b * c - a * s) / rv, d = 1 - u * u - v * v;
        if (d > 0) { const k = j * W + i, z = deep * d * d * d; map[k] = sum ? map[k] + z : Math.max(map[k], z); }
      }
    };
    for (const [piece, s, x] of furrows) { spot(down, piece, s, x, 1.6, 1.6, 0, 0.06); spot(shade, piece, s, x, 0.6, 0.6, 0, 0.2); }        // the thread draws the leather down along its row
    for (const [piece, s, x, way] of holes) {
      const more = 0.7 + 0.6 * r(), slant = way + 0.6 + 0.4 * (r() - 0.5);
      spot(down, piece, s, x, 0.5, 1.15, way + 0.3 * (r() - 0.5), 0.04 * more, true);                  // front: it puckers across the row at every hole
      spot(down, piece, s, x, 0.56, 0.4, slant, 0.17, true); spot(shade, piece, s, x, 0.5, 0.34, slant, 0.85); spot(shade, piece, s, x, 1.15, 0.85, slant, 0.6);
    }
    const cloud = noise(W, H, 15, 6), cloud2 = noise(W, H, 40, 10), pull = noise(W, H, 210, 9), plan = new Uint8Array(W * H * 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, e = k * 4, along = (down[i < W - 1 ? k + 1 : k] - down[i ? k - 1 : k]) / 2 * kx, across = (down[j < H - 1 ? k + W : k] - down[j ? k - W : k]) / 2 * ky;
      plan[e] = 255 * (1 - Math.min(0.95, shade[k])); plan[e + 1] = 127 + r() + 100 * Math.max(-1.2, Math.min(1.2, along)); plan[e + 2] = 127 + r() + 100 * Math.max(-1.2, Math.min(1.2, across));
      plan[e + 3] = 127.5 + 60 * cloud[k] + 30 * cloud2[k] + 26 * pull[k] + r();
    }
    // the thread: two strands laid round each other
    const strand = new Float32Array(64 * 64), tone = new Float32Array(64 * 64); for (let i = 0; i < strand.length; i++) { const v = Math.abs(Math.sin(Math.PI * ((i % 64) + Math.floor(i / 64)) / 64)); strand[i] = 0.055 * v; tone[i] = 0.62 + 0.38 * v ** 0.6; }
    const [sn, sc] = mapBytes(64, 0.5, strand, tone);
    return [tn, tc, { data: plan, width: W, height: H }, sn, sc];
  });
  const tile = { normalMap: data(N, N, tileNrm.data), map: data(N, N, tileCol.data, true) };
  const planMap = data(W, H, planPic.data); planMap.wrapS = planMap.wrapT = THREE.ClampToEdgeWrapping; planMap.channel = 1;
  const threadMaps = { normalMap: data(64, 64, threadNrm.data), map: data(64, 64, threadCol.data, true) };
  const painted = performance.now() - began;

  const hide = new THREE.MeshPhysicalMaterial({ color: F.COL.leather, ...tile, aoMap: planMap, metalness: 0, roughness: 0.62, specularIntensity: 0.7, clearcoat: 0.07, clearcoatRoughness: 0.42 });      // front, detail_3: an even brown from the lugs down, with only a soft sheen
  hide.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nvec4 pressed = texture2D( aoMap, vAoMapUv );\ndiffuseColor.rgb *= pressed.r * ( 1.0 + ( pressed.a - 0.5 ) * vec3( 0.34, 0.52, 0.5 ) );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + tbn * vec3( ( pressed.gb - 0.5 ) * 2.55, 0.0 ) );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.95, roughnessFactor + 0.2 * ( pressed.a - 0.5 ), pressed.r );')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= pressed.r;')
      .replace('#include <opaque_fragment>', scattered('pressed.r'));
  };
  hide.customProgramCacheKey = () => 'ludwig cordovan';

  const inRoom = (m, studio, box) => { m.onBeforeCompile = (p) => { p.fragmentShader = p.fragmentShader.replace('#include <opaque_fragment>', scattered('1.0', studio, box)); }; m.customProgramCacheKey = () => `ludwig in a bright room ${studio} ${box}`; return m; };
  add(leather, hide, 'strap-leather');
  add(lining, inRoom(new THREE.MeshPhysicalMaterial({ color: F.COL.lining, ...tile, metalness: 0, roughness: 0.68, specularIntensity: 0.6 }), 0.14, 0.16), 'strap-lining');      // less of the room reaches the inside
  add(edge, inRoom(new THREE.MeshPhysicalMaterial({ color: F.COL.strapEdge, metalness: 0, roughness: 0.62, specularIntensity: 0.6, clearcoat: 0.08, clearcoatRoughness: 0.4 })), 'strap-edges');       // detail_3: the edges are a shade darker than the leather
  add(raw, new THREE.MeshStandardMaterial({ color: 0x4c2a18, metalness: 0, roughness: 0.95, side: THREE.DoubleSide }), 'strap-holes');                       // flat, worn: undyed orange brown inside the holes and the slot
  add(thread, inRoom(new THREE.MeshPhysicalMaterial({ color: F.COL.thread, ...threadMaps, metalness: 0, roughness: 0.6, sheen: 0.3, sheenRoughness: 0.5, sheenColor: 0x8a6a5a })), 'strap-stitches');
  let triangles = 0; group.traverse((m) => { if (m.isMesh) triangles += m.geometry.index.count / 3; });
  report.strap = { ...S.summary, triangles, paintMs: Math.round(painted) };
  return { group };
}
