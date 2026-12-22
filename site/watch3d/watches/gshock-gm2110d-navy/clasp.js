// The GM-2110D's folding clasp, closed: the pressed cover with G-SHOCK cut into it, a pusher in each flank, and the two blades folded
// into it. The clasp links on either side are bracelet.js's. Pictures: ABTW is aBlogtoWatch's clasp (open one fold), TK Timekeepershop's
// 04 and 05 (closed), WT watchtrendz 04.
//
// Everything is built in the clasp's own frame (x, s, d): x across, s along the cover's pin line from its 12 end, d outwards from that
// line, away from the wrist. Skin.put() bends the frame round the arc of band.js. How it folds, read off ABTW and TK: the outer blade
// hangs on a pin through the cover near its 6 end, runs out under the clasp link at 12 to a hinge, and the inner blade comes back from
// there over the whole cover to the clasp link at 6.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea, roundPoly } from '../../kit/geo.js';
import { solveBand, BAND } from './band.js';
import { word, STYLE } from './letters.js';

// NOT IN DIMS: figures of the clasp alone, mm. s is counted from the cover's 12 end.
const OUT = 2.35, RIM = -2.35;       // [R] the cover's face and its flanks' rim from the pin line: 4.7 deep (TK 05, against the link's 3.3)
const T = 0.7, C = 0.12;             // [E] the skin; the polished chamfer on its rims
const FOLD = 1.4;                    // [R] outer radius between face and flank (TK 04)
const END = 30.7, BOW = 1.0;         // [R] a flank's length; the 6 end stands out this much more in its middle (ABTW, TK 04, WT: 0.85 to 1.1)
const ROUND = [1.3, 2.3];            // [R] the flank's corners on the wrist side, at 12 and at 6 (TK 05)
const HOLES = { s: [2.0, 4.6, 7.3, 25.3], d: -0.35, r: 0.53, pin: [0, 3] };   // [R] three pictures agree within 0.4; a pin's end shows in the outer two
const PUSH = { s: 18.25, d: -0.45, len: 7.2, wide: 1.6, out: 0.95 };          // [R] ABTW, TK 04, WT
const NAME = { s: 26.95, cap: 1.75, wide: 15.6, deep: 0.15, lean: 0.05 };     // [R] ABTW; depth and lean [E]
const BLADE = { half: 8.6, t: 0.5, rib: 4.1, ribHalf: 1.15, ribUp: 0.55 };    // [R] ABTW: width, ribs' middles and width; sheet and height [E]
const HINGE = { s: -11.2, r: 1.0 };                                           // [R] TK 04: 11 past the cover
const FOOT = { s: 30.05, d: -1.85, r: 0.75 };                                  // [E] the inner blade's hinge on the clasp link at 6

const HALF = BAND.coverW / 2, FLAT = HALF - FOLD, SPLIT = 3.8, H = Math.SQRT1_2;
const lin = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const end = (x) => END + BOW * (1 - (x / HALF) ** 2);
/** Middle of the folded pair of blades: deep in the cover, out over the clasp link at 12, down to the foot at 6. */
const mid = (s) => {
  const k = 0.0064, t = Math.min(1, Math.max(0, (s - 24) / (FOOT.s - 24)));
  if (s < 0) return -1.07 - k * 196 + 28 * k * s;
  return -1.07 - k * Math.max(0, 14 - s) ** 2 - 0.5 * t * t * (3 - 2 * t);
};

