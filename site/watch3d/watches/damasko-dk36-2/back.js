// The solid screwed back: a flat face with the engraving, a soft slope outside it, an upright rim and six key slots.
// Built as it is seen from behind (x to the right, 12 o'clock up, facing +Z) and turned half round Y, so nothing is
// mirrored. The engraving is real: every letter is a flat-bottomed cut in the face, with a wall round it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, roundPoly } from '../../kit/geo.js';
import { sansPath, sansWidth, onArc } from './glyphs.js';
import { letterD } from './case.js';
import { D } from './dims.js';

// NOT IN DIMS: how much larger the back is than D.backR and the figures read off back-flat.png say. The scale of that picture
// was set by D.backR 17.4, which the side picture cannot show (the lugs hide the back's widest place). Measured against the
// case on the maker's back picture: 20 mm between the lugs is 18.35 there, and the camera fitted to the lug holes and the
// 40 mm flank gives 1.08.
const K = 1.08;
// Heights are toward the wrist from the flank's lower edge, z = 0.
const FACE = -D.backZ, BACK_R = 18.7;
const RIM_Z = 1.25, WALL_Z = 1.84;      // NOT IN DIMS: the upright rim, side picture of the DA37 with BACK_R 18.7: 0.6 high
const FLAT_R = 15.5;                    // NOT IN DIMS: the flat face ends just outside the text, then slopes off [R]
const HALF = 1.05, SLOT_R = 16.75, FLOOR = 1.59;   // NOT IN DIMS: key slots 2.1 wide, their inner end, their floor [R]
const SLOT_C = SLOT_R + HALF, LIP = 0.035, NS = 12, NA = 22, NR = 9;

// The engraving [R], back-flat.png: each word's first and last angle, clockwise from 12 as seen from behind, fitted word by
// word to the picture. The text is centred on the back; its middle in that picture is at x 0.62, y 0.03 of the picture's mm.
const CAP = 1.33 * K, DOT = 0.25 * K;
const LINES = [
  { r: 12.7 * K, words: [['EDELSTAHL', 209.4, 254.6], ['60', 257.1, 265.1], ['HRC', 267.8, 283.6], ['•', 286.1], ['NICKELFREI', 288.6, 333], ['•', 335.6], ['STOSS-SICHER', 337.8, 397.5], ['•', 399.1], ['(m)', 401.7, 410.6], ['100', 413.2, 424.5], ['mT', 427, 438.3], ['•', 440.4], ['WD', 442.4, 454.6], ['10', 458, 465.6], ['BAR/100M', 468.3, 509.8]] },
  { r: 10.75 * K, words: [['SCHMIERSTOFFZELLE', 272.6, 376], ['•', 379.5], ['SAPHIRGLAS', 382.8, 443.3]] },
  { r: 8.78 * K, words: [['MADE', 306.4, 338], ['IN', 343.2, 353], ['GERMANY', 357.5, 414.2]] },
];
const NUMBER = { text: 'DK36.2.0008', wide: 11.3 * K, x: 0.15, y: -12.25 * K + 0.2 };   // the number on the maker's own picture
const EMBLEM = { tall: 4.0 * K, x: 0.05, y: -7.65 * K + 0.1 };
const BOLDER = 0.032 * CAP;             // [R] strokes 0.19 of the capitals' height: the regular weight, widened all round
const NEAR = 0.06 * CAP;               // [R] the steel left between two letters at the least
const DEPTH = 0.13, DRAFT = 0.03, SOFT = 0.014;    // [E] how deep the cutter went, how far its walls lean, the edge
const COARSE = 0.6;                      // the cut's floor is a little rougher: the same grain, larger

const mesh = (g, m, name, cast = false) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; return o; };
const lerp = (a, b, t) => a + (b - a) * t;
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };

/** Triangles by hand: points with normals and a shade, coordinates on the face in mm. */
class Heap {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  point(x, y, z, n, shade = 1) { this.p.push(x, y, z); this.n.push(...n); this.u.push(x / BRUSH_TILE, y / BRUSH_TILE); this.c.push(shade, shade, shade); return this.p.length / 3 - 1; }
  /** A flat piece at height z with holes in it. */
  flat(outer, holes, z, shade = 1, grain = 1) {
    const V = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outer, ...holes].flat(), at = all.map(p => { const i = this.point(p[0], p[1], z, [0, 0, 1], shade); this.u[2 * i] *= grain; this.u[2 * i + 1] *= grain; return i; });
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(outer), holes.map(V))) {
      const A = all[a], B = all[b], C = all[c], s = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (s >= 0) this.i.push(at[a], at[b], at[c]); else this.i.push(at[a], at[c], at[b]);
    }
  }
  geo(shaded) {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2));
    if (shaded) g.setAttribute('color', f(this.c, 3));
    g.setIndex(this.i); return g;
  }
}

