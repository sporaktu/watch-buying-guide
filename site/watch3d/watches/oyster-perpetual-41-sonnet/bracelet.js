// The three-piece solid-link Oyster bracelet of the Oyster Perpetual 41: two halves (12 and 6 o'clock) of an end link and
// five links each, from band.js's solved loop (solveBand). The clasp, from pin N of one half to pin N of the other, is
// clasp.js's.
//
// A link is one rigid, straight piece of three bars (band.js says where each lies): two outer bars with screw k through
// them a quarter of the way along, and a centre bar half a link further on. Each bar is a rounded brick: a brushed top
// that rolls over into its ends, polished eased flanks (the outer rows on their outer edge, the centre row on both), and a
// dark flat face where it faces its neighbour across the 0.1 hairline. The faces are concentric arcs about the pin, so the
// gap is a thin curved line and shows nothing behind it (slab() below is switched off). Every link is baked into world space
// and merged by material: three draw calls.
// The end link is a solid piece between the lugs: its top lies a hair under the lug tops, its shoulders stop short of the
// first link and its centre tab runs on and holds screw 0.
import * as THREE from '../../vendor/three.module.js';
import { extrude, gridGeo, merge, polyNormals, roundPoly } from '../../kit/geo.js';
import { BAND, bandWidth, rowsAt, barsOf, solveBand } from './band.js';
import { D, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const B = BAND;
const UP = B.thicknessUp, DOWN = 1.4, // NOT IN DIMS: wrist side of a link 1.4 (band.js thicknessDown 1.7 stays the solver's clearance); 1.7 + 1.4 = 3.1 thick
   P = B.pitch, GAP = 0.1; // NOT IN DIMS: hairline between neighbouring bar ends (band.js endGap 0.5 is the end link's to the case)

// NOT IN DIMS: estimates of this file, from the maker's bracelet pictures and the wrist pictures (no measure of the real part).
const NOSE = P / 4;         // end faces are arcs about the pin: nose radius NOSE - GAP/2 (convex), socket NOSE + GAP/2 (concave)
const CORNER_TOP = 0.3;     // NOT IN DIMS: tiny roll of a bar's top into its end face (the top is level across a joint)
const CORNER = 0.5;         // under corner of a face: this side bends
const ROLL_TOP = 0.85;      // radius of the roll from a bar's top into its end face
const ROLL_UNDER = 1.3;     // same corner on the wrist side; a quarter link from the screw, this lets the chain bend to 40 degrees
const LONG_CROWN = 0;    // a bar's top is this much lower at its ends than in the middle
const EDGE_OUTER = 1.15;    // polished eased edge of an outer-row bar on the bracelet's own edge
const EDGE_CENTRE = 0.85;   // polished bevel of the centre row, both sides
const EDGE_INNER = 0.1;    // the edge facing a neighbour across the hairline
const CROSS_CROWN = 0.03;   // crown across a bar's width
const ROD_R = 0.8;          // the screw's head and the rod through every pin
const ROD_PROUD = 0.12;     // the head stands this far out of the flank
const SLAB_HALF = 0.5;      // the dark slab inside a link is this thick each side of the screw line
const SLAB_MORE = 0.6;      // it runs this far past the first and last bar of the link
const END_IN = D.wallY - 0.2; // the end link runs in to this |y|: 0.2 into the case wall (D.wallY)
const END_FLOOR = 0.14;     // its underside sits this far above the lugs' undersides
const CORNER_TOP_SOCKET = 0.5;   // NOT IN DIMS: the round on the shoulder's top corner at the end link
const EDGE_END = 0.3;       // NOT IN DIMS: edge roll of the end link's pieces; the thin wedge at the lug tip cannot take the links' 0.85 - 1.15
const FLAT_Z = 1.0;         // NOT IN DIMS: the end link's shoulders are cut flat at this height near the lug tips (see endLinkProfiles)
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
function splitSkin(skin, cols, M) {
  const src = skin.index.array, parts = [[], [], []];
  const quads = src.length / 6, per = cols - 1;
  for (let q = 0; q < quads; q++) {
    const j = q % per, which = j < M ? 0 : j >= per - M ? 2 : 1;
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
  return 1 - 0.45 * Math.pow(Math.max(0, 1 - d / 1.3), 1.5);
}

/**
 * Closed anticlockwise side profile of a bar (link frame, screw line z = 0). Its two end faces are arcs about a pin axis, so a
 * neighbour's matching arc turns about the same axis and the gap stays a thin curved line however far the joint bends.
 *   s0 / s1: [kind, pinY] with kind 'nose' (convex, pointing away from the bar), 'socket' (concave) or 'flat'.
 *   bend: [a, b], tangent offsets (radians) of the bar's centreline against its chord at the start and end; the bar follows a
 *   cubic through the two pins, so the bars together read as one smooth ring.
 */
export function barProfile(s0, s1, bend) {
  const rN = NOSE - GAP / 2, rS = NOSE + GAP / 2, N = 7;
  const face = (spec, dir) => {                                   // points bottom to top; dir +1 faces +y (end), -1 faces -y (start)
    const [kind, py] = spec, out = [];
    for (let i = 0; i <= N; i++) {
      if (i === 1 || i === N - 1) continue;   // the corners' neighbours are thinned out so the corners can take a real round
      const z = -DOWN + (DOWN + UP) * i / N;
      const r = kind === 'nose' ? rN : rS, h = Math.sqrt(r * r - z * z);
      const off = kind === 'nose' ? dir * h : -dir * h;           // a socket's face is on the near side of the pin axis
      out.push([py + off, z, i === 0 ? CORNER : i === N ? CORNER_TOP : 0]);
    }
    return out;
  };
  const end = face(s1, +1), start = face(s0, -1).reverse();
  const raw = [...end];
  const y0 = start[start.length - 1][0], y1 = end[0][0];
  const lo = Math.min(y0, start[0][0]), hi = Math.max(y1, end[end.length - 1][0]);
  const topN = 6;
  for (let i = 1; i < topN; i++) raw.push([end[end.length - 1][0] + (start[0][0] - end[end.length - 1][0]) * i / topN, UP, 0]);
  raw.push(...start);
  for (let i = 1; i < topN; i++) raw.push([start[start.length - 1][0] + (end[0][0] - start[start.length - 1][0]) * i / topN, -DOWN, 0]);
  const pts = roundPoly(raw, 0, 7);
  const mid = (lo + hi) / 2, half = (hi - lo) / 2;
  const [ba, bb] = bend;
  for (const p of pts) {
    if (p[1] > 0) { const u = (p[0] - mid) / half; p[1] -= LONG_CROWN * Math.max(0, u * u - 0.35) * (p[1] / UP); }
    const t = p[0] / P;
    p[1] += P * (ba * (t * t * t - 2 * t * t + t) + bb * (t * t * t - t * t));
  }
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
  const eMax = width / 2 * 0.45;
  const eA = Math.min(edgeA, eMax), eB = Math.min(edgeB, eMax);
  const nor = polyNormals(poly);
  // inset limit per vertex: on a convex corner the inset may not pass the corner's own radius, or the skin folds into a spike
  const maxD = poly.map((p, i) => {
    const a = poly[(i + n - 1) % n], c = poly[(i + 1) % n];
    const ux = p[0] - a[0], uy = p[1] - a[1], vx = c[0] - p[0], vy = c[1] - p[1];
    const lu = Math.hypot(ux, uy) || 1e-6, lv = Math.hypot(vx, vy) || 1e-6;
    const turn = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return turn > 1e-3 ? 0.6 * 0.5 * (lu + lv) / (2 * Math.tan(turn / 2 + 1e-9)) : 99;   // 0.6: at 0.9 the tiny corner arcs collapsed into spikes
  });
  // neighbouring vertices may not be inset by very different amounts (a tight corner beside a straight run pinches the skin
  // into a spike): let the limit change by at most SLOPE_D per millimetre along the outline
  const SLOPE_D = 0.5;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; maxD[j] = Math.min(maxD[j], maxD[i] + SLOPE_D * Math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1])); }
    for (let i = n - 1; i >= 0; i--) { const j = (i + n - 1) % n; maxD[j] = Math.min(maxD[j], maxD[i] + SLOPE_D * Math.hypot(poly[j][0] - poly[i][0], poly[j][1] - poly[i][1])); }
  }
  const M = 6, NM = 4;
  const colsDef = [];
  for (let i = 0; i <= M; i++) { const ph = Math.PI / 2 * i / M; colsDef.push(['A', eA * (1 - Math.cos(ph)), eA * (1 - Math.sin(ph))]); }
  for (let i = 1; i < NM; i++) colsDef.push(['M', i / NM, 0]);
  for (let i = M; i >= 0; i--) { const ph = Math.PI / 2 * i / M; colsDef.push(['B', eB * (1 - Math.cos(ph)), eB * (1 - Math.sin(ph))]); }
  const cols = colsDef.length;
  const len = [0];
  for (let i = 1; i <= n; i++) { const a = poly[i - 1], b = poly[i % n]; len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const skinPos = (i, j, o) => {
    // where the outline turns tightly the edge roll narrows with its depth (sA, sB < 1), so the roll keeps its shape and tapers
    // out round the corner instead of keeping its width at a depth the corner cannot take (that crumpled the skin)
    const [kind, u, d] = colsDef[j], A = x0(poly[i][0]), Bx = x1(poly[i][0]);
    const sA = Math.min(1, maxD[i] / eA), sB = Math.min(1, maxD[i] / eB);
    const sc = kind === 'A' ? sA : kind === 'B' ? sB : 1;
    o[0] = kind === 'A' ? A + u * sA : kind === 'B' ? Bx - u * sB : (A + eA * sA) + (Bx - eB * sB - A - eA * sA) * u;
    const dd = d * sc;
    o[1] = poly[i][0] - nor[i][0] * dd; o[2] = poly[i][1] - nor[i][1] * dd;
  };
  const skin = gridGeo(n, cols, skinPos, (i, j, o) => { o[0] = len[i] / 9; o[1] = j / 9; }, { closedI: true });
  const cap = (j, plus) => {
    const c = [], q = [0, 0, 0];
    for (let i = 0; i < n; i++) { skinPos(i, j, q); c.push(new THREE.Vector2(q[1], q[2])); }
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { skinPos(i, j, q); P.set(q, i * 3); Nn[i * 3] = plus ? 1 : -1; U[i * 2] = c[i].x / 9; U[i * 2 + 1] = c[i].y / 9; }
    const idx = [];
    for (const [a, b2, c2] of THREE.ShapeUtils.triangulateShape(c, [])) {
      const ar = (c[b2].x - c[a].x) * (c[c2].y - c[a].y) - (c[c2].x - c[a].x) * (c[b2].y - c[a].y);
      if ((ar > 0) === plus) idx.push(a, b2, c2); else idx.push(a, c2, b2);
    }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(idx);
    return g;
  };
  const e = { skin, capA: cap(0, false), capB: cap(cols - 1, true) };
  const shade = poly.map((p) => endShade(p, lo, y1));
  paint(e.skin, (k) => shade[Math.floor(k / cols) % n]);
  const [sa, mid3, sb] = splitSkin(e.skin, cols, M);
  out.brushed.push(mid3);
  (polA ? out.polished : out.brushed).push(sa);
  (polB ? out.polished : out.brushed).push(sb);
  if (polA) out.polished.push(paint(e.capA, () => 0.9)); else out.dark.push(e.capA);
  if (polB) out.polished.push(paint(e.capB, () => 0.9)); else out.dark.push(e.capB);
}

