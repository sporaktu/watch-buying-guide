// The Flat Jubilee bracelet: 23 outer links on each side with the middle row between them, and the two rows that straddle their joints. Where
// every link lies, how wide the band is and the links' outlines are in band.js; this file makes the solid pieces.
//
// An outer link is its side outline swept across the row and cut along its outer edge by one flat chamfer. [P] Rolex's bracelet film and dealers'
// close photographs: the top is brushed along the band and flat, a narrow bright facet lies where it meets each end, the ends are one wide brushed
// round, the chamfer and the flank are polished, and the pins' ends show on the flanks. The inner rows are polished over the top and round both
// ends. The wrist's side is flat and brushed on all five.
//
// Every link is one closed piece: where two finishes meet both have the same corners, so the wrist view moves them as one. Two links share none.
import * as THREE from '../../vendor/three.module.js';
import { bag } from '../santos/solid.js';
import band from './band.js';

export default (size) => {
  const { D } = size, B = size.part(band), P = B.P;
  const BRACELET = { get pin0() { return B.solve().pins[0]; } };
  const own = (name, value) => size.own('bracelet', name, value);

  const FACET = own('FACET', 0.07);      // [P] how far the bright facet at each end of a satin top falls
  const ROUND = 0.7;                     // [P] the satin rounds at both ends lie in the shade of the next link: a third darker than the top in Rolex's front view
  const LIP = 0.05;                      // [E] the broken edge round a flank, a fine bright line in the close photographs
  const INNER_LIP = 0.035;               // [E] the same along the sides of the inner pieces
  const REACH = 8.6;                     // the wrist view reads the band's inside within 9 mm of the middle: every outer link has a row of corners there

  // The pins' ends on the flanks. Which links show one, and where, is read off Rolex's side view from 3 o'clock (drag334) and the dealers' from 9: the
  // pins of links 6 to 13 go in from 9 and end in a plain round head at 3, those of links 15 to 18, by the clasp, the other way round.
  const PIN = { r: 0.475, t: 0.05, ring: 0.05, deep: 0.16 };       // [P] about 0.95 across, on the joint's own line; ring and depth [E]
  const HEADS = own('HEADS', { three: { plain: [6, 13], slotted: [15, 18] }, nine: { plain: [15, 18], slotted: [5, 13] } });
  const FLUSH = own('FLUSH', []);        // metals whose plain heads do not show at all
  // The coronet's plate (clasp.js) takes the place of the two inner pieces at the joint of links 14 and 15, and the middle row's piece on either
  // side of it is a short one [P]: the one toward 12 reaches into a notch in the plate, the one toward 6 begins where the plate ends.
  const PLATE = { at: own('PLATE_AT', 28), notch: own('NOTCH', 1.0), clear: 0.2, round: 0.7 };        // the segment it lies on; the notch's end, from the plate's middle toward 12; the short pieces' ends are steeper
  const COG = 48;                        // corners round a head

  // --- outlines ---
  /** An outline of band.js with its flats made truly flat, and where they end: { pts, hi, lo, at(test, from) }. */
  function shape(list) {
    const mid = (sign) => list.filter((p) => sign * p[1] > 0).reduce((a, b) => (Math.abs(b[0] - P / 2) < Math.abs(a[0] - P / 2) ? b : a))[1], hi = mid(1), lo = mid(-1);
    const flat = list.map(([s, t]) => [s, Math.min(hi, Math.max(lo, t))]).map(([s, t]) => [s, t > hi - 0.004 ? hi : t < lo + 0.004 ? lo : t]);
    // thinned on the flats: a corner a millimeter is enough to bend with the wrist
    const pts = []; for (const p of flat) { const q = pts.at(-1); if (q && p[1] === q[1] && (p[1] === hi || p[1] === lo) && Math.abs(p[0] - q[0]) < 0.01) continue; pts.push(p); }
    const n = pts.length, start = pts.reduce((b, p, i) => (p[1] === hi && (b < 0 || p[0] > pts[b][0]) ? i : b), -1);      // begins at the top flat's end toward 6, runs over the top toward 12 and back underneath
    return { pts: Array.from({ length: n }, (_, i) => pts[(start + i) % n]), hi, lo };
  }
  /** The stretch of a closed outline from corner a to corner b with its normals; flat: one normal for all. */
  function run(pts, a, b) {
    const n = pts.length, list = []; for (let i = a; ; i = (i + 1) % n) { list.push(pts[i]); if (i === b % n && list.length > 1) break; }
    const slope = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }, m = list.length;
    const arc = [0]; for (let i = 1; i < m; i++) arc.push(arc[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
    return list.map((p, i) => {
      let v;
      if (i === 0 || i === m - 1) { const e = i ? slope(list[m - 2], p) : slope(p, list[1]), k = m > 2 ? (i ? slope(list[m - 3], list[m - 2]) : slope(list[1], list[2])) : e; v = [1.5 * e[0] - 0.5 * k[0], 1.5 * e[1] - 0.5 * k[1]]; } else v = slope(list[i - 1], list[i + 1]);
      return { s: p[0], t: p[1], ns: v[0], nt: v[1], arc: arc[i] };
    });
  }
  /** A closed outline moved inward by d(t). */
  const inset = (pts, d) => pts.map((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = d(p[1]); return [p[0] - e * (b[1] - a[1]) / l, p[1] + e * (b[0] - a[0]) / l]; });
  /** How much light reaches a round between two links: little in the depth of the joint. */
  const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const deepIn = (o) => (t) => 1 - 0.8 * smooth(0.15, 1.25, Math.min(o.hi - t, t - o.lo));

  const O = shape(B.outer), I = shape(B.inner), chamferAt = O.hi - D.chamferDeep;
  // The chamfer's lower edge meets the outline at two places, which become corners of it.
  for (const way of [0, 1]) {
    for (let i = 0; i < O.pts.length; i++) {
      const p = O.pts[i], q = O.pts[(i + 1) % O.pts.length];
      if ((way ? p[1] < chamferAt && q[1] > chamferAt : p[1] > chamferAt && q[1] < chamferAt)) { const k = (chamferAt - p[1]) / (q[1] - p[1]); O.pts.splice(i + 1, 0, [p[0] + (q[0] - p[0]) * k, chamferAt]); break; }
    }
  }
  const half = (o) => Math.max(...o.pts.map((p) => p[0])) - P / 2;
  /** An inner piece with one end cut back: way 1 the end toward 6, -1 the one toward 12; end: where it then stops, in the piece's own s. */
  function short(o, way, end) {
    const m = P / 2, flat = Math.max(...o.pts.filter((p) => p[1] === o.hi).map((p) => p[0])) - m, near = flat - 0.05, u1 = way * (end - m);
    const steep = Math.min(PLATE.round, (u1 + near - 0.4) / (half(o) - flat)), F1 = u1 - steep * (half(o) - flat);      // at least 0.35 of its flat is left
    return { ...o, pts: o.pts.map(([s, t]) => { const u = way * (s - m); return [m + way * (u <= -near ? u : u < flat ? -near + (u + near) * (F1 + near) / (flat + near) : F1 + steep * (u - flat)), t]; }) };
  }
  const last = (o, test) => o.pts.reduce((b, p, i) => (test(p) ? i : b), -1), first = (o, test) => o.pts.findIndex(test);
  const oTop = [0, last(O, (p) => p[1] === O.hi)], oFlat = [first(O, (p) => p[1] === O.lo), last(O, (p) => p[1] === O.lo)];
  const near = (from, to) => { let b = from; for (let i = from; i <= to; i++) if (Math.abs(O.pts[i % O.pts.length][1] - (O.hi - FACET)) < Math.abs(O.pts[b % O.pts.length][1] - (O.hi - FACET))) b = i; return b; };
  const oFacet = [near(oTop[1], oTop[1] + 14), near(O.pts.length - 14, O.pts.length)], oCut = [first(O, (p) => p[1] === chamferAt), last(O, (p) => p[1] === chamferAt)];
  const N = O.pts.length;
  const flatRun = (r) => { const a = r[0], b = r.at(-1), l = Math.hypot(b.s - a.s, b.t - a.t), n = [(b.t - a.t) / l, -(b.s - a.s) / l]; return r.map((c) => ({ ...c, ns: n[0], nt: n[1] })); };
  const OUT = { top: flatRun(run(O.pts, oTop[0], oTop[1])), facets: [flatRun(run(O.pts, oTop[1], oFacet[0])), flatRun(run(O.pts, oFacet[1], N))], rounds: [run(O.pts, oFacet[0], oFlat[0]), run(O.pts, oFlat[1], oFacet[1])], wrist: flatRun(run(O.pts, oFlat[0], oFlat[1])) };
  /** The skins of an inner piece: all that is polished, and the wrist's side. */
  const skins = (o) => { const a = first(o, (p) => p[1] === o.lo), z = last(o, (p) => p[1] === o.lo); return { o, inset: inset(o.pts, () => INNER_LIP), top: run(o.pts, z, a), wrist: flatRun(run(o.pts, a, z)) }; };
  const IN = skins(I), IN_12 = skins(short(I, 1, 1.5 * P - PLATE.notch - PLATE.clear)), IN_6 = skins(short(I, -1, 1.5 * P - half(I)));
  const lipOf = (t) => Math.min(LIP, 0.3 * Math.max(0, chamferAt - t)), oInner = inset(O.pts, lipOf);

  // --- the links' own places ---
  /** The two edges of row r of segment k as straight lines, x at the place s along it. */
  function edges(k, r) {
    const a = B.rowsAt(k * P)[r], b = B.rowsAt((k + 1) * P)[r];
    return [0, 1].map((e) => { const f = (s) => a[e] + (b[e] - a[e]) * s / P; f.slope = (b[e] - a[e]) / P; return f; });
  }
  const chamferWide = (k) => { const d = Math.min(k, B.n - 1 - k) / 6, w = D.chamferWide(0); return w + (D.chamferWide(D.endJoint[0]) - w) * Math.max(0, 1 - d); };
  const place = (b, k) => { const S = B.solve(); return b.at(S.heading[k], S.pins[k][0], S.pins[k][1], { slide: k * 0.377 + 0.11 }); };

  /** A band of the outline laid across the row: columns are functions of (s, t) giving x. */
  function sweep(b, list, columns, grey, { along = 0 } = {}) {
    b.sheet(list.map((c) => columns.map((x) => { const X = x(c.s, c.t); return b.v([X, c.s, c.t], [0, c.ns, c.nt], grey(c.t), [along + c.arc, X]); })));
  }
  /** A flat face across the row (a flank or a side) at x(s), its outline rounding outward everywhere. hole: a ring of corners left free, first its end toward 12, then over the top.
   *  Laid in strips across the band, so that every corner of the outline is a corner of the face and it can bend with the wrist. */
  function side(b, outline, x, sign, grey, hole = null) {
    const id = (list) => list.map(([s, t]) => [s, b.v([x(s), s, t], [sign, -sign * x.slope, 0], grey(t), [s, t])]), n = outline.length;
    const end = (way) => outline.reduce((m, p, i) => (way * p[0] > way * outline[m][0] ? i : m), 0), a = end(-1), z = end(1), walk = (i, j) => { const l = [outline[i]]; while (i !== j) { i = (i + 1) % n; l.push(outline[i]); } return l; };
    const lower = id(walk(a, z)), upper = id(walk(z, a).reverse());
    const zip = (p, q, way = 1) => { let i = 0, j = 0; while (i < p.length - 1 || j < q.length - 1) { if (j === q.length - 1 || (i < p.length - 1 && way * p[i + 1][0] <= way * q[j + 1][0])) { b.tri(p[i][1], p[i + 1][1], q[j][1]); i++; } else { b.tri(p[i][1], q[j + 1][1], q[j][1]); j++; } } };
    if (!hole) { zip(upper, lower); return; }
    const m = hole.length / 2, h = id(hole), over = h.slice(0, m + 1), beneath = [h[0], ...h.slice(m).reverse()], cut = (l) => { let i = 0, j = l.length - 1; while (l[i + 1][0] < h[0][0] - 0.05) i++; while (l[j - 1][0] > h[m][0] + 0.05) j--; return [i, j]; };
    const [u0, u1] = cut(upper), [l0, l1] = cut(lower);
    zip(upper.slice(0, u0 + 1), lower.slice(0, l0 + 1)); b.tri(upper[u0][1], h[0][1], lower[l0][1]); b.tri(upper[u1][1], h[m][1], lower[l1][1]); zip(upper.slice(u1), lower.slice(l1));
    // Over and under the hole from both its ends to its middle: from the other side a corner would look across the hole.
    for (const [line, arc] of [[upper.slice(u0, u1 + 1), over], [lower.slice(l0, l1 + 1), beneath]]) {
      const c = arc.length >> 1, e = line.reduce((g, p, i) => (Math.abs(p[0] - arc[c][0]) < Math.abs(line[g][0] - arc[c][0]) ? i : g), 0);
      zip(line.slice(0, e + 1), arc.slice(0, c + 1)); zip(line.slice(e).reverse(), arc.slice(c).reverse(), -1);
    }
  }

  /** The end of a pin in a flank, sunk in a narrow dark ring. slot: which corner its slot points to, null for a plain head. Returns the ring's outer
   *  corners, which are the edge of the hole left in the flank, so that link and pin are one piece. */
  function pinEnd(b, x, sign, s0, slot) {
    const n = COG, r0 = PIN.r + PIN.ring / 2, r1 = PIN.r - PIN.ring / 2, d = PIN.deep, e = 0.035, dir = (i) => { const a = Math.PI - 2 * Math.PI * i / n; return [Math.cos(a), Math.sin(a)]; };
    const at = (u, v, h) => [x(s0 + u) - sign * h, s0 + u, PIN.t + v], ring = (r, h, n1, grey, is) => is.map((i) => { const [u, v] = dir(i); return b.v(at(u * r, v * r, h), n1(u, v), grey); }), out = [sign, 0, 0], all = Array.from({ length: n }, (_, i) => i);
    b.sheet([ring(r0, 0, (u, v) => [0, -u, -v], 0.3, all), ring(r0, d, (u, v) => [0, -u, -v], 0.1, all)], { closed: true });
    b.sheet([ring(r0, d, () => out, 0.08, all), ring(r1, d, () => out, 0.08, all)], { closed: true });
    const crown = (u, v) => [sign, 0.16 * u, 0.16 * v], fan = (id) => { for (let i = 1; i + 1 < id.length; i++) b.tri(id[0], id[i], id[i + 1]); };
    if (slot === null) {
      b.sheet([ring(r1, d, (u, v) => [0, u, v], 0.1, all), ring(r1, e, (u, v) => [0, u, v], 0.35, all)], { closed: true });
      b.sheet([ring(r1, e, (u, v) => [sign, u, v], 1, all), ring(r1 - e, 0, (u, v) => [sign, u, v], 1, all)], { closed: true });
      const c = b.v(at(0, 0, 0), out); const rim = ring(r1 - e, 0, crown, 1, all); for (const i of all) b.tri(c, rim[i], rim[(i + 1) % n]);
    } else {
      const w = 2;        // half the slot, in corners: a quarter of the head [P]
      for (const half of [0, n / 2]) {
        const arc = []; for (let i = slot + half + w; i <= slot + half + n / 2 - w; i++) arc.push(((i % n) + n) % n);
        b.sheet([ring(r1, d, (u, v) => [0, u, v], 0.1, arc), ring(r1, e, (u, v) => [0, u, v], 0.35, arc)]);
        // the head's face: its two corners at the slot move in along the slot, so that the slot's wall is flat
        const A = dir(arc[0]), Z = dir(arc.at(-1)), l = Math.hypot(Z[0] - A[0], Z[1] - A[1]), q = [(Z[0] - A[0]) / l, (Z[1] - A[1]) / l], face = arc.map((i, j) => { const [u, v] = dir(i); return j === 0 ? [A[0] * r1 + e * q[0], A[1] * r1 + e * q[1]] : j === arc.length - 1 ? [Z[0] * r1 - e * q[0], Z[1] * r1 - e * q[1]] : [u * (r1 - e), v * (r1 - e)]; });
        b.sheet([ring(r1, e, (u, v) => [sign, u, v], 1, arc), face.map(([u, v]) => b.v(at(u, v, 0), [sign, u / r1, v / r1]))]);
        fan(face.map(([u, v]) => b.v(at(u, v, 0), [sign, 0.16 * u / r1, 0.16 * v / r1])));
        const mid = dir(slot + half + n / 4), wall = [0, -mid[0], -mid[1]];
        fan([[A[0] * r1, A[1] * r1, d], [Z[0] * r1, Z[1] * r1, d], [Z[0] * r1, Z[1] * r1, e], [...face.at(-1), 0], [...face[0], 0], [A[0] * r1, A[1] * r1, e]].map(([u, v, h]) => b.v(at(u, v, h), wall, 0.3 - 0.15 * h / d)));
      }
      const floor = []; for (const half of [0, n / 2]) for (let i = -w; i <= w; i++) floor.push((((slot + half + i) % n) + n) % n);
      fan(ring(r1, d, () => out, 0.08, floor));
    }
    return all.map((i) => { const [u, v] = dir(i); return [s0 + u * r0, PIN.t + v * r0]; });
  }

  function outerLink(bags, k, r, hidden) {
    const sign = r ? 1 : -1, e = edges(k, r), inside = r ? e[0] : e[1], outside = r ? e[1] : e[0], wide = chamferWide(k), deep = deepIn(O), shade = (t) => ROUND * deep(t), one = () => 1;
    const lip = (t) => (t >= chamferAt - 1e-9 ? 0 : lipOf(t)), edge = (s, t) => outside(s) - sign * (t > chamferAt ? wide * (t - chamferAt) / D.chamferDeep : lip(t));
    const far = Math.min(REACH, Math.min(...[-1.6, P + 1.6].map((s) => Math.abs(outside(s)))) - wide - 0.2), mid = (Math.abs(inside(P / 2)) + far) / 2, columns = [(s) => inside(s), () => sign * mid, () => sign * far, edge];
    const { satin, under, polish, rows } = bags; for (const b of Object.values(bags)) place(b, k);
    sweep(satin, OUT.top, columns, one);
    OUT.rounds.forEach((l) => sweep(satin, l, columns, shade));
    OUT.facets.forEach((l) => sweep(rows, l, columns, one));
    sweep(under, OUT.wrist, columns, one);
    // The chamfer, from its upper edge on the top and the rounds down to one straight line, and the flank's outline under it.
    const cut = []; for (let i = oCut[1]; ; i = (i + 1) % N) { cut.push(O.pts[i]); if (i === oCut[0]) break; }
    const l = Math.hypot(wide, D.chamferDeep), slant = [sign * D.chamferDeep / l, -sign * outside.slope * D.chamferDeep / l, wide / l];
    polish.sheet([cut.map(([s, t]) => polish.v([edge(s, t), s, t], slant)), cut.map(([s]) => polish.v([outside(s), s, chamferAt], slant))]);
    // The flank's lip and the flank.
    const low = [], lowIn = []; for (let i = oCut[0]; i <= oCut[1]; i++) { low.push(O.pts[i]); lowIn.push(oInner[i]); }
    const tilt = low.map((p, i) => { const a = low[Math.max(0, i - 1)], b = low[Math.min(low.length - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [sign, (b[1] - a[1]) / h, -(b[0] - a[0]) / h]; });
    polish.sheet([low.map(([s, t], i) => polish.v([edge(s, t), s, t], tilt[i])), lowIn.map(([s, t], i) => polish.v([outside(s), s, t], tilt[i]))]);
    // From the clasp's middle on, a pin shows at the link's other end.
    const link = (k + 1) / 2, heads = r ? HEADS.three : HEADS.nine, within = ([a, z]) => link >= a && link <= z, slotted = within(heads.slotted), shown = slotted || (!hidden && within(heads.plain));
    const hole = shown ? pinEnd(polish, outside, sign, link > B.links / 2 + 2 ? P : 0, slotted ? (link * 7 + (r ? 3 : 0)) % COG : null) : null;
    side(polish, [...lowIn, ...cut.slice(1, -1).map(([s]) => [s, chamferAt])], outside, sign, one, hole);
    side(polish, O.pts, inside, -sign, () => 0.45);
  }

  /** A polished piece with the outline of an inner one, across the row from a(s) to b(s). */
  function slab(bags, skin, a, b, middle = [(s) => (a(s) + b(s)) / 2]) {
    const { o, inset: inner, top, wrist } = skin, shade = deepIn(o), { rows, under } = bags, columns = [(s) => a(s) + INNER_LIP, ...middle, (s) => b(s) - INNER_LIP], n = o.pts.length;
    sweep(rows, top, columns, shade); sweep(under, wrist, columns, () => 1);
    for (const [x, sign] of [[a, -1], [b, 1]]) {
      const tilt = o.pts.map((p, i) => { const u = o.pts[(i + n - 1) % n], v = o.pts[(i + 1) % n], h = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [sign, (v[1] - u[1]) / h, -(v[0] - u[0]) / h]; });
      rows.sheet([o.pts.map(([s, t], i) => rows.v([x(s) - sign * INNER_LIP, s, t], tilt[i], shade(t))), inner.map(([s, t], i) => rows.v([x(s), s, t], tilt[i], shade(t)))], { closed: true });
      side(rows, inner, x, sign, () => 0.45);
    }
  }
  function innerPiece(bags, k, r) {
    if (k === PLATE.at) return;
    const [a, b] = edges(k, r); for (const q of [bags.rows, bags.under]) place(q, k);
    slab(bags, r === 2 && k === PLATE.at - 1 ? IN_12 : r === 2 && k === PLATE.at + 1 ? IN_6 : IN, a, b);
  }

  /** Behind every joint of a row a dark bar, its ends inside the pieces beside it, so that no light comes through from the wrist's side. A joint lies at the
   *  middle of the segment that belongs to the other rows; by the coronet's plate the middle row has two, at the plate's own ends. */
  function filler(b, k) {
    const e = [0, 1, 2, 3, 4].map((r) => edges(k, r)), S = B.solve(), h = 0.45, t0 = -0.7, t1 = 0.35; b.at(S.heading[k], S.pins[k][0], S.pins[k][1]);
    for (const r of k % 2 ? [1, 3] : [0, 2, 4]) for (const m of k === PLATE.at && r === 2 ? [P / 2 - PLATE.notch - PLATE.clear / 2, P / 2 + half(I)] : [P / 2]) {
      const x0 = e[r][0](m) + (r === 0 ? 0.35 : -0.25), x1 = e[r][1](m) - (r === 4 ? 0.35 : -0.25);
      for (const [q, n] of [[[[-h, t1], [h, t1]], [0, 0, 1]], [[[-h, t0], [h, t0]], [0, 0, -1]], [[[-h, t0], [-h, t1]], [0, -1, 0]], [[[h, t0], [h, t1]], [0, 1, 0]]]) b.sheet(q.map(([y, z]) => [x0, x1].map((x) => b.v([x, m + y, z], n))));
      for (const [x, n] of [[x0, -1], [x1, 1]]) b.sheet([[-h, h].map((y) => b.v([x, m + y, t0], [n, 0, 0])), [-h, h].map((y) => b.v([x, m + y, t1], [n, 0, 0]))]);
    }
  }

  function buildBracelet({ M, F, report, model } = {}) {
    const { failures, summary } = B.solve(), warn = [...failures];
    for (let j = 0; j <= B.n; j++) B.rowsAt(j * P).forEach(([x0, x1], r, all) => { if (r && !(x0 - all[r - 1][1] > 0.02)) warn.push(`rows ${r} and ${r + 1} touch at pin ${j}`); if (!(x1 - x0 > 1)) warn.push(`row ${r + 1} is ${(x1 - x0).toFixed(2)} wide at pin ${j}`); });
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
      report.warnings.push(...warn.map((f) => `bracelet: ${f}`));
    }
    const group = new THREE.Group(); group.name = 'bracelet';
    const bags = { satin: bag(), under: bag(), polish: bag(), rows: bag() }, dark = bag();
    for (let k = 0; k < B.n; k++) for (const r of k % 2 ? [0, 2, 4] : [1, 3]) (r === 0 || r === 4 ? outerLink : innerPiece)(bags, k, r, Boolean(model && FLUSH.includes(model.material)));
    for (let k = 0; k < B.n; k++) filler(dark, k);
    const add = (name, b, material, colors = true) => { const o = new THREE.Mesh(b.geometry(colors), material || undefined); o.name = name; group.add(o); };
    add('bracelet outer tops', bags.satin, F && F.satinAO); add('bracelet edges', bags.polish, F && F.polishAO); add('bracelet inner rows', bags.rows, F && F.rowsAO); add('bracelet wrist side', bags.under, F && F.underAO);
    add('bracelet joints', dark, M && M.dark, false);
    return { group };
  }
  return { BRACELET, buildBracelet, PLATE, inner: I, half, skins, slab, sweep, edges, place };
};