/* ---------------------------------------------------------------- the engraving's outlines */

/** Catches what sansPath draws as closed lists of points, curves in six steps. */
class Outlines {
  constructor() { this.list = []; }
  moveTo(x, y) { this.list.push([[x, y]]); }
  lineTo(x, y) { this.list[this.list.length - 1].push([x, y]); }
  bezierCurveTo(a, b, c, d, x, y) { const l = this.list[this.list.length - 1], [u, v] = l[l.length - 1]; for (let i = 1; i <= 6; i++) { const t = i / 6, s = 1 - t; l.push([u * s * s * s + 3 * a * s * s * t + 3 * c * s * t * t + x * t * t * t, v * s * s * s + 3 * b * s * s * t + 3 * d * s * t * t + y * t * t * t]); } }
  closePath() { const l = this.list[this.list.length - 1]; const q = l.filter((p, i) => { const o = l[(i + l.length - 1) % l.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.004; }); this.list[this.list.length - 1] = q; }
}
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
/** Moves a closed outline by d to the left of its direction, corners kept. The cut lies on the left of every outline. */
function shift(p, d) {
  const n = p.length;
  return p.map((q, i) => {
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n], u = unit([q[0] - a[0], q[1] - a[1]]), v = unit([b[0] - q[0], b[1] - q[1]]), k = d / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [q[0] - (u[1] + v[1]) * k, q[1] + (u[0] + v[0]) * k];
  });
}
/** Takes out the small loops a widened outline makes in tight corners. */
function untie(p) {
  const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let i = 0; i < p.length; i++) for (let k = 7; k >= 2; k--) {
    const n = p.length; if (n < k + 4) continue;
    const a = p[i], b = p[(i + 1) % n], c = p[(i + k) % n], d = p[(i + k + 1) % n], s = X(a, b, c), t = X(a, b, d);
    if (s * t < 0 && X(c, d, a) * X(c, d, b) < 0) { const f = s / (s - t), q = [lerp(c[0], d[0], f), lerp(c[1], d[1], f)]; const gone = new Set(); for (let m = 1; m <= k; m++) gone.add((i + m) % n); const out = []; p.forEach((v, m) => { if (!gone.has(m)) out.push(v); if (m === i) out.push(q); }); return untie(out); }
  }
  return p;
}
const inside = (q, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** The smallest distance between two letters, the second one moved along by x. */
function between(A, B, x) {
  let least = 9;
  const from = (P, Q, dx) => { for (const p of P) for (const [u, v] of p) for (const q of Q) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], ex = b[0] - a[0], ey = b[1] - a[1], px = u + dx - a[0], py = v - a[1], t = Math.min(1, Math.max(0, (px * ex + py * ey) / (ex * ex + ey * ey || 1))); least = Math.min(least, Math.hypot(px - t * ex, py - t * ey)); } };
  from(A, B, -x); from(B, A, x);
  return least;
}

