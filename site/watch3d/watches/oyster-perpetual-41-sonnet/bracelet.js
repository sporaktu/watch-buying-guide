// The three-piece solid-link Oyster bracelet of the Oyster Perpetual 41: two halves (12 and 6 o'clock) of an end link and
// five links each, from band.js's solved loop (solveBand). The clasp, from pin N of one half to pin N of the other, is
// clasp.js's.
//
// A link is one rigid, straight piece of three bars (band.js says where each lies): two outer bars with screw k through
// them a quarter of the way along, and a centre bar half a link further on. Each bar is a rounded brick: a brushed top
// that rolls over into its ends, polished eased flanks (the outer rows on their outer edge, the centre row on both), and a
// dark flat face where it faces its neighbour across the 0.08 hairline. A dark slab inside every link shuts the hairlines and
// the end gaps, so no daylight shows. Every link is baked into world space and merged by material: three draw calls.
// The end link is a solid piece between the lugs: its top lies a hair under the lug tops, its shoulders stop short of the
// first link and its centre tab runs on and holds screw 0.
import * as THREE from '../../vendor/three.module.js';
import { extrude, merge, polyNormals, roundPoly } from '../../kit/geo.js';
import { BAND, bandWidth, rowsAt, barsOf, solveBand } from './band.js';
import { D, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = B.thicknessDown, P = B.pitch, GAP = B.endGap;

// NOT IN DIMS: estimates of this file, from the maker's bracelet pictures and the wrist pictures (no measure of the real part).
const ROLL_TOP = 0.85;      // radius of the roll from a bar's top into its end face
const ROLL_UNDER = 1.0;     // same corner on the wrist side; a quarter link from the screw, this lets the chain bend to 40 degrees
const LONG_CROWN = 0.12;    // a bar's top is this much lower at its ends than in the middle
const EDGE_OUTER = 0.34;    // polished eased edge of an outer-row bar on the bracelet's own edge
const EDGE_CENTRE = 0.30;   // polished bevel of the centre row, both sides
const EDGE_INNER = 0.12;    // the edge facing a neighbour across the hairline
const CROSS_CROWN = 0.03;   // crown across a bar's width
const ROD_R = 0.8;          // the screw's head and the rod through every pin
const ROD_PROUD = 0.05;     // the head stands this far out of the flank
const SLAB_HALF = 0.5;      // the dark slab inside a link is this thick each side of the screw line
const SLAB_MORE = 0.6;      // it runs this far past the first and last bar of the link
const END_IN = 14.3;        // the end link runs in to this |y|: 0.2 into the case wall (case.js, WALL_Y 14.5)
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const END_SIDE = 0.03;      // it runs this far into each lug's inner face, so no slit is left beside it

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** Paint a grey vertex colour on a geometry from fn(vertex index). */
function paint(g, fn) {
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const v = fn(k); c[3 * k] = c[3 * k + 1] = c[3 * k + 2] = v; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** Skin of an extrude cut in three by column: the polished strip on side A, the brushed middle, the polished strip on side B. */
function splitSkin(skin, cols) {
  const src = skin.index.array, parts = [[], [], []];
  const quads = src.length / 6, per = cols - 1;
  for (let q = 0; q < quads; q++) {
    const j = q % per, which = j === 0 ? 0 : j === per - 1 ? 2 : 1;
    for (let t = 0; t < 6; t++) parts[which].push(src[q * 6 + t]);
  }
  return parts.map((idx) => {
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv', 'color']) if (skin.attributes[name]) g.setAttribute(name, skin.attributes[name]);
    g.setIndex(idx);
    return g;
  });
}

/** Valley shade of a point on a bar's profile: darker on the roll beside a seam between two bar ends. */
function endShade(p, y0, y1) {
  const d = Math.min(p[0] - y0, y1 - p[0]);
  return 1 - 0.6 * Math.pow(Math.max(0, 1 - d / 1.3), 1.5);
}

/** Closed anticlockwise side profile of a bar from y0 to y1 (link frame, screw line z = 0). */
function barProfile(y0, y1) {
  const mid = (y0 + y1) / 2, half = (y1 - y0) / 2;
  const raw = [[y0, -DOWN, ROLL_UNDER]];
  for (let i = 1; i < 6; i++) raw.push([y0 + (y1 - y0) * i / 6, -DOWN, 0]);
  raw.push([y1, -DOWN, ROLL_UNDER], [y1, UP, ROLL_TOP]);
  for (let i = 5; i >= 1; i--) raw.push([y0 + (y1 - y0) * i / 6, UP, 0]);
  raw.push([y0, UP, ROLL_TOP]);
  const pts = roundPoly(raw, 0, 9);
  for (const p of pts) if (p[1] > 0) { const u = (p[0] - mid) / half; p[1] -= LONG_CROWN * u * u * (p[1] / UP); }
  return pts;
}

/**
 * One bar: profile pushed across x0(y)..x1(y). edgeA / edgeB are the eased edge of each side; polA / polB say whether that
 * side is the polished flank (true) or faces a neighbour and is dark (false). Pushes onto the brushed / polished / dark lists.
 */
function bar(poly, x0, x1, { edgeA, edgeB, polA, polB }, out) {
  const y0 = poly[0][0], y1 = poly.reduce((m, p) => Math.max(m, p[0]), -Infinity);
  const lo = poly.reduce((m, p) => Math.min(m, p[0]), Infinity);
  const n = poly.length;
  const mid = (lo + y1) / 2, width = x1(mid) - x0(mid);
  void y0;
  // Both edges must be eased by the same amount in kit/geo.js's extrude, so cut the skin once with the larger and take the
  // thinner side from a second, narrower ease: two extrudes would double the cost, so one ease is used, the bigger.
  const edge = Math.min(Math.max(edgeA, edgeB), width / 2 * 0.45);
  const e = extrude(poly, width, { edge, crown: CROSS_CROWN, nx: 4, x0, x1 });
  const cols = e.skin.attributes.position.count / (n + 1);
  const shade = poly.map((p) => endShade(p, lo, y1));
  paint(e.skin, (k) => shade[Math.floor(k / cols) % n]);
  const [sa, mid3, sb] = splitSkin(e.skin, cols);
  out.brushed.push(mid3);
  (polA ? out.polished : out.brushed).push(sa);
  (polB ? out.polished : out.brushed).push(sb);
  if (polA) out.polished.push(paint(e.capA, () => 0.9)); else out.dark.push(e.capA);
  if (polB) out.polished.push(paint(e.capB, () => 0.9)); else out.dark.push(e.capB);
}

/** A dark slab: the rectangle [ya, yb] x [-h, h] of the link frame pushed across x0(y)..x1(y). */
function slab(ya, yb, h, x0, x1, out) {
  const e = extrude([[ya, -h], [yb, -h], [yb, h], [ya, h]], x1(ya) - x0(ya), { edge: 0.001, x0, x1 });
  out.dark.push(e.skin, e.capA, e.capB);
}

/** The rod through a pin, across the bracelet at |x| <= half, with a slot in each head. Faces +Z of its own frame is not used. */
function rod(half, turn, out, segs = 14) {
  const len = 2 * half + 2 * ROD_PROUD;
  const cyl = new THREE.CylinderGeometry(ROD_R, ROD_R, len, segs, 1, false);
  cyl.rotateZ(Math.PI / 2);
  out.polished.push(paint(cyl, () => 1));
  for (const sg of [-1, 1]) {
    const slot = new THREE.BoxGeometry(0.06, 1.35, 0.2);
    slot.rotateX(turn);
    slot.translate(sg * (len / 2 + 0.0), 0, 0);
    out.dark.push(slot);
  }
}

function newOut() { return { brushed: [], polished: [], dark: [] }; }

/** Link k's geometry in its own frame (pin at the origin, +Y along the link, +Z outward). */
function linkGeometry(k, s0) {
  const out = newOut();
  const b = barsOf(0);
  const rowsAtY = (y) => rowsAt(bandWidth(s0 + y));
  const outerP = barProfile(b.outer[0] + GAP / 2, b.outer[1] - GAP / 2);
  const centreP = barProfile(b.centre[0] + GAP / 2, b.centre[1] - GAP / 2);
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? centreP : outerP;
    const x0 = (y) => rowsAtY(y)[i].x0, x1 = (y) => rowsAtY(y)[i].x1;
    if (i === 1) bar(poly, x0, x1, { edgeA: EDGE_CENTRE, edgeB: EDGE_CENTRE, polA: true, polB: true }, out);
    else bar(poly, x0, x1, { edgeA: i === 0 ? EDGE_OUTER : EDGE_INNER, edgeB: i === 2 ? EDGE_OUTER : EDGE_INNER, polA: i === 0, polB: i === 2 }, out);
  }
  slab(b.outer[0] - SLAB_MORE, b.centre[1] + SLAB_MORE, SLAB_HALF, (y) => rowsAtY(y)[0].x0 + 0.45, (y) => rowsAtY(y)[2].x1 - 0.45, out);
  const r = rowsAtY(0);
  rod(r[2].x1, (0.35 + 1.9 * k) % Math.PI, out);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// End link
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Side profiles of the end link in the watch's (y, z), for the 12 o'clock half. Laid out along the line a topGap under the lug
 * tops: s is the distance along it from screw 0, + outward. The top follows that line all the way.
 *   tab      - the centre: runs on to a quarter link past screw 0 and holds it, full link thickness round the screw
 *   shoulder - the two outer parts: stop a quarter link behind screw 0, facing the first link's outer bars
 */
function endLinkProfiles() {
  const depth = B.topGap + UP;
  const ys = [], ss = [];
  let prev = null, acc = 0;
  for (let y = END_IN - 0.4; y <= B.pinBaseY + 5; y += 0.02) {
    const q = underLugTop(y, depth);
    if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    ys.push(y); ss.push(acc); prev = q;
  }
  const interp = (xs, vs, x) => {
    let lo = 0, hi = xs.length - 1;
    if (x <= xs[0]) return vs[0];
    if (x >= xs[hi]) return vs[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
    return vs[lo] + (vs[hi] - vs[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
  };
  const sPin = interp(ys, ss, B.pinBaseY);
  const yOf = (s) => interp(ss, ys, s + sPin);
  const at = (s, v) => underLugTop(yOf(s), depth - v);           // point at s along the line, v above the screw line
  const floor = (y) => lugUnder(y) + END_FLOOR;
  const sIn = interp(ys, ss, END_IN) - sPin;
  const yb = 17.2;

  /** One piece ending at s = sEnd; `low` is how far below the screw line its underside goes at the end. */
  const piece = (sEnd, down) => {
    const top = at(sEnd, UP), bot = at(sEnd, -down), yEnd = bot[0];
    const raw = [];
    const under = (y) => {
      const lowZ = underLugTop(y, depth + down)[1];
      const w = smooth((y - yb) / Math.max(0.5, yEnd - yb));
      return floor(y) + (lowZ - floor(y)) * w;
    };
    const yIn = at(sIn, UP)[0];
    const nU = 14;
    for (let i = 0; i < nU; i++) { const y = yIn + (bot[0] - yIn) * i / nU; raw.push([y, under(y), 0]); }
    raw.push([bot[0], bot[1], ROLL_UNDER], [top[0], top[1], ROLL_TOP]);
    const nT = Math.ceil((sEnd - sIn) / 0.4);
    for (let i = 1; i <= nT; i++) { const p = at(sEnd + (sIn - sEnd) * i / nT, UP); raw.push([p[0], p[1], 0]); }
    return roundPoly(raw, 0, 9);
  };
  return {
    tab: piece(P / 4 - GAP / 2, DOWN),
    shoulder: piece(-P / 4 - GAP / 2, DOWN),
    pin: at(0, 0),
    slabTop: (y) => underLugTop(y, B.topGap + 0.9)[1],
    yIn: at(sIn, UP)[0],
    yEnd: at(P / 4 - GAP / 2, UP)[0],
  };
}

function endLinkGeometry(prof) {
  const out = newOut();
  const rows = rowsAt(B.widthLug);
  const xc = rows[1].x1, xo = D.lugGap / 2 + END_SIDE, xs = rows[2].x0;
  // Tab: the centre row, polished bevel both sides. Shoulders: brushed top, polished eased edge outside, dark against the tab.
  bar(prof.tab, () => -xc, () => xc, { edgeA: EDGE_CENTRE, edgeB: EDGE_CENTRE, polA: true, polB: true }, out);
  bar(prof.shoulder, () => -xo, () => -xs, { edgeA: EDGE_OUTER, edgeB: EDGE_INNER, polA: true, polB: false }, out);
  bar(prof.shoulder, () => xs, () => xo, { edgeA: EDGE_INNER, edgeB: EDGE_OUTER, polA: false, polB: true }, out);
  // A dark slab under the top between the three parts: the hairlines stay shut on the way down.
  const t0 = prof.yIn + 0.4, t1 = prof.yEnd - 0.4;
  const poly = [];
  const n = 10;
  for (let i = 0; i <= n; i++) { const y = t0 + (t1 - t0) * i / n; poly.push([y, prof.slabTop(y) - 0.8]); }
  for (let i = n; i >= 0; i--) { const y = t0 + (t1 - t0) * i / n; poly.push([y, prof.slabTop(y) - 0.1]); }
  poly.reverse();
  const e = extrude(poly, 2 * (xo - 0.5), { edge: 0.001 });
  out.dark.push(e.skin, e.capA, e.capB);
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------

/** Move a list of geometries by a matrix, cloning them (the 6 o'clock half is the 12 o'clock half turned about Z). */
function bake(list, m) { return list.map((g) => g.clone().applyMatrix4(m)); }

const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

export function buildBracelet({ M, report }) {
  const { L, failures, summary } = solveBand();
  const warn = [];
  if (report) {
    report.bracelet = summary;
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...failures.map(f => `bracelet: ${f}`));
  }
  const group = new THREE.Group();
  group.name = 'bracelet';
  const N = L.pins.length - 1;

  const lists = newOut();
  const half = (m) => {
    // end link
    for (const key of ['brushed', 'polished', 'dark']) lists[key].push(...bake(endOut[key], m));
    for (let k = 0; k < N; k++) {
      const mk = new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(0, L.pins[k][0], L.pins[k][1]).multiply(new THREE.Matrix4().makeRotationX(L.heading[k])));
      for (const key of ['brushed', 'polished', 'dark']) lists[key].push(...bake(linkOut[k][key], mk));
    }
  };
  const prof = endLinkProfiles();
  if (Math.hypot(prof.pin[0] - L.pins[0][0], prof.pin[1] - L.pins[0][1]) > 0.002) warn.push('the end link does not hold screw 0 where the loop starts');
  const endOut = endLinkGeometry(prof);
  // the end link's rod through screw 0
  {
    const r = rowsAt(B.widthLug);
    const mm = new THREE.Matrix4().makeTranslation(0, prof.pin[0], prof.pin[1]);
    const o = newOut();
    rod(r[2].x1, 0.9, o);
    for (const key of ['brushed', 'polished', 'dark']) endOut[key].push(...bake(o[key], mm));
  }
  const linkOut = [];
  for (let k = 0; k < N; k++) linkOut.push(linkGeometry(k, L.s[k]));
  half(new THREE.Matrix4());
  half(new THREE.Matrix4().makeRotationZ(Math.PI));

  const mats = { brushed: M && M.brushedAO, polished: M && M.polishedAO, dark: M && M.gasket };
  const names = { brushed: 'bracelet tops (brushed)', polished: 'bracelet flanks, bevels and screws (polished)', dark: 'bracelet joint shadow' };
  let tris = 0, draws = 0;
  for (const key of ['brushed', 'polished', 'dark']) {
    // vertex colours exist on every part of the lit lists; the shadow list carries none
    const g = merge(lists[key]);
    tris += triCount(g); draws++;
    const mesh = new THREE.Mesh(g, mats[key]);
    mesh.name = names[key];
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  if (report) {
    Object.assign(summary, { triangles: Math.round(tris), draws, linkCount: 2 * N, endLinks: 2, shapeWarnings: warn });
    report.warnings.push(...warn.map(f => `bracelet: ${f}`));
  }
  return { group, loop: L };
}
