// The rotating bezel: a plain polished band, two stepped rows of 60 polished lands parted by frosted V cuts, and the insert.
//
// A row, in section, is a step lying at 45 degrees: a level polished slope A-B, the land B-C facing half up and half out, and an
// upright slope C-E. The V cuts run from A to E and are just deep enough to die out in those two points, so each cut shows two
// frosted faces with a point at either end and a crisp line down the middle (A Blog to Watch nos. 13 and 16). A cut points at 12.
//
// The insert, unrolled off the maker's front picture: polished from 12 to 95 degrees with frosted marks cut in it; the rest a sunk frosted ring
// in which bars, 30 and 45 stand up polished.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, TAU, DEG } from '../../kit/geo.js';
import { D } from './dims.js';
import { word, ribbon } from './strokes.js';

const SLOPE = (D.insertZ1 - D.insertZ0) / (D.insertR1 - D.insertR0), top = (r) => D.insertZ0 + (r - D.insertR0) * SLOPE;
const NR = -SLOPE / Math.hypot(1, SLOPE), NZ = 1 / Math.hypot(1, SLOPE);          // the cone's normal, outwards and up
const at = (r, deg, z) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG), z];
const END = 95, startAt = (r) => 360 - (2.8 + 3.0 * (r - D.greyR0) / (D.greyR1 - D.greyR0));   // [R] the sunk ring's two ends, degrees

/** Triangles with normals of their own: tri([p, n], ...) turned to look along the normals. */
export function soup() {
  const P = [], N = [], U = [];
  const tri = (...v) => {
    const [a, b, c] = v.map(q => q[0]), e = b.map((x, i) => x - a[i]), f = c.map((x, i) => x - a[i]), n = v[0][1];
    const o = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    for (const [p, m] of o < 0 ? [v[0], v[2], v[1]] : v) { P.push(...p); N.push(...m); U.push(p[0] / 9, p[1] / 9); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const face = (pts) => { const [a, b, c] = pts, e = b.map((x, i) => x - a[i]), f = c.map((x, i) => x - a[i]); let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) * (n[2] < 0 ? -1 : 1); n = n.map(v => v / l); for (let i = 1; i + 1 < pts.length; i++) tri([a, n], [pts[i], n], [pts[i + 1], n]); };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; };
  return { tri, quad, face, geo };
}

/** One row of lands (into `steel`) and cuts (into `frost`), from its upper inner corner A to its lower outer corner E. */
export function row([rE, rC], [zE, zA], steel, frost) {
  const h = 0.28, w = 0.43, q = Math.SQRT1_2, A = [rC - 0.868, zA], B = [A[0] + (0.35 + h) * q, zA + (h - 0.35) * q], C = [rC, zA + (h - 0.95) * q], E = [rE, zE], n = D.teeth, step = 360 / n, M = 5;
  const slope = ([r0, z0], [r1, z1]) => { const l = Math.hypot(r1 - r0, z1 - z0); return [-(z1 - z0) / l, (r1 - r0) / l]; };   // outwards, up
  const deg = (r) => w / r / DEG, runs = [[A, B, 0, 1, slope(A, B)], [B, C, 1, 1, slope(B, C)], [C, E, 1, 0, slope(C, E)]];
  for (let k = 0; k < n; k++) {
    const a = k * step;
    for (const [p, s, cp, cs, m] of runs) for (let i = 0; i < M; i++) {
      const v = ([r, z], cut, u) => { const d = a + cut * deg(r) + (step - 2 * cut * deg(r)) * u, t = (a + step * u) * DEG; return [at(r, d, z), [m[0] * Math.sin(t), m[0] * Math.cos(t), m[1]]]; };
      steel.quad(v(p, cp, i / M), v(s, cs, i / M), v(s, cs, (i + 1) / M), v(p, cp, (i + 1) / M));
    }
    for (const s of [1, -1]) frost.face([at(A[0], a, A[1]), at(B[0], a + s * deg(B[0]), B[1]), at(C[0], a + s * deg(C[0]), C[1]), at(E[0], a, E[1])]);
  }
  return { A, E, reach: C[0] };
}

