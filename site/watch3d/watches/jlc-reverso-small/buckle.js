// The Reverso's two buckles, both polished frames over a 14 mm strap, built on the strap's own curve.
//
// The double folding buckle (the steel hand-wound watch), closed. Read off a dealer's photographs of the previous small model, the Q2608440 [old]:
// number 7, the buckle from close by, and number 3, the watch from behind, about 55 px a mm there across the strap. No picture shows the 2026 one.
//   the frame   lies over the 6 o'clock piece, which runs in under its front bar and is held by a stud through the hole in use; its two arms go
//               down beside the strap to the hinge. The raised emblem stands on the front bar, its top away from the strap's tip, over the edge
//   the shell   beyond the hinge: two leaf-shaped cheeks joined beneath, which hold the bar in the fold of the 12 o'clock piece
//   the blades  two, lying one in the other under the 6 o'clock piece: from the frame's hinge to the far pin and back from it to the shell
// The pin buckle (the quartz watch and the pink gold one) is on no picture at all. It is drawn as the maker's straps ask for it [E]: slim, straight
// sides, soft corners, a slim tang. It carries no emblem, as nothing confirms one.
//
// Worked in the buckle's own millimeters from the bar in the fold of the short piece (S.uP): x across, a along the strap's curve towards
// 6 o'clock, h out from the wrist, 0 on the strap's line.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, merge, insetPoly, polyArea } from '../../kit/geo.js';
import { emblemOutline } from './logo.js';

const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

