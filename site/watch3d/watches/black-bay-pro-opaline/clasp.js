// The T-fit folding clasp, closed: one rigid body between the last pins of the two halves. The shield is at the 6 o'clock end.
// From the outside in:
//   the cover      two brushed rails and a centre panel between two fine lines, polished flanks, its 12 o'clock end cut on a
//                  slant. At the shield end the panel stops short: a polished recess, a step down
//   the end piece  brushed, polished flanks, a low step round the 6 o'clock pin; in its middle the catch: a polished lip that lifts
//                  off towards 6, and a brushed plate with the shield cut in it, whose tip hangs over the recess
//   inside         the T-fit: a slide in the cover with a coil spring in its cut-out and four sprung pins, the carriage that holds the
//                  last pin of the 12 o'clock half, four slots in the cover for the slide, a crossways block; over them the narrow
//                  blade, and over that the wide one from the end piece's inner block. They fold under the last link.
//
// Everything is drawn flat in the clasp's own frame: x across, s along the pin line from the 6 o'clock pin (s = 0) to the
// 12 o'clock one (s = SPAN), o outward from the wrist. `lay` puts it on the clasp's curve; straight pieces (end piece, slide,
// block) lie on chords of it. Seen from outside with 12 up, x runs towards 9 o'clock (the watch's -X).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, insetPoly, lathe, merge, polyArea, rng, roundPoly } from '../../kit/geo.js';
import { densify, piece, polyGap, roundCorners, sideBright, sideHair } from '../../kit/link.js';
import { placeLink } from '../../kit/knuckle.js';
import { BAND, claspArc, rowsAt, solveBand } from './band.js';

// NOT IN DIMS: band.js gives the clasp's envelope only, so the figures of its parts are here. [R] read off a picture of this model:
// lengths and widths off the maker's flat picture (27.5 px/mm), heights and the blades off the side-on photograph of the closed
// bracelet (41.6 px/mm, pin to pin 35.6), the inside off the two photographs of the open clasp. [E] chosen.
export const CLASP = {
  r: 60,               // [R] radius of the pin line, from the cover's two long edges (63 and 50). band.js has 80 [E]
  top: 2.6,            // [R] outer face of the rails (band.js: 2.4); the flanks are 4.85 deep
  lip: -2.25,          // [R] their lower edge
  plate: 0.95,         // [R] thickness of the flanks: the side strips of the end piece
  edge: 0.28,          // [R] polished round between flank and top
  dome: 0.06,          // [E] the flanks stand out this much in their middle, so their reflection moves
  roof: 1.7,           // [E] underside of the cover
  panel: 0.1,          // [E] the centre panel stands this far above the rails
  groove: 0.09,        // [R] the fine lines beside it
  coverS0: 9.95, coverLean: 0.35,           // [R] the cover's start at the flanks' lower edge; its end follows the end piece's
  cornerOut: 0.25, cornerIn: -1.8,          // [R] its slanted end: outer and inner corner, from the 12 o'clock pin
  panelS0: 12.3,       // [R] the panel's end...
  stepS: 11.5,         // [R] ...and the foot of the step down to the recess
  recess: 1.72,        // [E] level of the recess there
  coverPin: [12.45, -0.2],                  // [R] pin through the cover's flanks
  endS1: 9.5,          // [R] end piece, from the nose to here
  nose: 1.6, under: 2.05,                   // [R] its nose round the 6 o'clock pin
  step: 3.76, low: 1.75,                    // [R] the step in its top and the height before it
  stripGap: 0.16,      // [R] slit between its side strips and the tabs round the pin
  lipS0: 2.1, lipS1: 5.05, lipOut: 3.5, lipIn: 2.95,   // [R] the catch's lip: ends, and the height of its back at both
  catchS0: 5.6, catchS1: 9.3, catchTop: 2.72,          // [R] its plate
  cut: 0.62,           // [R] from the plate's outline to the recess's floor
  engrave: 0.15,       // [R] width of the line round the shield, dark edges included (wrist photograph; 0.17 on the maker's picture)
  // the T-fit
  blockS: [9.75, 15.7], blockO: -1.82,      // [R] the crossways block: 5.8 long
  slideS: [18.1, 28.3], slideO: -1.85,      // [R] the slide, pushed in (10.2 long)
  tee: [25.4, 3.95],   // [R] its cut-out: from here to its end, half as wide as this
  pinsS: [21.8, 27.2], // [R] the sprung pins in its long sides
  slots: [17.2, 19.15, 21.1, 23.05],        // [R] four slots, 1.95 apart; pushed in, the slide hides three
  slotLong: 1.55, slotWide: 2.6,            // [R]
  bodyS: [-7.1, -1.95], arms: [1.65, 3.85, -10.4],     // [R] the carriage behind the 12 o'clock pin, and its two arms
  coil: 1.3, wire: 0.2, turns: 5,           // [R] the spring
  // the blades
  hingeS: 10.2,        // [R] the narrow blade's hinge, at the block's 6 o'clock end
  slimO: [-2.6, -1.93], wideO: [-3.36, -2.66],         // [R] 0.7 thick each, [E] their levels
  neckHalf: 1.95, slimHalf: 2.75,           // [R]
  wideHalf: 5.15, forkHalf: 6.7, forkS: 15.9, windowEnd: [6.9, 2.5], windowHalf: 2.9,   // [E] no picture shows its face: as on the same clasp of the Black Bay 58 GMT
  fold: 10, barrel: 0.85,                   // [R] the fold lies this far past the 12 o'clock pin
  innerS: [0.5, 6.4], innerO: -3.55, innerPin: [1.9, -2.9],                              // [R] the end piece's inner block, side view
};
const C = CLASP, HW = BAND.claspWidth / 2, PIN_R = BAND.thickness / 2, CX = BAND.centreW / 2, XP = HW - C.plate;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const run = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/** Where a point (s, o) and a direction of the flat drawing lie in the watch: on the arc, or on a chord of it from sa to sb. */
function placer(arc) {
  const half = (arc.y12 - arc.y6) / 2, span = 2 * arc.r * Math.asin(half / arc.r);
  const onArc = (s, o) => {
    const a = (s - span / 2) / arc.r, c = Math.cos(a), k = Math.sin(a);
    return { p: [arc.yc + (arc.r + o) * k, arc.zc - (arc.r + o) * c], es: [c, k], eo: [k, -c] };
  };
  const chord = (sa, sb) => {
    const p0 = onArc(sa, 0).p, p1 = onArc(sb, 0).p, l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), es = [(p1[0] - p0[0]) / l, (p1[1] - p0[1]) / l], eo = [es[1], -es[0]];
    const f = (s, o) => ({ p: [p0[0] + (s - sa) * es[0] + o * eo[0], p0[1] + (s - sa) * es[1] + o * eo[1]], es, eo });
    f.from = (s, o) => { const q = onArc(s, o).p, d = [q[0] - p0[0], q[1] - p0[1]]; return [sa + d[0] * es[0] + d[1] * es[1], d[0] * eo[0] + d[1] * eo[1]]; };   // an arc point in this frame
    return f;
  };
  return { span, arc: onArc, end: chord(0, C.endS1), block: chord(...C.blockS), slide: chord(...C.slideS), floor: chord(15, 24.2), tail: chord(span + C.bodyS[0], span) };
}

