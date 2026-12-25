// The titanium watch's rubber strap: two moulded pieces, matt and finely grained. Each is a thick roll round the bar, bent sharply down
// behind it, and thins from there. The side on the skin is smooth near the watch; then come sunk fields with the maker's anchor chain in
// relief, on the long piece with a raised band between them that carries the holes. Its end is round. [R] unless marked: "front" is the
// straight front picture, "clasp" the one from beneath with the clasp, laid square, the rest from the solved cameras (titanium.js).
//
// Where a piece runs is band.js's business, as for the leather (strap.js), with two differences. The short piece ends at the block of the
// folding clasp instead of going on under the buckle; and the long one lies on that clasp (folding.js, LIE), not on the short piece.
//
// A piece is a section in (s, w), s mm along it and w over its underside, swept across: one skin above, one beneath, and the wall along
// the edges. What closes it is built by folding.js.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge, rng } from '../../kit/geo.js';
import { skins } from './leather.js';
import { onPath } from './strap.js';
import { smooth } from './band.js';
import { clamp, mix } from './case-parts.js';
import { rightOf, softLine } from './titanium.js';
import folding, { BLOCK, LIE } from './folding.js';

const ROLL = 1.83;                  // NOT IN DIMS, front: the roll's radius: it reaches from y 19.1, the bar is at 20.95
const KNEE = [1.7, 0.12];           // NOT IN DIMS, front: from the bar to the bend, and how much lower than the roll's top that lies
const WIDE = [9.5, 24];             // NOT IN DIMS, front: half the width at this place along the strap; it narrows sooner than the leather
const HOLES = [0.85, 5.9];          // NOT IN DIMS, clasp: a hole's radius, from hole to hole
const FIELD = { from: 9, edge: 2.3, deep: 0.28, band: 1.56, round: 1 };    // NOT IN DIMS: where the fields begin, how far they stay from the edge, their depth [E], half the raised band, their corners
const CHAIN = [5.75, 3.86];         // NOT IN DIMS, clasp: the chain's pattern repeats so often along and across
const KNOB = { x: 8.15, r: 0.72, neck: 0.42, reach: 3.35, down: 22, from: 1.05, to: 4.4 };      // NOT IN DIMS, front: the quick-release knob, its way out of the roll, and the notch it stands in, mm round the roll
const ROUND = 0.42;                 // [E] the edges' rounding
const RIM = 0.07;                   // the skins stop this far from the outside, where the wall begins

/** The chain as lines pressed into the rubber, mm across and along: a link seen aslant and one seen from the front, side by side. Half a
 *  pattern further on, along and across, the same two come again. */
const LINES = [
  [[2.0, 0.05], [2.6, 0.12], [3.12, 0.45], [3.55, 1.05], [3.73, 1.6], [3.69, 2.12]], [[1.95, 0.76], [2.3, 0.95], [2.6, 1.32], [2.86, 1.76], [3.2, 2.02], [3.69, 2.12]],
  [[1.98, 1.25], [2.1, 1.85], [2.48, 2.45], [3.0, 2.78], [3.62, 2.9]], [[3.66, 2.3], [3.63, 2.88]],
  [[3.15, 0.46], [4.92, 0.5]], [[4.8, 0.72], [4.76, 1.3], [4.65, 1.9], [4.6, 2.66]], [[5.82, 0.4], [5.8, 1.2], [5.66, 1.9], [5.32, 2.4], [4.92, 2.63]], [[4.75, 0.66], [4.3, 1.08], [4.08, 1.7], [4.06, 2.5]],
];
/** A bent line drawn round, through its points. */
const curved = (l) => (l.length < 3 ? l : new THREE.CatmullRomCurve3(l.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(24).map((p) => [p.x, p.y]));
/** The pattern painted once, as a slope and a tone for the tile. */
function paintChain() {
  const W = 384, H = 256, [along, across] = CHAIN, h = new Float32Array(W * H), px = W / along, py = H / across, r = rng(41), wide = 0.09;
  for (const shift of [0, 0.5]) for (const l of LINES.map((q) => curved(q))) for (let i = 1; i < l.length; i++) {
    const [ax, ay] = [(l[i - 1][1] + shift * along) * px, (l[i - 1][0] + shift * across) * py], [bx, by] = [(l[i][1] + shift * along) * px, (l[i][0] + shift * across) * py], R = 0.2 * px, dx = bx - ax, dy = by - ay, g = dx * dx + dy * dy;
    for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++) for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / g), d = Math.hypot((x - ax - t * dx) / px, (y - ay - t * dy) / py), k = (((y % H) + H) % H) * W + ((x % W) + W) % W; h[k] = Math.max(h[k], Math.exp(-((d / wide) ** 2)));
    }
  }
  const slope = new Uint8Array(W * H * 4), tone = new Uint8Array(W * H * 4), at = (x, y) => -0.13 * h[((y + H) % H) * W + ((x + W) % W)];
  for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 4) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * px / 2 + (r() - 0.5) * 0.12, dy = (at(x, y + 1) - at(x, y - 1)) * py / 2 + (r() - 0.5) * 0.12, l = 1 / Math.hypot(dx, dy, 1), v = 255 * Math.sqrt(0.86 * (1 - 0.6 * h[y * W + x]));
    slope[k] = 127.5 - 127.5 * dx * l; slope[k + 1] = 127.5 - 127.5 * dy * l; slope[k + 2] = 127.5 + 127.5 * l; tone[k] = tone[k + 1] = tone[k + 2] = v; slope[k + 3] = tone[k + 3] = 255;
  }
  return { slope, tone, W, H };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Corners and triangles of one skin, with the place on the strap each corner has. */
