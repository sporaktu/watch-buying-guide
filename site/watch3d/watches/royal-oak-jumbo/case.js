// The mid-case with its lugs, the lug screws, the crown. Nothing here moves.
//
// The Royal Oak's look is flat satin faces that meet mirror bevels in razor edges, so every face is built with its own exact
// normals and nothing is smoothed across an edge. One list of heights along the case (YS, then the lug's rows) feeds the top,
// the bevel, the flank and the underside, so neighbours share their edge points and no crack can show.
// The finishes, one mesh each: satin (top, flanks, crown), mirror (bevels, lug ends, notches, crown boss), blasted (underside,
// the bevel below the flank, crown's end), white gold (lug screws).
// Seams: inside r 15.2 a plain wall; the bezel's gasket stands on caseTop; the case back closes caseUnder from below.
//
// Skin (the surface builder), greyed() and slotted() are shared with bezel.js.
// Marks: [R] measured on a picture, [E] estimated.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE } from '../../kit/geo.js';
import { D, DEG, lugTop, lugUnder, flankX, chamferW } from './dims.js';
import { BAND, studWidth, studApart } from './band.js';
import { MONOGRAM } from './ap-letters.js';

// NOT IN DIMS: the lug's end is not flat but a round of this radius, upright at its top edge [R] gold-side-crown-ap-1: 0.23 of bow on 2.36
const END_R = 3.1;
// NOT IN DIMS: a blasted bevel between flank and underside, from nothing at the upright edge to this at the fold and on down the lug.
// Height [R] gold-side-crown-ap-1 (0.24 to 0.3), width [E] from xt-back-rotor-sjx-1
const LOW_H = 0.22, LOW_W = 0.3;
// NOT IN DIMS: height of the lug screws [R] gold-side-crown-ap-1: 0.7 to 0.77, where dims has 0.45
const SCREW_Z = 0.7;
const SCREW_HOLE = 0.81, SCREW_SLOT = 0.45;            // [R] the same picture
const SCREW_TURN = [[97, 62], [81, 118]];              // [E] the slots' chance angles: [crown side 12, 6], [other side 12, 6]
const NOTCH_AIR = 0.03;                                // [E] between a stud and the notch's side
const NOTCH_UNDER_Y = 20.08;                           // [R] xt-back-rotor-sjx-1: on the underside the notch ends just past the fold
const IN_R = 15.2;

// Crown. The points are trimmed by a turned cylinder (crownR), the end by a flat bevel on each side and a shallow cone.
const CR = { edge: 22.42, faceR: 2.0, back: 0.86, stemR: 1.5, dome: 8, round: 0.06, cut: 0.12 }; // [R] edge, faceR, back; the rest [E]
const AP_H = 1.75, AP_BASE = -0.82;                    // [R] height of the monogram, and its foot from the crown's axis