function lay(g, at) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const { p: q, es, eo } = at(p.getY(i), p.getZ(i)), a = n.getY(i), b = n.getZ(i);
    p.setXYZ(i, -p.getX(i), q[0], q[1]);
    n.setXYZ(i, -n.getX(i), a * es[0] + b * eo[0], a * es[1] + b * eo[1]);
  }
  return g;
}

function grey(g, v) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(v), 3));
  return g;
}

const BRIGHT = sideBright(C.edge, C.dome, { n: 5, rings: 4 }), HAIR = sideHair(0.05);
// Two pieces that must read as one face: the inner one runs LAP under the outer one's edge, SUNK lower, too little to see.
const BUTT = { r: 0.004, n: 1, rings: 1, dome: 0, bright: false }, LAP = 0.12, SUNK = 0.004;

/** A side profile of [s, o, radius] across x0..x1. low: points below this height are in shade. Returns { skin, sides }. */
function bar(pts, x0, x1, { a = HAIR, b = HAIR, low = -9, dim = 0.5, sideGrey = 0.6, nTop = 1, crown = 0, max = 1 } = {}) {
  let poly = roundCorners(pts);
  if (polyArea(poly) < 0) poly.reverse();
  poly = densify(poly, max, 0.05, 0.3);
  const top = poly.reduce((m, p) => (p[1] > m[1] ? p : m));
  const g = piece(poly, poly.map(p => (p[1] < low ? dim : 1)), typeof x0 === 'function' ? x0 : () => x0, typeof x1 === 'function' ? x1 : () => x1,
    { a, b, nTop, crown, hairGrey: sideGrey, uRef: [top[0], top[1], top[0]] });
  // Side faces: their normals are written, not differenced, since a long face's thin triangles leave specks in a mirror.
  if (typeof x0 !== 'function' && typeof x1 !== 'function') for (const q of g.polished) {
    const p = q.attributes.position, n = q.attributes.normal, lo = Math.min(...poly.map(v => v[1])), hi = top[1], half = (hi - lo) / 2;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), side = x <= x0 + 1e-4 ? -1 : x >= x1 - 1e-4 ? 1 : 0;
      if (!side) continue;
      const v = 2 * ((side < 0 ? a : b).dome || 0) / half * (p.getZ(i) - (hi + lo) / 2) / half, l = Math.hypot(1, v);
      n.setXYZ(i, side / l, 0, v / l);
    }
  }
  // A butted edge keeps the flat face's normal and grey right up to its end, so the seam does not show.
  for (const [e, x] of [[a, x0], [b, x1]]) if (e === BUTT) for (const q of g.skin) {
    const p = q.attributes.position, n = q.attributes.normal, c = q.attributes.color;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < 0.06) {
      const l = Math.hypot(n.getY(i), n.getZ(i)), v = p.getZ(i) < low ? dim : 1;
      if (l > 1e-3) n.setXYZ(i, 0, n.getY(i) / l, n.getZ(i) / l);
      c.setXYZ(i, v, v, v);
    }
  }
  return { skin: g.skin, sides: g.polished };
}
const box = (s0, s1, o0, o1, r = 0.12) => [[s0, o0, r], [s1, o0, r], [s1, o1, r], [s0, o1, r]];

/** A surface between two edge lines A(s) and B(s) -> [x, o], over the stations st, facing `want` ([x, s, o]). */
function ribbon(A, B, st, want, g = 1, m = 2) {
  const make = (flip) => gridGeo(st.length, m, (i, j, q) => { const a = A(st[i]), b = B(st[i]), t = j / (m - 1); q[0] = a[0] + (b[0] - a[0]) * t; q[1] = st[i]; q[2] = a[1] + (b[1] - a[1]) * t; },
    (i, j, q) => { const a = A(st[i]), b = B(st[i]), t = j / (m - 1); q[0] = st[i] / BRUSH_TILE; q[1] = (a[0] + a[1] + (b[0] + b[1] - a[0] - a[1]) * t) / BRUSH_TILE; }, { flip });
  let r = make(false);
  const n = r.attributes.normal;
  let d = 0;
  for (let i = 0; i < n.count; i++) d += n.getX(i) * want[0] + n.getY(i) * want[1] + n.getZ(i) * want[2];
  if (d < 0) r = make(true);
  return grey(r, g);
}

