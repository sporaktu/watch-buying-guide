// The strap: two pieces of leather over a tan lining, sewn along both edges and painted on their cut sides. The short one hangs from the
// bar at 12 and is folded round the buckle's pin; the long one hangs from the bar at 6, has the holes and ends in a point.
//
// Where a piece runs is band.js's business: point(s, v, w) for s mm along it, v across, w over its underside. Here a piece is a section
// in (s, w), drawn as two lines with a side each: the hide, from the tongue under the lining round the bar and over the top; and the
// lining, along the skin. Each line is swept across from edge to edge, and between their rims lies the painted edge. Heights over a line
// are the padding, the line pressed in beside the edge, and the furrow the thread lies in.
import * as THREE from '../../vendor/three.module.js';
import { lathe } from '../../kit/geo.js';
import { skins } from './leather.js';
import { sewing } from './stitches.js';
import { smooth } from './band.js';

// [R]: 055548 side-6, back-5 and back-7, the Small on its single strap, with the cameras worked out from the case; "front": 040244 front.
const PITCH = 2.45;          // NOT IN DIMS [R] from slit to slit: 2.35 on the lining, 2.1 to a step of the holes
const ROW = 1.65;            // NOT IN DIMS [R] the stitches' middle from the edge: 1.6 on the lining, 1.75 on the front
const SLANT = 0.24;          // NOT IN DIMS [R] a stitch starts this far to one side of the row and ends as far to the other
const LINE = 0.85;           // NOT IN DIMS [R] the line pressed in between the stitches and the edge
const TURN = 2.8;            // NOT IN DIMS [R] the hide comes round the bar and ends here on the underside, mm from the bar; the lining and the first slit begin
const FOLD = 1.22;           // NOT IN DIMS [R] front: the fold's outside round the bar: the strap ends at y 13.46 with the bar at 14.7
export const HOLE = [0.77, 0.74];   // NOT IN DIMS [R] 044312 back-6 and side-4: half a hole along the strap and across: 1.5 with its dark rim
const POINT = 2.85;          // NOT IN DIMS [R] front: the point begins this many half widths from its end
const STAMP = [7.35, 3.45];  // NOT IN DIMS [R] back-7: the pressed square on the long piece's lining: its middle from the bar, its side
const KNOB = [5, 0.5];       // NOT IN DIMS [R] the quick-release bar's knob: how far from the middle, its radius
const ROUND = 0.35;          // [E] the edges' rounding
const RIM = 0.07;            // the hide stops this far from the outside, where the paint begins
const PER = 6;               // rows of corners to a stitch
const AROUND = 36;           // corners round a hole

const bump = (x, w) => Math.exp(-(x * x) / (w * w));
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** band.js's point() worked out once on a net and read off it as a smooth curve: thousands of corners ask for it. */
export function onPath(piece, from = -4, to = piece.length + 4) {
  const DS = 0.5, NV = 8, V = piece.half(0) * 1.3, n = Math.ceil((to - from) / DS) + 4, net = new Float64Array(n * (NV + 1) * 6);
  for (let i = 0; i < n; i++) for (let j = 0; j <= NV; j++) { const s = from + (i - 1) * DS, v = (j / NV * 2 - 1) * V, a = piece.point(s, v, 0), b = piece.point(s, v, 1), k = (i * (NV + 1) + j) * 6; for (let c = 0; c < 3; c++) { net[k + c] = a[c]; net[k + 3 + c] = b[c] - a[c]; } }
  const o = new Float64Array(6);
  const read = (s, v) => {
    const x = (s - from) / DS + 1, i = Math.max(1, Math.min(n - 3, Math.floor(x))), t = x - i, y = (v / V + 1) / 2 * NV, j = Math.max(0, Math.min(NV - 1, Math.floor(y))), f = y - j;
    const t2 = t * t, t3 = t2 * t, w = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2];
    for (let c = 0; c < 6; c++) { let q = 0; for (let m = 0; m < 4; m++) { const k = ((i - 1 + m) * (NV + 1) + j) * 6 + c; q += w[m] * (net[k] * (1 - f) + net[k + 6] * f); } o[c] = q; }
    return o;
  };
  return (s, v, w) => { const q = read(s, v); return [q[0] + q[3] * w, q[1] + q[4] * w, q[2] + q[5] * w]; };
}