const lerp = (a, b, t) => a + (b - a) * t;
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Collects faces with exact normals into one geometry. A vertex is [point, normal, [u, v] in mm with u along the grain, grey]. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  vertex([p, n, uv = [0, 0], c = 1]) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]);
    this.U.push(uv[0] / BRUSH_TILE, uv[1] / BRUSH_TILE); this.C.push(c, c, c);
    return this.P.length / 3 - 1;
  }
  /** Wound to face its own normals, so a mirrored copy needs no care; a triangle without area is left out. */
  tri(a, b, c) {
    const { P, N } = this, e = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), f = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const n = cross(e, f);
    if (Math.hypot(...n) < 1e-9) return;
    const d = [0, 1, 2].reduce((s, k) => s + n[k] * (N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]), 0);
    if (d > 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }
  grid(rows) {
    const id = rows.map(r => r.map(v => this.vertex(v)));
    for (let i = 0; i + 1 < id.length; i++) for (let j = 0; j + 1 < id[i].length; j++) {
      this.tri(id[i][j], id[i + 1][j], id[i + 1][j + 1]); this.tri(id[i][j], id[i + 1][j + 1], id[i][j + 1]);
    }
    return this;
  }
  /** A flat face: an outline and holes as plane points, at(q) -> vertex. */
  flat(outline, holes, at) {
    const v2 = l => l.map(q => new THREE.Vector2(q[0], q[1]));
    const id = [outline, ...holes].flat().map(q => this.vertex(at(q)));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) this.tri(id[a], id[b], id[c]);
    return this;
  }
  /** Turned about an axis: at(r, h, angle) -> point, turn(nr, nh, angle) -> normal; rows of [r, h, nr, nh, grey]. */
  turned(rows, segs, at, turn, uv = () => [0, 0]) {
    return this.grid(rows.map(([r, h, nr, nh, c = 1]) => Array.from({ length: segs + 1 }, (_, j) => {
      const a = TAU * (j % segs) / segs, [x, y] = unit([nr, nh]);
      return [at(r, h, a), turn(x, y, a), uv(r, h, TAU * j / segs), c];
    })));
  }
  geometry() {
    const g = new THREE.BufferGeometry(), set = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    set('position', this.P, 3); set('normal', this.N, 3); set('uv', this.U, 2); set('color', this.C, 3);
    g.setIndex(this.I);
    return g;
  }
  mesh(mat, name) {
    const m = new THREE.Mesh(this.geometry(), mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** A copy of a material that takes the skin's greys. */
export function greyed(m) {
  if (!m || !m.clone) return m;
  const c = m.clone();
  c.vertexColors = true;
  return c;
}

/**
 * A slotted screw head: half its outline as [outer, inner, normal of the edge bevel] from one end of the slot round to the other
 * (the other half is the same turned), the slot along local x. put(p) and dir(n) take local points and directions to the watch.
 */
export function slotted(skin, half, { slot, cut, bevel, deep }, put, dir) {
  const w = slot / 2;
  for (const s of [1, -1]) {
    const v = (x, y, z, n, c) => [put([s * x, s * y, z]), dir([s * n[0], s * n[1], n[2]]), [0, 0], c];
    skin.flat(half.map(h => h.inner), [], ([x, y]) => v(x, y, 0, [0, 0, 1], 1));
    for (let i = 0; i + 1 < half.length; i++) {
      const a = half[i], b = half[i + 1], na = a.next || a.n, nb = b.n;
      skin.grid([[v(...a.outer, -bevel, na, 1), v(...b.outer, -bevel, nb, 1)], [v(...a.inner, 0, na, 1), v(...b.inner, 0, nb, 1)]]);
      const flat = ([x, y]) => unit([x, y, 0]);
      skin.grid([[v(...a.outer, -deep, flat(na), 0.02), v(...b.outer, -deep, flat(nb), 0.02)], [v(...a.outer, -bevel, flat(na), 0.3), v(...b.outer, -bevel, flat(nb), 0.3)]]);
    }
    const xo = half[0].outer[0], xi = half[0].inner[0], q = [0, -1, 0];
    skin.flat([[xo, -cut], [xo, -bevel], [xi, 0], [-xi, 0], [-xo, -bevel], [-xo, -cut]], [], ([x, z]) => v(x, w, z, q, z < -bevel - 1e-6 ? 0.06 : 0.4));
    skin.grid([[v(xo, 0, -cut, [0, 0, 1], 0.05), v(xo, w, -cut, [0, 0, 1], 0.05)], [v(-xo, 0, -cut, [0, 0, 1], 0.05), v(-xo, w, -cut, [0, 0, 1], 0.05)]]);
  }
}

// ---- the case's section lines -----------------------------------------------------------------------------------------

/** Slope of a line at y from one side: -1 comes up from below y, +1 goes on above it. */
const slope = (f, y, side) => side * (f(y + side * 1e-4) - f(y)) / 1e-4;
const lowT = (y) => Math.min(1, Math.max(0, (y - D.chamferStartY) / (D.underBendY - D.chamferStartY)));
/** The four long edges of one quarter of the case, as [x, y, z] at y: the bevel's inner and outer edge, the lower bevel's. */
const EDGE = {
  topIn: (y) => [flankX(y) - chamferW(y), y, lugTop(y)],
  topOut: (y) => [flankX(y), y, lugTop(y) - D.chamferDrop * chamferW(y)],
  lowOut: (y) => [flankX(y), y, lugUnder(y) + LOW_H * lowT(y)],
  lowIn: (y) => [flankX(y) - LOW_W * lowT(y), y, lugUnder(y)],
};
const flankN = (y, side) => unit([1, -slope(flankX, y, side), 0]);
const along = (f, y, side) => [0, 1, 2].map(k => slope(t => f(t)[k], y, side));
const topBevelN = (f) => (y, side) => { const n = unit(cross(along(f, y, side), [-1, 0, D.chamferDrop])); return n[0] < 0 ? n.map(v => -v) : n; };
const lowBevelN = (f) => (y, side) => { const n = unit(cross(along(f, y, side), [-LOW_W, 0, -LOW_H])); return n[0] < 0 ? n.map(v => -v) : n; };

const MID = span(0, D.cornerY, 12), SWEEP = [...span(D.cornerY, D.chamferStartY, 2), ...span(D.chamferStartY, D.bendY, 30).slice(1)];
const YS = [...MID, ...SWEEP.slice(1)];

// The lug's end: the round through its upper edge and its heel.
const END = (() => {
  const a = [D.lugEndY, lugTop(D.lugEndY)], b = [D.lugHeelY, lugUnder(D.lugHeelY)], c = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const h = Math.sqrt(END_R ** 2 - c * c / 4), ux = (b[0] - a[0]) / c, uz = (b[1] - a[1]) / c;
  const o = [(a[0] + b[0]) / 2 + uz * h, (a[1] + b[1]) / 2 - ux * h];   // its centre, inside the lug
  return { o, a0: Math.atan2(a[1] - o[1], a[0] - o[0]), a1: Math.atan2(b[1] - o[1], b[0] - o[0]) };
})();
/** Where a line f(y) = [x, y, z] running down the lug meets that round. */
function atEnd(f) {
  let lo = 21.5, hi = 25;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, p = f(m); if (Math.hypot(p[1] - END.o[0], p[2] - END.o[1]) < END_R) lo = m; else hi = m; }
  return f(lo);
}
const mix = (f, g, t) => (y) => { const a = f(y), b = g(y); return a.map((v, k) => lerp(v, b[k], t)); };
const ACROSS = [0, 1 / 3, 2 / 3, 1];                   // columns of the bevels
const TOP_END = ACROSS.map(t => atEnd(mix(EDGE.topIn, EDGE.topOut, t)));   // the upper bevel's cut end, inner to outer edge
const LOW_END = ACROSS.map(t => atEnd(mix(EDGE.lowOut, EDGE.lowIn, t)));   // the lower one's, outer to inner
const angleOf = (p) => Math.atan2(p[2] - END.o[1], p[1] - END.o[0]);
const onEnd = (a) => [END.o[0] + END_R * Math.cos(a), END.o[1] + END_R * Math.sin(a)];
const FLANK_END = span(angleOf(TOP_END[3]), angleOf(LOW_END[0]), 10).slice(1, -1).map(a => { const [y, z] = onEnd(a); return [flankX(y), y, z]; });
const END_ROWS = [...TOP_END, ...FLANK_END, ...LOW_END];   // the end face's outer border, from the top down
const ROWS = [0, 1];                                   // the lug is straight from the fold to its end, so its long edges have no points between

// ---- the notches: outline on the top face and the same carried through to the underside ---------------------------------
const NOTCH = (() => {
  const w = studWidth(0) / 2 + NOTCH_AIR, cx = studApart(0) / 2, R = BAND.studArc, long = (D.lugEndY - D.bendY) / Math.cos(D.lugAngle);
  const crest = long - BAND.notchLug, a = Math.asin(w / R);
  const top = span(-a, a, 20).map(t => {               // the rounded inner end, x rising
    const s = crest + R - R * Math.cos(t), y = D.bendY + s * Math.cos(D.lugAngle);
    return { x: cx + R * Math.sin(t), t, s, y, z: lugTop(y) };
  });
  const c = top[10], d = unit([0, NOTCH_UNDER_Y - c.y, lugUnder(NOTCH_UNDER_Y) - c.z]);
  const k = (D.lugHeelZ - D.caseUnder) / (D.lugHeelY - D.underBendY);
  for (const p of top) {                               // along d to the underside
    const g = (D.caseUnder + (p.y - D.underBendY) * k - p.z) / (d[2] - k * d[1]);
    p.y1 = p.y + g * d[1]; p.z1 = p.z + g * d[2];
  }
  return { top, d, x0: cx - w, x1: cx + w, long };
})();

function buildBody(satin, mirror, blast) {
  const n1 = [0, Math.sin(D.lugAngle), Math.cos(D.lugAngle)], under = unit([0, D.lugHeelZ - D.caseUnder, -(D.lugHeelY - D.underBendY)]);
  const lugY = (end) => ROWS.map(t => lerp(D.bendY, end[1], t));
  for (const sy of [1, -1]) for (const sx of [1, -1]) {
    const m = ([x, y, z]) => [sx * x, sy * y, z];
    const put = (p, n, uv, c = 1) => [m(p), m(n), uv, c];
    const side = (p) => [sy * p[1], p[2]];             // the flank's grain runs along the case

    // flank: the middle facet, the hollow sweep, and the lug's flat side with the hole for its screw
    for (const [ys, s0] of [[MID, 1], [SWEEP, 1]]) {
      const last = ys.length - 1;
      satin.grid(ys.map((y, i) => { const n = flankN(y, i === last ? -1 : s0); return [EDGE.lowOut(y), EDGE.topOut(y)].map(p => put(p, n, side(p))); }));
    }
    const lugN = flankN(D.bendY, 1);
    const lowY = [D.bendY, D.underBendY];
    const outline = [...lowY.map(EDGE.lowOut), LOW_END[0], ...FLANK_END.slice().reverse(), TOP_END[3], ...lugY(TOP_END[3]).slice(0, -1).reverse().map(EDGE.topOut)];
    const hole = span(0, TAU, 48).slice(0, -1).map(a => [D.lugScrewY + SCREW_HOLE * Math.cos(a), SCREW_Z + SCREW_HOLE * Math.sin(a)]);
    satin.flat(outline.map(p => [p[1], p[2]]), [hole], ([y, z]) => { const p = [flankX(y), y, z]; return put(p, lugN, side(p)); });

    // the mirror bevel above it: along the flat top, then down the lug from the same line at the fold
    const nIn = topBevelN(EDGE.topIn), nOut = topBevelN(EDGE.topOut), blend = (a, b, t) => unit(a.map((v, k) => lerp(v, b[k], t)));
    const flatPart = SWEEP.filter(y => y >= D.chamferStartY - 1e-9);
    mirror.grid(flatPart.map((y) => {
      const s = y > D.bendY - 1e-9 ? -1 : 1, a = nIn(y, s), b = nOut(y, s);
      return ACROSS.map(t => put(mix(EDGE.topIn, EDGE.topOut, t)(y), blend(a, b, t)));
    }));
    mirror.grid(ROWS.map(r => ACROSS.map((t, j) => {
      const y = lerp(D.bendY, TOP_END[j][1], r);
      return put(r === 1 ? TOP_END[j] : mix(EDGE.topIn, EDGE.topOut, t)(y), blend(nIn(D.bendY, 1), nOut(D.bendY, 1), t));
    })));

    // the blasted bevel below the flank
    const mIn = lowBevelN(EDGE.lowIn), mOut = lowBevelN(EDGE.lowOut);
    const low = (y, s) => ACROSS.map(t => put(mix(EDGE.lowOut, EDGE.lowIn, t)(y), blend(mOut(y, s), mIn(y, s), t)));
    blast.grid([...flatPart, D.underBendY].map(y => low(y, y > D.underBendY - 1e-9 ? -1 : 1)));
    blast.grid([...lowY.slice(1), null].map(y => ACROSS.map((t, j) => {
      const n = blend(mOut(D.underBendY, 1), mIn(D.underBendY, 1), t);
      return y === null ? put(LOW_END[j], n) : put(mix(EDGE.lowOut, EDGE.lowIn, t)(y), n);
    })));

    // the lug's end, either side of the notch
    const light = (i) => lerp(0.45, 0.12, i / (END_ROWS.length - 1));   // the first link stands close in front of it
    const endN = (p) => { const a = angleOf(p); return [0, Math.cos(a), Math.sin(a)]; };
    mirror.grid(END_ROWS.map((p, i) => [NOTCH.x1, p[0]].map(x => put([x, p[1], p[2]], endN(p), undefined, light(i)))));
    mirror.grid(END_ROWS.map((p, i) => [0, NOTCH.x0].map(x => put([x, p[1], p[2]], endN(p), undefined, light(i)))));
    // the notch's sides and its rounded inner wall
    const dark = (t) => lerp(0.2, 0.03, Math.min(1, t * 1.6));           // a stud fills it but for a hairline
    for (const [q, nx] of [[NOTCH.top[0], 1], [NOTCH.top[NOTCH.top.length - 1], -1]]) {
      mirror.grid(END_ROWS.map((p, i) => { const t = i / (END_ROWS.length - 1);
        return [0, 1].map(e => put([q.x, lerp(lerp(q.y, q.y1, t), p[1], e), lerp(lerp(q.z, q.z1, t), p[2], e)], [nx, 0, 0], undefined, dark(t)));
      }));
    }
    mirror.grid([0, 0.3, 0.65, 1].map(t => NOTCH.top.map((q) => {
      const tangent = [Math.cos(q.t), Math.sin(q.t) * Math.cos(D.lugAngle), -Math.sin(q.t) * Math.sin(D.lugAngle)];
      let n = unit(cross(tangent, NOTCH.d)); if (n[1] < 0) n = n.map(v => -v);
      return put([q.x, lerp(q.y, q.y1, t), lerp(q.z, q.z1, t)], n, undefined, dark(t));
    })));
  }

  // The faces that run across the case, whole, so that their grain is not mirrored at the middle.
  for (const sy of [1, -1]) {
    // sloping top: [x, distance down the slope]
    const right = ROWS.map((t, i) => i === ROWS.length - 1 ? TOP_END[0] : EDGE.topIn(lerp(D.bendY, TOP_END[0][1], t))).map(p => [p[0], (p[1] - D.bendY) / Math.cos(D.lugAngle)]);
    const notch = [[NOTCH.x1, NOTCH.long], ...NOTCH.top.slice().reverse().map(q => [q.x, q.s]), [NOTCH.x0, NOTCH.long]];
    const half = [...right, ...notch], fold = foldXs().slice(1, -1).map(x => [x, 0]);
    satin.flat([...fold, ...half, ...half.slice().reverse().map(([x, s]) => [-x, s])], [], ([x, s]) => {
      const y = D.bendY + s * Math.cos(D.lugAngle);
      return [[x, sy * y, D.caseTop - s * Math.sin(D.lugAngle)], [0, sy * n1[1], n1[2]], [sy * (D.bendY + s), x]];
    });
    // sloping underside: [x, y]
    const edge = [EDGE.lowIn(D.underBendY), LOW_END[3]].map(p => [p[0], p[1]]);
    const cut = [[NOTCH.x1, D.lugHeelY], ...NOTCH.top.slice().reverse().map(q => [q.x, q.y1]), [NOTCH.x0, D.lugHeelY]];
    const h2 = [...edge, ...cut];
    blast.flat([[0, D.underBendY], ...h2, ...h2.slice().reverse().map(([x, y]) => [-x, y])], [], ([x, y]) => [[x, sy * y, lugUnder(y)], [0, -sy * Math.abs(under[1]), -Math.abs(under[2])], [sy * y, x]]);
  }

  // The flat top, from the opening out to the bevels and the folds, darker where the bezel stands over it.
  const quarter = [...YS.map(EDGE.topIn).map(p => [p[0], p[1]]), ...foldXs().slice(foldXs().length / 2 | 0, -1).reverse().map(x => [x, D.bendY])];
  const rim = around(quarter);
  satin.grid(rim.map(([x, y]) => {
    const r1 = Math.hypot(x, y), ux = x / r1, uy = y / r1, rb = bezelR(Math.atan2(y, x));
    return [IN_R, rb - 0.5, rb - 0.1, rb + 0.12, rb + 0.4, rb + 0.8, rb + 1.4, 99].map((q) => {
      const r = Math.min(Math.max(q, IN_R), r1);
      return [[ux * r, uy * r, D.caseTop], [0, 0, 1], [uy * r, ux * r], shade(r - rb)];
    });
  }));
  // The flat underside.
  const below = around([...YS, D.underBendY].map(EDGE.lowIn).map(p => [p[0], p[1]]).concat([[0, D.underBendY]]));
  const ring = span(0, TAU, 240).slice(0, -1).map(a => [IN_R * Math.cos(a), IN_R * Math.sin(a)]);
  blast.flat(below.slice(0, -1), [ring], ([x, y]) => [[x, y, D.caseUnder], [0, 0, -1], [y, x]]);
  blast.turned([[IN_R, D.caseUnder, -1, 0], [IN_R, D.caseTop, -1, 0]], 240, (r, h, a) => [r * Math.cos(a), r * Math.sin(a), h], (nr, nh, a) => [nr * Math.cos(a), nr * Math.sin(a), nh]);
}
/** Points along the fold, left to right, ends included. */
function foldXs() { const x = D.bendX - D.chamferBend; return span(-x, x, 40); }
/** The whole border from its first quarter (3 o'clock to 12): a closed ring, its first point repeated at the end. */
function around(q) {
  const a = q, b = q.slice(0, -1).reverse().map(([x, y]) => [-x, y]), top = [...a, ...b];   // 3 o'clock over 12 to 9
  return [...top, ...top.slice(0, -1).reverse().map(([x, y]) => [x, -y])];
}
/** The bezel's outer edge at an angle. */
function bezelR(phi) {
  const half = D.bezelCorner * Math.sin(22.5 * DEG), sag = D.bezelMid - D.bezelCorner * Math.cos(22.5 * DEG), R = (half * half + sag * sag) / (2 * sag);
  const c = D.bezelMid - R, d = phi - Math.round(phi / (45 * DEG)) * 45 * DEG;
  return c * Math.cos(d) + Math.sqrt(R * R - (c * Math.sin(d)) ** 2);
}
/** Light left on the top at a distance outside the bezel's edge [R] steel-front-ap-hires-2: a soft shadow about 1 wide. */
function shade(d) {
  const K = [[-0.5, 0.12], [-0.1, 0.3], [0.12, 0.5], [0.4, 0.76], [0.8, 0.94], [1.4, 1]];
  if (d <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (d <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (d - K[i - 1][0]) / (K[i][0] - K[i - 1][0]));
  return 1;
}

/** The slotted screws in the lugs' flanks. They look along X while the flank toes in, so they sit deepest on the side of the fold. */
function buildLugScrews(white) {
  const face = flankX(D.lugScrewY + SCREW_HOLE) - 0.05, R = D.lugScrewR, bevel = 0.07, w = SCREW_SLOT / 2;
  const arc = (r) => { const a = Math.asin(w / r); return span(a, Math.PI - a, 28).map(t => [r * Math.cos(t), r * Math.sin(t)]); };
  const o = arc(R), n = arc(R - bevel), half = o.map((p, i) => ({ outer: p, inner: n[i], n: unit([p[0], p[1], R]) }));
  [1, -1].forEach((sx, i) => [1, -1].forEach((sy, j) => {
    const a = SCREW_TURN[i][j] * DEG, c = Math.cos(a), s = Math.sin(a);
    const dir = ([x, y, z]) => [sx * z, x * c - y * s, x * s + y * c];
    const at = (p, x0 = face) => { const q = dir(p); return [q[0] + sx * x0, q[1] + sy * D.lugScrewY, q[2] + SCREW_Z]; };
    slotted(white, half, { slot: SCREW_SLOT, cut: 0.35, bevel, deep: 0.5 }, at, dir);
    white.grid([0, 1].map(k => span(0, TAU, 48).map((t) => {     // the hole's wall, from the flank in
      const y = D.lugScrewY + SCREW_HOLE * Math.cos(t), z = SCREW_Z + SCREW_HOLE * Math.sin(t);
      return [[sx * (k ? face - 0.5 : flankX(y)), sy * y, z], [0, -sy * Math.cos(t), -Math.sin(t)], [0, 0], k ? 0.02 : 0.22];
    })));
    white.flat(span(0, TAU, 48).slice(0, -1).map(t => [SCREW_HOLE * Math.cos(t), SCREW_HOLE * Math.sin(t)]), [], ([y, z]) => [[sx * (face - 0.45), sy * (D.lugScrewY + y), SCREW_Z + z], [sx, 0, 0], [0, 0], 0.02]);
  }));
}

// ---- the crown, along X. Angles go round its axis from +Y towards +Z. ----------------------------------------------------
function buildCrown(satin, mirror, blast) {
  const h = D.crownFlats / 2, R = D.crownR, trim = Math.acos(h / R), Z = D.crownZ;
  const at = (r, x, a) => [x, r * Math.cos(a), Z + r * Math.sin(a)], out = (nr, nx, a) => [nx, nr * Math.cos(a), nr * Math.sin(a)];
  const back = (r) => D.crownX0 + CR.back * (r - h);                    // the turned cone at its inner end
  const cone = (D.crownX1 - CR.edge) / (R - CR.faceR), plane = (D.crownX1 - CR.edge) / (h - CR.faceR);
  const xs = (r) => span(back(r), CR.edge, 3);
  for (let k = 0; k < 6; k++) {
    const mid = (90 + 60 * k) * DEG, flat = span(-trim, trim, 14), point = span(trim, 60 * DEG - trim, 5);
    // satin flats and the turned strips between them, the grain along the axis
    satin.grid(flat.map(d => { const r = h / Math.cos(d); return xs(r).map(x => [at(r, x, mid + d), out(1, 0, mid), [x, h * Math.tan(d) + 3 * k]]); }));
    satin.grid(point.map(d => xs(R).map(x => [at(R, x, mid + d), out(1, 0, mid + d), [x, R * d + 3 * k + 1.4]])));
    // the cone behind, down to the flat back
    blast.grid([...flat, ...point.slice(1)].map((d) => { const r = d <= trim ? h / Math.cos(d) : R; return [h - 0.001, r].map(q => [at(q, back(q), mid + d), unit(out(CR.back, -1, mid + d))]); }));
    // the end: a mirror bevel on each flat, widest in its middle, running out at the points into a blasted cone
    const meet = (d) => (CR.faceR * (plane - cone)) / (plane * Math.cos(d) - cone);
    mirror.grid(flat.map(d => [Math.min(meet(d), h / Math.cos(d)), h / Math.cos(d)].map(r => [at(r, D.crownX1 - plane * (r * Math.cos(d) - CR.faceR), mid + d), unit(out(plane, 1, mid))])));
    blast.grid([...flat, ...point.slice(1)].map((d) => {
      const r1 = d <= trim ? Math.min(meet(d), h / Math.cos(d)) : R;
      return [CR.faceR, Math.max(r1, CR.faceR)].map(r => [at(r, D.crownX1 - cone * (r - CR.faceR), mid + d), unit(out(cone, 1, mid + d))]);
    }));
  }
  blast.turned([[1.2, D.crownX0, 0, -1], [h, D.crownX0, 0, -1]], 96, at, out);
  blast.turned([[D.crownBossR - 0.05, D.crownX1, 0, 1], [CR.faceR, D.crownX1, 0, 1]], 96, at, out);
  mirror.turned([[CR.stemR, 18.9, 1, 0, 0.12], [CR.stemR, D.crownX0 + 0.1, 1, 0, 0.12]], 64, at, out);   // the tube behind it
  // the boss: its wall, a small round, and a face that is flat but mirrors like a very shallow dome
  const B = D.crownBossR, X = D.crownBossX, rr = CR.round;
  mirror.turned([[B, D.crownX1 - 0.05, 1, 0, 0.25], [B, D.crownX1 + 0.12, 1, 0, 0.8], [B, X - rr, 1, 0, 1]], 128, at, out);
  const rim = B - rr, tip = Math.atan(rim / CR.dome);
  mirror.turned(span(0, 1, 5).map(t => { const a = (Math.PI / 2) * t; return [rim + rr * Math.cos(a), X - rr + rr * Math.sin(a), Math.cos(a * (1 - tip / (Math.PI / 2))), Math.sin(a * (1 - tip / (Math.PI / 2)))]; }), 128, at, out);
  // the monogram, cut in: letter x runs to 12 o'clock and letter y to the crystal, so it reads upright from the crown's side
  const shape = MONOGRAM[0].map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i] * AP_H, AP_BASE + l[i + 1] * AP_H]); return o; });
  const face = ([y, z]) => [[X, y, Z + z], unit([1, y / CR.dome, z / CR.dome])];
  mirror.flat(span(0, TAU, 128).slice(0, -1).map(a => [rim * Math.cos(a), rim * Math.sin(a)]), [shape[0]], face);
  shape.slice(1).forEach(l => mirror.flat(l, [], face));
  mirror.flat(shape[0], shape.slice(1), ([y, z]) => [[X - CR.cut, y, Z + z], [1, 0, 0], [0, 0], 0.16]);
  for (const l of shape) for (let i = 0; i < l.length; i++) {
    const a = l[i], b = l[(i + 1) % l.length], n = unit([0, a[1] - b[1], b[0] - a[0]]);   // the metal lies right of travel, so its wall looks left
    mirror.grid([[X, 0.5], [X - CR.cut, 0.1]].map(([x, c]) => [a, b].map(p => [[x, p[0], Z + p[1]], n, [0, 0], c])));
  }
}

export async function buildCase({ F, report }) {
  const satin = new Skin(), mirror = new Skin(), blast = new Skin(), white = new Skin(), group = new THREE.Group();
  buildBody(satin, mirror, blast);
  buildLugScrews(white);
  buildCrown(satin, mirror, blast);
  if (report && report.warnings) {
    if (Math.min(...NOTCH.top.map(q => q.y1)) < D.underBendY) report.warnings.push('case: a notch runs past the fold of the underside');
    const out = span(0, TAU, 24).some((a) => { const y = D.lugScrewY + SCREW_HOLE * Math.cos(a), z = SCREW_Z + SCREW_HOLE * Math.sin(a); return z > EDGE.topOut(y)[2] - 0.1 || z < EDGE.lowOut(y)[2] + 0.1; });
    if (out) report.warnings.push('case: a lug screw cuts one of the bevels');
  }
  const own = greyed(F.white);
  group.add(satin.mesh(F.brushedAO, 'case satin'), mirror.mesh(F.polishedAO, 'case mirror'), blast.mesh(F.blasted, 'case blasted'), white.mesh(own, 'lug screws'));
  return { group, dispose() { if (own && own.dispose) own.dispose(); } };
}