/** A small flat plate drawn in plan with sunk fields: { face, rim, floors, edges (a darker border round each floor) }. Too short along s to need bending inside. */
function badge(outer, fields, o0, o1, bevel, sink, border = 0.045) {
  const out = { face: [], rim: [], floors: [], edges: [] }, ccw = (p) => (polyArea(p) < 0 ? p.slice().reverse() : p);
  const raw = (P, N, idx) => {
    const g = new THREE.BufferGeometry(), U = [];
    for (let i = 0; i < P.length; i += 3) U.push(P[i + 1] / BRUSH_TILE, P[i] / BRUSH_TILE);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
    return grey(g, 1);
  };
  const cap = (poly, holes, o) => {
    const all = poly.concat(...holes), v = (h) => h.map(p => new THREE.Vector2(p[0], p[1])), idx = [];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(poly), holes.map(v))) {
      const A = all[a], B = all[b], D = all[c], up = (B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]) > 0;
      idx.push(...(up ? [a, b, c] : [a, c, b]));
    }
    return raw(all.flatMap(p => [p[0], p[1], o]), all.flatMap(() => [0, 0, 1]), idx);
  };
  // walls, each edge on its own so corners stay crisp; along a curve the normals run on
  const wall = (A, a, B, b, k, inward) => {
    const P = [], N = [], idx = [], n = A.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = A[j][0] - A[i][0], dy = A[j][1] - A[i][1], l = Math.hypot(dx, dy) || 1, f = (inward ? -1 : 1) * Math.sqrt(1 - k * k), q = P.length / 3;
      P.push(A[i][0], A[i][1], a, A[j][0], A[j][1], a, B[j][0], B[j][1], b, B[i][0], B[i][1], b);
      const turn = (m) => {
        const a = A[m], b = A[(m + 1) % n], u = b[0] - a[0], v = b[1] - a[1], q2 = Math.hypot(u, v) || 1;
        if ((u * dx + v * dy) / (q2 * l) < 0.85) return [dy / l * f, -dx / l * f, k];
        const mx = dy / l + v / q2, my = -dx / l - u / q2, ml = Math.hypot(mx, my);
        return [mx / ml * f, my / ml * f, k];
      };
      const n0 = turn((i + n - 1) % n), n1 = turn(j);
      N.push(...n0, ...n1, ...n1, ...n0);
      idx.push(...(inward ? [q, q + 2, q + 1, q, q + 3, q + 2] : [q, q + 1, q + 2, q, q + 2, q + 3]));
    }
    return raw(P, N, idx);
  };
  const poly = ccw(outer), top = insetPoly(poly, bevel), hs = fields.map(ccw);
  out.rim.push(wall(poly, o0, poly, o1 - bevel, 0, false), wall(poly, o1 - bevel, top, o1, Math.SQRT1_2, false));
  out.face.push(cap(top, hs, o1));
  for (const h of hs) { out.rim.push(grey(wall(h, o1 - sink, h, o1, 0, true), 0.15)); out.edges.push(cap(h, [], o1 - sink)); out.floors.push(cap(insetPoly(h, border), [], o1 - sink + 0.02)); }
  return out;
}

/** The same piece facing the wrist: o becomes -o. */
function wristward(g) {
  const p = g.attributes.position, n = g.attributes.normal, i = g.index;
  for (let k = 0; k < p.count; k++) { p.setZ(k, -p.getZ(k)); n.setZ(k, -n.getZ(k)); }
  for (let k = 0; k < i.count; k += 3) { const a = i.getX(k + 1); i.setX(k + 1, i.getX(k + 2)); i.setX(k + 2, a); }
  return g;
}

// The catch's shield, traced on the maker's flat picture [R]: [x, distance past the plate's straight edge], one half of each
// line. The plate's outline runs out into the shield's tip. The end piece slopes 12.7 degrees there, hence TALL.
const TALL = 1.026;
const POINT = [[1.75, 0], [1.63, 0.05], [1.5, 0.28], [1.33, 0.6], [1.16, 0.87], [1.0, 1.07], [0.8, 1.27], [0.6, 1.42], [0.4, 1.55], [0.2, 1.66], [0, 1.71]];
const FOOT = [[1.29, -0.79], [1.35, -0.74], [1.35, -0.6], [1.28, -0.27], [1.15, 0.13], [1.0, 0.48], [0.8, 0.78], [0.6, 1.0], [0.4, 1.18], [0.2, 1.3], [0, 1.36]];

/** A smooth line through a list of points (Catmull-Rom), n steps between two of them. */
function through(pts, n = 3) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) { const u = k / n; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3))); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const mirrored = (half) => half.concat(half.slice(0, -1).reverse().map(([x, s]) => [-x, s]));

/** The catch plate in plan: { outline, front, foot, line, fields }, and cutAt(x), where the recess's floor starts. */
function catchPlan(half) {
  const e = C.catchS1, put = (poly) => poly.map(([x, s]) => [x, e + s * TALL]);
  const point = through(POINT), outline = put([[half, (C.catchS0 - e) / TALL], [half, 0], ...mirrored(point), [-half, 0], [-half, (C.catchS0 - e) / TALL]]);
  /** The plate's front edge moved out by g(share of the way to the tip), along its own normal. */
  const moved = (g) => point.map((p, i) => {
    const a = point[Math.max(0, i - 1)], b = point[Math.min(point.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = g(p[1] / 1.71);
    return p[0] === 0 ? [0, p[1] + d * 1.15] : [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d];
  });
  const front = put([[half, 0], ...mirrored(point), [-half, 0]]);
  // the polished bevel under the front edge: broad along the straight parts, thin at the tip [R]
  const bev = moved(t => 0.4 - 0.31 * smooth(t * 1.3)), foot = put([[half, 0.4], ...mirrored(bev), [-half, 0.4]]);
  // the engraved line: up one side, along the two dips of the top edge, down the other side
  const arcs = [];
  for (let k = 0; k <= 20; k++) { const u = k / 20, v = 1 - u; arcs.push([1.82 * v * v + 1.8 * u * v, -3.0 * v * v - 4.34 * u * v - 2.87 * u * u]); }
  const mid = mirrored([[1.84, -0.3], [1.84, -1.6], [1.84, -2.94], ...arcs]), w = C.engrave / 2, L = [], R = [];
  mid.forEach((p, i) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, m = [u[0] / lu + v[0] / lv, u[1] / lu + v[1] / lv], l = Math.hypot(...m) || 1, nx = -m[1] / l, ny = m[0] / l;
    const q = u[0] || u[1] ? u : v, lq = Math.hypot(...q), k = w / Math.max(0.7, Math.abs((-q[1] * nx + q[0] * ny) / lq));
    L.push([p[0] + nx * k, p[1] + ny * k]); R.push([p[0] - nx * k, p[1] - ny * k]);
  });
  const cap = (p) => Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (i + 1) / 8; return [p[0] + w * Math.cos(a), p[1] + w * Math.sin(a)]; });
  const last = mid[mid.length - 1], ends = [cap(last), cap(mid[0])];
  const join = (from, c) => (Math.hypot(from[0] - c[0][0], from[1] - c[0][1]) < Math.hypot(from[0] - c[6][0], from[1] - c[6][1]) ? c : c.slice().reverse());
  const line = [...L, ...join(L[L.length - 1], ends[0]), ...R.slice().reverse(), ...join(R[0], ends[1])];
  const window = roundPoly([[0.25, -2.12, 0.03], [0.36, -2.08, 0.1], [1.25, -2.08, 0.1], [1.35, -2.1, 0.03], [1.35, -1.19, 0.06], [0.25, -1.19, 0.06]], 0.04, 3);
  const fields = [mirrored(through(FOOT)), window, window.map(([x, s]) => [-x, s])];
  const edge = moved(() => C.cut).sort((p, q) => p[0] - q[0]);
  const cutAt = (x) => {
    const v = Math.abs(x), i = edge.findIndex(p => p[0] >= v);
    if (i < 0) return e + C.cut * TALL;
    if (i === 0) return e + edge[0][1] * TALL;
    const [p, q] = [edge[i - 1], edge[i]];
    return e + Math.max(C.cut, p[1] + (q[1] - p[1]) * (v - p[0]) / (q[0] - p[0] || 1)) * TALL;
  };
  return { outline, front, foot, line: put(line), fields: fields.map(put), cutAt };
}