/** A dark slab: the rectangle [ya, yb] x [-h, h] of the link frame pushed across x0(y)..x1(y). */
function slab(ya, yb, h, x0, x1, out) {
  const zc = -0.3;
  const e = extrude([[ya, zc - h], [yb, zc - h], [yb, zc + h], [ya, zc + h]], x1(ya) - x0(ya), { edge: 0.001, x0, x1 });
  out.dark.push(e.skin, e.capA, e.capB);
}

/** The rod through a pin, across the bracelet at |x| <= half, with a slot in each head. Faces +Z of its own frame is not used. */
function rod(half, turn, out) {
  // two shallow domed heads, one on each flank, flush with the flank and standing ROD_PROUD out; a thin slot across each
  for (const sg of [-1, 1]) {
    const dome = new THREE.SphereGeometry(1, 16, 8);
    dome.scale(ROD_PROUD, ROD_R, ROD_R);
    dome.translate(sg * half, 0, 0);
    out.polished.push(paint(dome, () => 1));
    const slot = new THREE.BoxGeometry(0.06, 1.0, 0.16);
    slot.rotateX(turn);
    slot.translate(sg * (half + ROD_PROUD * 0.75), 0, 0);
    out.dark.push(slot);
  }
}

function newOut() { return { brushed: [], polished: [], dark: [] }; }