/** Which way a ring of angles goes round. */
const turnOf = (a) => a.reduce((t, x, i) => { const d = a[(i + 1) % a.length] - x; return t + Math.atan2(Math.sin(d), Math.cos(d)); }, 0);
/** Fills the strip between two rings about one middle, a round b, of any numbers of corners: tri(one, two, three). */
function zip(a, aAt, b, bAt, way, tri) {
  const from = (x, x0) => { const d = (x - x0) * way; return ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); }, start = aAt[0]; let j0 = 0; for (let j = 1; j < b.length; j++) if (from(bAt[j], start) < from(bAt[j0], start)) j0 = j;
  const A = a.map((_, i) => (i ? from(aAt[i], start) : 0)), B = b.map((_, j) => from(bAt[(j + j0) % b.length], start)); A.push(2 * Math.PI); B.push(B[0] + 2 * Math.PI);
  let i = 0, j = 0; const idA = (k) => a[k % a.length], idB = (k) => b[(k + j0) % b.length];
  while (i < a.length || j < b.length) if (j >= b.length || (i < a.length && A[i + 1] <= B[j + 1])) { tri(idA(i), idA(i + 1), idB(j)); i++; } else { tri(idA(i), idB(j + 1), idB(j)); j++; }
}

/** The two keepers, read by the strap and by the buckle: { at: their middles from the pin, wide, low }: low is their leather's thickness beneath the strap. */
export const keepersOf = (size) => ({ at: size.own('buckle', 'KEEPERS', [-7.6, -13.3]), wide: size.own('buckle', 'KEEPER', 5.1), low: 0.34 });

/** The section of a piece as heights over its underside, for s along it: top, under (the hide's, round the bar), press (the lining's), and
 *  for the short piece's fold round the pin main (the hide's top), inner and lap (the leather folded back: its underside and its top). */
export function sectionOf(size, band, p) {
  const S = size.strap, long = p.name === 'long', way = long ? -1 : 1, L = p.length, th = p.thick, R = size.own('strap', 'FOLD', FOLD), K = keepersOf(size);
  const o = p.point(0, 0, 0), a = p.point(1, 0, 0), b = p.point(0, 0, 1), d = [way * S.barY - o[1], S.barZ - o[2]];
  const bs = d[0] * (a[1] - o[1]) + d[1] * (a[2] - o[2]), bw = d[0] * (b[1] - o[1]) + d[1] * (b[2] - o[2]);        // the bar's middle in the piece's own (s, w)
  const foldAt = L - S.foldA, pw = S.pinLoop / 2, pr = 0.62;                                // where the fold begins, the pin's middle, the way through for the pin
  // under the keepers the leather gives way by their thickness, so that they do not stand out below
  const press = (s) => (long ? 0 : Math.max(...K.at.map((c) => (K.low + 0.05) * (1 - smooth((Math.abs(s - L - c) - K.wide / 2 - 0.15) / 1.7)))));
  const round = (s) => Math.sqrt(Math.max(0, R * R - (s - bs) ** 2));
  const top = (s) => (s <= bs ? bw + round(s) : th(s) + (bw + R - th(s)) * (1 - smooth((s - bs) / 3.6)));
  const under = (s) => (s <= bs ? bw - round(s) : (bw - R) * (1 - smooth((s - bs) / 2)) + 0.07 * smooth((s - bs) / 1.2));   // the tongue: a hair over the lining's level
  const main = (s) => (long || s <= foldAt ? top(s) : Math.max(pw - pr, th(s) - 0.18 * smooth((s - foldAt) / 0.4) - (th(s) - 0.18 - pw + pr) * smooth((s - foldAt - 0.4) / (S.foldA - 0.4))));
  const lap = (s) => band.over(band.pin + s - L) - 0.05;                                    // what band.js lays the long piece on
  const inner = (s) => Math.min(lap(s) - 0.14, main(s) + 2 * pr * smooth((s - foldAt - 1.6) / (S.foldA - 1.6)) ** 1.25);
  return { way, L, th, R, bs, bw, foldAt, pw, pr, press, top, under, main, lap, inner };
}

