// The concealed Crownclasp. From outside there is only a coronet on a small polished plate, which lies among the inner rows at the joint of links
// 14 and 15; under the links lies a flat stack of blades, 2 to 3 mm in all, hinged under links 8 and 9.
//
// [P] The coronet, off Rolex's bracelet film (frames 13, 53 and 54) and its pictures from behind (drag334-3840, 0095 and 0110): the foot toward 12,
// hanging over the notch where the middle row's piece ends, the five balls toward 6. [P] The blades, off Rolex's side views (drag334-3840 and
// bracelet-3840, 0040), read against the links in the same picture, and two press pictures from inside the band. The inside of the blades is
// plain: no lettering can be read in any picture, so there is none.
import * as THREE from '../../vendor/three.module.js';
import { bag } from '../santos/solid.js';
import { coronetSolid } from '../datejust/coronet.js';
import band from './band.js';
import bracelet from './bracelet.js';
import { twin } from './finish.js';

export default (size) => {
  const { D } = size, B = size.part(band), L = size.part(bracelet), P = B.P, SKIN = L.inner.lo;
  const own = (name, value) => size.own('clasp', name, value);
  const wide = D.bandHalf.clasp / 8.8;        // the blades are as wide, beside the band, on both sizes [E]

  const LIKE = P / 3.375;                     // [P] the coronet is as long beside the links on both sizes: 5.2 mm on the 40, 4.8 on the 36
  const CORONET = own('CORONET', { h: 5.2 * LIKE, foot: -1.3 * LIKE, z: 0.7, web: 0.42, ball: 0.44, squeeze: [0.86, 0.95] });      // [P] height, where the foot's tip lies from the plate's middle, [E] how far prongs and web stand off the plate; x of the drawing at foot and balls
  // Places along the band are in half pitches from its first pin, as band.js counts its segments: link L runs from 2L - 1 to 2L. Depths are counted
  // from the links' wrist side, away from them. [P] All depths are the Everose 36's, whose side view (bracelet-3840, 0040) meets the clasp dead on;
  // the 40's looks on it from the side, so that the cover's broad face shows beside its edge; drawn from there the same depths match it by eye. [E] The widths.
  const H = own('HINGE_AT', 15.97), HINGE = { t: 1.34, r: 1.1, pin: 0.56 };
  const RAIL = { from: H - HINGE.r / P, to: own('RAIL_END', 25.75),         // the blade the hinge's eye belongs to
    out: [[H - 0.35, 0.24], [H + 0.1, 0.24], [H + 0.5, 0.29], [H + 1, 0.44], [H + 2, 0.58], [H + 4, 0.57], [23, 0.5], [24, 0.46], [25, 0.42], [26.2, 0.4]],
    in: [[H - 0.35, 2.44], [H + 0.1, 2.44], [H + 0.5, 2.08], [H + 1, 2.1], [H + 2, 2.14], [H + 4, 2.17], [22, 2.12], [23, 2.0], [24, 1.84], [25, 1.77], [26.2, 1.69]],
    half: [[15, 7.3], [27, 7.3]] };
  const TIP = own('TIP', 29.72);
  const COVER = { from: H - 0.34, to: TIP, cap: H + 0.63, slot: 0.45,       // the broad plate on the wrist's side, which swells to a round end
    out: [[H - 0.35, 1.9], [H + 0.5, 1.95], [22, 1.95], [24, 1.7], [26, 1.55], [27, 1.6], [28, 1.45], [29, 1.1], [29.8, 0.8]],
    in: [[H - 0.35, 2.42], [H, 2.5], [H + 0.5, 2.42], [H + 1, 2.37], [H + 2, 2.39], [20, 2.4], [22, 2.33], [23, 2.2], [24, 2.09], [25, 2.06], [26, 2.2], [26.5, 2.52], [27, 2.85], [27.5, 3.0], [28, 2.95], [28.5, 2.6], [29, 2.2], [29.4, 1.85], [29.8, 1.5]],
    half: [[H - 0.3, 6.6], [H + 1.2, 7.05], [24, 7.05], [25.5, 7.2], [27.3, 7.6], [28.6, 7.6], [29.8, 6.8]] };
  const TONGUES = own('TONGUES', [[26.05, 27.3], [27.55, 29.45]]);           // [P] what stands at the cover's edge between the blade's end and the tip
  const TONGUE = { out: [[26, 0.3], [27.5, 0.27], [29.6, 0.2]], in: [[26, 1.6], [27, 1.75], [27.5, 1.7], [28, 1.6], [28.5, 1.5], [29, 1.3], [29.6, 1.0]], half: [[26, 7.3], [28.5, 7.25], [29.6, 6.6]] };
  const LEAF = { from: H + 0.8, to: 27.9, out: [[16, 0.1], [28, 0.1]], in: [[16, 0.27], [28, 0.25]], half: [[16, 6.9], [28, 6.9]] };      // the thin blade against the links

  /** A smooth line through a table of [at, value], flat before and after it. */
  function through(table) {
    const n = table.length, m = table.map((p, i) => { const a = table[Math.max(0, i - 1)], b = table[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); });
    return (x) => {
      if (x <= table[0][0]) return table[0][1]; if (x >= table[n - 1][0]) return table[n - 1][1];
      let i = 1; while (table[i][0] < x) i++; const [x0, y0] = table[i - 1], [x1, y1] = table[i], h = x1 - x0, t = (x - x0) / h;
      return y0 * (1 + 2 * t) * (1 - t) ** 2 + m[i - 1] * h * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + m[i] * h * t * t * (t - 1);
    };
  }

  /** The band's own line as one smooth curve: at(pos) = { y, z, a }, a its heading. */
  function line(pos) {
    const { pins, heading } = B.solve(), way = (i) => (heading[Math.max(0, i - 1)] + heading[Math.min(B.n - 1, i)]) / 2;
    const i = Math.min(B.n - 1, Math.max(0, Math.floor(pos))), t = pos - i, a0 = way(i), a1 = way(i + 1), [y0, z0] = pins[i], [y1, z1] = pins[i + 1], h = [(1 + 2 * t) * (1 - t) ** 2, t * (1 - t) ** 2, t * t * (3 - 2 * t), t * t * (t - 1)];
    return { y: h[0] * y0 + h[1] * P * Math.cos(a0) + h[2] * y1 + h[3] * P * Math.cos(a1), z: h[0] * z0 + h[1] * P * Math.sin(a0) + h[2] * z1 + h[3] * P * Math.sin(a1), a: a0 + (a1 - a0) * t };
  }

  /** A curved plate with rounded edges and ends. shape: its tables; bags: [band's side, edges, wrist's side]; ends: how long its two rounded ends are, mm. */
  function plate([over, edge, under], shape, { ends = [0.5, 0.5], round = 0.32, grey = [0.35, 0.8, 1], n = 46 } = {}) {
    const out = through(shape.out), inn = through(shape.in), wideAt = through(shape.half), at = [];
    const E = 7; for (let i = 0; i <= E; i++) at.push([shape.from + ends[0] / P * (1 - Math.cos(Math.PI / 2 * i / E)), Math.sin(Math.PI / 2 * (i || 0.35) / E)]);
    for (let i = 1; i < n; i++) at.push([shape.from + ends[0] / P + (shape.to - shape.from - (ends[0] + ends[1]) / P) * i / n, 1]);
    for (let i = E; i >= 0; i--) at.push([shape.to - ends[1] / P * (1 - Math.cos(Math.PI / 2 * i / E)), Math.sin(Math.PI / 2 * (i || 0.35) / E)]);
    const rows = at.map(([pos, f]) => { const a = SKIN - out(pos), b = SKIN - inn(pos), m = (a + b) / 2, h = (a - b) / 2 * f; return { pos, top: m + h, low: m - h, half: wideAt(pos) * wide - (1 - f) * 0.25, c: Math.min(round, h * 0.9) }; });
    const S = 5, arcs = Array.from({ length: S + 1 }, (_, i) => Math.PI / 2 * i / S), flat = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1];
    const d = (i, f) => { const p = rows[Math.max(0, i - 1)], q = rows[Math.min(rows.length - 1, i + 1)]; return [(q.pos - p.pos) * P, f(q) - f(p)]; };
    /** Corner of the plate at row i, x, t with the normal nx, nt across it. */
    const v = (b, i, x, t, nx, nt, g) => {
      const { pos } = rows[i], c = line(pos), co = Math.cos(c.a), si = Math.sin(c.a), [td, tt] = d(i, (r) => (nt > 0 ? r.top : r.low)), tl = Math.hypot(td, tt) || 1, [hd, hh] = d(i, (r) => r.half), hl = Math.hypot(hd, hh) || 1;
      const s = -nt * tt / tl - Math.abs(nx) * hh / hl, u = nt * td / tl, w = nx * hd / hl; b.at(0, 0, 0, { slide: 0.31 });
      return b.v([x, c.y - t * si, c.z + t * co], [w, s * co - u * si, s * si + u * co], g, [pos * P, x]);
    };
    const uppers = [], lowers = [];
    over.sheet(rows.map((r, i) => flat.map((f) => v(over, i, f * (r.half - r.c), r.top, 0, 1, grey[0]))));
    under.sheet(rows.map((r, i) => flat.map((f) => v(under, i, f * (r.half - r.c), r.low, 0, -1, grey[2]))));
    for (const sign of [-1, 1]) {
      const up = (r, i) => arcs.map((a) => v(edge, i, sign * (r.half - r.c + r.c * Math.sin(a)), r.top - r.c + r.c * Math.cos(a), sign * Math.sin(a), Math.cos(a), grey[1]));
      const down = (r, i) => arcs.map((a) => v(edge, i, sign * (r.half - r.c + r.c * Math.cos(a)), r.low + r.c - r.c * Math.sin(a), sign * Math.cos(a), -Math.sin(a), grey[1]));
      edge.sheet(rows.map((r, i) => [...up(r, i), ...down(r, i)]));
    }
    // the small flats that close both ends
    for (const [i, way] of [[0, -1], [rows.length - 1, 1]]) {
      const r = rows[i], c = line(r.pos), co = Math.cos(c.a), si = Math.sin(c.a), k = (x, t) => edge.v([x, c.y - t * si, c.z + t * co], [0, way * co, way * si], grey[1], [r.pos * P, x]);
      const xs = [...arcs.map((a) => [-(r.half - r.c + r.c * Math.cos(a)), r.c * Math.sin(a)]), ...flat.slice(1, -1).map((f) => [f * (r.half - r.c), r.c]), ...arcs.map((a) => [r.half - r.c + r.c * Math.sin(a), r.c * Math.cos(a)])];
      edge.sheet([xs.map(([x, e]) => k(x, r.top - r.c + e)), xs.map(([x, e]) => k(x, r.low + r.c - e))]);
    }
  }

  /** A round pin across the band with a broken edge at each end. */
  function pin(b, pos, depth, r, x0, x1, grey = 1) {
    const c = line(pos), t = SKIN - depth, oy = c.y - t * Math.sin(c.a), oz = c.z + t * Math.cos(c.a), n = 28, e = 0.09, all = Array.from({ length: n }, (_, i) => 2 * Math.PI * i / n);
    b.at(0, 0, 0);
    const ring = (x, q, nx, nr, g = grey) => all.map((a) => b.v([x, oy + q * Math.cos(a), oz + q * Math.sin(a)], [nx, nr * Math.cos(a), nr * Math.sin(a)], g, [x, a]));
    b.sheet([ring(x0 + e, r, 0, 1), ring(x1 - e, r, 0, 1)], { closed: true });
    for (const [x, sign] of [[x0, -1], [x1, 1]]) {
      b.sheet([ring(x - sign * e, r, 0.4, 1).map((q) => q), ring(x, r - e, sign, 0.4)], { closed: true });
      // a turned dimple in the middle, as the side view shows
      b.sheet([ring(x, r - e, sign, 0), ring(x, r * 0.52, sign, 0)], { closed: true });
      const deep = ring(x - sign * 0.12, r * 0.1, sign, -0.3, 0.6), mid = b.v([x - sign * 0.12, oy, oz], [sign, 0, 0], 0.6, [x, 0]);
      b.sheet([ring(x, r * 0.52, sign * 0.5, -1, 0.8), deep], { closed: true }); for (let i = 0; i < n; i++) b.tri(mid, deep[i], deep[(i + 1) % n]);
    }
  }

  /** The coronet's plate: an inner piece as wide as the three inner rows, notched on its 12 side over the middle row's width. */
  function buttonPlate(bags) {
    const k = L.PLATE.at, I = L.inner, e = [1, 2, 3].map((r) => L.edges(k, r)), m = P / 2 - L.PLATE.notch; for (const b of [bags.rows, bags.under]) L.place(b, k);
    const full = L.skins(I); L.slab(bags, full, e[0][0], e[0][1]); L.slab(bags, full, e[2][0], e[2][1]);
    // The middle: its outline ends at the notch in a straight wall. It is laid into the pieces beside it, so that the plate shows no seam.
    const cut = 0.05, right = I.pts.filter(([s]) => s > m + 0.1), ends = (t) => Math.max(...right.filter((p) => p[1] === t).map((p) => p[0])), topEnd = ends(I.hi), lowEnd = ends(I.lo);
    const round = [[lowEnd, I.lo], ...right.filter((p) => p[1] !== I.lo && p[1] !== I.hi).sort((p, q) => p[1] - q[1]), [topEnd, I.hi]];
    const a = (s) => e[0][1](s) - 0.05, b = (s) => e[2][0](s) + 0.05; a.slope = e[0][1].slope; b.slope = e[2][0].slope;
    const X = [a, (s) => (a(s) + b(s)) / 2, b], q = bags.rows, shade = (t) => 1 - 0.7 * Math.min(1, Math.max(0, (1.2 - t) / 1.2)), at = (s, t, ns, nt, bg, g) => X.map((x) => bg.v([x(s), s, t], [0, ns, nt], g, [s, x(s)]));
    q.sheet([at(m + cut, I.hi, 0, 1, q, 1), at(topEnd, I.hi, 0, 1, q, 1)]);
    q.sheet([at(m + cut, I.hi, -0.5, 1, q, 1), at(m, I.hi - cut, -1, 0.5, q, 1)]);
    q.sheet([at(m, I.hi - cut, -1, 0, q, 0.5), at(m, I.lo, -1, 0, q, 0.15)]);
    const norm = (i) => { const p = round[Math.max(0, i - 1)], r = round[Math.min(round.length - 1, i + 1)]; return [r[1] - p[1], -(r[0] - p[0])]; };
    q.sheet(round.map((p, i) => { const [ns, nt] = i === round.length - 1 ? [0, 1] : norm(i); return at(p[0], p[1], ns, nt, q, shade(p[1])); }));
    bags.under.sheet([at(m, I.lo, 0, -1, bags.under, 1), at(lowEnd, I.lo, 0, -1, bags.under, 1)]);
  }

  /** The coronet: the prongs of the house's drawing on a web that is a step lower, a full ball on every prong, and the oval ring cut into its foot. */
  function crown(b, low) {
    const { h, foot, z, web, ball, squeeze } = CORONET, k = L.PLATE.at, top = L.inner.hi, s0 = P / 2 + foot + h / 2, S = B.solve(), kk = h / 3.69; for (const q of [b, low]) q.at(S.heading[k], S.pins[k][0], S.pins[k][1]);
    const tight = (y) => squeeze[0] + (squeeze[1] - squeeze[0]) * Math.min(1, Math.max(0, y / h + 0.5)), put = (q, x, y, up, n, g) => q.v([x * tight(y), s0 + y, top + up], n, g, [x, y]);
    const g = coronetSolid({ h, z0: -0.06, z1: z, shoulder: 0.05, n: 12 }), p = g.getAttribute('position'), w = g.getAttribute('normal'), id = [];
    for (let i = 0; i < p.count; i++) id.push(put(b, p.getX(i), p.getY(i), p.getZ(i), [w.getX(i), w.getY(i), w.getZ(i)]));
    for (let i = 0; i < p.count; i += 3) b.tri(id[i], id[i + 1], id[i + 2]);
    g.dispose();
    const mid = (9.31 + 13) / 2, balls = [[-1.485, 11.89], [-0.812, 12.548], [0, 12.783], [0.812, 12.548], [1.485, 11.89]].map(([x, y]) => [x * kk, (y - mid) * kk]);
    // the web, its edge a shallow bay between every two balls
    const rim = [[-0.72 * kk, (9.75 - mid) * kk], [0.72 * kk, (9.75 - mid) * kk]];
    for (let i = balls.length - 1; i > 0; i--) { const [ax, ay] = balls[i], [bx, by] = balls[i - 1]; for (let j = 0; j < 8; j++) { const f = j / 8, sag = 0.34 * 4 * f * (1 - f); rim.push([ax + (bx - ax) * f, ay + (by - ay) * f - sag]); } } rim.push(balls[0]);
    low.face(rim, (x, y) => [x * tight(y), s0 + y, top + web], [0, 0, 1], { grey: 0.75, uv: (x, y) => [x, y] });
    low.sheet([web, -0.06].map((up) => rim.map(([x, y], i) => { const u = rim[(i + rim.length - 1) % rim.length], w = rim[(i + 1) % rim.length]; return put(low, x, y, up, [w[1] - u[1], -(w[0] - u[0]), 0], up > 0 ? 0.7 : 0.25); })), { closed: true });
    for (const [x, y] of balls) {
      const up = z - 0.12, lat = 9, lon = 22, rows = []; for (let j = 0; j <= lat; j++) { const t = -0.5 + (Math.PI / 2 + 0.5) * j / lat; rows.push(Array.from({ length: lon }, (_, i) => { const a = 2 * Math.PI * i / lon, n = [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)]; return b.v([x * tight(y) + ball * n[0], s0 + y + ball * n[1], top + up + ball * n[2]], n, 1, [a, t]); })); }
      b.sheet(rows, { closed: true });
    }
    // the island in the oval, a narrow groove round it
    const oval = (d) => Array.from({ length: 48 }, (_, i) => { const a = 2 * Math.PI * i / 48; return [(0.555 * kk - d) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85, (9.8 - mid) * kk + (0.268 * kk - d) * Math.sin(a)]; });
    b.face(oval(0.13), (x, y) => [x * tight(y), s0 + y, top + z], [0, 0, 1], { uv: (x, y) => [x, y] });
    low.sheet([[0.13, z], [0.1, z - 0.16]].map(([d, up]) => oval(d).map(([x, y], i) => { const a = 2 * Math.PI * i / 48; return put(low, x, y, up, [Math.cos(a), Math.sin(a), 0.4], 0.5); })), { closed: true });
    low.face(oval(-0.02), (x, y) => [x * tight(y), s0 + y, top + z - 0.14], [0, 0, 1], { grey: 0.3, uv: (x, y) => [x, y] });
  }

  async function buildClasp({ M, F } = {}) {
    const group = new THREE.Group(); group.name = 'clasp';
    const bags = { rows: bag(), under: bag() }, polish = bag(), satin = bag(), raised = bag(), dark = bag();
    buttonPlate(bags); crown(raised, bags.rows);
    // the cover, with the slot across it by the hinge: a cap, a bar in the dark, the long plate
    const main = { ...COVER, from: COVER.cap + COVER.slot / P }, cap = { ...COVER, to: COVER.cap }, bar = (from, to, over, below, half) => plate([dark, dark, dark], { from, to, out: [[from, over], [to, over]], in: [[from, below], [to, below]], half: [[from, half], [to, half]] }, { ends: [0.05, 0.05], round: 0.1, n: 4 });
    plate([satin, polish, satin], cap, { ends: [0.9, 0.12], n: 4 }); plate([satin, polish, satin], main, { ends: [0.12, 1.1], round: 0.25 }); bar(COVER.cap - 0.12, main.from + 0.12, 1.92, 2.15, 6.3);
    plate([bags.under, polish, bags.under], RAIL, { ends: [HINGE.r, 0.12], round: 0.2, grey: [0.35, 0.9, 0.3] });
    plate([bags.under, polish, bags.under], LEAF, { ends: [0.1, 0.1], round: 0.06, grey: [0.35, 0.6, 0.3] });
    TONGUES.forEach(([from, to], i) => plate([bags.under, polish, bags.under], { from, to, ...TONGUE }, { ends: [0.12, i === TONGUES.length - 1 ? 0.7 : 0.12], round: 0.2, grey: [0.35, 0.85, 0.3], n: 14 }));
    // the dark between the blade's end and the tongues
    TONGUES.forEach(([from], i) => bar((i ? TONGUES[i - 1][1] : RAIL.to) - 0.1, from + 0.1, 0.5, 1.45, 6.7));
    const edge = 7.3 * wide; pin(polish, H, HINGE.t, HINGE.pin, -edge - 0.1, edge + 0.1);
    const add = (name, b, material, colors = true) => { const o = new THREE.Mesh(b.geometry(colors), material || undefined); o.name = name; group.add(o); };
    // the plate behind the coronet takes little of the display case's lamps: with the rows' own share it burned out white and the coronet was lost on it
    // and the coronet's balls, five small mirrors, showed nothing but specks of lamps
    const calmer = (from, share, tone, rough) => { const m = twin(from); m.onBeforeRender = from.onBeforeRender; m.userData = { ...m.userData, sparkle: { ...m.userData.sparkle, strength: share } }; m.color.multiplyScalar(tone); if (rough) m.roughness = rough; return m; };
    const plateMetal = F && calmer(F.rowsAO, 0.12, 0.85), crownMetal = F && calmer(F.polishAO, 0.3, 1, 0.14);          // copies of metals that are drawn: a copy's light in the case follows its original's
    add('clasp edges', polish, F && F.polishAO); add('clasp coronet', raised, crownMetal); add('clasp coronet plate', bags.rows, plateMetal); add('clasp cover', satin, F && F.satinAO);
    add('clasp blades', bags.under, F && F.underAO); add('clasp depth', dark, M && M.dark, false);
    return { group, dispose() { plateMetal?.dispose(); crownMetal?.dispose(); } };
  }
  return { buildClasp };
};