class Skin {
  constructor() { this.P = []; this.N = []; this.C = []; this.at = []; this.low = []; this.index = []; }
  add(p, n, tone, s, v, low = false) { this.P.push(p); this.N.push(n); this.C.push(tone); this.at.push([s, v]); this.low.push(low); return this.P.length - 1; }
  /** A triangle, turned to where its corners' ups point; one without a face is left out. */
  tri(a, b, c) {
    const P = this.P, g = cross(sub(P[b], P[a]), sub(P[c], P[a])); if (Math.hypot(...g) < 1e-8) return;
    const N = this.N, d = dot(g, N[a]) + dot(g, N[b]) + dot(g, N[c]); this.index.push(...(d > 0 ? [a, b, c] : [a, c, b]));
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  /** What lies in the sunk fields (low), or the rest, as a shape with coordinates in tiles of (along, across) mm; hand -1 keeps the pattern
   *  from coming out mirrored on the piece that runs the other way. */
  shape(low, along, across, hand = 1) {
    const id = new Map(), P = [], N = [], C = [], U = [], ix = [];
    for (let t = 0; t < this.index.length; t += 3) {
      const q = this.index.slice(t, t + 3); if (q.every((i) => this.low[i]) !== low) continue;
      for (const i of q) { if (!id.has(i)) { id.set(i, P.length / 3); P.push(...this.P[i]); N.push(...this.N[i]); C.push(this.C[i], this.C[i], this.C[i]); U.push(this.at[i][0] / along, this.at[i][1] * hand / across); } ix.push(id.get(i)); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); return g;
  }
}

export default (size) => {
  const S = size.strap, own = (n, v) => size.own('rubber', n, v);
  const roll = own('ROLL', ROLL), knee = own('KNEE', KNEE), wide = own('WIDE', WIDE), [hr, step] = own('HOLES', HOLES), field = own('FIELD', FIELD), knob = own('KNOB', KNOB);
  const inHole = S.barA - S.tongueA;                                   // the hole in use, from the pin of band.js

  function piece(p, band, { hide, chain, tile, steel, group }) {
    const long = p.name === 'long', way = long ? -1 : 1, at = onPath(p), L = long ? p.length : p.length + BLOCK[1] + 0.6;
    // ---- the section
    const aOf = (s) => (long ? inHole - (s - band.hole) : s - p.length);
    const lie = (s) => (long ? LIE(aOf(s)) - band.over(band.pin + aOf(s)) : 0);          // the underside: on the skin, or on the clasp
    const o = p.point(0, 0, 0), es = sub(p.point(1, 0, 0), o), ew = sub(p.point(0, 0, 1), o), sw = (y, z) => [y * es[1] + z * es[2], y * ew[1] + z * ew[2]], [bs, bw] = sw(way * S.barY - o[1], S.barZ - o[2]);
    const K = sw(way * (S.barY + knee[0]) - o[1], S.barZ + roll - knee[1] - o[2]), more = K[1] - p.thick(0), H1 = p.half(p.length);
    const half = (s) => Math.min(p.half(s), mix(S.half0, wide[0], smooth((s - 2) / (wide[1] - 2)))), end = L - H1;                          // the long piece's end is a half circle of its own width
    const topW = (s) => lie(s) + p.thick(s) + more * (1 - smooth((s - K[0]) / 13)), underW = (s) => lie(s) + (bw - roll) * (1 - smooth((s - bs) / 4));
    const s0 = 2.2, NR = 26, round = (b) => [bs + roll * Math.cos(b), bw + roll * Math.sin(b)], up = sw(0, 1), bTop = Math.atan2(up[1], up[0]);
    const walk = (pts) => { const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); let k = 0; return Array.from({ length: NR + 1 }, (_, i) => { const t = l[l.length - 1] * i / NR; while (k < pts.length - 2 && l[k + 1] < t) k++; const f = (t - l[k]) / (l[k + 1] - l[k]); return [mix(pts[k][0], pts[k + 1][0], f), mix(pts[k][1], pts[k + 1][1], f), t]; }); };
    const arc = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => round(mix(a, b, i / n))), flat = (a, w, n) => Array.from({ length: n }, (_, i) => { const s = mix(a, s0, (i + 1) / n); return [s, w(s)]; });
    // from the foremost place of the roll over its top, and beneath it, to s0: as many steps on both ways
    const over = walk(softLine([...arc(Math.PI, bTop, 12), [...K, 0.7], ...flat(K[0] + 1.2, topW, 8)], 10)), beneath = walk([...arc(Math.PI, 1.5 * Math.PI, 40), ...flat(bs, underW, 16)]);

    // ---- heights over the two lines
    const deepAt = (s, v) => (long && s > end ? H1 - Math.hypot(s - end, v) : half(s) - Math.abs(v));                                     // how far in from the edge
    const soft = (d) => (d < ROUND ? -ROUND * (1 - Math.sqrt(Math.max(0, 1 - (1 - d / ROUND) ** 2))) : 0), last = band.hole + step, ramp = (x) => clamp(x / 0.12);
    /** How sunk a place of the underside is, 0 to 1. */
    const sunk = (s, v) => {
      const x = s - field.from, q = clamp(1 - x / field.round), edge = field.edge + field.round * (1 - Math.sqrt(1 - q * q)); let k = Math.min(ramp(x), ramp(deepAt(s, v) - edge));
      if (long) k = Math.min(k, ramp((s < last ? Math.abs(v) : Math.hypot(s - last, v)) - field.band + 0.06)); return k;
    };
    const skinAt = (above, s, v) => at(s, v, above ? topW(s) + soft(deepAt(s, v)) : underW(s) - soft(deepAt(s, v)) + field.deep * sunk(s, v));
    const E = 0.02, corner = (sk, above, s, v, dip = 0, tone = 1) => {
      const w = (a, b) => { const q = skinAt(above, a, b); return q; }, n = unit(cross(sub(w(s + E, v), w(s - E, v)), sub(w(s, v + E), w(s, v - E)))), u = sub(at(s, v, 1), at(s, v, 0)), sign = dot(n, u) * (above ? 1 : -1) < 0 ? -1 : 1, q = w(s, v), low = !above && sunk(s, v) > 0.999;
      return sk.add(q.map((c, i) => c - (above ? 1 : -1) * dip * u[i]), n.map((c) => c * sign), tone * (above ? 1 : low ? 0.94 : 1 - 0.35 * sunk(s, v)), s, v, low);
    };

    // ---- the net: rows along the strap, columns from edge to edge
    const edgeIn = [RIM, 0.13, 0.22, 0.34, 0.5, 0.9, 1.7, field.edge - 0.1, field.edge, field.edge + 0.12, field.edge + 0.22, 3.95], mid = [3.2, 1.72, 1.62, 1.5, 1.4, 1.1, 0.55, 0], half_ = edgeIn.length + mid.length, cols = 2 * half_ - 1;
    const inset = (j, s, h) => { const q = clamp(1 - (s - field.from) / field.round); return edgeIn[j] + (j >= 7 && j <= 10 && s >= field.from ? field.round * (1 - Math.sqrt(1 - q * q)) : 0) * (h > 0 ? 1 : 0); };
    const across = (s, h, j) => { const k = Math.min(j, cols - 1 - j); return (j < half_ ? 1 : -1) * (k < edgeIn.length ? h - inset(k, s, h) : mid[k - edgeIn.length]); };
    const holes = long ? Array.from({ length: S.single.holes }, (_, i) => band.hole + (i - S.single.holeAt) * step) : [], PATCH = [-1.62, -1.5, -1.1, -0.55, 0, 0.55, 1.1, 1.5, 1.62];
    const must = [s0, field.from - 0.1, field.from, field.from + 0.12, ...[0.25, 0.45, 0.7, 1].map((x) => field.from + x), ...holes.flatMap((c) => PATCH.map((x) => c + x)), long ? end : L].sort((a, b) => a - b), rows = [];
    must.forEach((s, i) => { if (i) { const a = must[i - 1], n = Math.ceil((s - a) / 1.15 - 1e-6); for (let k = 1; k < n; k++) rows.push({ s: mix(a, s, k / n) }); } rows.push({ s }); });
    if (long) for (let i = 1; i <= 18; i++) rows.push({ s: end, turn: Math.PI / 2 * (1 - i / 18) });
    const place = (r, j) => { const x = across(r.s, long && r.s >= end ? H1 : half(r.s), j); return r.turn === undefined ? [r.s, x] : [end + Math.abs(x) * Math.cos(r.turn), Math.sign(x) * Math.abs(x) * Math.sin(r.turn) + (j < half_ ? 1e-6 : -1e-6)]; };
    const V0 = way * knob.x, jn = [5, edgeIn.length - 1].map((j) => (V0 > 0 ? j : cols - 1 - j)).sort((a, b) => a - b), notch = (k) => beneath[k][2] >= knob.from && beneath[k][2] <= knob.to;       // the notch: between these columns and rows

    const sk = new Skin(), first = {};
    for (const above of [true, false]) {
      const line = above ? over : beneath, ups = rightOf(line).map(([a, b]) => (above ? [-a, -b] : [a, b])), H = half(0), ids = [];
      const spot = (k, v) => { const i = clamp(k, 0, NR), h = soft(H - Math.abs(v)); return at(line[i][0] + ups[i][0] * h, v, line[i][1] + ups[i][1] * h); };
      // the foremost line is one for both skins: its up looks straight ahead
      ups[0] = [-1, 0];
      for (let k = 0; k < NR; k++) {
        const row = []; for (let j = 0; j < cols; j++) {
          const v = across(0, H, j), a = k ? spot(k - 1, v) : (() => { const q = (above ? beneath : over)[1], h = soft(H - Math.abs(v)); return at(q[0] - h, v, q[1]); })(), n = unit(cross(sub(spot(k + 1, v), a), sub(spot(k, v + E), spot(k, v - E)))), q = sub(at(line[k][0] + ups[k][0], v, line[k][1] + ups[k][1]), at(line[k][0], v, line[k][1])), sign = dot(n, q) < 0 ? -1 : 1;
          row.push(sk.add(spot(k, v), n.map((c) => c * sign), 1, line[k][2] * (above ? -1 : 1) - 20, v));
        }
        ids.push(row);
      }
      for (const r of rows) { const row = []; for (let j = 0; j < cols; j++) { const [s, v] = place(r, j); row.push(corner(sk, above, s, v)); } ids.push(row); }
      first[above] = ids;
      // the cells, but for the holes' and the notch
      const cut = (i, j) => { if (!above && i >= 0 && i < NR && notch(i) && notch(i + 1) && j >= jn[0] && j < jn[1]) return true; const a = rows[i - NR], b = rows[i + 1 - NR]; return Boolean(a && b && b.turn === undefined && j >= half_ - 6 && j < cols - half_ + 5 && holes.some((c) => a.s > c - 1.63 && b.s < c + 1.63)); };
      for (let i = 0; i < ids.length - 1; i++) for (let j = 0; j < cols - 1; j++) if (!cut(i, j)) sk.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]);
      // the holes: from the square left out in the net by rounds to the rim
      for (const c of holes) {
        const i0 = NR + rows.findIndex((r) => Math.abs(r.s - c + 1.62) < 1e-6), i1 = NR + rows.findIndex((r) => Math.abs(r.s - c - 1.62) < 1e-6), j0 = half_ - 6, j1 = cols - 1 - j0, ring = [];
        for (let j = j0; j < j1; j++) ring.push(ids[i0][j]); for (let i = i0; i < i1; i++) ring.push(ids[i][j1]); for (let j = j1; j > j0; j--) ring.push(ids[i1][j]); for (let i = i1; i > i0; i--) ring.push(ids[i][j0]);
        const from = ring.map((i) => [sk.at[i][0] - c, sk.at[i][1]]), tongue = !above && c === holes[holes.length - 1]; let before = ring;
        const rounds = [([x, y], a) => (tongue && x > 0 ? [1.62 * Math.cos(a), 1.62 * Math.sin(a)] : [x, y]), ([x, y], a) => (tongue && x > 0 ? [1.5 * Math.cos(a), 1.5 * Math.sin(a)] : [x * 0.92, y * 0.92]), ...[[1.25, 0, 1], [hr + 0.2, 0, 1], [hr + 0.11, 0.02, 0.95], [hr + 0.04, 0.07, 0.8], [hr, 0.16, 0.55]].map(([r, dip, tone]) => Object.assign((_, a) => [r * Math.cos(a), r * Math.sin(a)], { dip, tone }))];
        for (const f of rounds) { const next = from.map((q) => { const [x, y] = f(q, Math.atan2(q[1], q[0])); return corner(sk, above, c + x, y, f.dip || 0, f.tone || 1); }); before.forEach((a, i) => { const m = (i + 1) % before.length; sk.quad(a, before[m], next[m], next[i]); }); before = next; }
        (first.rims ??= {})[`${above} ${c}`] = before;
      }
    }
    // the holes' walls
    for (const c of holes) {
      const a = first.rims[`true ${c}`], b = first.rims[`false ${c}`], mid_ = at(c, 0, topW(c) - 1), lines = [0, 0.5, 1].map((f) => a.map((q, i) => { const P = sk.P[q].map((x, k) => mix(x, sk.P[b[i]][k], f)), axis = unit(sub(at(c, 0, 1), at(c, 0, 0))), n = sub(mid_, P), t = dot(n, axis); return sk.add(P, unit(n.map((x, k) => x - t * axis[k])), [0.5, 0.35, 0.5][f * 2], c, i / 8); }));
      for (const k of [0, 1]) lines[k].forEach((q, i) => { const m = (i + 1) % a.length; sk.quad(q, lines[k][m], lines[k + 1][m], lines[k + 1][i]); });
    }
    // the wall along both edges and round the end, bulging out by the rim's width
    const F = [0, 0.08, 0.22, 0.5, 0.78, 0.92, 1], bulge = F.map((f) => Math.sin(Math.PI * f) ** 0.5);
    for (const side of [0, cols - 1]) {
      const net = first.true.map((row, i) => { const a = sk.P[row[side]], b = sk.P[first.false[i][side]], [s, v] = sk.at[row[side]], r = rows[i - NR], y = Math.sign(side ? -1 : 1), out = r?.turn === undefined ? [y, 0, 0] : unit(sub(at(s + 0.5 * Math.cos(r.turn), v + 0.5 * y * Math.sin(r.turn), topW(s)), at(s, v, topW(s)))); return { out, s, line: F.map((f, k) => a.map((x, c) => mix(x, b[c], f) + out[c] * (i ? RIM * bulge[k] : 0))) }; });
      const ids = net.map(({ line, out, s }, i) => line.map((q, k) => { const a = net[Math.max(0, i - 1)].line[k], b = net[Math.min(net.length - 1, i + 1)].line[k], n = unit(cross(sub(b, a), sub(line[Math.min(6, k + 1)], line[Math.max(0, k - 1)]))), sign = dot(n, out) < 0 ? -1 : 1; return sk.add(q, i ? n.map((c) => c * sign) : out, 1, s, k / 4); }));
      for (let i = 0; i < ids.length - 1; i++) for (let k = 0; k < 6; k++) sk.quad(ids[i][k], ids[i + 1][k], ids[i + 1][k + 1], ids[i][k + 1]);
    }
    if (!long) { const row = [first.true, first.false].map((ids) => ids[ids.length - 1].map((i) => sk.add(sk.P[i], unit(sub(at(L + 1, 0, 0), at(L, 0, 0))), 0.5, ...sk.at[i]))); for (let j = 0; j < cols - 1; j++) sk.quad(row[0][j], row[0][j + 1], row[1][j + 1], row[1][j]); }

    // ---- the notch and in it the knob that draws the bar in
    const lines = beneath.map((_, k) => k).filter(notch), inner = (k, v) => { const [s, w] = beneath[k], l = Math.hypot(s - bs, w - bw); return at(bs + (s - bs) / l * 0.7, v, bw + (w - bw) / l * 0.7); }, ids = first.false;
    const wall = (outer, deep, want) => { const a = outer.map((i) => sk.add(sk.P[i], want, 0.75, ...sk.at[i])), b = deep.map((q, i) => sk.add(q, want, 0.3, ...sk.at[outer[i]])); for (let i = 0; i < a.length - 1; i++) sk.quad(a[i], a[i + 1], b[i + 1], b[i]); };
    const vj = jn.map((j) => sk.at[ids[lines[0]][j]][1]), ahead = unit(sub(at(1, 0, 0), at(0, 0, 0))); jn.forEach((j, q) => wall(lines.map((k) => ids[k][j]), lines.map((k) => inner(k, vj[q])), [q ? 1 : -1, 0, 0].map((x) => x * Math.sign(vj[0] - vj[1]))));
    for (const k of [lines[0], lines[lines.length - 1]]) { const js = []; for (let j = jn[0]; j <= jn[1]; j++) js.push(j); wall(js.map((j) => ids[k][j]), js.map((j) => inner(k, sk.at[ids[k][j]][1])), k === lines[0] ? ahead : ahead.map((x) => -x)); }
    const bar = lathe([[[0.72, Math.min(...vj) - 0.1], [0.72, Math.max(...vj) + 0.1]]], { segs: 28 }); bar.rotateY(Math.PI / 2);
    const R = knob.r, N = knob.neck, q = knob.reach, pin = lathe([[[N, 0.5], [N, q - 1.42]], [[N, q - 1.42], [R - 0.08, q - 1.42]], [[R - 0.08, q - 1.42], [R - 0.02, q - 1.4], [R, q - 1.34], [R, q - 0.34], [R * 0.93, q - 0.16], [R * 0.76, q - 0.04], [R * 0.5, q], [0, q]]], { segs: 32 }), a = knob.down * Math.PI / 180;
    pin.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -way * Math.cos(a), -Math.sin(a)))); pin.translate(V0, 0, 0);
    const metal = merge([bar, pin]); metal.translate(0, way * S.barY, S.barZ);

    const add = (g, m, name) => { const x = new THREE.Mesh(g, m); x.name = name; x.castShadow = x.receiveShadow = true; x.userData.cut = true; group.add(x); }, id = `strap-${p.name}`;
    add(sk.shape(false, tile, tile), hide, id); add(sk.shape(true, ...CHAIN, way), chain, `${id}, chain`); add(metal, steel, `${id}, knob`);
  }

  return {
    async buildStrap({ leather, path, model, report, metals, M }) {
      const band = path(model), skin = await skins(THREE, report, leather(model), M), group = new THREE.Group(); group.name = 'strap';
      for (const f of band.failures) report.warnings.push(`strap: ${f}`);
      const { slope, tone, W, H } = paintChain(), made = [], tex = (data, colour) => { const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 1; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; made.push(t); return t; };
      const chain = skin.hide.clone(); chain.name = 'rubber, chain'; chain.map = tex(tone, true); chain.normalMap = tex(slope, false); chain.normalScale = new THREE.Vector2(1, 1); chain.onBeforeCompile = skin.hide.onBeforeCompile; chain.customProgramCacheKey = skin.hide.customProgramCacheKey; made.push(chain);
      for (const p of [band.short, band.long]) piece(p, band, { hide: skin.hide, chain, tile: skin.tile.hide, steel: metals.hand, group });
      return { group, dispose() { for (const m of made) m.dispose(); } };
    },
    /** The titanium folding clasp. The strap lies on it, so it lies on the skin itself. */
    buildBuckle: (kit) => folding(size).buildBuckle(kit, { rubber: true }),
  };
};
