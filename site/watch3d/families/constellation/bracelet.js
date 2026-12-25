// The Constellation's integrated bracelet, from the bar in the case to the last bars beside the clasp (clasp.js has what lies between
// those). Where each piece lies is band.js's (solveBand); this file gives the pieces their shape.
//
// One wide link, a round bar, the next link. Read off the maker's pictures [R]: a bar's head is a circle and the pitch is known, so the
// links' sides can be laid flat in mm. Seen from the side a link is a slim bowed bar; the head sits in a round counterbore cut into both
// neighbours. The top is brushed across the bracelet and falls to the side in a broad polished bevel; the side is brushed along the
// bracelet, or polished on the polished versions; a smaller bevel leads to the flat underside, brushed along. From inside: a tongue of
// each link runs round under the bar into a notch of the next one, and beside it (25 and 28) satin barrels of the next link hide the bar
// but for its ends. On the 29 a capsule lies on a thin steel bar, in notches in the middle of the links, and the tops roll down to the bar
// at both sides of it.
//
// The pieces are baked in the drawn pose and merged by finish into one geometry a half; both halves are the same, half a turn apart.
//
// TRICK, stated: a real link's bow is one for all, made for a joint of about 20 degrees. Here each top is bowed between that and what its
// own two joints have in this loop (FOLLOW), so that the band closes round the wrist as one smooth line.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, lathe, merge } from '../../kit/geo.js';
import { placed, polyGap, smooth } from '../../kit/link.js';
import band from './band.js';