/** A sheet lying on the insert's cone, lowered by `dz`: r from r0 to r1, d0 and d1 its ends in degrees (numbers or functions of r). */
function sheet(r0, r1, d0, d1, dz = 0, nd = Math.max(2, Math.ceil(Math.abs((typeof d1 === 'function' ? d1(r0) : d1) - (typeof d0 === 'function' ? d0(r0) : d0)) / 2))) {
  const v = (f, r) => (typeof f === 'function' ? f(r) : f), s = soup();
  const p = (r, u) => { const d = v(d0, r) + (v(d1, r) - v(d0, r)) * u; return [at(r, d, top(r) - dz), [NR * Math.sin(d * DEG), NR * Math.cos(d * DEG), NZ]]; };
  for (let i = 0; i < nd; i++) for (let j = 0; j < 2; j++) { const a = r0 + (r1 - r0) * j / 2, b = r0 + (r1 - r0) * (j + 1) / 2; s.quad(p(a, i / nd), p(b, i / nd), p(b, (i + 1) / nd), p(a, (i + 1) / nd)); }
  return s.geo();
}
/** A word laid along the ring: centred on `deg` and radius r, tops outward; wide stretches the letters but not the pen. */
const bend = (str, cap, r, deg, { wide = 1, track = 0.3 } = {}) => word(str, cap, { track }).map(l => l.map(([x, y]) => { const a = deg * DEG + x * wide / r, q = r + y - cap / 2; return [q * Math.sin(a), q * Math.cos(a)]; }));
/** Lines as flat strips on the cone, lifted by `up`, with round ends and corners; walls of `drop` below them for raised ones. */
function strips(lines, width, up, drop = 0) {
  const s = soup(), h = width / 2, zOf = (x, y) => top(Math.hypot(x, y)) + up;
  const v = (x, y, dz = 0, n = null) => { const r = Math.hypot(x, y); return [[x, y, zOf(x, y) - dz], n || [NR * x / r, NR * y / r, NZ]]; };
  const T = 20;
  for (const l of lines) {
    const { pieces, tips } = ribbon(l, h), unit = (x, y) => { const k = Math.hypot(x, y); return [x / k, y / k, 0]; };
    for (const r of pieces) for (let i = 0; i + 1 < r.length; i++) {
      const [a, b] = [r[i], r[i + 1]], o = (p, k) => [p[0] + p[2] * k, p[1] + p[3] * k];
      s.quad(v(...o(a, -1)), v(...o(b, -1)), v(...o(b, 1)), v(...o(a, 1)));
      if (drop) for (const k of [1, -1]) { const na = unit(a[2] * k, a[3] * k), nb = unit(b[2] * k, b[3] * k); s.quad(v(...o(a, k), 0, na), v(...o(b, k), 0, nb), v(...o(b, k), drop, nb), v(...o(a, k), drop, na)); }
    }
    for (const [c, way] of tips) {
      const n = way ? T / 2 : T, a0 = way ? Math.atan2(way[1], way[0]) - Math.PI / 2 : 0;
      for (let k = 0; k < n; k++) { const e = (j) => [Math.cos(a0 + j / T * TAU), Math.sin(a0 + j / T * TAU), 0], a = e(k), b = e(k + 1), p = (q) => [c[0] + q[0] * h, c[1] + q[1] * h]; s.tri(v(...c), v(...p(a)), v(...p(b))); if (drop) s.quad(v(...p(a), 0, a), v(...p(b), 0, b), v(...p(b), drop, b), v(...p(a), drop, a)); }
    }
  }
  return s.geo();
}