/** Fine grain for the blasted fields: a small tile of grey noise. */
function blasted() {
  const n = 128, d = new Uint8Array(n * n * 4), r = rng(79470);
  for (let i = 0; i < n * n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 205 + 50 * (r() + r() - 1); d[i * 4 + 3] = 255; }
  const x = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(BRUSH_TILE / 3, BRUSH_TILE / 3);
  x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.colorSpace = THREE.SRGBColorSpace; x.needsUpdate = true;
  return x;
}

/** A round pin end lying flush in a side face at x = +-xs, both sides. */
function pinEnds(s, o, r, xs) {
  const steel = [], dark = [];
  for (const k of [1, -1]) {
    const turn = (g) => g.rotateY(k * Math.PI / 2).translate(k * xs, s, o);
    dark.push(turn(grey(lathe([[[r + 0.1, 0.004], [1e-4, 0.004]]], { segs: 28 }), 0.1)));
    steel.push(turn(grey(lathe([[[r, 0], [r - 0.03, 0.04], [r - 0.1, 0.055]], [[r - 0.1, 0.055], [0.16, 0.05]], [[0.16, 0.05], [0.08, 0.025], [1e-4, 0.02]]], { segs: 28 }), 1)));
  }
  return { steel, dark };
}
/** A closed round bar across the clasp from x0 to x1, its ends eased. */
const rod = (s, o, r, x0, x1, g = 1, segs = 24) => {
  const e = Math.min(0.08, r / 3), h = x1 - x0;
  return grey(lathe([[[1e-4, 0], [r - e, 0]], [[r - e, 0], [r, e]], [[r, e], [r, h - e]], [[r, h - e], [r - e, h]], [[r - e, h], [1e-4, h]]], { segs }).rotateY(Math.PI / 2).translate(x0, s, o), g);
};

class Coil extends THREE.Curve {      // the spring's wire: turns about X, half = half its length
  constructor(s, o, r, half, turns) { super(); Object.assign(this, { s, o, r, half, turns }); }
  getPoint(t, q = new THREE.Vector3()) { const a = 2 * Math.PI * this.turns * t; return q.set(-this.half + 2 * this.half * t, this.s + this.r * Math.cos(a), this.o + this.r * Math.sin(a)); }
}