/** Collects one mesh. Vertices are [x, s, d, nx, ns, nd] and, on a fold, the way along the skin for the grain; triangles are turned to face the way their normals do. */
class Skin {
  constructor(arc) { this.arc = arc; this.p = []; this.n = []; this.t = []; this.c = []; this.i = []; }
  put(list, tris, grey = 1, side = false) {
    const o = this.p.length / 3, { c, h0 } = this.arc, R = BAND.coverR;
    for (const [x, s, d, nx, ns, nd, v = side ? d : x] of list) {
      const h = h0 - s / R, sn = Math.sin(h), cs = Math.cos(h);
      this.p.push(x, c[0] - (R + d) * sn, c[1] + (R + d) * cs);
      this.n.push(nx, ns * cs - nd * sn, ns * sn + nd * cs);
      this.t.push(s / BRUSH_TILE, v / BRUSH_TILE); this.c.push(grey, grey, grey);
    }
    const at = (k) => this.p.slice((o + k) * 3, (o + k) * 3 + 3), nor = (k) => this.n.slice((o + k) * 3, (o + k) * 3 + 3);
    for (const [a, b, q] of tris) {
      const A = at(a), f = cross(less(at(b), A), less(at(q), A)), m = [nor(a), nor(b), nor(q)], w = f.reduce((v, k, i) => v + k * (m[0][i] + m[1][i] + m[2][i]), 0);
      if (Math.abs(w) > 1e-12) this.i.push(o + a, o + (w > 0 ? b : q), o + (w > 0 ? q : b));
    }
  }
  grid(rows, grey, side) {
    const w = rows[0].length, tris = [];
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) { const a = i * w + j; tris.push([a, a + 1, a + w + 1], [a, a + w + 1, a + w]); }
    this.put(rows.flat(), tris, grey, side);
  }
  /** A filled outline with holes; at(a, b) makes each point a vertex. */
  fill(outline, holes, at, grey, side) {
    const v = (l) => l.map(p => new THREE.Vector2(...p));
    this.put([outline, ...holes].flat().map(p => at(...p)), THREE.ShapeUtils.triangulateShape(v(outline), holes.map(v)), grey, side);
  }
  /** The same with every edge longer than most cut in half, again and again: across a long triangle the grain would not follow the bend. */
  fine(outline, holes, at, grey, side, most = 1.8) {
    const v = (l) => l.map(p => new THREE.Vector2(...p)), pts = [outline, ...holes].flat(), todo = THREE.ShapeUtils.triangulateShape(v(outline), holes.map(v)), done = [], cut = new Map();
    while (todo.length) {
      const t = todo.pop(), long = [0, 1, 2].map(i => Math.hypot(pts[t[i]][0] - pts[t[(i + 1) % 3]][0], pts[t[i]][1] - pts[t[(i + 1) % 3]][1])), i = long.indexOf(Math.max(...long));
      if (long[i] <= most) { done.push(t); continue; }
      const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], key = Math.min(a, b) + ',' + Math.max(a, b);
      if (!cut.has(key)) cut.set(key, pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]) - 1);
      todo.push([a, cut.get(key), c], [cut.get(key), b, c]);
    }
    this.put(pts.map(p => at(...p)), done, grey, side);
  }
  /** Flat facets between two closed loops of [x, s, d]; way(m) says which side they face. */
  facets(A, B, way, grey) {
    for (let i = 0; i < A.length; i++) {
      const j = (i + 1) % A.length, q = [A[i], A[j], B[j], B[i]];
      let n = unit(cross(less(q[2], q[0]), less(q[3], q[1])));
      const w = way(q[0], q[1]);
      if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0) n = n.map(k => -k);
      this.put(q.map(p => [...p, ...n]), [[0, 1, 2], [0, 2, 3]], grey);
    }
  }
  /** A round bar across the clasp, its ends chamfered; eye: a pin's end shows in them; round: the mesh its round belongs to. */
  bar(x0, x1, s, d, r, { grey = 1, eye = false, round = this } = {}) {
    const a = lin(0, 2 * Math.PI, 24), k = 0.1, ring = (x, q, nx, nr) => a.map(t => [x, s + q * Math.cos(t), d + q * Math.sin(t), nx, nr * Math.cos(t), nr * Math.sin(t)]);
    round.grid([ring(x0 + k, r, 0, 1), ring(x1 - k, r, 0, 1)], grey);
    for (const [x, g] of [[x0, -1], [x1, 1]]) {
      this.grid([ring(x - g * k, r, g * H, H), ring(x, r - k, g * H, H)], grey);
      const hole = eye ? r * 0.55 : 0;
      this.grid([ring(x, r - k, g, 0), ring(x, hole, g, 0)], grey);
      if (eye) { this.grid([ring(x, hole, 0, -1), ring(x - g * 0.25, hole, 0, -1)], 0.15); this.grid([ring(x - g * 0.2, hole * 0.75, g, 0), ring(x - g * 0.2, 0, g, 0)], 0.9); this.grid([ring(x - g * 0.25, hole, g, 0), ring(x - g * 0.25, 0, g, 0)], 0.1); }
    }
  }
}

const ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
const circle = (s, d, r, n = 28) => lin(0, 2 * Math.PI, n).slice(1).map(t => [s + r * Math.cos(t), d + r * Math.sin(t)]);