export async function buildBezel({ F, report }) {
  const group = new THREE.Group(), segs = 240;
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; group.add(m); return m; };

  const steel = soup(), frost = soup();
  const low = row([19.73, D.row1R[1]], [D.row1Z[0], D.row1Z[1]], steel, frost), high = row([D.row2R[1], D.row2R[1] + 0.02], [D.row2Z[0], D.row2Z[1]], steel, frost);
  const plain = (g) => (g.index ? g.toNonIndexed() : g);
  add(merge([steel.geo(), lathe([[low.A, high.E]], { segs })].map(plain)), F.spark, 'bezel lands');
  // the plain band under the teeth is one broad polished face, so it takes the broad steel, which never goes black
  add(merge([
    lathe([[[D.bandR - 0.12, D.bezelZ0], [D.bandR, D.bezelZ0 + 0.12]], [[D.bandR, D.bezelZ0 + 0.12], [D.bandR, D.bandZ1]], [[D.bandR, D.bandZ1], [low.E[0], D.bandZ1]]], { segs }),
    lathe([[[16.3, D.bezelZ0], [D.bandR - 0.12, D.bezelZ0]]], { segs: 90 }),
  ].map(plain)), F.bright, 'bezel band');
  add(frost.geo(), F.frost, 'bezel cuts');

  // the insert's polished parts, one cone
  const flat = (g) => (g.index ? g.toNonIndexed() : g), sink = D.greySink, bars = [];
  for (let m = 20; m <= 55; m += 5) if (m !== 30 && m !== 45) bars.push([at(D.greyR0 - 0.02, m * 6), at(D.greyR1 + 0.02, m * 6)].map(p => p.slice(0, 2)));
  const barGeo = bars.map(([a, b]) => { // square-ended, so not a strip with round ends
    const s = soup(), h = 0.375, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L], v = (p, k, dz, m) => { const x = p[0] + n[0] * h * k, y = p[1] + n[1] * h * k, r = Math.hypot(x, y); return [[x, y, top(r) - dz], m || [NR * x / r, NR * y / r, NZ]]; };
    s.quad(v(a, -1, 0), v(b, -1, 0), v(b, 1, 0), v(a, 1, 0)); for (const k of [1, -1]) s.quad(v(a, k, 0, [n[0] * k, n[1] * k, 0]), v(b, k, 0, [n[0] * k, n[1] * k, 0]), v(b, k, sink, [n[0] * k, n[1] * k, 0]), v(a, k, sink, [n[0] * k, n[1] * k, 0]));
    return s.geo();
  });
  const raised = [['30', 179.6], ['45', 270.4]].map(([t, d]) => strips(bend(t, 1.56 - 0.42, 16.92, d, { wide: 1.87, track: 0.338 }), 0.42, 0, sink));
  add(merge([
    sheet(D.insertR0, D.greyR0, 0, 360), sheet(D.greyR1, D.insertR1, 0, 360), sheet(D.greyR0, D.greyR1, (r) => startAt(r) - 360, END),
    ...barGeo, ...raised,
    flat(lathe([[[D.insertR0, D.insertZ0], [D.insertR0, D.insertZ0 - 0.4]]], { segs })),
    flat(lathe([[high.A, [D.row2R[0] - 0.03, D.insertZ1 - 0.07]], [[D.row2R[0] - 0.03, D.insertZ1 - 0.07], [D.insertR1, D.insertZ1]]], { segs })),
  ]), F.insert, 'bezel insert');

  // the sunk ring's floor and walls
  const walls = soup();
  for (const [r, s] of [[D.greyR0, 1], [D.greyR1, -1]]) { const a = END, b = startAt(r), n = 160; for (let i = 0; i < n; i++) { const v = (u, dz) => { const d = a + (b - a) * u; return [at(r, d, top(r) - dz), [s * Math.sin(d * DEG), s * Math.cos(d * DEG), 0]]; }; walls.quad(v(i / n, 0), v((i + 1) / n, 0), v((i + 1) / n, sink), v(i / n, sink)); } }
  for (const [f, s] of [[() => END, 1], [startAt, -1]]) { const p = (r, dz) => at(r, f(r), top(r) - dz), m = f(17) * DEG, n = [s * Math.cos(m), -s * Math.sin(m), 0]; walls.quad([p(D.greyR0, 0), n], [p(D.greyR1, 0), n], [p(D.greyR1, sink), n], [p(D.greyR0, sink), n]); }
  add(merge([sheet(D.greyR0, D.greyR1, END, startAt, sink), walls.geo()]), F.blasted, 'bezel sunk ring');

  // marks cut into the polished part: a frosted floor, with a thread of shade round it for the cut's edge
  const cut = [], ray = (m, r0, r1) => [[at(r0, m * 6), at(r1, m * 6)].map(p => p.slice(0, 2))];
  for (let m = 1; m <= 14; m++) cut.push(m % 5 ? [ray(m, 16.3, 17.6), 0.15] : [ray(m, 16.43, 17.47), 0.46]);
  cut.push([bend('15', 1.47 - 0.22, 17.0, 89, { wide: 1.6, track: 0.36 }), 0.22]);
  const pip = (g) => { const s = soup(), P = [[17.6 + g, 0.95 + 1.6 * g], [17.6 + g, -0.95 - 1.6 * g], [16.1 - 2.1 * g, 0]].map(([r, x]) => { const q = Math.hypot(r, x); return [[x, r, top(q) + (g ? 0.004 : 0.012)], [0, NR, NZ]]; }); s.tri(...P); return s.geo(); };
  add(merge([...cut.map(([l, w]) => strips(l, w + 0.07, 0.004)), pip(0.05)]), F.engrave, 'bezel cut edges');
  add(merge(cut.map(([l, w]) => strips(l, w, 0.009))), F.blasted, 'bezel marks');
  add(pip(0), F.pip, 'bezel pip');

  if (Math.abs(low.reach * 2 - D.diameter) > 0.02) report.warnings.push(`bezel: ${(low.reach * 2).toFixed(2)} mm across, should be ${D.diameter}`);
  report.bezel = { lands: 2 * D.teeth, across: low.reach * 2 };
  return { group };
}