export default (size) => {
  const S = size.strap, own = (n, v) => size.own('strap', n, v);
  const pitch = own('PITCH', PITCH), row = own('ROW', ROW), slant = own('SLANT', SLANT), line = own('LINE', LINE), turn = own('TURN', TURN), hole = own('HOLE', HOLE), stamp = own('STAMP', STAMP), knob = own('KNOB', KNOB);
  const pad = S.pad || 0;

  /** Padding, for the straps that have it: full by the watch, gone before the buckle. */
  const padded = (s, d, h) => (pad ? pad * (1 - smooth((s - 18) / 26)) * Math.sin(Math.min(1, Math.max(0, d - row) / (h - row)) * Math.PI / 2) ** 1.3 : 0);

  function buildStrap({ leather, path, model, report, metals, M }) {
    const band = path(model), look = leather(model), group = new THREE.Group(); group.name = 'strap';
    for (const f of band.failures) report.warnings.push(`strap: ${f}`);
    return skins(THREE, report, look, M).then((skin) => {
      const what = { band, look, skin, metals, model };
      for (const p of [band.short, band.long]) piece(p, { ...what, group });
      if (model.clasp !== 'folding') hangs(group, what);
      return { group };
    });
  }

  /** The long piece runs on past the buckle, once or twice round, so in the open hand it hangs from its straight shape (kit/wrist-twice.js): the
   *  same piece built once more, along a straight line, when the hand first asks for it. Never drawn as it is. */
  function hangs(group, what) {
    let flat = null; const laid = () => { if (!flat) piece(what.band.long, { ...what, group: flat = new THREE.Group(), straight: true }); return flat; };
    for (const m of group.children) if (/^strap-long\b/.test(m.name)) m.userData.straight = () => laid().children.find((c) => c.name === m.name).geometry;
  }

  /** straight: x across, y along from the bar, z out from the wrist, 0 in the middle of the leather. The section, with the bar in it, is the modelled piece's all the same. */
  function piece(p, { band, look, skin, group, metals, model, straight = false }) {
    const long = p.name === 'long', at = straight ? (s, v, w) => [v, s, w - S.thick1 / 2] : onPath(p), { way, L, th, R, bs, bw, foldAt, pw, pr, press, top, under, main, lap, inner } = sectionOf(size, band, p);
    const sewn = look.thread !== undefined;
    // ---- the outline seen from above, for the point: [s, half, outward (s, v), how far in the middle line is]
    const wide = p.half(L), PL = POINT * wide, tipR = 0.7;
    const shape = (x) => wide * (1 - (1 - Math.min(1, Math.max(0, x) / PL)) ** 2.75);      // x: from the sharp point
    const outline = [];
    if (long) {
      const lean = Math.atan(wide * 2.75 / PL), cut = tipR / Math.sin(lean) - tipR, sharp = L + cut, x1 = (tipR / Math.sin(lean)) * Math.cos(lean) ** 2;
      let x = PL; const fine = [];
      while (x > x1) { fine.push([sharp - x, shape(x)]); x -= Math.max(0.02, 0.05 * x / PL + 0.02); }
      const c = sharp - tipR / Math.sin(lean), a0 = Math.PI / 2 - lean;
      for (let i = 0; i < fine.length; i++) { const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], g = Math.hypot(b[0] - a[0], b[1] - a[1]); outline.push([fine[i][0], fine[i][1], -(b[1] - a[1]) / g, (b[0] - a[0]) / g]); }
      for (let i = 0; i <= 16; i++) { const a = a0 * (1 - i / 16); outline.push([c + tipR * Math.cos(a), tipR * Math.sin(a), Math.cos(a), Math.sin(a)]); }
      for (const o of outline) o.push(o[3] > 1e-6 ? o[1] / o[3] : tipR);
      const lastD = outline[outline.length - 1]; lastD[4] = tipR; lastD[1] = 0;
    }
    // ---- the rows: { s, w, ns, nw, h, os, ov, D, phase } a place on the hide's line with its own up, the half width, the way out, the stitch
    const flat = (s, phase = null) => ({ s, h: p.half(Math.min(s, L)), os: 0, ov: 1, D: p.half(Math.min(s, L)), phase });
    const tail = long ? L - PL : L, slits = [], rows = [];
    if (long) {
      // the row of stitches runs along the edge, in the point too, until it meets the other row: count it out in whole stitches
      const seam = []; let len = 0;
      for (const o of outline) { if (o[4] < row) break; const q = [o[0] - row * o[2], o[1] - row * o[3]]; if (seam.length) len += Math.hypot(q[0] - seam[seam.length - 1].q[0], q[1] - seam[seam.length - 1].q[1]); seam.push({ q, o, len }); }
      const n = Math.round((tail - turn + len) / pitch), step = (tail - turn + len) / n; slits.n = n; slits.step = step;
      let k = 0;
      for (let i = 0; i <= n * PER; i++) {
        const u = i * step / PER, s = turn + u; if (s <= tail) { rows.push(flat(s, i / PER)); continue; }
        while (k < seam.length - 2 && seam[k + 1].len < s - tail) k++;
        const a = seam[k], b = seam[k + 1], f = Math.min(1, (s - tail - a.len) / (b.len - a.len || 1)), o = a.o.map((v, c) => v + (b.o[c] - v) * f), g = Math.hypot(o[2], o[3]);
        rows.push({ s: o[0], h: o[1], os: o[2] / g, ov: o[3] / g, D: Math.max(o[4], row), phase: i / PER });
      }
      const rest = outline.slice(seam.length); let last = seam[seam.length - 1].o;
      for (const [i, o] of rest.entries()) if (Math.hypot(o[0] - last[0], o[1] - last[1]) > 0.17 || i === rest.length - 1) { rows.push({ s: o[0], h: o[1], os: o[2], ov: o[3], D: o[4], phase: n }); last = o; }
    } else {
      const n = Math.floor((foldAt - 0.6 - turn) / pitch), step = pitch; slits.n = n; slits.step = step;
      for (let i = 0; i <= n * PER; i++) rows.push(flat(turn + i * step / PER, i / PER));
      for (const s of range(turn + n * step, foldAt, 2).slice(1)) rows.push(flat(s, n));
    }
    const nFlat = rows.length;
    const head = [...range(0, Math.PI / 2, 9).map((a) => bs - R * Math.cos(a)), ...range(bs, turn, 7).slice(1, -1)];   // s of the rows round the bar, the same above and beneath
    // ---- the two lines
    const lined = (list, side) => list.map((r, i) => {                                     // the line's own up, from its neighbours; side 1: up is left of the way it runs
      const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)], ds = b.s - a.s, dw = b.w - a.w, g = Math.hypot(ds, dw) || 1; return { ...r, ns: -side * dw / g, nw: side * ds / g };
    });
    const hideTop = [...head.map((s) => flat(s)), ...rows].map((r) => ({ ...r, w: r.s < foldAt || long ? top(r.s) : main(r.s) }));
    const hide = [{ ...flat(turn + 0.3), w: 0.2 }, { ...flat(turn), w: under(turn) }, ...head.slice(1).reverse().map((s) => ({ ...flat(s), w: under(s) })), ...hideTop];
    const line2 = rows.map((r) => ({ ...r, w: press(r.s) }));
    let round = [], back = [];
    if (!long) {
      round = range(foldAt, L, 12).slice(1).map((s) => flat(s)); const arc = range(0, Math.PI, 12).slice(1, -1);
      hide.push(...round.map((r) => ({ ...r, w: main(r.s) })), ...arc.map((a) => ({ ...flat(L), s: L + pr * Math.sin(a), w: pw - pr * Math.cos(a) })), ...[...round].reverse().map((r) => ({ ...r, w: inner(r.s) })), { ...flat(foldAt), w: inner(foldAt) });
      back = [...round.map((r) => ({ ...r, w: press(r.s) })), ...arc.map((a) => ({ ...flat(L), s: L + pw * Math.sin(a), w: pw - pw * Math.cos(a) })), ...[...round].reverse().map((r) => ({ ...r, w: lap(r.s) })), { ...flat(foldAt), w: lap(foldAt) }];
    }
    const upper = lined(hide, 1), lower = lined([{ ...flat(turn), w: 0.3, first: true }, ...line2, ...back], -1);
    lower[0].ns = lower[1].ns = 0; lower[0].nw = lower[1].nw = -1;
    { let g = 0; for (const l of [upper, lower]) { g = 0; const zero = l.findIndex((r) => r.phase !== null); for (let i = zero; i < l.length; i++) { if (i > zero) g += Math.hypot(l[i].s - l[i - 1].s, l[i].w - l[i - 1].w); l[i].u = l[i].s; } g = l[zero].s; for (let i = zero - 1; i >= 0; i--) { g -= Math.hypot(l[i].s - l[i + 1].s, l[i].w - l[i + 1].w); l[i].u = g; } } }

    // ---- heights over a line, d mm in from the edge on the side `way2` (+1: towards 3 o'clock)
    const drift = long ? 1 : -1;                                                           // which way across a stitch goes, for s growing
    const lift = (r, d, side, out) => {
      let h = d < ROUND ? -ROUND * (1 - Math.sqrt(1 - (1 - d / ROUND) ** 2)) : 0, dark = 1;
      if (r.first) return [h, 0.6];
      h -= 0.05 * bump(d - line, 0.15); dark -= 0.16 * bump(d - line, 0.16);
      if (out) h -= 0.05 * bump(d, 1.9);
      if (out && r.phase !== null) h += padded(r.s, d, r.D);
      if (sewn && r.phase !== null) {
        const f = r.phase - Math.round(r.phase), on = r.phase > slits.n + 0.01 ? 0 : 1, e = d - row;
        h -= on * (0.075 * bump(e, 0.42) + 0.06 * bump(f * pitch, 0.24) * bump(e, 0.24)); dark -= on * (0.1 * bump(e, 0.42) + 0.2 * bump(f * pitch, 0.22) * bump(e, 0.24));
      }
      return [h, Math.max(0.12, dark)];
    };
    // ---- a line swept across: columns from the edge at +v to the one at -v
    const IN = [RIM, 0.14, 0.24, 0.38, 0.62, 0.78, 0.92, 1.1, 1.3, 1.48, 1.65, 1.82, 2.02, 2.35], MID = [2.6, 1.55, 0.7, 0], half = IN.length + MID.length;
    const inset = (r, j) => {                                                              // the column's place, in from the edge; near the point they close up
      if (j < IN.length) return Math.min(IN[j] < 1.2 ? IN[j] : IN[j] + row - ROW, r.D - (half - 1 - j) * 0.012);
      const m = MID[j - IN.length], from = IN[IN.length - 1] + row - ROW, D = r.D; if (D <= from + 0.2) return D - (half - 1 - j) * 0.012;
      const k = Math.min(1, (D - from) / 3.4); return D - (r.ov > 0.999 && D > 5 ? m : m * k);
    };
    const spot = (r, d, side, out, h) => at(r.s - d * r.os + r.ns * h, side * (r.h - d * r.ov), r.w + r.nw * h + (r.os && out ? top(r.s - d * r.os) - r.w : 0));
    const cols = half * 2 - 1;
    const sheet = (list, out, tile) => {
      const n = list.length, P = new Float32Array(n * cols * 3), U = new Float32Array(n * cols * 2), C = new Float32Array(n * cols * 3), N = new Float32Array(n * cols * 3), index = [];
      for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < cols; j++, k++) {
        const r = list[i], side = j < half ? 1 : -1, d = inset(r, j < half ? j : cols - 1 - j), [h, dark] = lift(r, d, side, out), q = spot(r, d, side, out, h);
        P.set(q, k * 3); C[k * 3] = C[k * 3 + 1] = C[k * 3 + 2] = dark; U[k * 2] = (r.u - d * r.os) / tile; U[k * 2 + 1] = side * (r.h - d * r.ov) / tile;
      }
      normals(P, N, n, cols, !out);
      if (long) for (let j = 0; j < half; j++) { const a = ((n - 1) * cols + j) * 3, b = ((n - 1) * cols + cols - 1 - j) * 3, g = [0, 1, 2].map((c) => N[a + c] + N[b + c]), l = Math.hypot(...g) || 1; for (let c = 0; c < 3; c++) N[a + c] = N[b + c] = g[c] / l; }   // the last row is the point's own middle line, met from both sides
      return { P: [...P], U: [...U], C: [...C], N: [...N], index, n, skip: new Set(), list, out, tile };
    };
    const normals = (P, N, n, m, flip) => {
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        const a = (Math.min(n - 1, i + 1) * m + j) * 3, b = (Math.max(0, i - 1) * m + j) * 3, c = (i * m + Math.min(m - 1, j + 1)) * 3, d = (i * m + Math.max(0, j - 1)) * 3;
        const ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2], bx = P[c] - P[d], by = P[c + 1] - P[d + 1], bz = P[c + 2] - P[d + 2];
        let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const g = Math.hypot(x, y, z), l = (g || 1) * (way2 * (flip ? -1 : 1)), k = (i * m + j) * 3; if (g < 1e-7) { const q = j < m / 2 ? k - 3 : k - 3 * m; N[k] = N[q]; N[k + 1] = N[q + 1]; N[k + 2] = N[q + 2]; continue; } N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
      }
    };
    // Which way round a triangle must go: worked out once on the hide's own up.
    const way2 = (() => { const a = at(20, 0, 0), b = at(21, 0, 0), c = at(20, -1, 0), d = at(20, 0, 1), u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]), w = d.map((x, i) => x - a[i]); return Math.sign((u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2]); })();
    const tri = (sh, a, b, c) => { if ((way2 > 0) === sh.out) sh.index.push(a, b, c); else sh.index.push(a, c, b); };
    const close = (sh) => { for (let i = 0; i < sh.n - 1; i++) for (let j = 0; j < cols - 1; j++) { if (sh.skip.has(i * cols + j)) continue; const a = i * cols + j, b = a + cols; tri(sh, a, b, a + 1); tri(sh, a + 1, b, b + 1); } };
    const solid = (sh) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sh.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sh.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(sh.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(sh.C, 3)); g.setIndex(sh.index); return g; };
    /** A new corner on a flat stretch of a sheet, h over its line: its up is taken from the leather a little way round it. */
    const corner = (sh, s, v, high, dark) => {
      const f = (a, b) => { const r = { ...flat(a), w: sh.out ? top(a) : 0, ns: 0, nw: sh.out ? 1 : -1, phase: null }; return at(a, b, r.w + r.nw * high(a, b)); }, e = 0.03, a = f(s + e, v), b = f(s - e, v), c = f(s, v - e), d = f(s, v + e);
      const u = a.map((x, i) => x - b[i]), w = c.map((x, i) => x - d[i]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = (Math.hypot(...g) || 1) * way2 * (sh.out ? 1 : -1);
      sh.P.push(...f(s, v)); sh.N.push(g[0] / l, g[1] / l, g[2] / l); sh.U.push(s / sh.tile, v / sh.tile); sh.C.push(dark, dark, dark); return sh.P.length / 3 - 1;
    };
    /** Cuts the cells between two rows and the columns at +-mid out of a sheet; returns the corners round the cut, in order. */
    const cutOut = (sh, s0, s1, jm) => {
      const from = sh.list.findIndex((r) => r.phase !== null); let i0 = from, i1; while (sh.list[i0 + 1].s <= s0) i0++; i1 = i0 + 1; while (sh.list[i1].s < s1) i1++;
      const j0 = IN.length + jm, j1 = cols - 1 - j0, ring = [];
      for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) sh.skip.add(i * cols + j);
      for (let i = i0; i < i1; i++) ring.push(i * cols + j0); for (let j = j0; j < j1; j++) ring.push(i1 * cols + j); for (let i = i1; i > i0; i--) ring.push(i * cols + j1); for (let j = j1; j > j0; j--) ring.push(i0 * cols + j);
      const place = (k) => { const r = sh.list[Math.floor(k / cols)], j = k % cols, d = inset(r, j < half ? j : cols - 1 - j); return [r.s, (j < half ? 1 : -1) * (r.h - d)]; };
      return { ring, place, s0: sh.list[i0].s, s1: sh.list[i1].s, v0: place(i0 * cols + j0)[1] };
    };
    const plain = (sh) => (s, v) => lift({ ...flat(s), phase: null }, p.half(s) - Math.abs(v), 1, sh.out)[0];

    const outer = sheet(upper, true, skin.tile.hide), lining = sheet(lower, false, skin.tile.inside), walls = { P: [], N: [], U: [], C: [], index: [], out: true };
    if (long) for (const [n, c] of band.holes.entries()) {
      const rims = [outer, lining].map((sh) => {
        // from the square cut in the net to a round of AROUND corners, and by smaller rounds to the hole's own rim
        const cut = cutOut(sh, c - 1.25, c + 1.25, 1), base = plain(sh), soft = sh.out ? 0.12 : 0.07, seen = cut.ring.map((k) => { const [s, v] = cut.place(k); return Math.atan2(v / hole[1], (s - c) / hole[0]); });
        const dip = (a, b) => base(a, b) - soft * 1.2 * Math.max(0, 1 - Math.max(0, Math.hypot((a - c) / hole[0], b / hole[1]) - 1) * hole[1] / 0.22) ** 2;
        let last = cut.ring, angle = seen;
        for (const [grow, dark] of [[0.3, 1], [0.2, 0.98], [0.12, 0.95], [0.05, 0.84], [0, 0.5]]) {
          const way = Math.sign(turnOf(seen)), next = Array.from({ length: AROUND }, (_, i) => way * Math.PI * 2 * i / AROUND), ids = next.map((t) => corner(sh, c + (hole[0] + grow) * Math.cos(t), (hole[1] + grow) * Math.sin(t), dip, dark));
          zip(last, angle, ids, next, way, (x, y, z) => tri(sh, x, y, z)); last = ids; angle = next;
        }
        return { ring: last, sh };
      });
      // the wall between the two rims: the leather's cut inside
      const [a, b] = rims, m = a.ring.length, first = walls.P.length / 3, get = (o, i) => o.sh.P.slice(o.ring[i] * 3, o.ring[i] * 3 + 3); void n;
      for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) {
        const x = get(a, i), y = get(b, i), f = k / 2, mid = at(c, 0, th(c) * (1 - f)), q = x.map((u, d) => u + (y[d] - u) * f), g = mid.map((u, d) => u - q[d]), l = Math.hypot(...g), dark = [0.8, 0.5, 0.7][k];
        walls.P.push(...q); walls.N.push(...g.map((u) => u / l)); walls.U.push(0, 0); walls.C.push(dark, dark, dark);
      }
      for (let k = 0; k < 2; k++) for (let i = 0; i < m; i++) { const j = (i + 1) % m, q = first + k * m; tri(walls, q + i, q + j, q + m + i); tri(walls, q + j, q + m + j, q + m + i); }
    }
    if (long) pressSquare(lining, { corner, cutOut, plain, tri });
    close(outer); close(lining);
    // ---- the painted edge, one band from the bar round the point and back; the short one's goes round the buckle's pin
    const pairs = [], nHead = head.length, iTop = upper.length - (long ? nFlat : nFlat + 12 + 11 + 12 + 1) - nHead;
    for (let i = 0; i < nHead; i++) pairs.push([upper[iTop - i], upper[iTop + i]]);
    for (let i = 0; i < nFlat; i++) pairs.push([lower[i + 1], upper[iTop + nHead + i]]);
    if (!long) for (let i = 0; i < back.length; i++) pairs.push([lower[1 + nFlat + i], upper[iTop + nHead + nFlat + i]]);
    const edges = [];
    const band1 = (list) => {
      const K = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1], n = list.length, m = K.length, P = new Float32Array(n * m * 3), N = new Float32Array(n * m * 3), index = [];
      list.forEach(([lo, hi, side], i) => {
        const rim = (r, out) => { const [h] = lift(r, RIM, side, out), d = RIM; return [r.s - d * r.os + r.ns * h, side * (r.h - d * r.ov), r.w + r.nw * h + (r.os && out ? top(r.s - d * r.os) - r.w : 0)]; };
        const a = rim(lo, false), b = rim(hi, lo === undefined || true), thin = Math.min(1, Math.hypot(b[2] - a[2], b[0] - a[0]) / 0.5);
        // where the folded leather is pared to nothing its two rims would cross: held a hair apart
        const gap = (b[0] - a[0]) * hi.ns + (b[2] - a[2]) * hi.nw; if (i > nHead + nFlat && !long && gap < 0.03) for (const [c, k] of [[0, hi.ns], [2, hi.nw]]) { const mid = (a[c] + b[c]) / 2; a[c] = mid - 0.015 * k; b[c] = mid + 0.015 * k; }
        K.forEach((f, j) => { const g = (RIM + 0.05) * Math.sin(Math.PI * f) ** 0.6 * thin; P.set(at(a[0] + (b[0] - a[0]) * f + g * hi.os, a[1] + (b[1] - a[1]) * f + side * g * hi.ov, a[2] + (b[2] - a[2]) * f), (i * m + j) * 3); });
      });
      normals(P, N, n, m, false);
      // which side is out: away from the piece's middle
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; index.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * m * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * m * 3).fill(1), 3)); g.setIndex(index);
      return g;
    };
    const right = pairs.map(([a, b]) => [a, b, 1]), left = pairs.map(([a, b]) => [a, b, -1]);
    if (long) edges.push(outward(band1([...right, ...left.reverse().slice(1)]), at)); else edges.push(outward(band1(right), at), outward(band1(left), at));

    const add = (g, mat, name) => { const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.cut = true; group.add(m); return m; }, id = `strap-${p.name}`;
    add(solid(outer), skin.hide, id); add(solid(lining), skin.inside, `${id}, lining`);
    add(edges.length > 1 ? joined(edges) : edges[0], skin.edge, `${id}, edge`);
    if (long) add(solid(walls), skin.raw, `${id}, holes`);
    if (sewn) {
      const seams = [];
      for (const side of [1, -1]) for (const out of [true, false]) {
        const from = out ? upper : lower, i0 = from.findIndex((r) => r.phase === 0);
        seams.push({ n: slits.n, slant: slant, seed: side * 3 + (out ? 1 : 0), flip: ((way2 > 0) === out) === long, seat: (j, u, across, up) => {
          const x = i0 + (j + u) * PER, i = Math.floor(x), f = x - i, a = from[i], b = from[i + 1], mix = (k) => a[k] + (b[k] - a[k]) * f, d = row - side * drift * -across;
          const os = mix('os'), s = mix('s') - d * os, v = side * (mix('h') - d * mix('ov')), up1 = out ? 1 : -1;
          return at(s, v, (out ? (os > 0.001 ? top(s) : mix('w')) : mix('w')) + up1 * (up - 0.05 + (out ? padded(s, row, p.half(s)) - 0.02 : 0)));
        } });
      }
      add(sewing(seams), skin.thread, `${id}, stitches`);
    }
    // the knob that draws the bar in, standing out of the fold towards the skin, near one lug
    const k = lathe([[[0, 1.05], [knob[1] * 0.55, 1.05]], [[knob[1] * 0.55, 1.05], [knob[1] * 0.98, 0.78]], [[knob[1] * 0.98, 0.78], [knob[1], 0.74], [knob[1], -0.5]]].map((r) => r.slice().reverse()), { segs: 28 });
    const hand = straight ? -1 : 1, b = at(bs, 0, bw), u = at(bs, 0, bw - 1), dir = new THREE.Vector3(0, u[1] - b[1], u[2] - b[2]).applyAxisAngle(new THREE.Vector3(1, 0, 0), way * hand * 0.42).normalize();
    k.scale(1, hand, 1); k.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir)); k.translate(way * knob[0] + b[0], b[1] + dir.y * R, b[2] + dir.z * R);
    add(k, (metals.trim ? metals.trim(model) : metals).hand, `${id}, knob`);
  }

  /** The square stamp pressed into the long piece's lining near the bar. [R] back-7: a P, in this year's straps. */
  function pressSquare(sh, { corner, cutOut, plain, tri }) {
    const [c, a] = stamp, n = 40, cut = cutOut(sh, c - a / 2 - 0.35, c + a / 2 + 0.35, 0), base = plain(sh), h = a / 2;
    const seg = (s, v, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = Math.max(0, Math.min(1, ((s - x0) * dx + (v - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(s - x0 - t * dx, v - y0 - t * dy); };
    const arc = (s, v, x, y, r) => (v > y ? Infinity : Math.abs(Math.hypot(s - x, v - y) - r));       // the round of the P, open towards its stem
    const near = (s, v) => { const x = s - c, k = a / 3.45; return Math.min(Math.abs(Math.max(Math.abs(x), Math.abs(v)) - h), seg(x, v, -0.72 * k, 0.45 * k, 0.75 * k, 0.45 * k), arc(x, v, -0.32 * k, -0.12 * k, 0.4 * k), seg(x, v, -0.72 * k, 0.45 * k, -0.72 * k, -0.12 * k), seg(x, v, 0.08 * k, 0.45 * k, 0.08 * k, -0.12 * k)); };
    const high = (s, v) => base(s, v) - 0.075 * bump(near(s, v), 0.13), ids = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const s = cut.s0 + (cut.s1 - cut.s0) * i / n, v = cut.v0 * (1 - 2 * j / n); ids.push(corner(sh, s, v, high, 1 - 0.3 * bump(near(s, v), 0.12))); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j, e = q + n + 1; tri(sh, ids[q], ids[e], ids[q + 1]); tri(sh, ids[q + 1], ids[e], ids[e + 1]); }
  }
  return { buildStrap };
};

/** Turns a painted edge the right way out: its up must point away from the middle of the leather. */
function outward(g) {
  const P = g.attributes.position, N = g.attributes.normal, m = 7, n = P.count / m, ix = g.index.array; let sum = 0;
  // the middle of the band against the line between its rims: it bulges outwards
  for (let i = 2; i < n - 2; i++) { const a = i * m, d = [0, 1, 2].map((c) => P.getComponent(a + 3, c) - (P.getComponent(a, c) + P.getComponent(a + 6, c)) / 2); sum += Math.sign(d[0] * N.getX(a + 3) + d[1] * N.getY(a + 3) + d[2] * N.getZ(a + 3)); }
  if (sum < 0) for (let i = 0; i < N.array.length; i++) N.array[i] = -N.array[i];
  // and the triangles after the ups
  let turn = 0; const v = (i) => new THREE.Vector3().fromBufferAttribute(P, i);
  for (let t = 0; t < ix.length; t += 3 * 37) { const a = v(ix[t]), b = v(ix[t + 1]).sub(a), c = v(ix[t + 2]).sub(a), k = b.cross(c); turn += Math.sign(k.x * N.getX(ix[t]) + k.y * N.getY(ix[t]) + k.z * N.getZ(ix[t])); }
  if (turn < 0) for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; }
  return g;
}
function joined(list) {
  const g = new THREE.BufferGeometry(), index = []; let n = 0;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const all = []; for (const q of list) all.push(...q.attributes[name].array); g.setAttribute(name, new THREE.Float32BufferAttribute(all, size)); }
  for (const q of list) { for (const i of q.index.array) index.push(i + n); n += q.attributes.position.count; }
  g.setIndex(index); return g;
}