/** The cover: outer and inner skin, the rim round both, the lettering, the holes. */
function cover(satin, bright, matt) {
  const xs = lin(-FLAT, FLAT, 18), turn = lin(0, Math.PI / 2, 8), sA = NAME.s - 1.2, sB = NAME.s + 1.2, low = [...lin(0, sA, 17).slice(1), sB];
  const rows = (x) => [C, ...low, end(x) - C];
  const text = word('G-SHOCK', { ...STYLE.mark, cap: NAME.cap, fit: NAME.wide }).map(({ outer, holes }) => ({ outer: ccw(outer), holes: holes.map(ccw) })).map(l => ({ outer: l.outer.map(([x, y]) => [x, NAME.s + y]), holes: l.holes.map(h => h.map(([x, y]) => [x, NAME.s + y])) }));
  const at = (deep) => (x, s) => [x, s, OUT - deep, 0, 0, 1];

  // the face, with a patch left open for the lettering
  const face = (deep, way, S, grey, skip) => {
    const all = rows(0).map((_, i) => xs.map(x => [x, rows(x)[i], OUT - deep, 0, 0, way])), k = low.length;
    if (skip) { S.grid(all.slice(0, k), grey); S.grid(all.slice(k), grey); } else S.grid(all, grey);
  };
  face(0, 1, satin, 1, true); face(T, -1, bright, 0.35, false);
  satin.fill([...xs.map(x => [x, sA]), ...xs.slice().reverse().map(x => [x, sB])], text.map(l => l.outer), at(0), 1);
  for (const { outer, holes } of text) {
    const floor = insetPoly(outer, NAME.lean), pegs = holes.map(h => insetPoly(h, -NAME.lean));
    matt.fill(floor, pegs, at(NAME.deep), 1);
    for (const h of holes) satin.fill(h, [], at(0), 1);
    for (const [top, foot, g] of [[outer, floor, 1], ...holes.map((h, i) => [h, pegs[i], -1])]) bright.facets(top.map(p => [...p, OUT]), foot.map(p => [...p, OUT - NAME.deep]), (p, q) => [-(q[1] - p[1]) * g, (q[0] - p[0]) * g, 0], 0.55);
  }

  // the outline: points with the skin's normal n, the way out of the metal e (en: the same, exact, for the light)
  const loop = [], add = (x, s, d, n, e, en = e) => loop.push({ p: [x, s, d], n, e, en });
  const across = (g, a) => (a === null ? null : { x: g * (FLAT + FOLD * Math.sin(a)), d: OUT - FOLD + FOLD * Math.cos(a), n: [g * Math.sin(a), 0, Math.cos(a)], t: [Math.cos(a), 0, -g * Math.sin(a)] });
  const flat = (x) => ({ x, d: OUT, n: [0, 0, 1], t: [1, 0, 0] });
  const path = [...turn.slice(1).reverse().map(a => across(1, a)), ...xs.slice().reverse().map(flat), ...turn.slice(1).map(a => across(-1, a))];
  const edge = [];                                              // a flank's own outline in (s, d), from the fold at 12 round to the fold at 6
  for (const d of lin(OUT - FOLD, RIM + ROUND[0], 3).slice(0, -1)) edge.push([0, d, -1, 0]);
  for (const t of lin(Math.PI, 1.5 * Math.PI, 8)) edge.push([ROUND[0] + ROUND[0] * Math.cos(t), RIM + ROUND[0] + ROUND[0] * Math.sin(t), Math.cos(t), Math.sin(t)]);
  for (const s of lin(ROUND[0], END - ROUND[1], 20).slice(1, -1)) edge.push([s, RIM, 0, -1]);
  for (const t of lin(1.5 * Math.PI, 2 * Math.PI, 10)) edge.push([END - ROUND[1] + ROUND[1] * Math.cos(t), RIM + ROUND[1] + ROUND[1] * Math.sin(t), Math.cos(t), Math.sin(t)]);
  edge.push([END, OUT - FOLD, 1, 0]);
  for (const [s, d, es, ed] of edge) add(HALF, s, d, [1, 0, 0], [0, es, ed]);
  for (const q of path.slice(1, -1)) { const f = -2 * BOW * q.x / HALF ** 2 * q.t[0]; add(q.x, end(q.x), q.d, q.n, [0, 1, 0], unit([-f * q.t[0], 1, -f * q.t[2]])); }
  for (const [s, d, es, ed] of edge.slice().reverse()) add(-HALF, s, d, [-1, 0, 0], [0, es, ed]);
  for (const q of path.slice(1, -1).reverse()) add(q.x, 0, q.d, q.n, [0, -1, 0]);
  loop.push(loop[0]);
  const ring = (deep, back, f) => loop.map(q => [...[0, 1, 2].map(i => q.p[i] - back * q.e[i] - deep * q.n[i]), ...unit(f(q))]), sum = (g) => (q) => q.en.map((v, i) => v + g * q.n[i]);
  bright.grid([ring(0, C, sum(1)), ring(C, 0, sum(1))]);
  bright.grid([ring(C, 0, sum(0)), ring(T - C, 0, sum(0))]);
  bright.grid([ring(T - C, 0, sum(-1)), ring(T, C, sum(-1))]);

  for (const g of [1, -1]) {
    // the folds
    for (const [deep, way, S, grey] of [[0, 1, satin, 1], [T, -1, bright, 0.35]]) S.grid(turn.map(a => { const q = across(g, a); return rows(q.x).map(s => [q.x - deep * q.n[0], s, q.d - deep * q.n[2], way * q.n[0], 0, way * q.n[2], g * (FLAT + FOLD * a)]); }), grey);
    // the flank, flat, its holes and the pusher's slot
    const skin = [...edge.map(([s, d, es, ed]) => [s - C * es, d - C * ed]), ...low.slice().reverse().map(s => [s, OUT - FOLD])], x = g * HALF, l = PUSH.len / 2 + 0.15, w = PUSH.wide / 2 + 0.15;
    const slot = ccw(roundPoly([[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, b]) => [PUSH.s + a, PUSH.d + b]), 0.3, 4).flatMap((p, i, q) => { const b = q[(i + 1) % q.length], n = Math.ceil(Math.hypot(b[0] - p[0], b[1] - p[1]) / 1.2) || 1; return lin(0, 1, n).slice(0, -1).map(t => [p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t]); })), cuts = [...HOLES.s.map(s => circle(s, HOLES.d, HOLES.r)), slot], wide = cuts.map(q => insetPoly(q, -C)), put = (q, deep) => q.map(([s, d]) => [x - g * deep, s, d]);
    satin.fine(skin, wide, (s, d) => [x, s, d, g, 0, 0, g * (FLAT + FOLD * Math.PI / 2 + OUT - FOLD - d)]);
    bright.fine(skin, [], (s, d) => [x - g * T, s, d, -g, 0, 0], 0.35);
    cuts.forEach((q, i) => {
      const inwards = (a, b) => [0, -(b[2] - a[2]), b[1] - a[1]], deep = T - 0.03;
      if (i < HOLES.s.length) {
        const ring = (r, dx, nx, nr) => lin(0, 2 * Math.PI, 28).map(t => [x - g * dx, HOLES.s[i] + r * Math.cos(t), HOLES.d + r * Math.sin(t), g * nx, -nr * Math.cos(t), -nr * Math.sin(t)]);
        bright.grid([ring(HOLES.r + C, 0, H, H), ring(HOLES.r, C, H, H)]);
        bright.grid([ring(HOLES.r, C, 0, 1), ring(HOLES.r, deep, 0, 1)], 0.12);
      } else {
        bright.facets(put(wide[i], 0), put(q, C), (a, b) => { const v = inwards(a, b); return [g * Math.hypot(...v), v[1], v[2]]; });
        bright.facets(put(q, C), put(q, deep), inwards, 0.12);
      }
      bright.fill(q, [], (s, d) => [x - g * deep, s, d, g, 0, 0], 0.05);
      if (HOLES.pin.includes(i)) bright.fill(circle(HOLES.s[i], HOLES.d, 0.36, 20), [], (s, d) => [x - g * 0.3, s, d, g, 0, 0], 0.9);
    });
    pusher(bright, g);
  }
}