/** Link k's geometry in its own frame (pin at the origin, +Y along the link, +Z outward). */
function linkGeometry(k, s0, bend) {
  const out = newOut();
  const b = barsOf(0);
  const rowsAtY = (y) => rowsAt(bandWidth(s0 + y));
  const outerP = barProfile(['nose', 0], ['socket', P], bend);
  const centreP = barProfile(['socket', 0], ['nose', P], bend);
  for (const i of [0, 1, 2]) {
    const poly = i === 1 ? centreP : outerP;
    const x0 = (y) => rowsAtY(y)[i].x0, x1 = (y) => rowsAtY(y)[i].x1;
    // the centre row's rolls are brushed like its top: polished, they drew a bright outline round every link; the joint stays a thin dark line
    if (i === 1) bar(poly, x0, x1, { edgeA: EDGE_CENTRE, edgeB: EDGE_CENTRE, polA: false, polB: false }, out);
    else bar(poly, x0, x1, { edgeA: i === 0 ? EDGE_OUTER : EDGE_INNER, edgeB: i === 2 ? EDGE_OUTER : EDGE_INNER, polA: i === 0, polB: i === 2 }, out);
  }
  // (no slab: the faces are concentric arcs, so the hairline gap is a thin curved line and shows nothing behind it)
  void SLAB_MORE; /*slab(b.outer[0] - SLAB_MORE, b.centre[1] + SLAB_MORE, SLAB_HALF, (y) => rowsAtY(y)[0].x0 + 0.45, (y) => rowsAtY(y)[2].x1 - 0.45, out); */
  const r = rowsAtY(0);
  if (k > 0) rod(r[2].x1, (0.35 + 1.9 * k) % Math.PI, out);   // link 0 sits on the end link's pin, inside the lug holes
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
export function endLinkProfiles() {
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

  /** One piece whose end face is an arc about the pin: a nose reaching s = +r (tab) or a socket back at s = -r (shoulders). */
  const piece = (kind, down) => {
    const r = kind === 'nose' ? NOSE - GAP / 2 : NOSE + GAP / 2, sgn = kind === 'nose' ? 1 : -1, N = 7;
    const arc = [];
    for (let i = 0; i <= N; i++) {
      const v = -down + (down + UP) * i / N;
      const p = at(sgn * Math.sqrt(r * r - v * v), v);
      arc.push([p[0], p[1], i === 0 ? CORNER : i === N ? CORNER_TOP : 0, sgn * Math.sqrt(r * r - v * v)]);
    }
    const yEnd = arc[0][0], sTop = arc[N][3];
    const raw = [];
    const under = (y) => {
      // the tab's underside eases down to the bottom of its nose over the whole run: following the lug's own end curve made a
      // vertical step a millimetre from the nose, too sharp to inset the edge roll into
      const lowZ = kind === 'nose' ? arc[0][1] : underLugTop(y, depth + down)[1];
      const w = smooth((y - yb) / Math.max(0.5, yEnd - yb));
      return floor(y) + (lowZ - floor(y)) * w;
    };
    const yIn = at(sIn, UP)[0];
    const nU = 14;
    // The lugs' underside falls steeply near the tip, so under() meets the arc at a spike a tenth of a millimetre wide that
    // the edge rolls cannot be inset into. The socket's bottom is cut flat at FLAT_Z there and meets the arc in a blunt corner.
    let low = arc;
    if (kind === 'socket') {
      const k = arc.findIndex((q) => q[1] >= FLAT_Z);
      if (k > 0) {
        const q0 = arc[k - 1], q1 = arc[k], f = (FLAT_Z - q0[1]) / (q1[1] - q0[1]);
        low = [[q0[0] + (q1[0] - q0[0]) * f, FLAT_Z, CORNER, 0], ...arc.slice(k)];
      }
    }
    const yC = low[0][0];
    for (let i = 0; i < nU; i++) { const y = yIn + (yC - yIn) * i / nU; raw.push([y, Math.max(under(y), kind === 'socket' ? FLAT_Z : -99), 0]); }
    // The socket's top corner is a wedge of about fifty degrees; its neighbours are thinned out so the corner can take a round
    // wide enough (CORNER_TOP_SOCKET) for the edge roll to be inset into without folding.
    const skipEnd = kind === 'socket' ? 2 : 0, skipTop = kind === 'socket' ? 3 : 0;
    low.forEach((p, i) => { if (i < low.length - 1 - skipEnd || i === low.length - 1) raw.push([p[0], p[1], i === low.length - 1 && kind === 'socket' ? CORNER_TOP_SOCKET : p[2]]); });
    const nT = Math.ceil((sTop - sIn) / 0.4);
    for (let i = 1 + skipTop; i <= nT; i++) { const p = at(sTop + (sIn - sTop) * i / nT, UP); raw.push([p[0], p[1], 0]); }
    return roundPoly(raw, 0, 7);
  };
  return {
    tab: piece('nose', DOWN),
    shoulder: piece('socket', DOWN),
    pin: at(0, 0),
    slabTop: (y) => underLugTop(y, B.topGap + 0.9)[1],
    yIn: at(sIn, UP)[0],
    yEnd: at(NOSE - GAP / 2, UP)[0],
  };
}

function endLinkGeometry(prof) {
  const out = newOut();
  const rows = rowsAt(B.widthLug);
  const xc = rows[1].x1, xo = D.lugGap / 2 + END_SIDE, xs = rows[2].x0;
  // Tab: the centre row, polished bevel both sides. Shoulders: brushed top, polished eased edge outside, dark against the tab.
  bar(prof.tab, () => -xc, () => xc, { edgeA: EDGE_END, edgeB: EDGE_END, polA: true, polB: true }, out);
  bar(prof.shoulder, () => -xo, () => -xs, { edgeA: EDGE_END, edgeB: EDGE_INNER, polA: true, polB: false }, out);
  bar(prof.shoulder, () => xs, () => xo, { edgeA: EDGE_INNER, edgeB: EDGE_END, polA: false, polB: true }, out);
  // A dark slab under the top between the three parts: the hairlines stay shut on the way down.
  const t0 = prof.yIn + 0.4, t1 = 21.2;   // t1: well inside the shoulders' ends (their end faces lie at y 21.1 - 22.6), so the slab never shows past them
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
    // (no rod heads on the end link: its pin runs into the lug holes, which case.js drills, so nothing shows in the gap)
    void r; void o;
    for (const key of ['brushed', 'polished', 'dark']) endOut[key].push(...bake(o[key], mm));
  }
  const linkOut = [];
  for (let k = 0; k < N; k++) {
    const h = L.heading, hp = k > 0 ? h[k - 1] : h[k], hn = h[k + 1] !== undefined ? h[k + 1] : h[k];
    linkOut.push(linkGeometry(k, L.s[k], [(hp - h[k]) / 2, (hn - h[k]) / 2]));
  }
  half(new THREE.Matrix4());
  half(new THREE.Matrix4().makeRotationZ(Math.PI));

  const shadow = new THREE.MeshStandardMaterial({ color: 0x34363b, roughness: 0.55, metalness: 0.8, side: THREE.DoubleSide });
  const mats = { brushed: M && M.brushedAO, polished: M && M.polishedAO, dark: M && shadow };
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