/** Every cut: { outer, holes }, the outer outline anticlockwise, what is left standing in it clockwise. */
function cuts() {
  const all = [];
  // A word of a given length: every letter's outline drawn flat, spaced evenly but never nearer than NEAR, then put in place.
  const word = (str, long, place, narrow = 1) => {
    const letters = [...str].map(c => { const o = new Outlines(); sansPath(o, c, CAP, undefined, { weight: 'regular' }); const l = o.list.map(p => untie(shift(p, -BOLDER)).map(q => [q[0] * narrow, q[1]])), xs = l.flat().map(p => p[0]); return { l, x0: Math.min(...xs), x1: Math.max(...xs), half: narrow * sansWidth(c, CAP, { weight: 'regular' }) / 2 }; });
    // the closest two neighbours may stand, found once
    const least = letters.slice(1).map((b, i) => { const a = letters[i]; let x = a.half + b.half - 0.4; while (between(a.l, b.l, x) < NEAR) x += 0.02; return x; });
    const spread = (t) => {
      const at = [0];
      for (let i = 1; i < letters.length; i++) at.push(at[i - 1] + Math.max(least[i - 1], letters[i - 1].half + letters[i].half + t));
      return { at, wide: at[at.length - 1] + letters[letters.length - 1].x1 - letters[0].x0 };
    };
    // too long even with its letters close together: set a little narrower, by 6 in 100 at most
    const close = spread(-0.12 * CAP).wide;
    if (close > long && narrow > 0.94) return word(str, long, place, Math.max(0.94, narrow * Math.min(0.995, long / close)));
    let lo = -0.4, hi = 0.6;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (spread(m).wide > long) hi = m; else lo = m; }
    const { at, wide } = spread(lo), from = -wide / 2 - letters[0].x0;
    letters.forEach(({ l }, i) => {
      const mid = from + at[i], put = l.map(p => p.map(q => place(mid + q[0], q[1], mid))), outer = put.filter(p => area(p) > 0).map(p => ({ outer: p, holes: [] }));
      for (const h of put) if (area(h) < 0) { const c = outer.find(o => inside(h[0], o.outer)); if (c) c.holes.push(h); }
      all.push(...outer);
    });
  };
  const disc = (x, y, r) => { const p = []; for (let i = 0; i < 28; i++) p.push([x + r * Math.cos(TAU * i / 28), y + r * Math.sin(TAU * i / 28)]); all.push({ outer: p, holes: [] }); };
  for (const L of LINES) for (const [t, a, b] of L.words) {
    if (b) word(t, (b - a) * DEG * L.r, onArc(L.r, (a + b) / 2)); else { const r = L.r + CAP / 2; disc(r * Math.sin(a * DEG), r * Math.cos(a * DEG), DOT); }
  }
  word(NUMBER.text, NUMBER.wide, (u, v) => [NUMBER.x + u, NUMBER.y + v]);
  // the emblem: an eight-sided frame and the D, the same shapes as the dial's (DRAWN.emblem), drawn clean
  const h = EMBLEM.tall / 2, eight = (a, c) => roundPoly([[c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c], [-a, -c], [-c, -a]].map(p => [p[0] * h + EMBLEM.x, p[1] * h + EMBLEM.y]), 0.12, 3);
  const letter = letterD(10), put = (l) => l.map(p => [p[0] * h * 1.15 + EMBLEM.x + 0.03, p[1] * h * 1.15 + EMBLEM.y]);
  const plate = eight(0.88, 0.515).reverse();
  all.push({ outer: eight(1, 0.585), holes: [plate] });
  all.push({ outer: put(letter.outer).reverse(), holes: [put(letter.eye)], on: plate });
  return all;
}

/** Cuts the letters into the face: returns the face with its holes and the cuts' walls and floors. */
function engrave(rim) {
  const list = cuts(), face = new Heap(), cut = new Heap(), lips = (p) => shift(p, -SOFT);
  // what stands at the face's height: all round, and inside letters
  face.flat(rim, list.filter(c => !c.on).map(c => lips(c.outer)), FACE);
  for (const c of list) for (const h of c.holes) face.flat(lips(h).reverse(), list.filter(o => o.on === h).map(o => lips(o.outer)), FACE);
  for (const c of list) {
    const foot = [c.outer, ...c.holes].map(p => shift(p, DRAFT));
    cut.flat(foot[0], foot.slice(1), FACE - DEPTH, 0.37, COARSE);
    [c.outer, ...c.holes].forEach((p, k) => {
      const n = p.length, rows = [lips(p), p, foot[k]], zs = [FACE, FACE - SOFT, FACE - DEPTH], shades = [0.9, 0.38, 0.16];
      const sideOf = (i) => { const a = p[i % n], b = p[(i + 1) % n]; return unit([a[1] - b[1], b[0] - a[0]]); };
      for (let i = 0; i < n; i++) {
        // round curves are shaded smooth, corners sharp
        const o = sideOf(i), a = sideOf(i + n - 1), b = sideOf(i + 1), mix = (m) => (m[0] * o[0] + m[1] * o[1] > 0.8 ? unit([m[0] + o[0], m[1] + o[1]]) : o), na = mix(a), nb = mix(b), j = (i + 1) % n, at = [];
        rows.forEach((r, q) => { const up = [0.8, 0.45, 0.2][q]; for (const [e, m] of [[i, na], [j, nb]]) at.push(cut.point(r[e][0], r[e][1], zs[q], unit([m[0], m[1], up]), shades[q])); });
        for (const q of [0, 2]) cut.i.push(at[q], at[q + 1], at[q + 2], at[q + 1], at[q + 3], at[q + 2]);
      }
    });
  }
  return { face: face.geo(false), cut: cut.geo(true) };
}