/** A pusher: a steel tongue with a bowed edge, out of its slot in the flank. */
function pusher(S, g) {
  const k = 0.18, root = HALF - 0.5, side = HALF - 0.1, l = PUSH.len / 2, up = PUSH.out + 0.1, R = (l * l + up * up) / (2 * up), a = Math.asin(l / R), w = PUSH.wide / 2;
  const pts = [[-l, root, -1, 0], [-l, side, -1, 0], ...lin(-a, a, 28).map(t => [R * Math.sin(t), side + up - R * (1 - Math.cos(t)), Math.sin(t), Math.cos(t)]), [l, side, 1, 0], [l, root, 1, 0]];
  const row = (d, back, nd) => pts.map(([s, x, ns, nx]) => [g * (x - back * nx), PUSH.s + s - back * ns, PUSH.d + d, ...unit([g * nx, ns, nd])]);
  S.grid([row(k - w, 0, 0), row(w - k, 0, 0)]);
  for (const way of [1, -1]) {
    S.grid([row(way * (w - k), 0, way), row(way * w, k, way)]);
    S.fill(pts.map(([s, x, ns, nx]) => [PUSH.s + s - k * ns, g * (x - k * nx)]), [], (s, x) => [x, s, PUSH.d + way * w, 0, 0, way]);
  }
}

