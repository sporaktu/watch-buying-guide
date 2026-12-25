// The Santos-Dumont's body: one outline (dims.js: outline) carried through heights that depend on y alone. From the top in: the brushed top; a
// narrow polished bevel, one ribbon round shoulder and lug; the brushed flank; the polished lower edge, a soft roll; the brushed underside. The
// body ends square between the lugs, where the strap begins. A quarter is worked out once and mirrored. On the lacquered version the top is
// filled with black lacquer and a thin line of steel is left along the strap's slot.
// Surfaces are gathered with the Santos's tools (families/santos/case.js: Skin, sheet, smooth), which give every one its true normals.
// [M] maker, [R] read off a picture, [E] estimate.
import { BRUSH_TILE, TAU } from '../../kit/geo.js';
import { Skin, sheet, smooth, allRound, groupOf, freeing, STEP } from '../../families/santos/case.js';
import { roundRect } from './dims.js';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const LINE = 0.25;             // [R] WSSA0046-04: the steel left along the slot, about 12 px of 48 a mm
const R = 0.08, ROLL = 8;      // [E] the rounding where the bevel turns down into the flank; steps of the lower edge
const BEVEL = [0, 0.25, 0.5, 0.75, 1, 1.33, 1.67, 2];

export default function (size) {
  const { D, satinTop, flankTop, flankLow, under } = size, END = D.slotY;

  /** The rows of a quarter from the brushed top's edge round to the underside. */
  const quarter = (() => {
    const line = smooth(size.outline, 0.2, 0.3, true), n = line.length, end = line[n - 1].s;
    const cols = line.map(({ p, n: o, s }, i) => {
      const k = Math.min(1, (end - s) / 0.7), last = i === n - 1, n2 = last ? [0, 1] : s > end - 0.7 ? unit([o[0] * k * k * (3 - 2 * k), Math.max(o[1], 1e-3)]) : o;   // square to the lug's inner wall at its tip
      if (last) p = [D.lugX, p[1]];
      const inset = (d) => (last ? [D.lugX, p[1] - d] : [Math.max(D.lugX, p[0] - n2[0] * d), p[1] - n2[1] * d]);
      return { p, n: n2, s, top: inset(D.bevelW), low: inset(D.lowW), ft: flankTop(p[1]), fl: flankLow(p[1]) };
    });
    const bevelAt = (c, t) => {
      const A = [...c.top, satinTop(c.top[1])], C = [...c.p, c.ft], w = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1, B = mix(C, A, R / w);
      if (t <= 1) return mix(A, B, t);
      const u = t - 1, E = [C[0], C[1], C[2] - R]; return mix(mix(B, C, u), mix(C, E, u), u);
    };
    const rollAt = (c, j) => { const f = Math.PI / 2 * j / ROLL, k = 1 - Math.cos(f); return [c.p[0] + (c.low[0] - c.p[0]) * k, c.p[1] + (c.low[1] - c.p[1]) * k, c.fl + (under(c.low[1]) - c.fl) * Math.sin(f)]; };
    const along = (i, f) => { const a = f(cols[Math.max(0, i - 1)]), b = f(cols[Math.min(n - 1, i + 1)]); return b.map((v, k) => v - a[k]); };
    const bevel = (i, j) => {
      const c = cols[i], t = BEVEL[j], T = along(i, (q) => bevelAt(q, t)), d = t <= 1 ? [bevelAt(c, 0), bevelAt(c, 1)] : [bevelAt(c, t - 0.01), bevelAt(c, Math.min(2, t + 0.01))];
      const m = unit(cross(T, d[1].map((v, k) => v - d[0][k]))), s = m[2] < 0 && t < 1.9 ? -1 : m[0] * c.n[0] + m[1] * c.n[1] < 0 ? -1 : 1;
      return { p: bevelAt(c, t), n: t === 2 ? [...c.n, 0] : m.map((v) => v * s) };
    };
    const flank = (i, j) => { const c = cols[i], z = j ? c.fl : c.ft - R; return { p: [...c.p, z], n: [...c.n, 0], u: [c.s / BRUSH_TILE, z / BRUSH_TILE] }; };
    const roll = (i, j) => {
      const c = cols[i], f = Math.PI / 2 * j / ROLL, h = c.fl - under(c.low[1]), T = unit(along(i, (q) => rollAt(q, j))), g = unit([c.n[0] * Math.cos(f) / D.lowW, c.n[1] * Math.cos(f) / D.lowW, -Math.sin(f) / h]);
      const s = g[0] * T[0] + g[1] * T[1] + g[2] * T[2]; return { p: rollAt(c, j), n: unit(g.map((v, k) => v - T[k] * s)) };
    };
    const profile = (i) => [...BEVEL.map((t) => bevelAt(cols[i], t)), ...Array.from({ length: ROLL + 1 }, (_, j) => rollAt(cols[i], j))];
    return { cols, n, bevel, flank, roll, profile };
  })();

  function buildCase({ M, metals, model, report }) {
    const satin = new Skin(), bright = new Skin(), dark = new Skin(), fill = new Skin(), Q = quarter, bad = [], S = metals.of(model.metal), black = !!S.lacquer;
    const check = (off, what) => { if (off > 1e-3) bad.push(`${what}: ${(100 * off).toFixed(1)}% of the surface is missing`); };
    for (const sx of [1, -1]) for (const sy of [1, -1]) { bright.grid(Q.n, BEVEL.length, Q.bevel, sx, sy); satin.grid(Q.n, 2, Q.flank, sx, sy); bright.grid(Q.n, ROLL + 1, Q.roll, sx, sy); }
    // the top, from the bevel to under the bezel, and between the lugs to the slot
    const bz = smooth(size.bezelLine, 0.4, 0.3, true).map(({ p, n }) => [p[0] - 0.4 * n[0], p[1] - 0.4 * n[1]]), tops = Q.cols.map((c) => c.top), all = [...tops, [D.lugX, END]];
    if (black) {
      const x = D.lugX + LINE, inner = [...tops.filter((p) => p[0] > x), [x, D.out[D.out.length - 1][1] - D.bevelW], [x, END - LINE]], strip = [[x, END - LINE], [x, inner[inner.length - 2][1]], [D.lugX, inner[inner.length - 2][1]], [D.lugX, END], [0, END], [0, END - LINE]];
      check(sheet(fill, allRound(inner, inner), [allRound(bz, bz)], satinTop), 'the lacquered top');
      for (const sx of [1, -1]) for (const sy of [1, -1]) sheet(bright, strip.map(([a, b]) => [a * sx, b * sy]), [], (y) => satinTop(Math.abs(y)));
    } else check(sheet(satin, allRound(all, all), [allRound(bz, bz)], satinTop), 'the brushed top');
    // the underside, round the back plate
    const lows = [...Q.cols.map((c) => c.low), [D.lugX, END]];
    check(sheet(satin, allRound(lows, lows), [roundRect(D.plateX - 0.25, D.plateY - 0.25, D.plateR - 0.25, 14, 6)], under, { up: -1 }), 'the underside');
    const ks = (a, b) => { const o = []; for (let k = Math.ceil(a / STEP + 1e-3); k * STEP < b - 1e-3; k++) o.push(k * STEP); return o; }, tip = Q.profile(Q.n - 1), yl = tip[tip.length - 1][1], yt = tip[0][1];
    for (const sx of [1, -1]) for (const sy of [1, -1]) {
      const wall = [END, ...ks(END, yl)].map((y) => [y, under(y)]);      // the lug's inner wall
      for (const p of tip.slice().reverse()) wall.push([p[1], p[2]]);
      for (const y of ks(END, yt).reverse()) wall.push([y, satinTop(y)]);
      wall.push([END, satinTop(END)]);
      satin.flat(wall, (y, z) => [sx * D.lugX, sy * y, z], [-sx, 0, 0]);
    }
    for (const sy of [1, -1]) satin.flat([[-D.lugX, under(END)], [D.lugX, under(END)], [D.lugX, satinTop(END)], [-D.lugX, satinTop(END)]], (x, z) => [x, sy * END, z], [0, sy, 0]);   // the body's end, behind the strap
    // the seam round the back plate, the tube the crown turns on, and a floor under the dial that lets no light through
    const seat = roundRect(D.plateX - 0.02, D.plateY - 0.02, D.plateR - 0.02, 14, 6), m = seat.length;
    dark.grid(m + 1, 2, (i, j) => { const p = seat[i % m], l = Math.hypot(...p); return { p: [p[0], p[1], j ? 0.7 : under(p[1])], n: [-p[0] / l, -p[1] / l, 0] }; });
    dark.grid(33, 2, (i, j) => { const a = TAU * i / 32, r = 1.3; return { p: [j ? D.crownX0 + 0.5 : D.out[0][0] - 0.3, r * Math.cos(a), D.crownZ + r * Math.sin(a)], n: [0, Math.cos(a), Math.sin(a)] }; });
    const floor = Q.cols.map(({ p, n }) => [p[0] - n[0], p[1] - n[1]]).filter((p) => p[1] < END - 0.05);
    sheet(dark, allRound(floor, floor), [], () => D.dialZ - 0.7);
    if (report?.warnings) report.warnings.push(...bad);
    const parts = [satin.mesh('case, brushed', S.satin), bright.mesh('case, polished', S.polished), dark.mesh('case, inside', M.dark)];
    if (black) parts.push(fill.mesh('case, lacquer', S.lacquer));
    return freeing(groupOf('case', ...parts));
  }
  return { buildCase };
}