/* ---------------------------------------------------------------- the body of the back */

const slope = (r) => (r <= FLAT_R ? FACE : FACE - (FACE - WALL_Z) * ((r - FLAT_R) / (BACK_R - FLAT_R)) ** 2);
const EDGE = 0.1, H = HALF + LIP, OPEN = Math.hypot(SLOT_C, H), aOpen = Math.atan2(H, SLOT_C);
/** The section outside the flat face: down the slope, over the rim's soft edge and down the rim: [r, z, normal r, normal z]. */
const SECTION = (() => {
  const out = [], tilt = (r) => { const d = 2 * (FACE - WALL_Z) * (r - FLAT_R) / (BACK_R - FLAT_R) ** 2; return unit([d, 1]); };
  for (let i = 0; i <= NR; i++) { const r = lerp(FLAT_R, OPEN, i / NR); out.push([r, slope(r), ...tilt(r)]); }
  for (let i = 1; i <= 5; i++) { const r = lerp(OPEN, BACK_R - EDGE, i / 5); out.push([r, slope(r), ...tilt(r)]); }
  const a = [BACK_R - EDGE, slope(BACK_R - EDGE)], k = [BACK_R, slope(BACK_R)], b = [BACK_R, k[1] - EDGE], n = tilt(BACK_R - EDGE);
  for (let i = 1; i <= 3; i++) { const t = i / 3, s = 1 - t; out.push([a[0] * s * s + 2 * k[0] * s * t + b[0] * t * t, a[1] * s * s + 2 * k[1] * s * t + b[1] * t * t, ...unit([lerp(n[0], 1, t), lerp(n[1], 0, t)])]); }
  out.push([BACK_R, RIM_Z, 1, 0]);
  return out;
})();
const onSlope = (r) => { if (r <= BACK_R - EDGE) return slope(r); for (let i = 1; i < SECTION.length; i++) if (r <= SECTION[i][0]) { const a = SECTION[i - 1], b = SECTION[i]; return lerp(a[1], b[1], (r - a[0]) / (b[0] - a[0] || 1)); } return SECTION[SECTION.length - 2][1]; };

/** A grid with given normals: at(i, j) -> [x, y, z, nx, ny, nz, shade, u, v] (u, v in mm). */
function sheet(ni, nj, at, flip, shaded) {
  const N = [], S = [], g = gridGeo(ni, nj, (i, j, o) => { const q = at(i, j); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; N.push(q[3], q[4], q[5]); S.push(q[6], q[6], q[6]); }, (i, j, o) => { const q = at(i, j); o[0] = q[7] / BRUSH_TILE; o[1] = q[8] / BRUSH_TILE; }, { flip });
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(S, 3));
  return g;
}