export function buildClasp({ M, F, report }) {
  const group = new THREE.Group(), band = solveBand(), L12 = band.halves[12].L, L6 = band.halves[6].L;
  const at = placer(claspArc(L12, L6, { ...BAND, claspR: C.r })), S = at.span;
  group.name = 'clasp';
  const warn = (t) => report.warnings.push(`clasp: ${t}`);
  // buckets: [where, finish, casts] -> geometries
  const bins = {}, put = (where, finish, casts, ...geos) => { const k = `${where}|${finish}|${casts ? 1 : 0}`; (bins[k] ||= []).push(...geos.flat(3)); };
  const solid = (where, casts, g, sides = 'brushed') => { put(where, 'brushed', casts, g.skin); put(where, sides, casts, g.sides); };
  // a bar on the side k (+1 or -1) from x0 to x1 (both positive), `out` its side away from the middle
  const mirror = (pts, x0, x1, k, inn, out, o = {}) => bar(pts, k > 0 ? x0 : -x1, k > 0 ? x1 : -x0, { ...o, a: k > 0 ? inn : out, b: k > 0 ? out : inn });
  const both = (where, casts, make, sides) => { for (const k of [1, -1]) solid(where, casts, make(k), sides); };
  const dark = (where, s0, s1, o0, o1, x0, x1) => { const e = extrude(densify(roundPoly(box(s0, s1, o0, o1, 0), 0), 1.2), x1 - x0, { center: (x0 + x1) / 2, edge: 0.02 }); put(where, 'dark', false, [e.skin, e.capA, e.capB].map(g => grey(g, 0.08))); };
  const darks = (where, s0, s1, o0, o1, x0, x1) => { dark(where, s0, s1, o0, o1, x0, x1); dark(where, s0, s1, o0, o1, -x1, -x0); };
  /** A flat piece facing the wrist at o = face, `deep` thick, its outline and sunk fields in plan; floors go dark or bright. */
  const inward = (where, outer, fields, face, deep, bevel, sink, floorGrey, finish = 'brushed') => {
    const b = badge(outer, fields, -face - deep, -face, bevel, sink), turn = (l) => l.map(wristward);
    put(where, finish, false, turn(b.face)); put(where, 'polished', false, turn(b.rim));
    if (floorGrey < 0.2) put(where, 'dark', false, turn(b.edges.map(g => grey(g, floorGrey)))); else put(where, 'polished', false, turn(b.edges.map(g => grey(g, floorGrey))));
  };

  // --- the cover ---
  const sOut = S + C.cornerOut, sIn = S + C.cornerIn, cs0 = C.coverS0 - C.coverLean, slant = (o) => sIn + (o - C.lip) / (C.top - C.lip) * (sOut - sIn);
  both('arc', true, k => mirror([[C.coverS0, C.lip, 0.8], [sIn, C.lip, 0.35], [sOut, C.top, 0.08], [cs0, C.top, 0.14]], XP, HW, k, BUTT, BRIGHT, { low: C.lip + 0.3, dim: 0.85 }), 'polished');
  const x0 = CX + C.groove / 2;
  both('arc', true, k => mirror([[cs0, C.roof, 0.05], [slant(C.roof), C.roof, 0.05], [sOut - SUNK, C.top - SUNK, 0.08], [cs0 + SUNK, C.top - SUNK, 0.14]], x0, XP + LAP, k, sideHair(0.07), BUTT, { low: C.roof + 0.1, dim: 0.4 }), 'polished');
  const tp = C.top + C.panel, xg = CX - C.groove / 2;
  solid('arc', true, bar([[C.panelS0, C.roof, 0.02], [slant(C.roof), C.roof, 0.05], [slant(tp), tp, 0.08], [C.panelS0, tp, 0.06]], -xg, xg, { a: sideHair(0.09), b: sideHair(0.09), low: C.roof + 0.1, dim: 0.4, nTop: 2 }), 'polished');
  darks('arc', C.panelS0 + 0.1, slant(2.2) - 0.25, 1.8, 2.5, CX - 0.15, CX + 0.15);
  // the recess behind the shield: a polished floor, cut away along the shield's tip, then the step up to the panel
  const plan = catchPlan(4.43), [f1, o1] = at.end.from(C.stepS, C.recess), [f2, o2] = at.end.from(C.panelS0 + 0.03, tp - 0.05), o0 = o1 + 0.4;
  const fall = (s) => { const u = (s - C.catchS1) / (f1 - C.catchS1); return o0 - (o0 - o1) * (0.55 * u + 0.45 * u * u); };
  const across = [-CX - 0.03, -3.4, -2.6, ...run(-1.95, 1.95, 0.075), 2.6, 3.4, CX + 0.03], NS = 12;
  const floorS = (i, j) => { const s0 = plan.cutAt(across[i]); return s0 + (f1 - s0) * j / NS; };
  const recess = grey(gridGeo(across.length, NS + 1, (i, j, q) => { const s = floorS(i, j); q[0] = across[i]; q[1] = s; q[2] = fall(s); }, (i, j, q) => { q[0] = j / NS; q[1] = across[i] / BRUSH_TILE; }), 1);
  // its normals are those of the plain curve, whatever the cut edge does; in shade under the shield and at the step's foot
  { const p = recess.attributes.position, n = recess.attributes.normal, c = recess.attributes.color; for (let i = 0; i < p.count; i++) { const s = p.getY(i), d = (fall(s + 0.01) - fall(s - 0.01)) / 0.02, l = Math.hypot(1, d), g = (0.6 + 0.4 * smooth((s - C.catchS1 - 0.5) / 1.1)) * (1 - 0.45 * smooth((s - f1 + 0.3) / 0.3)); n.setXYZ(i, 0, -d / l, 1 / l); c.setXYZ(i, g, g, g); } }
  const cutEdge = grey(gridGeo(across.length, 2, (i, j, q) => { const s = plan.cutAt(across[i]); q[0] = across[i]; q[1] = s; q[2] = j ? fall(s) : 1.1; }, (i, j, q) => { q[0] = across[i]; q[1] = j; }), 0.12);
  const step = gridGeo(2, 5, (i, j, q) => { q[0] = i ? CX + 0.03 : -CX - 0.03; q[1] = f1 + (f2 - f1) * j / 4; q[2] = o1 + (o2 - o1) * j / 4; }, (i, j, q) => { q[0] = i; q[1] = j / 4; }, { color: (i, j, q) => { q[0] = q[1] = q[2] = 0.35 + 0.35 * (j / 4) ** 2; } });
  put('end', 'polished', false, recess, step); put('end', 'polished', false, cutEdge);
  dark('end', C.catchS1 - 0.3, f1 + 0.2, 0.95, 1.2, -CX - 0.1, CX + 0.1);
  solid('arc', false, bar(box(C.coverS0, C.panelS0 + 0.4, 0.5, 0.92, 0.05), -XP - 0.1, XP + 0.1, { nTop: 2, low: 9, dim: 0.5 }), 'polished');
  // shadow behind the seam to the end piece
  dark('arc', C.endS1 - 0.6, C.coverS0 + 0.5, -1.4, 0.45, -XP - 0.1, XP + 0.1); darks('arc', C.endS1 - 0.6, C.coverS0 + 0.5, 0.4, 2.3, CX + 0.1, XP + 0.1);

  // --- the end piece ---
  const nose = (r, top, under) => { const p = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - Math.PI * i / 16, c = Math.cos(a), q = Math.sin(a); p.push([r * c, q * (q > 0 ? top : under), 0]); } return p; };
  const outline = [...nose(C.nose, C.low, C.under), [C.step, C.low, 0.05], [C.step + 0.04, C.top, 0.12], [C.endS1, C.top, 0.2], [C.endS1, C.lip, 0.5]];
  both('end', true, k => mirror(outline, HW - C.plate - 0.02, HW, k, sideHair(0.08), BRIGHT, { low: -1.7, dim: 0.85 }), 'polished');
  // the tabs round the pin stay inside the round the last link turns about
  const xt = XP - C.stripGap, xr = 4.79, tab = [...nose(PIN_R, PIN_R, 1.4), ...[0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].map(s => [s, PIN_R + (C.low - PIN_R) * smooth(s / 2.8), 0]), [C.step + 0.3, C.low, 0], [C.step + 0.3, -1.4, 0]];
  both('end', true, k => mirror(tab, CX + 0.02, xt, k, sideHair(0.09), sideHair(0.09), { low: -1.1, dim: 0.5 }));
  both('end', true, k => mirror([[C.step + 0.02, -1.4, 0.05], [C.endS1, -1.4, 0.05], [C.endS1 - SUNK, C.top - SUNK, 0.2], [C.step + 0.04 + SUNK, C.top - SUNK, 0.12]], xr, HW - C.plate - 0.02 + LAP, k, sideHair(0.09), BUTT, { low: -1.2, dim: 0.5 }), 'polished');
  darks('end', -0.4, C.step + 0.3, -1.1, 1.35, xt - 0.1, XP + 0.2);      // the slit beside them is open at its end
  solid('end', false, bar(box(1.8, C.endS1 + 0.1, -1.35, 1.5), -xr - 0.1, xr + 0.1, { low: 9, dim: 0.3 }));

  // --- the catch: lip and plate ---
  const xc = 4.43, back = [];      // the lip's back is one gentle curve from end to end, highest near its 6 o'clock end
  for (let i = 0; i <= 18; i++) { const u = i / 18, s = C.lipS1 - (C.lipS1 - C.lipS0) * u; back.push([s, C.lipIn + (C.lipOut - C.lipIn) * (1.7 * u - 0.7 * u * u), i === 0 ? 0.12 : i === 18 ? 0.16 : 0]); }
  const lip = bar([[C.lipS0 + 0.05, C.lipOut - 0.42, 0.14], [3.7, 1.75, 0.2], [3.7, 1.35, 0], [C.lipS1, 1.35, 0], ...back], -xc, xc, { a: sideHair(0.14), b: sideHair(0.14), nTop: 8, crown: 0.03, sideGrey: 0.8, max: 0.6 });
  put('end', 'polished', true, lip.skin); put('end', 'polished', true, lip.sides);
  solid('end', true, bar(box(C.catchS0 + 0.03, C.catchS1 - 0.03, 1.3, C.catchTop - 0.5, 0.05), -xc + 0.03, xc - 0.03), 'polished');
  const plate = badge(plan.outline, [plan.line, ...plan.fields], C.catchTop - 0.5, C.catchTop, 0.04, 0.07, 0.025);
  put('end', 'brushed', true, plate.face); put('end', 'polished', true, plate.rim);
  // light grey fields, two thirds as bright as the plate, and a paler line: both with a thin dark edge [R]
  put('end', 'blast', false, plate.floors.map((g, i) => grey(g, i ? 0.8 : 1)), plate.edges.map(g => grey(g, 0.2)));
  // the polished bevel under the plate's front edge
  const n = plan.front.length, drop = [[0, 0.03], [0.5, 0.2], [1, 0.55]];
  put('end', 'polished', true, gridGeo(n, 3, (i, j, q) => { const a = plan.front[i], b = plan.foot[i], [t, d] = drop[j]; q[0] = a[0] + (b[0] - a[0]) * t; q[1] = a[1] + (b[1] - a[1]) * t; q[2] = C.catchTop - d; }, (i, j, q) => { q[0] = i / n; q[1] = j / 2; }, { flip: true, color: (i, j, q) => { q[0] = q[1] = q[2] = 1 - 0.2 * j; } }));

  // --- the T-fit: slots in the cover, slide, spring, carriage ---
  const pill = (s, x, along, wide) => { const r = Math.min(along, wide) / 2, p = []; for (const [cx, cs, a0] of along < wide ? [[wide / 2 - r, 0, -Math.PI / 2], [r - wide / 2, 0, Math.PI / 2]] : [[0, along / 2 - r, 0], [0, r - along / 2, Math.PI]]) for (let i = 0; i <= 10; i++) { const a = a0 + Math.PI * i / 10; p.push([x + cx + r * Math.cos(a), s + cs + r * Math.sin(a)]); } return p; };
  const rect = (s0, s1, h) => [[-h, s0], [h, s0], [h, s1], [-h, s1]];
  inward('floor', rect(15.2, 24.1, XP - 0.02), C.slots.map(s => pill(s, 0, C.slotLong, C.slotWide)), 1.6, 0.2, 0, 0.14, 0.5, 'polished');
  const [v0, v1] = C.slideS, [t0, th] = C.tee, xs = XP - 0.14, slot = (s, k) => { const p = [[k * xs, s - 0.62]]; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 - Math.PI * i / 10; p.push([k * (xs - 1.28 + 0.62 * Math.cos(a)), s + 0.62 * Math.sin(a)]); } p.push([k * xs, s + 0.62]); return p; };
  const slide = [[-xs, v0], [xs, v0], ...C.pinsS.flatMap(s => slot(s, 1)), [xs, v1], [th, v1], [th, t0], [2.3, t0], [2.3, t0 - 0.8], [1.6, t0 - 0.8], [1.6, t0], [-th, t0], [-th, v1], [-xs, v1], ...C.pinsS.slice().reverse().flatMap(s => slot(s, -1).reverse())];
  inward('slide', slide, [pill(v0 + 1.1, 0, 1.1, 1.1)], C.slideO, 3.2, 0.06, 0.5, 0.06);
  for (const s of C.pinsS) {
    darks('slide', s - 0.7, s + 0.7, -0.7, -0.4, xs - 2, xs - 0.02);
    for (const k of [1, -1]) put('slide', 'rivet', false, rod(s, -1.2, 0.26, Math.min(k * (xs - 1.7), k * xs), Math.max(k * (xs - 1.7), k * xs), 0.95, 14), rod(s, -1.2, 0.42, Math.min(k * (xs - 1.05), k * (xs - 0.75)), Math.max(k * (xs - 1.05), k * (xs - 0.75)), 0.9, 14));
  }
  dark('slide', t0 - 0.9, v1 + 1.2, 0.2, 0.5, -XP, XP);       // behind the cut-out and the gap to the carriage
  const coilS = S - 8.6, half = C.arms[0] - 0.2, coil = new THREE.TubeGeometry(new Coil(coilS, -0.42, C.coil - C.wire, half - C.wire, C.turns), C.turns * 22, C.wire, 7);
  put('tail', 'rivet', false, grey(coil, 0.95));
  // the spring's two ends: one in the carriage's notch, one in the slide's
  const leg = (x, s0, s1) => grey(new THREE.CylinderGeometry(C.wire, C.wire, s1 - s0, 8).translate(x, (s0 + s1) / 2, -1.52), 0.9);
  put('tail', 'rivet', false, leg(half - C.wire, coilS - 2.2, coilS), leg(-half + C.wire, coilS, coilS + 1.6));
  const rows = rowsAt(BAND.widthClasp), b0 = S + C.bodyS[0], b1 = S + C.bodyS[1], kn = [];
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * i / 24; kn.push([S + PIN_R * Math.cos(a), PIN_R * Math.sin(a), 0]); }
  kn.push([b0, PIN_R, 0.1], [b0, -PIN_R, 0.25]);
  for (const k of [1, -1]) { const g = mirror(kn, rows[2].x0, rows[2].x1, k, HAIR, sideHair(0.22), { sideGrey: 0.95 }); put('tail', 'brushed', true, g.skin); put('tail', 'polished', true, g.sides); }
  solid('tail', false, bar(box(b0, b1, -PIN_R + SUNK, 1.4, 0.2), -rows[2].x0 - 0.3, rows[2].x0 + 0.3, { nTop: 2, low: -9 }));
  for (const k of [1, -1]) solid('tail', false, mirror(box(S + C.arms[2], b0 + 0.3, -PIN_R + 2 * SUNK, 1.2, 0.15), C.arms[0], C.arms[1], k, sideHair(0.1), sideHair(0.1)));

  // a dark tongue shuts the slit to the last link's outer bars; it points along that link
  const tongue = (where, s0, halfOf, sign) => {
    const L = band.halves[halfOf].L, h = L.heading[L.heading.length - 1], f = at[where](s0, 0), e = f.es, d = [sign * -Math.cos(h), -Math.sin(h)];   // from the pin into the link
    const ds = d[0] * e[0] + d[1] * e[1], dO = d[0] * f.eo[0] + d[1] * f.eo[1], pt = (u, v) => [s0 + ds * u - dO * v, dO * u + ds * v];
    const poly = densify([pt(1.0, -0.4), pt(2.1, -0.4), pt(2.1, 0.4), pt(1.0, 0.4)], 1);
    for (const k of [1, -1]) { const g = extrude(poly, 2.9, { center: k * 6.15, edge: 0.02 }); put(where, 'dark', false, [g.skin, g.capA, g.capB].map(q => grey(q, 0.08))); }
    return ds;
  };
  if (tongue('tail', S, 12, 1) < 0.8 || tongue('end', 0, 6, -1) > -0.8) warn('a last link does not lead away from the clasp');
  // pins: through both last links, and the ends that show in the flanks
  for (const [where, s] of [['tail', S], ['end', 0]]) put(where, 'dark', false, rod(s, 0, 0.42, 0.15 - rows[2].x1, rows[2].x1 - 0.15, 0.4, 16));
  for (const [where, s, o, r, x] of [['end', 0, 0, 0.42, HW + C.dome], ['arc', ...C.coverPin, 0.42, HW + C.dome], ['tail', S, 0, 0.5, rows[2].x1], ['end', ...C.innerPin, 0.3, XP - 0.12]]) { const p = pinEnds(s, o, r, x); put(where, 'rivet', false, p.steel); put(where, 'dark', false, p.dark); }

  // --- the crossways block and the end piece's inner block ---
  const [k0, k1] = C.blockS;
  solid('block', false, bar(box(k0, k1, C.blockO, 1.0, 0.12), -XP + 0.12, XP - 0.12, { a: sideHair(0.12), b: sideHair(0.12), nTop: 2 }), 'polished');
  const [i0, i1] = C.innerS, inner = [[i0 + 0.2, C.innerO, 0.12], [i1, C.innerO, 0.3], [i1, -1.3, 0.1], [i0 - 0.5, -1.3, 0.1], [i0 - 0.5, -2.35, 0.12]];
  for (const k of [1, -1]) solid('end', true, mirror(inner, 3.9, XP - 0.12, k, sideHair(0.1), sideHair(0.1), { sideGrey: 0.95 }), 'polished');
  solid('end', true, bar(box(3.6, i1 - 0.3, C.innerO + 0.03, -1.3, 0.1), -4.1, 4.1, { nTop: 2 }), 'polished');

  // --- the narrow blade: from its hinge at the block to the fold ---
  const sFold = S + C.fold, bow = -(C.wideO[0] + C.slimO[1]) / 2, slimPts = [], slimSt = run(C.hingeS, sFold, 0.8);
  for (const s of slimSt) slimPts.push([s, C.slimO[0], 0]);
  for (const s of slimSt.slice().reverse()) slimPts.push([s, C.slimO[1], 0]);
  const sw = (s) => C.neckHalf + (C.slimHalf - C.neckHalf) * smooth((s - C.blockS[1]) / 2.2);
  const slim = bar(slimPts, s => -sw(s), sw, { a: sideHair(0.1), b: sideHair(0.1), sideGrey: 0.8, nTop: 2 });
  put('arc', 'blade', true, slim.skin); put('arc', 'polished', true, slim.sides);
  put('arc', 'rivet', false, rod(C.hingeS, -2.2, 0.42, -C.neckHalf, C.neckHalf), rod(C.hingeS, -2.2, 0.3, -C.neckHalf - 0.7, C.neckHalf + 0.7, 0.8));

  // --- the wide blade: satin face to the wrist, polished edges, forked towards its block, a window before the fold ---
  const sB0 = i1 - 0.4, w0 = sFold - C.windowEnd[0], w1 = sFold - C.windowEnd[1], bev = 0.12, [oF, oB] = C.wideO, rr = 0.8;
  const outer = (s) => C.wideHalf + (C.forkHalf - C.wideHalf) * (1 - smooth((s - sB0) / 10));
  const fork = (s) => 4.4 * Math.pow(Math.max(0, 1 - (s - sB0) / (C.forkS - sB0)), 0.6);
  const win = (s) => { const d = Math.min(rr, s - w0, w1 - s); return C.windowHalf - rr + Math.sqrt(Math.max(0, rr * rr - (rr - d) ** 2)); };
  const denseFork = run(0, 1, 1 / 30).map(t => C.forkS - (C.forkS - sB0) * (1 - t) ** 2);
  const winSt = [...run(w0, w0 + rr, 0.1), ...run(w0 + rr, w1 - rr, 0.7).slice(1), ...run(w1 - rr, w1, 0.1).slice(1)];
  for (const k of [1, -1]) {
    for (const [st, inn] of [[denseFork, fork], [run(C.forkS, w0, 0.6), () => 0], [winSt, win], [run(w1, sFold, 0.4), () => 0]]) {
      const open = inn(st[1]) > 0, b = (s) => (open ? Math.min(bev, inn(s)) : 0);
      put('arc', 'blade', true,
        ribbon(s => [k * (inn(s) + b(s)), oF], s => [k * (outer(s) - bev), oF], st, [0, 0, -1], 1, 5),
        ribbon(s => [k * inn(s), oB], s => [k * outer(s), oB], st, [0, 0, 1], 0.5));
      put('arc', 'polished', true,
        ribbon(s => [k * (outer(s) - bev), oF], s => [k * outer(s), oF + bev], st, [k, 0, -1]),
        ribbon(s => [k * outer(s), oF + bev], s => [k * outer(s), oB], st, [k, 0, 0], 0.9));
      if (open) put('arc', 'polished', false,
        ribbon(s => [k * (inn(s) + b(s)), oF], s => [k * inn(s), oF + b(s)], st, [-k, 0, -1]),
        ribbon(s => [k * inn(s), oF + b(s)], s => [k * inn(s), oB], st, [-k, 0, 0], 0.7));
    }
  }
  for (const [s, dir, h] of [[w0, 1, C.windowHalf - rr], [w1, -1, C.windowHalf - rr]]) put('arc', 'polished', false, grey(gridGeo(2, 2, (i, j, q) => { q[0] = h * (2 * i - 1); q[1] = s; q[2] = j ? oB : oF; }, (i, j, q) => { q[0] = i; q[1] = j; }, { flip: dir > 0 }), 0.8));
  // the fold: three knuckles on one pin, whose round ends show at the sides [R]
  const ob = -bow, sb = sFold + C.barrel * 0.5, w = C.wideHalf;
  put('arc', 'polished', true, rod(sb, ob, C.barrel, -2.7, 2.7), rod(sb, ob, C.barrel, 2.78, w), rod(sb, ob, C.barrel, -w, -2.78), rod(sb, ob, 0.4, -w + 0.1, w - 0.1, 0.4, 12));
  for (const k of [1, -1]) { const dome = lathe([[...run(0, 1, 0.12)].map(t => [Math.max(1e-4, 0.52 * Math.cos(t * Math.PI / 2)), 0.3 * Math.sin(t * Math.PI / 2)])], { segs: 24 }); put('arc', 'rivet', false, grey(dome, 1).rotateY(k * Math.PI / 2).translate(k * w, sb, ob)); }

  // --- place it all, count it, check it ---
  const grain = blasted(), blast = new THREE.MeshStandardMaterial({ name: 'clasp, etched steel', color: 0xc4c6c8, metalness: 0.85, roughness: 0.5, map: grain, vertexColors: true });
  const mats = { brushed: M.brushedAO, polished: F.link, rivet: F.rivet, dark: M.dark, blast, blade: M.satin }, sum = {}, box3 = new THREE.Box3();
  let tris = 0;
  for (const [key, geos] of Object.entries(bins)) {
    const [where, finish, c] = key.split('|');
    for (const g of geos) {
      if (!g.attributes.uv || !g.attributes.color || !g.index) warn(`a ${finish} piece lacks surface coordinates, grey or an index`);
      (sum[`${finish}|${c}`] ||= []).push(lay(g, at[where]));
    }
  }
  for (const [key, geos] of Object.entries(sum)) {
    const [finish, c] = key.split('|'), g = merge(geos), m = new THREE.Mesh(g, mats[finish]);
    m.name = `clasp, ${finish}${c === '1' ? '' : ', no shadow'}`; m.castShadow = c === '1'; m.receiveShadow = true;
    g.computeBoundingBox(); box3.union(g.boundingBox);
    if (!Number.isFinite(g.boundingBox.min.x + g.boundingBox.max.z)) warn(`${finish} has a point that is not a number`);
    tris += g.index.count / 3;
    group.add(m);
  }
  // the last links' bars must clear the clasp's knuckles, and the folded blades must clear every link they lie under
  let room = Infinity, under = Infinity;
  for (const half of [12, 6]) {
    const { L, links } = band.halves[half], k = links.length - 1, sign = half === 12 ? 1 : -1, end = half === 12 ? at.arc(S, 0).p : at.arc(0, 0).p, pin = L.pins[k + 1];
    if (Math.hypot(sign * pin[0] - end[0], pin[1] - end[1]) > 0.01) warn(`the ${half} o'clock half's last pin is not where the clasp holds it`);
    for (const [y, z] of placeLink(L, k, links[k].outer)) room = Math.min(room, Math.hypot(sign * y - end[0], z - end[1]) - PIN_R);
  }
  const stack = [...run(S + 1.7, sb + C.barrel, 0.5).map(s => at.arc(s, C.slimO[1]).p), ...run(S + 1.7, sb + C.barrel, 0.5).reverse().map(s => at.arc(s, C.wideO[0]).p)], links12 = band.halves[12].links;
  for (let k = links12.length - 3; k < links12.length; k++) for (const row of ['outer', 'centre']) under = Math.min(under, polyGap(stack, placeLink(L12, k, links12[k][row])));
  if (room < 0.08) warn(`a last link's outer bars are ${room.toFixed(3)} from the clasp's knuckles`);
  if (under < 0.05) warn(`the folded blades are ${under.toFixed(3)} from the links over them`);
  const width = box3.max.x - box3.min.x;
  if (Math.abs(width - BAND.claspWidth) > 0.25) warn(`it is ${width.toFixed(2)} wide, not ${BAND.claspWidth}`);
  if (tris > 110000) warn(`${tris} triangles, over 110,000`);
  report.clasp = { triangles: tris, drawCalls: group.children.length, width: +width.toFixed(2), roomAtLinks: +room.toFixed(3), roomUnderLinks: +under.toFixed(3), y: [+box3.min.y.toFixed(2), +box3.max.y.toFixed(2)], z: [+box3.min.z.toFixed(2), +box3.max.z.toFixed(2)] };
  return { group, dispose() { for (const d of [grain, blast]) d.dispose(); } };
}