/** A piece of blade between x0 and x1, s0 and s1, on the line o(s), with ribs pressed towards the wrist from rib[0] to rib[1]; open: ends that run on. */
function plate(S, { x0, x1, s0, s1, o, rib = null, open = [false, false], grey = 1 }) {
  const { t, rib: at, ribHalf: r, ribUp } = BLADE, k = 0.1;
  const bump = (x, s) => {
    if (!rib) return 0;
    const q = Math.hypot(Math.abs(x) - at, s - Math.min(rib[1] - r, Math.max(rib[0] + r, s))) / r;
    return q < 1 ? ribUp * (1 - q * q) ** 2 * (1 + q * q * 0.9) : 0;
  };
  const f = (x, s) => o(s) - bump(x, s), e = 1e-3, near = rib ? lin(-1.05, 1.05, 22).map(v => v * r) : [];
  const xs = [...new Set([x0 + k, ...lin(x0 + k, x1 - k, 4), ...near.flatMap(v => [at + v, -at + v]), x1 - k])].filter(x => x >= x0 + k && x <= x1 - k).sort((a, b) => a - b);
  const c0 = s0 + (open[0] ? 0 : k), c1 = s1 - (open[1] ? 0 : k);
  const ss = [...new Set([...lin(c0, c1, Math.max(3, Math.round((s1 - s0) / 1.4))), ...(rib ? [rib[0], rib[1] - r].flatMap(v => lin(v, v + r, 12)) : [])])].filter(s => s >= c0 && s <= c1).sort((a, b) => a - b);
  for (const way of [1, -1]) {
    const v = (x, s) => [x, s, f(x, s) + way * t / 2, ...unit([(f(x + e, s) - f(x - e, s)) / -2 / e * way, (f(x, s + e) - f(x, s - e)) / -2 / e * way, way])];
    S.grid(ss.map(s => xs.map(x => v(x, s))), way > 0 ? grey * 0.8 : grey);
    for (const [x, g] of [[x0, -1], [x1, 1]]) S.grid(ss.map(s => [[x - g * k, s, o(s) + way * t / 2, g * H, 0, way * H], [x, s, o(s) + way * (t / 2 - k), g * H, 0, way * H]]), grey);
    for (const [s, g, on] of [[s0, -1, open[0]], [s1, 1, open[1]]]) if (!on) S.grid([[s - g * k, t / 2], [s, t / 2 - k]].map(([q, d]) => [x0 + k, x1 - k].map(x => [x, q, o(q) + way * d, 0, g * H, way * H])), grey);
  }
  for (const [x, g] of [[x0, -1], [x1, 1]]) S.grid(ss.map(s => [-1, 1].map(w => [x, s, o(s) + w * (t / 2 - k), g, 0, 0])), grey);
  for (const [s, g, on] of [[s0, -1, open[0]], [s1, 1, open[1]]]) if (!on) S.grid([-1, 1].map(w => [x0 + k, x1 - k].map(x => [x, s, o(s) + w * (t / 2 - k), 0, g, 0])), grey);
}