export function buildBuckle({ F, S, look, report }) {
  const group = new THREE.Group(); group.name = 'buckle';
  const o = S.o, folding = look.buckle === 'folding', lists = {}, into = (name) => (lists[name] ||= []);
  const line = new Map(), at = (x, a, h, t) => { let q = line.get(a); if (!q) line.set(a, q = S.loop(S.uP + a)); t[0] = x; t[1] = q.P[0] + q.N[0] * h; t[2] = q.P[1] + q.N[1] * h; };
  const way = (x, a, h, on = 0) => { const q = S.loop(S.uP + on); return [x, q.T[0] * a + q.N[0] * h, q.T[1] * a + q.N[1] * h]; };
  const lie = (a) => S.lift(S.sP - a) + S.faces(S.sP - a).top, floor = (a) => S.lift(S.sP - a) - S.faces(S.sP - a).under;      // the long piece's outside and its lining at a
  /** A grid of points [x, a, h], wound to face `out` (x, a, h) at its middle. */
  const face = (list, ni, nj, pos, out) => {
    const build = (flip) => gridGeo(ni, nj, (i, j, t) => at(...pos(i, j), t), (i, j, t) => { const p = pos(i, j); t[0] = p[1] / 9; t[1] = p[0] / 9; }, { flip }), g = build(false), mi = ni >> 1, mj = nj >> 1, k = (mi * nj + mj) * 3, n = g.attributes.normal.array, d = way(...out, pos(mi, mj)[1]);
    list.push(n[k] * d[0] + n[k + 1] * d[1] + n[k + 2] * d[2] < 0 ? build(true) : g);
  };
  /** A flat face with any outline of points [x, a, h], facing `out`. */
  const plate = (list, P, out, across = [0, 1]) => {
    const tri = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(p[across[0]], p[across[1]])), []), v = [], n = [], u = [], t = [0, 0, 0];
    for (const p of P) { at(...p, t); v.push(...t); n.push(...way(...out, p[1])); u.push(p[1] / 9, p[0] / 9); }
    const V = (i) => new THREE.Vector3(...v.slice(3 * i, 3 * i + 3)), g = new THREE.BufferGeometry(), idx = [];
    for (const [a, b, c] of tri) { const d = V(b).sub(V(a)).cross(V(c).sub(V(a))), q = n.slice(3 * a, 3 * a + 3), turn = d.x * q[0] + d.y * q[1] + d.z * q[2] < 0; idx.push(...(turn ? [a, c, b] : [a, b, c])); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(idx); list.push(g);
  };
  /** A round bar across the strap from x0 to x1 about (a, h), with closed ends. */
  const rod = (list, x0, x1, a, h, r, n = 20) => {
    face(list, 2, n + 1, (i, j) => { const w = TAU * j / n; return [i ? x1 : x0, a + r * Math.sin(w), h + r * Math.cos(w)]; }, [0, 0, -1]);
    for (const [x, k] of [[x0, -1], [x1, 1]]) plate(list, range(0, TAU, n).slice(0, -1).map((w) => [x, a + r * Math.sin(w), h + r * Math.cos(w)]), [k, 0, 0], [1, 2]);
  };

  /**
   * A frame open at its foot: two arms and a front bar in one sweep. half, wide: half the opening and half the whole; foot: where the arms begin; bar0,
   * bar1: the front bar's edges in the middle; bow0, bow1: how far they fall back at the sides; r0, r1: the corners' radii; lo, hi: its underside and
   * crest by a; dome: how far the top falls to its edges; round: the outer edge's radius. Returns the height of its top.
   */
  const frame = ({ half, wide, foot, bar0, bar1, bow0, bow1, r0, r1, lo, hi, dome, round }) => {
    const top = into('buckle, frame'), low = into('buckle, inside'), NA = 16, NC = 12, NB = 14;
    const contour = (w, end, bow, r) => {
      const edge = (x) => end - bow * (x / w) ** 2, turn = edge(w - r) - r;
      return [...range(foot, turn, NA).map((a) => [w, a]), ...range(0, 90, NC).slice(1).map((t) => [w - r + r * Math.cos(t * DEG), turn + (edge(w - r) - turn) * Math.sin(t * DEG)]), ...range(w - r, 0, NB).slice(1).map((x) => [x, edge(x)])];
    };
    const both = (l) => [...l, ...l.slice(0, -1).reverse().map(([x, a]) => [-x, a])], I = both(contour(half, bar0, bow0, r0)), O = both(contour(wide, bar1, bow1, r1)), n = I.length;
    // across the top from the inner edge to the outer one, which rolls over into the wall
    const prof = [[0, 0.1], [0.05, 0.03], ...range(0.05, 1, 6).slice(1).map((t) => [t, 0]), ...range(0, 90, 6).slice(1).map((t) => [1, 0, t])];
    const spot = (i, [t, down, turn = 0]) => {
      const [p, q] = [I[i], O[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = 1 - round / l, f = t * k + (turn ? (1 - k) * Math.sin(turn * DEG) : 0), x = mix(p[0], q[0], f), a = mix(p[1], q[1], f), m = f * 2 - 1;
      return [x, a, hi(a) - dome * (0.35 * m * m + (m > 0 ? 0.65 * m ** 3 : 0)) - down - (turn ? round * (1 - Math.cos(turn * DEG)) : 0)];
    };
    face(top, n, prof.length, (i, j) => spot(i, prof[j]), [0, 0, 1]);
    const last = prof[prof.length - 1];
    for (const k of [1, -1]) {                                                 // the outer wall and the inner one, half by half so that each is faced from its own middle
      const m = n >> 1, i = (e) => (k > 0 ? e : m + e);
      face(top, m + 1, 3, (e, j) => { const s = spot(i(e), last); return [O[i(e)][0], O[i(e)][1], mix(s[2], lo(O[i(e)][1]) + 0.08, j / 2)]; }, [k, 0.5, 0]);
      face(low, m + 1, 2, (e, j) => { const s = spot(i(e), prof[0]); return [I[i(e)][0], I[i(e)][1], j ? lo(I[i(e)][1]) : s[2]]; }, [-k, -0.5, 0]);
    }
    face(low, n, 3, (i, j) => { const t = [0, 0.94, 1][j]; const a = mix(I[i][1], O[i][1], t); return [mix(I[i][0], O[i][0], t), a, lo(a) + (j === 2 ? 0.08 : 0)]; }, [0, 0, -1]);
    for (const e of [0, n - 1]) plate(top, [...prof.map((p) => spot(e, p)), [O[e][0], foot, lo(foot) + 0.08], [mix(I[e][0], O[e][0], 0.94), foot, lo(foot)], [I[e][0], foot, lo(foot)]], [0, -1, 0], [0, 2]);
    // the crest over the middle of the bar, for the emblem
    return (a) => { const m = clamp((a - bar0) / (bar1 - bar0), 0, 1) / (1 - round / (bar1 - bar0)) * 1 * 2 - 1; return hi(a) - dome * (0.35 * m * m + (m > 0 ? 0.65 * m ** 3 : 0)); };
  };

  // ------------------------------------------------------------------------------------------------------------ the pin buckle, all [E]
  const pin = () => {
    const HALF = 7.25, WIDE = 8.5, FOOT = -0.95, BAR = [8.35, 10.75] /* NOT IN DIMS: clear of the hole in use, whose middle is at 7.55 (band.js has 7.6 to 10.6 [E]) */, REST = lie(BAR[0]) + 0.06, climb = (a) => ease((a + 0.6) / 8);
    const lo = (a) => mix(-0.85, REST, climb(a)), hi = (a) => mix(0.85, REST + 1.15, climb(a));
    const top = frame({ half: HALF, wide: WIDE, foot: FOOT, bar0: BAR[0], bar1: BAR[1], bow0: 0.25, bow1: 0.55, r0: 0.9, r1: 2.3, lo, hi, dome: 0.32, round: 0.4 });
    rod(into('buckle, inside'), -HALF - 0.2, HALF + 0.2, 0, 0, o.pivotR);                       // its spring bar
    // the tang: round the bar, beneath the long piece, up through the hole in use and over onto the front bar
    const HOLE = S.sP - S.holeS[o.inUse], TALL = 0.3, W = 0.62, below = (a) => floor(a) - TALL - 0.03, over = (a) => top(a) + TALL * 0.8;
    const keys = [[0.2, 0.75], [1.1, 0.5], [2.4, Math.min(-0.35, below(2.6))], [4.6, Math.min(-0.72, below(4.6))], [HOLE - 1.1, below(HOLE - 1.1)], [HOLE - 0.42, floor(HOLE) - 0.1], [HOLE - 0.18, 0.4], [HOLE + 0.1, lie(HOLE) + 0.55], [HOLE + 0.75, over(9.2) + 0.2], [9.5, over(9.5) + 0.04], [10.75, over(10.6) - 0.02]], spine = [];
    keys.slice(0, -1).forEach((_, i) => { const P = [-1, 0, 1, 2].map((d) => keys[clamp(i + d, 0, keys.length - 1)]); for (const t of range(0, 1, 6).slice(0, -1)) spine.push([0, 1].map((c) => 0.5 * (2 * P[1][c] + (P[2][c] - P[0][c]) * t + (2 * P[0][c] - 5 * P[1][c] + 4 * P[2][c] - P[3][c]) * t * t + (3 * P[1][c] - P[0][c] - 3 * P[2][c] + P[3][c]) * t ** 3))); });
    spine.push(keys[keys.length - 1]);
    const slope = spine.map((_, i) => { const a = spine[Math.max(0, i - 1)], b = spine[Math.min(spine.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    const end = spine.length - 1, rows = [...spine.map((_, i) => [i, 0, 1]), ...range(0, 90, 6).slice(1).map((w) => [end, Math.sin(w * DEG), Math.max(0.02, Math.cos(w * DEG))])], NS = 18;
    const pos = (i, j) => { const [n, s, c] = rows[i], w = TAU * j / NS, wide = W * mix(1.25, 0.85, clamp(spine[n][0] / 9, 0, 1)), h = Math.sin(w) * TALL * c ** 0.5, d = s * wide; return [Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** 0.75 * wide * c, spine[n][0] + slope[n][0] * d - slope[n][1] * h, spine[n][1] + slope[n][1] * d + slope[n][0] * h]; };
    const g = gridGeo(rows.length, NS + 1, (i, j, t) => at(...pos(i, j % NS), t), (i, j, t) => { t[0] = i / 20; t[1] = j / NS; }), flip = (() => { const i = end - 4, k = (i * (NS + 1) + Math.round(NS / 4)) * 3, n = g.attributes.normal.array, d = way(0, -slope[i][1], slope[i][0], spine[i][0]); return n[k] * d[0] + n[k + 1] * d[1] + n[k + 2] * d[2] < 0; })();
    into('buckle, frame').push(flip ? gridGeo(rows.length, NS + 1, (i, j, t) => at(...pos(i, j % NS), t), (i, j, t) => { t[0] = i / 20; t[1] = j / NS; }, { flip: true }) : g);
    // its eye round the bar
    for (const [a, b, out] of [[[-0.85, 0.62], [-0.85, 1.02], [-1, 0, 0]], [[-0.85, 1.02], [0.85, 1.02], null], [[0.85, 1.02], [0.85, 0.62], [1, 0, 0]]]) face(into('buckle, frame'), 25, 2, (i, j) => { const [x, r] = j ? b : a, w = TAU * i / 24; return [x, r * Math.sin(w), r * Math.cos(w)]; }, out || [0, 0, -1]);
    return { wide: 2 * WIDE, long: BAR[1] - FOOT };
  };

  // ------------------------------------------------------------------------------------------------------------ the folding buckle
  const fold = () => {
    const HALF = 7.25, WIDE = 8.7, FOOT = 5.95, BAR = [16.7, 20.9], HINGE = [7.3, -0.98], FAR = [28.2, -1.24];      // [old] half the opening, half the whole (17.4); the frame 15 long, its bar 4.2; where the hinge lies; the far pin 7.3 beyond the bar
    const SHELL = [-3.9, 5.75], T = 0.34;                                                      // [old] the leaf 9.6 long; [E] a blade's thickness
    const REST = lie(18) + 0.07, LOW = S.faces(S.uP).under + 0.22;                               // no lower than the lining by more than 0.25: only the blades lie deeper
    // the arms: deep at the hinge, where they end in a round boss, then their lower edge sweeps up to the bar
    const lo = (a) => mix(-LOW, REST, ease((a - 8.2) / 8.4) ** 1.15), hi = (a) => mix(0.95, REST + 1.3, ease((a - 5.5) / 11));
    const top = frame({ half: HALF, wide: WIDE, foot: FOOT, bar0: BAR[0], bar1: BAR[1], bow0: 0.55, bow1: 0.75, r0: 0.45, r1: 3.3, lo, hi, dome: 0.42, round: 0.55 });
    const metal = into('buckle, frame'), blades = into('buckle, blades'), low = into('buckle, inside');
    // the hinge: a tube across the frame, the pin's ends in the arms, and the stud that stands up through the hole in use
    rod(blades, -HALF - 0.1, HALF + 0.1, HINGE[0], HINGE[1], 0.42);
    for (const k of [1, -1]) {
      face(low, 25, 2, (i, j) => { const w = TAU * i / 24, r = j ? 0.36 : 0.52; return [k * (WIDE + (j ? -0.02 : 0.02)), 7.5 + r * Math.sin(w), -0.55 + r * Math.cos(w)]; }, [0, 0, 1]);
      plate(blades, range(0, TAU, 18).slice(0, -1).map((w) => [k * (WIDE + 0.012), 7.5 + 0.38 * Math.sin(w), -0.55 + 0.38 * Math.cos(w)]), [k, 0, 0], [1, 2]);
    }
    const HOLE = S.sP - S.holeS[o.inUse], stud = lie(HOLE) - 0.25, R = 0.5, cap = [[R, HINGE[1]], [R, stud - 0.2], ...range(0, 90, 5).slice(1).map((w) => [R * Math.cos(w * DEG) + 0.002, stud - 0.2 + 0.2 * Math.sin(w * DEG)])];
    face(metal, cap.length, 21, (i, j) => { const w = TAU * j / 20; return [cap[i][0] * Math.cos(w), HOLE + cap[i][0] * Math.sin(w), cap[i][1]]; }, [-1, 0, 0]);
    // the shell: on each side a leaf, straight along the strap above and full below, its upper edge a broad polished facet
    const N = 22, leaf = range(0, 1, N).map((t) => {
      const a = mix(SHELL[1], SHELL[0], t), up = mix(0.75, 0.45, t), down = -LOW + 0.45 * (1 - ease(t / 0.12)) + 1.4 * ease((t - 0.25) / 0.75) ** 1.2;
      return { a, up, down: Math.min(up - 0.12, down), wide: WIDE - 0.05 - 0.9 * t ** 3 };
    });
    for (const k of [1, -1]) {
      face(metal, N + 1, 3, (i, j) => { const q = leaf[i], f = j / 2; return [k * mix(HALF + 0.12, q.wide, f), q.a, q.up + mix(0.62, 0, f) * (1 - 0.6 * (i / N) ** 2)]; }, [k * 0.5, 0, 1]);
      face(metal, N + 1, 4, (i, j) => { const q = leaf[i], f = j / 3; return [k * (q.wide + 0.1 * Math.sin(Math.PI * f)), q.a, mix(q.up, q.down, f)]; }, [k, 0, 0]);
      face(low, N + 1, 2, (i, j) => { const q = leaf[i]; return [k * (j ? HALF + 0.12 : q.wide), q.a, q.down]; }, [0, 0, -1]);
      face(low, N + 1, 2, (i, j) => { const q = leaf[i]; return [k * (HALF + 0.12), q.a, j ? q.down : q.up + 0.62 * (1 - 0.6 * (i / N) ** 2)]; }, [-k, 0, 0]);
      for (const [i, s] of [[0, 1], [N, -1]]) { const q = leaf[i], u = q.up + 0.62 * (i ? 0.4 : 1); plate(metal, [[k * (HALF + 0.12), q.a, u], [k * q.wide, q.a, q.up], [k * q.wide, q.a, q.down], [k * (HALF + 0.12), q.a, q.down]], [0, s, 0], [0, 2]); }
    }
    rod(low, -HALF - 0.3, HALF + 0.3, 0, 0, o.pivotR);                                          // the bar in the fold of the short piece
    /** A flat strip along the strap's curve from a0 to a1, half `w` wide, between heights b and t; its edges a little broken. */
    const strip = (list, a0, a1, x0, x1, b, t, n) => {
      const e = 0.07, w = Math.min(0.3, (x1 - x0) / 4), P = [[x0 + e, t], [x1 - e, t], [x1, t - e], [x1, b + e], [x1 - w, b], [x0 + w, b], [x0, b + e], [x0, t - e]], outs = [[0, 0, 1], [1, 0, 1], [1, 0, 0], [1, 0, -1], [0, 0, -1], [-1, 0, -1], [-1, 0, 0], [-1, 0, 1]];
      P.forEach((p, i) => { const q = P[(i + 1) % 8]; face(list, n + 1, 2, (u, j) => [j ? q[0] : p[0], mix(a0, a1, u / n), j ? q[1] : p[1]], outs[i]); });
      for (const [a, k] of [[a0, -1], [a1, 1]]) plate(list, P.map(([x, h]) => [x, a, h]), [0, k, 0], [0, 2]);
    };
    // the blades: the frame's lies in a channel of the shell's, which runs on under the whole buckle and is closed by the shell's floor
    const INNER = -0.96, OUT = 5.1, deep = INNER - T - 0.03;
    strip(blades, HINGE[0] + 0.2, FAR[0], -OUT + 0.62, OUT - 0.62, INNER - T, INNER, 22);
    strip(blades, -1.6, FAR[0], -OUT, OUT, deep - T, deep, 30);
    for (const k of [1, -1]) strip(blades, 8.3, FAR[0] - 0.75, k > 0 ? OUT - 0.5 : -OUT, k > 0 ? OUT : -OUT + 0.5, deep - 0.05, INNER - 0.02, 20);
    strip(low, 1.0, 5.6, -HALF - 0.25, HALF + 0.25, -LOW - 0.01, -LOW + 0.2, 8);
    for (const k of [1, -1]) strip(blades, 1.0, 6.7, k > 0 ? OUT - 0.5 : -OUT, k > 0 ? OUT : -OUT + 0.5, deep - 0.05, -LOW + 0.1, 6);      // the blade's own flanges carry it
    rod(blades, -OUT - 0.12, OUT + 0.12, FAR[0], FAR[1], 0.46, 24);
    // the emblem: a raised plate along the bar's own crown, cut down its middle, its head standing over the bar's front edge
    const k = 7.1 / 1.86, FOOT_E = BAR[0] + 1.15, mark = emblemOutline(7.1, 6).map(([x, y]) => [x, y + 0.507 * k + FOOT_E]);      // [old] 7.1 wide; its foot 1.15 from the bar's inner edge
    const clipTo = (P, s) => { const out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = p[0] * s >= 0.012, b = q[0] * s >= 0.012; if (a) out.push(p); if (a !== b) { const t = (0.012 * s - p[0]) / (q[0] - p[0]); out.push([0.012 * s, mix(p[1], q[1], t)]); } }); return out; };
    const crest = (a) => (a < BAR[1] - 0.5 ? top(a) : top(BAR[1] - 0.5));
    for (const s of [1, -1]) {
      let P = clipTo(mark, s); if (polyArea(P) < 0) P = P.reverse();
      const soft = insetPoly(P, 0.1), Q = insetPoly(P, 0.28), n = P.length, high = 0.45, B = 0.2, em = into('buckle, emblem');
      P.forEach((p, i) => {
        const j = (i + 1) % n, q = P[j], nx = q[1] - p[1], na = p[0] - q[0];
        const wall = (A0, A1, h0, B0, B1, h1, lift) => face(em, 2, 2, (u, v) => { const z = v ? (u ? B1 : B0) : (u ? A1 : A0); return [z[0], z[1], crest(z[1]) + (v ? h1 : h0)]; }, [nx, na, lift * Math.hypot(nx, na)]);
        wall(p, q, -0.75, p, q, high - B, 0); wall(p, q, high - B, soft[i], soft[j], high - 0.09, 0.4); wall(soft[i], soft[j], high - 0.09, Q[i], Q[j], high, 2);
      });
      // the line cut round it, which parts it from the bar
      const ring = insetPoly(P, -0.11); P.forEach((p, i) => { const j = (i + 1) % n; if (Math.min(Math.abs(p[0]), Math.abs(P[j][0])) < 0.05 || Math.max(ring[i][1], ring[j][1]) > BAR[1] - 0.4) return; face(into('buckle, line'), 2, 2, (u, v) => { const z = (v ? ring : P)[u ? j : i]; return [z[0], z[1], crest(z[1]) + 0.014]; }, [0, 0, 1]); });
      plate(em, Q.map(([x, a]) => [x, a, crest(a) + high]), [0, 0, 1]);
      plate(em, P.map(([x, a]) => [x, a, crest(a) - 0.75]), [0, 0, -1]);
    }
    return { wide: 2 * WIDE, long: FAR[0] - SHELL[0], deepest: +(-(deep - T) - S.faces(S.uP).under).toFixed(2) };
  };
  const size = folding ? fold() : pin();
  // only the blades may lie deeper than the strap's lining by more than 0.25
  const q = S.loop(S.uP), p = new THREE.Vector3(), least = S.faces(S.uP).under + 0.25;
  for (const name of ['buckle, frame', 'buckle, inside']) {
    let deep = 0;      // over the level part of the curve, where the buckle's foot and shell lie
    for (const g of lists[name]) for (let i = 0, v = g.attributes.position; i < v.count; i++) { p.fromBufferAttribute(v, i); const a = (p.y - q.P[0]) * q.T[0] + (p.z - q.P[1]) * q.T[1]; if (a > -4 && a < 9) deep = Math.max(deep, -((p.y - q.P[0]) * q.N[0] + (p.z - q.P[1]) * q.N[1])); }
    if (deep > least) report.warnings.push(`${name}: ${(deep - S.faces(S.uP).under).toFixed(2)} mm deeper into the wrist than the lining`);
  }

  let triangles = 0;
  const metal = { frame: F.bright, inside: F.satin, blades: F.bright, emblem: F.sharp, line: F.dark };
  for (const [name, list] of Object.entries(lists)) { const mesh = new THREE.Mesh(merge(list), metal[name.split(', ')[1]]); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); triangles += mesh.geometry.index.count / 3; }
  report.buckle = { kind: look.buckle, triangles, draws: group.children.length, ...size };
  if (triangles > 30000) report.warnings.push(`buckle: ${triangles} triangles`);
  return { group };
}