function body() {
  const RUN = [0, 0.025, 0.05, 0.08, 0.11, 0.15, 0.3, 0.5, 0.75];      // close steps where a slot's edge goes over the rim
  const steel = [], slots = [], rim = [], n = D.notches;
  for (let k = 0; k < n; k++) {
    const c = TAU * k / n, sn = Math.sin(c), cs = Math.cos(c);
    const turn = (x, y) => [x * cs + y * sn, y * cs - x * sn];           // from beside a slot at 12 to its own place
    // over the slot: from the flat face out to its round inner end
    const over = (i, j) => { const f = j / NS, a = lerp(-aOpen, aOpen, f), p = Math.PI * (f - 0.5), A = [FLAT_R * Math.sin(a), FLAT_R * Math.cos(a)], B = [H * Math.sin(p), SLOT_C - H * Math.cos(p)]; return [lerp(A[0], B[0], i / NR), lerp(A[1], B[1], i / NR)]; };
    steel.push(sheet(NR + 1, NS + 1, (i, j) => { const [x, y] = over(i, j), r = Math.hypot(x, y), d = 2 * (FACE - WALL_Z) * Math.max(0, r - FLAT_R) / (BACK_R - FLAT_R) ** 2, m = unit([d * x / r, d * y / r, 1]), q = turn(x, y), w = turn(m[0], m[1]); return [...q, slope(r), ...w, m[2], 1, ...q]; }, true, false));
    for (let j = 0; j <= NS; j++) rim.push(turn(...over(0, j)));
    // from this slot to the next, down to the rim's upper edge; its sides run beside the slots
    const from = (r) => (r <= OPEN + 1e-6 ? aOpen : Math.asin(H / r));
    steel.push(sheet(SECTION.length, NA + 1, (i, j) => { const [r, z, nr, nz] = SECTION[i], h = from(r), a = c + lerp(h, TAU / n - h, j / NA), s = Math.sin(a), o = Math.cos(a); return [r * s, r * o, z, nr * s, nr * o, nz, 1, r * s, r * o + (i === SECTION.length - 1 ? 0.6 : 0)]; }, true, false));
    for (let j = 1; j < NA; j++) { const a = c + lerp(aOpen, TAU / n - aOpen, j / NA); rim.push([FLAT_R * Math.sin(a), FLAT_R * Math.cos(a)]); }
    // the slot's wall: in along one side, round the end and out along the other, its upper edge eased
    const way = [], far = Math.sqrt(BACK_R ** 2 - HALF ** 2);
    for (const f of RUN) way.push([-1, 0, lerp(far, SLOT_C, f)]);
    for (let i = 0; i <= 18; i++) { const p = Math.PI * (i / 18 - 0.5); way.push([Math.sin(p), -Math.cos(p), SLOT_C]); }
    for (const f of [...RUN].reverse()) way.push([1, 0, lerp(far, SLOT_C, f)]);
    let run = 0;
    slots.push(sheet(way.length, 5, (i, j) => {
      const [a, b, y0] = way[i], d = j === 0 ? H : HALF, x = a * d, y = y0 + b * d, top = onSlope(Math.min(BACK_R, Math.hypot(a * H, y0 + b * H))), z = j === 0 ? top : j === 1 ? Math.max(FLOOR, top - LIP) : lerp(Math.max(FLOOR, top - LIP), FLOOR, (j - 1) / 3), up = [0.75, 0.3, 0, 0, 0][j], m = unit([-a, -b, up]), q = turn(x, y), w = turn(m[0], m[1]);
      run = i * 0.18; return [...q, z, ...w, m[2], [1, 0.8, 0.62, 0.5, 0.4][j], run, z];
    }, false, true));
    // the narrow strip where that wall's eased edge ends at the rim
    for (const e of [-1, 1]) slots.push(sheet(2, 5, (i, j) => { const x = e * (i ? H : HALF), y = Math.sqrt(BACK_R ** 2 - x * x), top = onSlope(BACK_R), q = turn(x, y), w = turn(x / BACK_R, y / BACK_R); return [...q, j === 0 ? top : lerp(top - LIP, FLOOR, (j - 1) / 3), ...w, 0, 0.9, i * 0.04, j * 0.1]; }, e < 0, true));
    // its flat floor, out to the rim, and the rim below it
    slots.push(sheet(7, NS + 1, (i, j) => { const f = j / NS, p = Math.PI * (f - 0.5), x = HALF * Math.sin(p), y0 = SLOT_C - HALF * Math.cos(p), y = lerp(y0, Math.sqrt(BACK_R ** 2 - x * x), i / 6), q = turn(x, y); return [...q, FLOOR, 0, 0, 1, lerp(0.5, 1, Math.min(1, i / 3)), ...q]; }, true, true));
    slots.push(sheet(2, NS + 1, (i, j) => { const x = H * (2 * j / NS - 1), y = Math.sqrt(BACK_R ** 2 - x * x), q = turn(x, y), w = turn(x / BACK_R, y / BACK_R); return [...q, i ? RIM_Z : FLOOR, ...w, 0, 0.9, q[0], q[1] + i * 0.3]; }, true, true));
  }
  // the rim's upper side, toward the case
  steel.push(lathe([[[17.2, RIM_Z], [BACK_R, RIM_Z]]], { segs: 180 }));
  return { steel, slots, rim };
}

export async function buildBack({ F, report }) {
  const group = new THREE.Group(), seen = new THREE.Group();
  group.name = 'back'; seen.name = 'as seen from behind'; seen.rotation.y = Math.PI;
  group.add(seen);
  const { steel, slots, rim } = body(), { face, cut } = engrave(rim.reverse());
  seen.add(mesh(merge([face, ...steel]), F.blast, 'back'), mesh(merge([cut, ...slots]), F.blastAO, 'engraving and key slots'));
  // dark behind the joint with the case
  seen.add(mesh(lathe([[[18.35, RIM_Z + 0.15], [18.35, 0.9]], [[18.35, RIM_Z - 0.06], [17.3, RIM_Z - 0.06]]], { segs: 160 }), F.seam, 'back joint'));
  let triangles = 0; group.traverse(o => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.back = { triangles };
  return { group };
}