function blades(S, satin) {
  const b = BLADE.half, outer = (s) => mid(s) + 0.3, inner = (s) => mid(s) - 0.3, cut = HINGE.s + 2.6, lip = 0.15, foot = FOOT.s - 1.3, side = [[-b, -SPLIT - 0.1], [SPLIT + 0.1, b]], hd = mid(HINGE.s) + 0.4;
  // the outer blade: from its pin in the cover to the middle knuckle of the hinge
  plate(S, { x0: -b, x1: b, s0: cut + 0.6, s1: HOLES.s[3], o: outer, rib: [-6, 13.5], grey: 0.8 });
  plate(S, { x0: -SPLIT + 0.1, x1: SPLIT - 0.1, s0: HINGE.s, s1: cut + 0.6, o: outer, open: [false, true] });
  S.bar(-b, b, HOLES.s[3], HOLES.d, 0.72, { grey: 0.6 });
  S.bar(-HALF + T - 0.05, HALF - T + 0.05, HOLES.s[3], HOLES.d, 0.45, { grey: 0.6 });
  // the inner blade: from the hinge's two outer knuckles to the clasp link at 6
  plate(S, { x0: -b, x1: b, s0: cut + lip, s1: foot - lip, o: inner, rib: [-7.8, 14], open: [true, true] });
  for (const [x0, x1] of side) { plate(S, { x0, x1, s0: HINGE.s, s1: cut + lip, o: inner, open: [false, true] }); plate(S, { x0, x1, s0: foot - lip, s1: foot, o: inner, open: [true, false] }); }
  plate(S, { x0: -SPLIT - 0.1, x1: SPLIT + 0.1, s0: cut, s1: cut + lip, o: inner, open: [false, true] });
  plate(S, { x0: -SPLIT - 0.1, x1: SPLIT + 0.1, s0: foot - lip, s1: FOOT.s, o: inner, open: [true, false] });
  for (const [s, d, r] of [[HINGE.s, hd, HINGE.r], [FOOT.s, FOOT.d, FOOT.r]]) {
    for (const [x0, x1, eye] of [[-b, -SPLIT - 0.06, true], [-SPLIT + 0.06, SPLIT - 0.06, false], [SPLIT + 0.06, b, true]]) S.bar(x0, x1, s, d, r, { eye, round: satin });   // satin on ABTW
    S.bar(-SPLIT - 0.4, SPLIT + 0.4, s, d, r * 0.5, { grey: 0.5 });
  }
}

/** The folded blades must clear the links they lie on: least air between them and the 12 side's links, each taken as a round-ended bar. */
function air({ s12, clasp }) {
  const P = [...s12.pins, clasp.a], R = BAND.coverR, spots = [[HINGE.s, mid(HINGE.s) + 0.4, HINGE.r], ...lin(HINGE.s, -0.4, 12).map(s => [s, mid(s) + 0.3, BLADE.t / 2])];
  return Math.min(...spots.map(([s, d, r]) => {
    const h = clasp.h0 - s / R, y = clasp.c[0] - (R + d) * Math.sin(h), z = clasp.c[1] + (R + d) * Math.cos(h);
    return Math.min(...P.slice(1).map((b, i) => { const a = P[i], u = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((y - a[0]) * u[0] + (z - a[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2))); return Math.hypot(y - a[0] - t * u[0], z - a[1] - t * u[1]); })) - r - BAND.r;
  }));
}

export async function buildClasp({ F, report }) {
  const band = solveBand(), group = new THREE.Group(), satin = new Skin(band.clasp), bright = new Skin(band.clasp), matt = new Skin(band.clasp), gap = air(band);
  if (gap < 0.05 && report) report.warnings.push(`clasp: the folded blades have ${gap.toFixed(2)} mm of air over the links at 12`);
  cover(satin, bright, matt);
  blades(bright, satin);
  // the letters' floor: pressed and unpolished, dark beside the brushed face (ABTW)
  const floor = new THREE.MeshStandardMaterial({ color: 0x67686d, metalness: 0.7, roughness: 0.5 });
  for (const [name, S, material] of [['clasp cover, brushed', satin, F && F.brushed], ['clasp, polished', bright, F && F.edgeAO], ['clasp, letters', matt, floor]]) {
    const g = new THREE.BufferGeometry();
    for (const [key, a, n] of [['position', S.p, 3], ['normal', S.n, 3], ['uv', S.t, 2], ['color', S.c, 3]]) g.setAttribute(key, new THREE.Float32BufferAttribute(a, n));
    g.setIndex(S.i);
    const m = new THREE.Mesh(g, material || undefined);
    m.name = name;
    group.add(m);
  }
  return { group, dispose() { floor.dispose(); group.children.forEach(m => m.geometry.dispose()); } };
}