/** The part file for one size (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { BAND, BRACELET, bandWidth, solveBand } = size.part(band);
  const B = BAND, PILL = B.bar === 'pill';

  // NOT IN DIMS: what the pictures give for each size, by its width. A table `bracelet` in a watch's dims.js wins over it (size.own).
  const MINE = {
    28: {
      DISC: 0.33,                   // [R] how thick a bar's head is
      FOOT: [1.11, 0.55],           // [R] upper edge of the side: over the pins, and its share of the top's bow
      BORE: [1.5, 1.5],             // [R] the counterbore round a head, at a link's end towards the case and the one towards the clasp
      TONGUE: 3.5,                  // [R] half the width of the tongue on the inside
      BARE: [3.1, 1.33],            // [R] the bar's end that shows from inside beside a barrel, its head with it: at the case, at the other bars
    },
    25: { DISC: 0.33, FOOT: [0.9, 0.35], BORE: [1.5, 1.5], TONGUE: 2.65, BARE: [2.9, 1.33] },
    29: { DISC: 0.17, FOOT: [1.32, 0.55], BORE: [1.4, 1.2], TONGUE: 3.5, BARE: [0, 0] },
  }[size.over.across];
  const fig = (name) => size.own('bracelet', name, MINE[name]);
  const UP = B.up, DOWN = B.down, HEAD_R = B.headR, BAR_R = B.barR, DISC = fig('DISC'), FOOT = fig('FOOT'), BORE = fig('BORE'), TONGUE = fig('TONGUE'), BARE = fig('BARE');

  // Sizes only this file uses, mm.
  const FOLLOW = 0.6, DESIGN = 20 * DEG;      // see TRICK above
  const INSET = PILL ? 0.04 : 0.02;           // [R] the links are this much narrower than the bars' heads, each side
  const BEVEL = PILL ? 0.44 : 0.41;           // [R] width of the bevel from above
  const EASE = 0.07;                          // [R] the rounded edge between top and bevel: the black line along it
  const UNDER = [0.32, 0.3];                  // [R] the bevel below: in from the side, and down
  const ROLL = PILL ? [0.42, 1.35] : null;    // [R] the 29's tops fall this much towards a bar, from this far off it
  const SLOT = B.slot / 2, SLOT_UNDER = B.slotUnder / 2;     // half the gaps between two links' edges, above and below
  const pillLong = (w) => (PILL ? B.pillLong[0] + B.pillLong[1] * (w - B.widths.at(-1)) : 0);     // the capsule hardly shrinks with the band
  const NOTCH = PILL ? B.pillSlot / 2 : 0;    // the capsule's notch in a link's end, from the pin
  const BAR_HOLLOW = BAR_R + (PILL ? 0.16 : 0.12);           // the round hollow of a link's end about the bar
  const TONGUE_R = PILL ? DOWN - 0.03 : BAR_R + 0.06, TONGUE_TIP = 40 * DEG;    // [R] the tongue's radius about the pin, how far it runs past it
  const RECESS = PILL ? NOTCH : 1.25;         // [R] the notch for that tongue in the next link, from the pin
  const HOLE_R = PILL ? 0.47 : 0.43, PIN_R = 0.26, PIN_SUNK = 0.1;      // [R] the dark ring in a head, the pin in it
  const CAPSULE = { half: 1.01, top: UP + 0.06, wall: UP - 0.4, side: 0.13, end: 0.3, round: 1.84, corner: 0.6, core: 0.95 };   // [R] the 29's: half its width along the band, heights, bevels, its corners from above
  const AT_CASE = { half: 0.95, corner: 0.18, turn: -3 * DEG, y: [-0.97, 0.2], top: 1.02, seal: 1.12 };     // [R] the capsule in the case: nearly level, square towards the case; the flat steel pieces beside it, along the band and [E] up; seal: [E] a dark filler behind them, inside the case's hollow of 1.16
  const DEPTH = PILL ? DISC + 0.05 : BEVEL + EASE + 0.04;           // how deep the counterbore goes in from the side
  const PUSH = { r: 0.36, in: 0.9, up: 0.67 };      // [R] the push pin in the end piece's side: its hole, how far from the clasp's plate, how far over the underside (0.1 higher than read, to stay on the flat)
  const FACE = 0.03, CORNER = 0.17;           // [R] the end piece's square end: air to the clasp's plate, and the round of its corners
  const DOME = 0.04;                          // the top's fall across, from the middle to the bevel

  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v));
  const hermite = (s0, z0, m0, s1, z1, m1) => (s) => {
    const h = s1 - s0, t = (s - s0) / h, u = t * t, v = u * t;
    return (2 * v - 3 * u + 1) * z0 + (v - 2 * u + t) * h * m0 + (3 * u - 2 * v) * z1 + (v - u) * h * m1;
  };
  const slope = (f, y) => (f(y + 1e-3) - f(y - 1e-3)) / 2e-3;
  /** The end of a list across the band, from the middle outward, with the round corner in its last stretch. */
  const rounded = (depth, from, to, r, base = DEPTH) => { const t = clamp((depth - base) / r); return depth <= base ? to : from + (to - from) * (1 - Math.sqrt(1 - (1 - t) ** 2)); };

  // ---------------------------------------------------------------------------------------------------------------
  // Surfaces. Every maker below returns an indexed geometry with position, normal, uv and grey colour, so that all of one finish merge.

  function geometry(P, N, U, C, idx) {
    const g = new THREE.BufferGeometry(), rgb = new Float32Array(C.length * 3);
    C.forEach((c, i) => { rgb[3 * i] = rgb[3 * i + 1] = rgb[3 * i + 2] = c; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(rgb, 3)); g.setIndex(idx);
    return g;
  }
  const faceOf = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };

  /** A smooth surface over a grid of points, rows[i][j] = { p, n, uv, c }: the front is where n points. */
  function sheet(rows) {
    const w = rows[0].length, P = [], N = [], U = [], C = [], idx = [];
    for (const r of rows) for (const q of r) { P.push(...q.p); N.push(...q.n); U.push(...q.uv); C.push(q.c); }
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
      const at = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => rows[a][b]), id = [i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1];
      for (const t of [[0, 1, 2], [0, 2, 3]]) {
        const f = faceOf(at[t[0]].p, at[t[1]].p, at[t[2]].p), area = Math.hypot(...f); if (area < 1e-7) continue;
        const n = at[t[0]].n, m = at[t[2]].n, d = f[0] * (n[0] + m[0]) + f[1] * (n[1] + m[1]) + f[2] * (n[2] + m[2]), out = d > 0;
        if (Math.abs(d) < 0.1 * area) continue;                                          // where a step makes two columns share one x
        idx.push(id[t[0]], id[t[out ? 1 : 2]], id[t[out ? 2 : 1]]);
      }
    }
    return geometry(P, N, U, C, idx);
  }

  /** A surface over a grid of points that may have edges in it: a corner shares its normal only with faces within `crease` of its own.
   *  rows[i][j] = [x, y, z]; the front is where d/di x d/dj points, or the other side with flip. grey(i, j). */
  function facets(rows, grey, { flip = false, crease = 35 * DEG } = {}) {
    const n = rows.length - 1, m = rows[0].length - 1, F = [], P = [], N = [], U = [], C = [], idx = [], lim = Math.cos(crease);
    for (let i = 0; i < n; i++) { F.push([]); for (let j = 0; j < m; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]], f = faceOf(a, b, c), g = faceOf(a, c, d), s = flip ? -1 : 1, t = [0, 1, 2].map((k) => s * (f[k] + g[k])), l = Math.hypot(...t);
      F[i].push(l < 1e-8 ? null : { n: t.map((v) => v / l), l });
    } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const f = F[i][j]; if (!f) continue;
      const k0 = P.length / 3;
      for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) {
        const s = [0, 0, 0];
        for (const [u, v] of [[a - 1, b - 1], [a - 1, b], [a, b - 1], [a, b]]) { const q = F[u]?.[v]; if (q && q.n[0] * f.n[0] + q.n[1] * f.n[1] + q.n[2] * f.n[2] > lim) for (let k = 0; k < 3; k++) s[k] += q.n[k] * q.l; }
        P.push(...rows[a][b]); N.push(...unit(s)); U.push(rows[a][b][1] / BRUSH_TILE, rows[a][b][0] / BRUSH_TILE); C.push(grey(a, b));
      }
      const q = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
      for (const t of [[0, 1, 2], [0, 2, 3]]) if (Math.hypot(...faceOf(q[t[0]], q[t[1]], q[t[2]])) > 1e-8) idx.push(k0 + t[0], k0 + t[flip ? 2 : 1], k0 + t[flip ? 1 : 2]);
    }
    return geometry(P, N, U, C, idx);
  }

  /** A flat plate over an outline of [u, v]: at(u, v) puts it in place, n is the way it looks. */
  function plate(line, at, n, grey) {
    const V = line.map(([u, v]) => new THREE.Vector2(u, v)), Q = line.map(([u, v]) => at(u, v)), P = [], N = [], U = [], C = [], idx = [];
    for (const p of Q) { P.push(...p); N.push(...n); U.push(p[1] / BRUSH_TILE, p[2] / BRUSH_TILE); C.push(grey); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V, [])) {
      const f = faceOf(Q[a], Q[b], Q[c]), d = f[0] * n[0] + f[1] * n[1] + f[2] * n[2];
      if (Math.abs(d) > 1e-9) idx.push(a, ...(d > 0 ? [b, c] : [c, b]));
    }
    return geometry(P, N, U, C, idx);
  }
  /** A small face or strip that shows from `look`, whichever way its rows run. */
  function facing(rows, grey, look) {
    let d = 0; for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < rows[0].length; j++) for (const t of [[rows[i][j], rows[i + 1][j], rows[i + 1][j + 1]], [rows[i][j], rows[i + 1][j + 1], rows[i][j + 1]]]) { const f = faceOf(...t); d += f[0] * look[0] + f[1] * look[1] + f[2] * look[2]; }
    return facets(rows, grey, { flip: d < 0 });
  }
  const arc = (r, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const w = lerp(from, to, i / n); return [r * Math.cos(w), r * Math.sin(w)]; });

  // ---------------------------------------------------------------------------------------------------------------
  // A link in its own frame: pin k at the origin, +Y to the next pin, +Z outward. What is told of an end is told in d, the distance from
  // that end's pin into the link: d = y at the end towards the case (0), d = length - y at the one towards the clasp (1).

  function shape(L, k) {
    const n = L.len[k], mix = (t) => (DESIGN + (t - DESIGN) * FOLLOW) / 2;
    const a = mix(k ? Math.abs(L.turns[k - 1]) : 22 * DEG), b = mix(Math.abs(L.turns[k]));
    const line = hermite(-UP * Math.sin(a), UP * Math.cos(a), Math.tan(a), n + UP * Math.sin(b), UP * Math.cos(b), -Math.tan(b));
    const near = (y) => Math.min(y, n - y);
    const top = ROLL ? (y) => line(y) - ROLL[0] * clamp((ROLL[1] - near(y)) / (ROLL[1] - SLOT)) ** 2 : line;
    const under = hermite(0, -DOWN, Math.tan(a * 0.45), n, -DOWN, -Math.tan(b * 0.45));     // it hollows less than the top bows [R]
    const foot = (y) => Math.min(FOOT[0] + FOOT[1] * (line(y) - UP), top(y) - 0.03);
    const bevel = PILL ? (y) => runOut(0.94 * (top(y) - foot(y))) : () => BEVEL;     // the 29's runs out where the top rolls down
    const half = (y) => bandWidth(L.s[k] + y) / 2 - INSET;
    return finish({ n, line, top, under, foot, bevel, half, s0: L.s[k], notch: [k, k + 1].map((j) => (PILL ? pillLong(bandWidth(L.s[j])) / 2 + 0.05 : 0)) });
  }
  /** How far the top and the underside reach to the side, and the top's height with the slight fall across. */
  const finish = (S) => { S.lowEdge = (y) => S.half(y) - UNDER[0] - 0.05; S.topEdge = (y) => S.half(y) - S.bevel(y) - EASE; S.cross = (x, y) => S.top(y) - DOME * Math.min(1, x / S.topEdge(y)) ** 2; return S; };
  /** The end piece between the last bar and the clasp's plate: pin at the origin, +Y the way the arc of the closed clasp runs there. */
  function endShape(L) {
    const N = L.len.length, n = B.endPiece, R = (n + B.plate / 2) / Math.sin(B.claspTilt), a = Math.abs(L.turns[N - 1]) / 2;
    const ring = (r, y) => Math.sqrt(r * r - y * y) - R, tilt = (r) => -n / Math.sqrt(r * r - n * n), w = bandWidth(L.s[N]);
    const line = hermite(-UP * Math.sin(a), UP * Math.cos(a), Math.tan(a), n, ring(R + UP, n), tilt(R + UP)), under = hermite(0, -DOWN, Math.tan(a * 0.45), n, ring(R - DOWN, n), tilt(R - DOWN));
    const top = ROLL ? (y) => line(y) - ROLL[0] * clamp((ROLL[1] - y) / (ROLL[1] - SLOT)) ** 2 : line, foot = (y) => Math.min(FOOT[0] + FOOT[1] * (line(y) - UP), top(y) - 0.03);
    const bevel = PILL ? (y) => runOut(0.94 * (top(y) - foot(y))) : () => BEVEL, notch = PILL ? pillLong(w) / 2 + 0.05 : 0;
    return finish({ n, line, top, under, foot, bevel, half: () => w / 2 - INSET, s0: L.s[N], notch: [notch, notch], square: true });
  }
  /** The 29's bevel: its full width, or less where the top rolls down on it, with a soft change from one to the other. */
  const runOut = (w) => Math.max(0.04, Math.min(BEVEL, w) - 0.05 * Math.max(0, 1 - Math.abs(BEVEL - w) / 0.2) ** 2);
  const yOf = (S, end, d) => (end ? S.n - d : d);

  const FILL = PILL ? 11 : 13;      // points down the flat of the side, so that its end follows the counterbore
  /** The section of a side from the top's edge to the underside's at y: { depth, z, nx, nz, part }, corners eased. */
  function section(S, y) {
    const t = S.top(y) - DOME, f = S.foot(y) - (S.foot(y) > t - 0.02 ? 0.02 : 0), u = S.under(y), w = S.bevel(y);
    const c = [[w + EASE, t], [w, t], [0, f], [0, u + UNDER[1]], [UNDER[0], u], [UNDER[0] + 0.05, u]], out = [];
    // seen from the side's own view x runs inward (depth), so a face's outward normal has nx > 0 away from the metal
    const nor = [0, 1, 2, 3, 4].map((i) => { const dx = c[i + 1][0] - c[i][0], dz = c[i + 1][1] - c[i][1], l = Math.hypot(dx, dz) || 1; return [-dz / l, -dx / l]; });
    out.push({ depth: c[0][0], z: c[0][1], nx: 0, nz: 1 });
    for (let i = 1; i < 5; i++) {
      const A = c[i - 1], M = c[i], Z = c[i + 1], la = Math.hypot(M[0] - A[0], M[1] - A[1]), lz = Math.hypot(Z[0] - M[0], Z[1] - M[1]), e = Math.min([0, EASE, 0.06, 0.05, 0.05][i], la * (i === 1 ? 1 : 0.45), lz * (i === 4 ? 1 : 0.45));
      const p = [lerp(M[0], A[0], e / la), lerp(M[1], A[1], e / la)], q = [lerp(M[0], Z[0], e / lz), lerp(M[1], Z[1], e / lz)], steps = i === 1 ? 4 : 3;
      for (let j = i === 1 ? 1 : 0; j <= steps; j++) {
        const s = j / steps, g = [(1 - s) * (1 - s), 2 * s * (1 - s), s * s], m = unit([lerp(nor[i - 1][0], nor[i][0], s), lerp(nor[i - 1][1], nor[i][1], s)]);
        out.push({ depth: g[0] * p[0] + g[1] * M[0] + g[2] * q[0], z: g[0] * p[1] + g[1] * M[1] + g[2] * q[1], nx: m[0], nz: m[1], part: i });
      }
    }
    const i = out.findIndex((q, j) => q.part === 2 && out[j + 1]?.part === 3), a = out[i], b = out[i + 1];
    return [...out.slice(0, i + 1), ...Array.from({ length: FILL }, (_, j) => ({ depth: 0, z: lerp(a.z, b.z, (j + 1) / (FILL + 1)), nx: 1, nz: 0, part: 2.5 })), ...out.slice(i + 1)];
  }

  /** Where the side ends, point by point of its section: the counterbore round the head, and above it the slot's edge. */
  function outline(S, end) {
    if (S.square && end) return section(S, S.n - 1).map((q) => FACE + CORNER * (1 - Math.sqrt(1 - (1 - Math.min(1, q.depth / CORNER)) ** 2)));
    const R = BORE[end], bore = (z) => (Math.abs(z) < R ? Math.sqrt(R * R - z * z) : 0), corner = SLOT + 0.07;
    const at = (d) => section(S, yOf(S, end, d)), low = bore(S.under(yOf(S, end, 1.2)) + UNDER[1]);
    let d = at(1).map(() => 1.2);
    for (let turn = 0; turn < 6; turn++) d = d.map((v, i) => {
      const q = at(v)[i];
      if (q.part >= 3) return q.part > 3 ? low : Math.min(low, bore(q.z));
      return PILL || !q.depth ? Math.max(corner, bore(q.z)) : lerp(bore(S.foot(yOf(S, end, 1.1))), corner, q.depth / (BEVEL + EASE));     // [R] a bevel's end runs straight from the slot to the counterbore
    });
    return d;
  }

  /** The wall at a link's end from its upper edge (d0) to its lower one (d1), points [d, z]: lip, hollow round the bar, lower lip. */
  function wall(S, end, d0, d1, kind, x = 0) {
    const y = (d) => yOf(S, end, d), zt = S.cross(x, y(d0 + WALL)), zu = S.under(y(d1 + WALL)) + UNDER[1] * clamp((Math.abs(x) - S.lowEdge(y(d1 + WALL)) - 0.05) / UNDER[0]), R = kind === 'notch' ? NOTCH + 0.015 : BAR_HOLLOW, r = WALL;
    if (kind === 'square') return [[d0 + r, zt], [d0 + r * 0.3, zt - r * 0.3], [d0, zt - r], [d0, zu + r], [d0 + r * 0.3, zu + r * 0.3], [d0 + r, zu]];
    const up = kind === 'notch' ? 0.02 : Math.acos(Math.min(0.98, d0 / R)), deep = kind === 'recess' || (kind === 'notch' && d1 > R * 0.9);
    const down = deep ? -0.6 : -Math.acos(Math.min(0.98, Math.min(d1, PILL ? 0.62 : 9) / R));
    const lip = [[d0 + r, zt], [d0 + r * 0.3, zt - r * 0.3], [d0, zt - r]], hollow = arc(R, up, down, PILL ? 7 : 9), last = hollow.at(-1);
    if (hollow[0][1] > zt - r - 0.02) hollow.forEach((p) => { p[1] = Math.min(p[1], zt - r - 0.02); });
    if (PILL) lip.push([d0, Math.max(hollow[0][1] + 0.01, Math.min(zt - r - 0.02, 0.6))]);     // the notch's wall stands straight before it runs in under the lip
    return [...lip, ...hollow, [Math.max(last[0], d1), Math.max(last[1] - 0.03, zu + r)], [d1, zu + r], [d1 + r * 0.3, zu + r * 0.3], [d1 + r, zu]];
  }

  /** The columns across a link, from -x to +x, for its top, underside and end walls: x at both ends' edges, how far each edge stands off
   *  its pin, and what the wall is like there. A step is two columns at one x. */
  function columns(S) {
    const list = [], edge = [0, 1].map((e) => (S.square && e ? S.topEdge(S.n - FACE - WALL) : S.half(yOf(S, e, 0.8)) - DEPTH)), low = [0, 1].map((e) => S.low[e]), hi = [0, 1].map((e) => S.high[e]);
    const add = (x, zone) => {
      const X = Array.isArray(x) ? x : [x, x], q = { x: X, d0: [], d1: [], kind: [] };
      for (const e of [0, 1]) {
        if (S.square && e) { q.d0[e] = q.d1[e] = FACE; q.kind[e] = 'square'; continue; }
        const deep = edge[e] - X[e], notch = PILL ? zone.notch?.[e] : 0;
        q.d0[e] = notch || rounded(deep + DEPTH, SLOT, hi[e], PILL ? 0.08 : 0.15);
        q.d1[e] = e === 0 && zone.recess ? RECESS : rounded(deep + DEPTH, SLOT_UNDER, low[e], 0.45, Math.max(DEPTH, UNDER[0] + 0.05));
        q.kind[e] = e === 0 && zone.recess && !notch ? 'recess' : notch && notch > NOTCH * 0.5 ? 'notch' : 'plain';
      }
      list.push(q);
    };
    add(0, { recess: true, notch: [NOTCH, NOTCH] });
    if (!PILL) { add(TONGUE + 0.05, { recess: true }); add(TONGUE + 0.05, {}); }
    else {
      const xn = S.notch, r = 0.64, c = 0.08, off = (v) => xn.map((x) => x + v);
      for (let i = 0; i <= 6; i++) { const t = i / 6 * Math.PI / 2, d = NOTCH - r + r * Math.cos(t); add(off(-r + r * Math.sin(t)), { recess: true, notch: [d, d] }); }
      for (let i = 0; i <= 3; i++) { const t = i / 3 * Math.PI / 2, d = SLOT + c - c * Math.sin(t); add(off(i ? c - c * Math.cos(t) : 0.004), i ? { notch: [d, d] } : { recess: true, notch: [d, d] }); }
      add(off(c), {});
    }
    for (const v of [0.45, 0.36, 0.26, 0.15, 0.08, 0.04, 0.015, 0]) add(edge.map((x) => x - v), {});
    return [...list.slice(1).reverse().map((q) => ({ ...q, x: q.x.map((x) => -x) })), ...list];
  }

  // The same steps from end to end for the top, the sides and the underside, so that they meet point on point; WALL: the round of an end's lip.
  const STEPS = PILL ? [0, 0.022, 0.055, 0.095, 0.14, 0.2, 0.32, 0.5, 0.68, 0.8, 0.86, 0.905, 0.945, 0.978, 1] : [0, 0.025, 0.07, 0.13, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.87, 0.93, 0.975, 1], WALL = 0.05;
  const shadeEnd = (d) => 0.55 + 0.45 * smooth(d / 0.22);       // a little shade along a top's edge, where the slot begins

  /** One link, or the end piece: { S, out: { top, side, under, polished } }, each a list of geometries. turnA: the bend at its first pin. */
  const link = (L, k) => piece(shape(L, k), k ? Math.abs(L.turns[k - 1]) : 22 * DEG, k);
  function endPiece(L) {
    const made = piece(endShape(L), Math.abs(L.turns.at(-1)), L.len.length), { S, out } = made, y = S.n - PUSH.in, z = S.under(y) + PUSH.up;
    const ring = [[[PUSH.r, -0.02], [PUSH.r, 0.008]], [[PUSH.r, 0.008], [PIN_R, 0.008]]], head = [[[PIN_R, 0.008], [PIN_R - 0.02, 0.016]], [[PIN_R - 0.02, 0.016], [0, 0.016]]];
    for (const s of [-1, 1]) for (const [line, grey] of [[ring, 0.1], [head, 0.92]]) out.polished.push(lathe(line, { segs: 28, shade: () => grey }).rotateY(s * Math.PI / 2).translate(s * S.half(y), y, z));
    return made;
  }

  function piece(S, turnA, k) {
    const out = { top: [], side: [], under: [], polished: [] };
    const ends = [0, 1].map((e) => outline(S, e)); S.high = ends.map((d) => d[0]); S.low = ends.map((d) => d.at(-1));
    const cols = columns(S), last = cols.length - 1;

    // the top: columns run from end to end, and lie closer together where the bevel is wide
    const { topEdge, cross } = S;
    const lines = cols.map((q) => ({ x: q.x, d: q.d0 }));
    for (const s of [0, 1]) { const x = [0, 1].map((e) => (s ? 1 : -1) * topEdge(yOf(S, e, S.high[e]))), one = { x, d: S.high.map((v) => v - WALL) }; if (s) lines.push(one); else lines.unshift(one); }
    out.top.push(sheet(lines.map((q) => {
      const y0 = q.d[0] + WALL, y1 = S.n - q.d[1] - WALL, g = [q.x[0] / topEdge(y0), q.x[1] / topEdge(y1)], straight = PILL && Math.abs(q.x[0]) < S.notch[0] + 0.2;     // the narrow columns at a notch must not cross
      return STEPS.map((t) => {
        const y = lerp(y0, y1, t), x = straight ? lerp(q.x[0], q.x[1], t) : clampTo(lerp(g[0], g[1], t), 1) * topEdge(y);
        return { p: [x, y, cross(x, y)], n: unit([2 * DOME * x / topEdge(y) ** 2, -slope((v) => cross(x, v), y), 1]), uv: [x / BRUSH_TILE + k * 0.37, (S.s0 + y) / BRUSH_TILE], c: shadeEnd(Math.min(y - y0, y1 - y)) };
      });
    })));

    // the sides: bevel, side and lower bevel, each point of the section running from one counterbore to the other
    const count = ends[0].length;
    const point = (y, i, side) => { const q = section(S, y)[i]; return { x: side * (S.half(y) - q.depth), z: q.z, q }; };
    for (const side of [-1, 1]) {
      const rows = STEPS.map((t) => Array.from({ length: count }, (_, i) => {
        const y = lerp(ends[0][i], S.n - ends[1][i], t), { x, z, q } = point(y, i, side), e = 1e-3, A = point(y - e, i, side), Z = point(y + e, i, side);
        const nx = side * q.nx, ny = -(nx * (Z.x - A.x) + q.nz * (Z.z - A.z)) / (2 * e);
        return { p: [x, y, z], n: unit([nx, ny, q.nz]), uv: [(S.s0 + y) / BRUSH_TILE, (z + 2 * side) / BRUSH_TILE], c: 1, part: q.part ?? 1, depth: q.depth };
      }));
      // the flat of the side is brushed or polished with the links, its bevels are always polished
      const i0 = rows[0].findIndex((q) => q.part === 2.5) - 1, i1 = i0 + FILL + 1;
      out.polished.push(sheet(rows.map((r) => r.slice(0, i0 + 1))), sheet(rows.map((r) => r.slice(i1))));
      out.side.push(sheet(rows.map((r) => r.slice(i0, i1 + 1).map((q) => ({ ...q, n: unit([side, -side * slope(S.half, q.p[1]) * side * side, 0]) })))));
      // the counterbore: its round wall, and its floor out to the hollow round the bar
      for (const end of [0, 1]) {
        const rim = rows[end ? rows.length - 1 : 0], c = cols[side > 0 ? last : 0], flip = (side > 0) === (end === 0);
        const w = wall(S, end, c.d0[end], c.d1[end], c.kind[end], c.x[end]).map(([d, z]) => [yOf(S, end, d), z]).reverse();
        if (S.square && end) {      // the end piece's square end: the corner's round, then the flat between it and the last column
          const from = section(S, S.n - 1).map((q) => Math.acos(1 - Math.min(1, q.depth / CORNER)));
          const turn = from.map((a, i) => Array.from({ length: 5 }, (_, j) => { const v = lerp(a, Math.PI / 2, j / 4), z = rim[i].p[2]; return [rim[i].p[0] - side * CORNER * (Math.cos(a) - Math.cos(v)), S.n - FACE - CORNER * (1 - Math.sin(v)), z]; }));
          out.polished.push(facets(turn, () => 0.9, { flip: side < 0 }));
          out.polished.push(plate([...turn.map((q) => [q[4][0], q[4][2]]), ...w.slice(2, 4).map(([, z]) => [c.x[end], z])], (x, z) => [x, S.n - FACE, z], [0, 1, 0], 0.6));
          continue;
        }
        // the lips of the end wall run out to a point where the bevels begin; between them the floor follows the rim
        const edge = rim.filter((q) => q.depth <= DEPTH + 0.001), at = ([y, z]) => [c.x[end], y, z], lip = w.slice(-3), low = w.slice(0, 3), to = end ? 1 : -1;
        if (edge.length < rim.length) { const a = edge.at(-1), b = rim[edge.length], t = (DEPTH - a.depth) / (b.depth - a.depth); edge.push({ p: a.p.map((v, i) => lerp(v, b.p[i], t)) }); }   // the 29's floor ends inside the lower bevel
        const floor = edge.map((q) => [q.p[1], Math.min(lip[0][1], Math.max(low[2][1], q.p[2]))]); floor[0] = lip[0];
        const below = floor.findIndex(([y]) => Math.abs(y - low[2][0]) < 1e-6), line = below > 0 ? floor.slice(0, below + 1) : floor;
        out.polished.push(facing([lip.map(at), lip.map(() => rim[0].p)], () => 0.6, [0, to, 1]), facing([low.map(at), low.map(() => edge.at(-1).p)], () => 0.6, [0, to, -1]));
        out.polished.push(facets([edge.map((q) => q.p), floor.map(at)], (i) => (i ? 0.14 : 0.42), { flip: !flip }));
        out.polished.push(plate([...line, ...w.slice(3, -3)], (y, z) => [c.x[end], y, z], [side, 0, 0], 0.16));
      }
    }

    // the underside, flat across and brushed along, with the strips beyond the counterbores
    const { lowEdge } = S;
    const below = cols.map((q) => ({ x: q.x, d: q.d1 })), rim = (s) => ({ x: [0, 1].map((e) => s * lowEdge(yOf(S, e, S.low[e]))), d: S.low.map((v) => v - WALL) });
    out.under.push(sheet([rim(-1), ...below, rim(1)].map((q) => {
      const y0 = q.d[0] + WALL, y1 = S.n - q.d[1] - WALL, g = [q.x[0] / lowEdge(y0), q.x[1] / lowEdge(y1)];
      return STEPS.map((t) => {
        const y = lerp(y0, y1, t), x = clampTo(lerp(g[0], g[1], t), 1) * lowEdge(y);
        return { p: [x, y, S.under(y)], n: unit([0, slope(S.under, y), -1]), uv: [(S.s0 + y) / BRUSH_TILE, x / BRUSH_TILE + 0.3], c: shadeEnd(Math.min(y - y0, y1 - y)) };
      });
    })));

    // the end walls: hollow, dark inside
    for (const end of [0, 1]) {
      const rows = cols.map((q) => wall(S, end, q.d0[end], q.d1[end], q.kind[end], q.x[end]).map(([d, z]) => [q.x[end], yOf(S, end, d), z]));
      if (S.square && end) { out.polished.push(facets(rows, (_, j) => (j === 2 || j === 3 ? 0.6 : 0.9))); continue; }
      const shade = (_, j) => (j < 1 ? 0.8 : j < 3 ? 0.45 : j > rows[0].length - 3 ? 0.55 : 0.15), step = cols.findIndex((q, i) => cols[i + 1]?.x[end] === q.x[end]);
      // where the notch for the tongue ends, two columns share one x: that small face is made for both sides, and the wall is cut there
      if (step < 0) { out.polished.push(facets(rows, shade, { flip: end === 0 })); continue; }
      const cutAt = [step, last - 1 - step].sort((a, b) => a - b);
      for (const part of [rows.slice(0, cutAt[0] + 1), rows.slice(cutAt[0] + 1, cutAt[1] + 1), rows.slice(cutAt[1] + 1)]) out.polished.push(facets(part, shade, { flip: end === 0 }));
      for (const c of cutAt) for (const flip of [false, true]) out.polished.push(facets(rows.slice(c, c + 2), () => 0.2, { flip }));
    }

    // the tongue under the next bar and, on the 25 and 28, the barrels under this one's: rounds about the pins
    if (!S.square) out.under.push(sleeve(S, 1, -TONGUE, TONGUE, TONGUE_TIP));
    if (!PILL) for (const s of [-1, 1]) {
      const x = [TONGUE + 0.05, S.half(0) + INSET - BARE[k ? 1 : 0]].map((v) => s * v).sort((p, q) => p - q);
      out.under.push(sleeve(S, 0, x[0], x[1], Math.asin(SLOT_UNDER / TONGUE_R) - turnA + 14 * DEG));
    }
    return { S, cols, out };
  }
  const clampTo = (v, m) => Math.min(m, Math.max(-m, v));

  /** The run of a sleeve about a pin, [d, z]: it starts inside the link, passes under the pin and ends `tip` beyond it. */
  function sleeveRun(S, end, tip) {
    const R = TONGUE_R, from = Math.PI * 1.5 + (PILL ? 0 : 58 * DEG), to = Math.PI * 1.5 - tip;
    const round = arc(R, from, to, 14), flat = PILL ? [[1, S.under(yOf(S, end, 1)) + 0.02]] : [];
    const inner = [(R - 0.14) * Math.cos(to), (R - 0.14) * Math.sin(to)];
    return { run: [...flat, ...round], inner };
  }
  function sleeve(S, end, x0, x1, tip) {
    const { run, inner } = sleeveRun(S, end, tip), line = [...run, inner], sign = end ? -1 : 1, R0 = PILL ? 0.7 : BAR_R - 0.05;
    const at = (x, [d, z]) => [x, yOf(S, end, d), z], back = line.map(([d, z]) => { const l = Math.hypot(d, z); return [d * R0 / l, z * R0 / l]; });
    const rows = [back.map((p) => at(x0, p)), line.map((p) => at(x0 + 0.0, p)), line.map((p) => at(x1, p)), back.map((p) => at(x1, p))];
    return facets(rows, (i, j) => (i === 0 || i === 3 ? 0.15 : j >= run.length - 1 ? 0.35 : 0.96), { flip: sign < 0 });
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Bars

  /** A bar with its two heads, along x; out: the angle of the band's outer side there. */
  function bar(w, out) {
    const H = w / 2, r = BAR_R, T = DISC, runs = [];
    const neck = PILL ? 0.12 : 0.2, rimR = PILL ? 0.04 : 0.22, fine = PILL ? 3 : 6;     // the 29's roundings are too small for more points
    // from the middle of the lower end outward and up to the bar's middle, mirrored for the other end
    const hole = [[[0, 0.32], [HOLE_R, 0.32]], [[HOLE_R, 0.32], [HOLE_R, 0.03]], [[HOLE_R, 0.03], [HOLE_R + 0.03, 0]]], face = [[HOLE_R + 0.03, 0], [HEAD_R - rimR, 0]];
    const rim = Array.from({ length: fine }, (_, i) => { const t = i / (fine - 1) * Math.PI / 2; return [HEAD_R - rimR + rimR * Math.sin(t), rimR * (PILL ? 1 : 1.15) * (1 - Math.cos(t))]; });
    const wide = [rim.at(-1), [HEAD_R, T - (PILL ? 0.03 : 0.02)]], back = PILL ? [wide[1], [HEAD_R - 0.03, T], [r + neck, T]] : [wide[1], [HEAD_R - 0.02, T]];
    const flare = Array.from({ length: fine }, (_, i) => { const t = i / (fine - 1) * Math.PI / 2; return PILL ? [r + neck - neck * Math.sin(t), T + neck * (1 - Math.cos(t))] : [HEAD_R - 0.02 - (HEAD_R - 0.02 - r) * Math.sin(t), T + neck * (1 - Math.cos(t))]; });
    for (const s of [hole[0], hole[1], hole[2], face, rim, wide, back, [...flare, [r, H * 0.5], [r, H]]]) runs.push(s.map(([a, z]) => [a, z - H]));
    const mirror = runs.map((q) => q.map(([a, z]) => [a, -z]).reverse()).reverse();
    const shade = (a, z, phi) => {
      const d = H - Math.abs(z); if (a < HOLE_R + 0.01 && d > 0.01) return 0.1;
      if (d < T - 0.01) return 1;
      const up = Math.abs(Math.cos(phi - out)); return (d < T + neck ? 0.75 : 1) * (0.14 + 0.86 * smooth((up - 0.42) / 0.36));
    };
    return lathe([...runs, ...mirror], { segs: PILL ? 36 : 56, shade }).rotateY(Math.PI / 2);
  }
  /** The two pins in a bar's heads. */
  const pins = (w) => [-1, 1].map((s) => lathe([[[PIN_R, -0.3], [PIN_R, -0.03]], [[PIN_R, -0.03], [PIN_R - 0.03, 0]], [[PIN_R - 0.03, 0], [0, 0]]], { segs: PILL ? 24 : 32, shade: () => 0.92 }).rotateY(s * Math.PI / 2).translate(s * (w / 2 - PIN_SUNK), 0, 0));

  /** The 29's capsule in the frame of its bar, +Z outward: a round core, straight sides, bevelled edge and a softly domed top. */
  function capsule(w, atCase) {
    const C = atCase ? { ...CAPSULE, half: AT_CASE.half, core: AT_CASE.half - 0.04 } : CAPSULE, a = pillLong(w) / 2, out = [];
    const ring = (ix, iy, z) => {
      const X = a - ix, Y = Math.max(0, C.half - iy), p = [];
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
        const c = Math.max(0.02, Math.min((atCase && sy < 0 ? AT_CASE.corner : C.corner) - Math.min(ix, iy), Y || 0.02));
        for (let i = 0; i <= 7; i++) { const t = (q + i / 7) * Math.PI / 2; p.push([sx * (X - c) + c * Math.cos(t), Y ? sy * (Y - c) + c * Math.sin(t) : 0]); }
      });
      p.push(p[0]); return p.map(([x, y]) => [x, y, z(x, y)]);
    };
    const cap = (x, y) => C.top - y * y / (2 * C.round);
    const edge = [[0, 0], [0.12, 0.05], [0.8, 0.86], [0.93, 0.96], [1, 1]];     // share of the way in, share of the way up
    const rise = edge.map(([i, u]) => ring(C.end * i, C.side * i, (x, y) => lerp(C.wall, cap(x, y), u)));
    out.push(facets([ring(0.08, 0.08, () => 0), ring(0, 0, () => 0), ...rise], (i) => (i < 2 ? 0.12 : i === 2 ? 0.6 : 1), { crease: 28 * DEG, flip: true }));     // the first ring closes the wall on the core
    const tops = [0, 0.3, 0.6, 0.85, 1].map((t) => ring(C.end + 0.6 * t, lerp(C.side, C.half, t), cap));
    out.push(sheet(tops.map((r) => r.map((p) => ({ p, n: unit([0, p[1] / C.round, 1]), uv: [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE], c: 1 })))));
    // the round under it, which shows from inside, and the narrow collars it meets the bar with
    const E = a - 0.02, turn = [[[BAR_R, -E - 0.06], [0.68, -E - 0.06], [0.72, -E - 0.03], [0.72, -E]], [[0.72, -E], [C.core - 0.04, -E], [C.core, -E + 0.04]], [[C.core, -E + 0.04], [C.core, 0]]];
    out.push(lathe([...turn, ...turn.map((q) => q.map(([r, z]) => [r, -z]).reverse()).reverse()], { segs: 28, shade: (r, z, phi) => (Math.abs(z) > E ? 0.8 : 0.2 + 0.75 * smooth((Math.cos(phi) - 0.3) / 0.4)) }).rotateY(Math.PI / 2));
    return out;
  }

  /** The section of the steel pieces beside the capsule in the case, [y, z] about the pin: a flat top with eased edges over the bar. */
  const CASE_PIECE = (() => {
    const [y0, y1] = AT_CASE.y, z = AT_CASE.top, e = 0.09, over = Array.from({ length: 5 }, (_, i) => { const t = i / 4, y = lerp(y0 + e, y1 - e, t); return [y, z - 0.03 * (2 * t - 1) ** 2]; });
    const round = (y, s) => [1, 2, 3].map((i) => { const t = i / 4 * Math.PI / 2; return s < 0 ? [y - e * Math.cos(t), z - 0.03 - e + e * Math.sin(t)] : [y + e * Math.sin(t), z - 0.03 - e + e * Math.cos(t)]; });
    return [[-0.45, -0.5], [y0, -0.1], [y0, z - 0.03 - e], ...round(y0 + e, -1), ...over, ...round(y1 - e, 1), [y1, z - 0.03 - e], [y1, 0.3], [0.1, -0.5]];
  })();
  function casePieces(w) {
    const out = [], ease = 0.04, line = [...CASE_PIECE, CASE_PIECE[0]], mid = [(AT_CASE.y[0] + AT_CASE.y[1]) / 2, 0.3];
    const cut = (x, by) => line.map(([y, z]) => { const l = Math.hypot(y - mid[0], z - mid[1]); return [x, y - (y - mid[0]) / l * by, z - (z - mid[1]) / l * by]; });
    for (const s of [-1, 1]) {
      const [a, b] = [s * (pillLong(w) / 2 + 0.03), s * (w / 2 - DISC)].sort((p, q) => p - q), rows = [cut(a, ease), cut(a + ease, 0), cut(b - ease, 0), cut(b, ease)];
      out.push(facets(rows, (_, j) => (j > 1 && j < line.length - 4 ? 1 : 0.3)));
      for (const [r, n] of [[rows[0], -1], [rows[3], 1]]) out.push(plate(r.slice(0, -1).map((p) => [p[1], p[2]]), (y, z) => [r[0][0], y, z], [n, 0, 0], 0.4));
    }
    // the filler: no light between the case's end and the bar, from any side
    const x = w / 2 - DISC - 0.02, back = [...arc(AT_CASE.seal, 208 * DEG, 150 * DEG, 8), [-0.6, 0.5], [-0.6, -0.5]], across = (q) => [...back, back[0]].map(([y, z]) => [q, y, z]);
    out.push(facets([across(-x), across(x)], () => 0.3));
    for (const n of [-1, 1]) out.push(plate(back, (y, z) => [n * x, y, z], [n, 0, 0], 0.3));
    return out;
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Checks, in the plane of the loop. A cut of a link is a closed polygon of [y, z] in its own frame.

  function cut(S, d0, d1, kinds) {
    const w = [0, 1].map((e) => wall(S, e, d0[e], d1[e], kinds[e]).map(([d, z]) => [yOf(S, e, d), z])), run = (f, a, b, n) => Array.from({ length: n - 1 }, (_, i) => { const y = lerp(a, b, (i + 1) / n); return [y, f(y)]; });
    return [...run(S.under, w[0].at(-1)[0], w[1].at(-1)[0], 8), ...[...w[1]].reverse(), ...run(S.top, w[1][0][0], w[0][0][0], 24), ...w[0]];
  }
  const cutSide = (S) => {
    const e = [0, 1].map((q) => { const o = outline(S, q); return o.map((d, i) => { const y = yOf(S, q, d); return [y, section(S, y)[i].z]; }); });
    return [...[...e[1]].reverse(), ...e[0]];
  };
  const cutSleeve = (S, end, tip) => { const { run, inner } = sleeveRun(S, end, tip); return [...run, inner, ...[...run].reverse().map(([d, z]) => { const l = Math.hypot(d, z), r = TONGUE_R - 0.03; return [d * r / l, z * r / l]; })].map(([d, z]) => [yOf(S, end, d), z]); };
  const round = (at, r, n = 60) => Array.from({ length: n }, (_, i) => [at[0] + r * Math.cos(i / n * 2 * Math.PI), at[1] + r * Math.sin(i / n * 2 * Math.PI)]);

  /** The smooth line through the pins, tangent at each to the middle of its joint: the tops are measured from it. */
  function bandLine(L) {
    const N = L.len.length, dir = L.pins.map((_, k) => ((k ? L.heading[k - 1] : L.heading[0] + 22 * DEG) + (k < N ? L.heading[k] : L.headHeading)) / 2);
    return L.len.map((n, k) => {
      const c = [0, 1].map((i) => hermite(0, L.pins[k][i], i ? Math.sin(dir[k]) : Math.cos(dir[k]), n, L.pins[k + 1][i], i ? Math.sin(dir[k + 1]) : Math.cos(dir[k + 1])));
      return Array.from({ length: 121 }, (_, i) => c.map((f) => f(n * i / 120)));
    });
  }
  const off = (line, p) => { let best = Infinity; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], u = [b[0] - a[0], b[1] - a[1]], t = clamp(((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1)); best = Math.min(best, Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t)); } return best; };

  function check(L, made, fail) {
    const N = made.length, thick = UP + DOWN, run = [...L.heading, L.headHeading], put = (k, poly) => placed(poly, L.pins[k], run[k]), mid = [...made.map(({ S }) => S), endShape(L)], plain = [SLOT, SLOT];
    const low = [SLOT_UNDER, SLOT_UNDER], P = ['plain', 'plain'], side = mid.map((S, k) => put(k, cutSide(S)));
    const out = mid.map((S, k) => put(k, cut(S, plain, low, P)));                                        // beside the tongue, or the 29's thin bar
    const core = mid.map((S, k) => put(k, PILL ? cut(S, [NOTCH, NOTCH], [RECESS, SLOT_UNDER], ['notch', 'notch']) : cut(S, plain, [RECESS, SLOT_UNDER], ['recess', 'plain'])));     // the middle
    const tongue = mid.map((S, k) => put(k, cutSleeve(S, 1, TONGUE_TIP)));
    let least = Infinity; const need = (gap, limit, what) => { least = Math.min(least, gap); if (!(gap >= limit)) fail(`${gap > 0 ? `only ${gap.toFixed(3)} mm` : `a cut of ${(-gap).toFixed(3)} mm`} between ${what}`); };
    for (let k = 0; k <= N; k++) {
      for (const p of k < N ? [k, k + 1] : [k]) {
        need(polyGap(side[k], round(L.pins[p], HEAD_R)), 0.05, `link ${k} and the head of bar ${p}`);
        need(polyGap(out[k], round(L.pins[p], BAR_R)), 0.05, `link ${k} and bar ${p}`);
        if (PILL) { const h = capsuleTurn(L, p), C = { ...CAPSULE, ...(p ? {} : { half: AT_CASE.half }) }, pill = placed([[C.half, 0], [C.half, CAPSULE.wall], [C.half - CAPSULE.side, CAPSULE.top - 0.21], [0, CAPSULE.top], [CAPSULE.side - C.half, CAPSULE.top - 0.21], [-C.half, CAPSULE.wall], [-C.half, 0], ...arc(CAPSULE.core, Math.PI, 2 * Math.PI, 20)], L.pins[p], h); need(polyGap(core[k], pill), 0.04, `link ${k} and capsule ${p}`); }
      }
      if (PILL && !k) need(polyGap(out[0], placed(CASE_PIECE, L.pins[0], AT_CASE.turn)), 0.05, 'link 0 and the steel pieces in the case');
      if (k === N) break;
      need(polyGap(side[k], side[k + 1]), 0.08, `the sides of links ${k} and ${k + 1}`);
      need(polyGap(out[k], out[k + 1]), 0.08, `links ${k} and ${k + 1}`);
      need(polyGap(core[k], core[k + 1]), 0.08, `the middles of links ${k} and ${k + 1}`);
      need(polyGap(tongue[k], core[k + 1]), 0.03, `the tongue of link ${k} and link ${k + 1}`);
      if (!PILL) need(polyGap(put(k + 1, cutSleeve(mid[k + 1], 0, Math.asin(SLOT_UNDER / TONGUE_R) - Math.abs(L.turns[k]) + 14 * DEG)), out[k]), 0.03, `the barrel of link ${k + 1} and link ${k}`);
    }
    // smooth: the tops along the middle against the line through the pins; at a joint both neighbours' last flat points
    const line = bandLine(L), tops = [], ends = [], from = (PILL ? ROLL[1] - 0.25 : SLOT + WALL);
    made.forEach(({ S }, k) => {
      const e = Array.from({ length: 41 }, (_, i) => { const y = lerp(from, S.n - from, i / 40); return off([...(line[k - 1] ?? []).slice(-40), ...line[k], ...(line[k + 1] ?? []).slice(0, 40)], put(k, [[y, S.top(y)]])[0]); });
      tops.push(...e); ends.push([e[0], e.at(-1)]);
    });
    const ripple = (Math.max(...tops) - Math.min(...tops)) / thick, step = Math.max(...ends.slice(1).map((e, k) => Math.abs(e[0] - ends[k][1]))) / thick;
    if (!(ripple <= 0.1)) fail(`the link tops wander ${ripple.toFixed(3)} of the thickness about a smooth band, over 0.1`);
    if (!(step <= 0.05)) fail(`the tops step ${step.toFixed(3)} of the thickness at a joint, over 0.05`);
    // daylight: no straight line may pass a joint between the bar and the links
    let light = 0;
    const crosses = (p, q, poly) => { for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); if (s(p, q, a) * s(p, q, b) < 0 && s(a, b, p) * s(a, b, q) < 0) return true; } return false; };
    for (let k = 1; k <= N; k++) {
      const at = L.pins[k], walls = [out[k - 1], out[k], round(at, BAR_R, 40)], out0 = capsuleTurn(L, k) + Math.PI / 2;
      for (let i = -20; i <= 20; i++) for (let j = -15; j <= 15; j++) {
        const h = out0 + i * 3.5 * DEG, u = [Math.cos(h), Math.sin(h)], c = [at[0] - u[1] * j * 0.1, at[1] + u[0] * j * 0.1];
        if (!walls.some((w) => crosses([c[0] - 4 * u[0], c[1] - 4 * u[1]], [c[0] + 4 * u[0], c[1] + 4 * u[1]], w))) light++;
      }
    }
    if (light) fail(`daylight shows through a joint on ${light} lines`);
    return { clearance: +least.toFixed(3), band: { ripple: +ripple.toFixed(3), step: +step.toFixed(3) } };
  }
  /** How a bar's outer side lies: half way between its two neighbours; the 29's first one lies as the case holds it. */
  const capsuleTurn = (L, p) => { if (PILL && !p) return AT_CASE.turn; const N = L.len.length; return ((p ? L.heading[p - 1] : L.heading[0] + 22 * DEG) + (p < N ? L.heading[p] : L.headHeading)) / 2; };

  function buildBracelet({ report, metals, trim, surface, model } = {}) {
    const { L, failures, summary } = solveBand(), fail = (text) => failures.push(text);     // summary.failures is this list: the loop check in node reads it
    const polish = surface ? surface(model) === 'polished' : false, steel = metals?.steel, gold = trim ? trim(model) : steel;
    const parts = { satin: [], polished: [], bars: [] }, made = L.len.map((_, k) => link(L, k));
    const place = (g, k) => g.rotateX(L.heading[k]).translate(0, ...L.pins[k]);
    made.forEach(({ out }, k) => {
      for (const g of out.under) parts.satin.push(place(g, k));
      for (const g of [...out.top, ...out.side]) parts[polish ? 'polished' : 'satin'].push(place(g, k));
      for (const g of out.polished) parts.polished.push(place(g, k));
    });
    L.pins.forEach((p, k) => {
      const w = bandWidth(L.s[k]), h = capsuleTurn(L, k), put = (g) => g.rotateX(h).translate(0, ...p);
      parts[PILL ? 'polished' : 'bars'].push(put(bar(w, Math.PI)));
      for (const g of pins(w)) parts.polished.push(put(g));
      if (PILL) for (const g of capsule(w, !k)) parts.bars.push(put(g));
      if (PILL && !k) for (const g of casePieces(w)) parts.polished.push(put(g));
    });
    const checks = check(L, made, fail);

    const group = new THREE.Group(), count = {}; group.name = 'bracelet';
    const mats = { satin: steel?.satinAO, polished: steel?.polishedAO, bars: gold?.polishedAO }, names = { satin: 'bracelet, satin steel', polished: 'bracelet, polished steel', bars: 'bracelet, bars' };
    const geo = Object.fromEntries(Object.entries(parts).map(([f, list]) => [f, merge(list)]));
    for (const [turn, name] of [[0, '12 o\'clock half'], [Math.PI, '6 o\'clock half']]) {
      const half = new THREE.Group(); half.rotation.z = turn; half.name = `bracelet, ${name}`;
      for (const [f, g] of Object.entries(geo)) {
        if (!g) { if (!turn) fail(`the ${f} pieces could not be merged into one geometry`); continue; }
        count[f] = (count[f] || 0) + g.index.count / 3;
        const mesh = new THREE.Mesh(g, mats[f]); mesh.name = names[f]; mesh.castShadow = mesh.receiveShadow = true; half.add(mesh);
      }
      group.add(half);
    }
    if (report) {
      report.bracelet = { ...summary, ...checks, follow: FOLLOW, triangles: Object.values(count).reduce((s, v) => s + v, 0), trianglesByFinish: count };
      if (!Array.isArray(report.warnings)) report.warnings = [];
      report.warnings.push(...failures.map((f) => `bracelet: ${f}`));
    }
    return { group, loops: [L, L] };
  }

  /** What the clasp needs to meet the last bar, mm. up, down: the band's top and underside over and under that bar's middle; the hollows
   *  are a neighbour's: round the bar, and round the head (that deep in from the side); the tongue is the last link's, and runs round
   *  under the bar into a notch of the end piece, whose edge stands `notch` off the pin. bare: the bar's end that no barrel covers. */
  const JOINT = {
    up: UP, down: DOWN, barR: BAR_R, headR: HEAD_R, headThick: DISC, barHollow: BAR_HOLLOW, headHollow: BORE[0], headHollowDeep: DEPTH, slot: SLOT, slotUnder: SLOT_UNDER,
    tongueHalf: TONGUE, tongueR: TONGUE_R, tongueTip: TONGUE_TIP, notchHalf: TONGUE + 0.05, notch: RECESS, bare: BARE[1],
    foot: FOOT, bevel: BEVEL, underBevel: UNDER, inset: INSET, roll: ROLL,
    capsule: PILL ? { half: CAPSULE.half, long: pillLong(bandWidth(1e3)), top: CAPSULE.top, notch: NOTCH } : null,
  };
  return { BRACELET, buildBracelet, endPiece, JOINT };
};
