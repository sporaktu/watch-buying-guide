// The Sinn 104's H-link bracelet: two solid end links, 7 brushed links on the 12 o'clock half and 6 on the other, and the
// polished pad that straddles every joint. Where each piece lies comes from band.js; this file is their surfaces.
//
// A piece is built in its own frame, x across the band, y along it away from the case, z outward, and laid on the loop by
// place(). Every grid point carries its true normal, so a face shades right however coarse its grid is.
//
// A link from the side: flat on the wrist, one shallow arch outside that stops at a crease, then a round end. The foremost
// part of that round is a circle about the link's own pin, so two links stay the same hair apart however the joint bends.
// What shows of it from outside is polished: the narrow strip at each joint.
// Links, pads and end links are merged by finish: four draw calls. Only the pads mirror F.pad's room: its slanting bands are
// painted for their broad crowns, and on a strip or an edge as narrow as a joint's they would repeat as stripes.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { polyGap } from '../../kit/link.js';
import { D } from './dims.js';
import { BAND, bandWidth, firstJoint, solveBand } from './band.js';

/** The written figures: the same object as band.js's BAND, so a trial value reaches the loop that is built. */
export const BRACELET = BAND;

/** Shape of a link and a pad, mm, beyond what band.js gives. [R] read off a photograph, [E] estimated. */
const LINK = {
  // NOT IN DIMS: band.js has 0.35 between two links. Side-on (Teddy Baldassarre 5) two round ends all but touch.
  gap: 0.1,
  crease: 0.85, creaseUp: 1.01,   // [R] the arch stops this far past the pin: the polished strip is 0.8 to 0.9 wide on the flat picture
  strip: 26 * Math.PI / 180,      // [E] the strip starts this steeply, so its edge shows as a line
  round: [12, -14].map(d => d * Math.PI / 180),   // [E] the circle about the pin, between these heights
  flat: 0.35,           // [R] the wrist side is flat to this far past the pin, then turns up in a long round
  edge: 0.13,           // [E] radius of the long edges
};
// Beside a pad the gap is narrower than at its ends: 0.15 to 0.25 against 0.3 to 0.5 on the dealer's flat picture.
const NOTCH = { end: BAND.notchGap, side: 0.2, corner: 1.25 };   // corner [R]: 1.3 on both the flat picture and the dealer's inside view
const PAD = { up: 1.5, along: 11.3, across: 100, corner: 0.95, roll: 0.32, rollIn: 0.4 };   // [R] corner; the rest [E]: heights and the radii of its crown
const HOLE = 0.98;      // [R] radius of a screw's hole, two thirds of the link's thickness
// [R] The dealer's inside view shows a hex screw in each of the four links next to the clasp, at the end nearer the clasp, and
// none further up; on the 6 o'clock half two show and a third is assumed. Both flanks: one view shows each.
const SCREWS = [4, 3];

const T = BRUSH_TILE, HALF_PI = Math.PI / 2;
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n));

// ---------------------------------------------------------------------------------------------------------------
// Surfaces. A vertex is [x, y, z, nx, ny, nz, u, v, grey]; clasp.js builds from these too.

/** An indexed geometry from vertices and triangles, each triangle turned to face the way its normals point. */
export function surface(V, tris) {
  const n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), idx = [];
  V.forEach((q, i) => {
    const l = Math.hypot(q[3], q[4], q[5]) || 1;
    P.set([q[0], q[1], q[2]], i * 3); N.set([q[3] / l, q[4] / l, q[5] / l], i * 3); U.set([q[6], q[7]], i * 2); C.fill(q[8], i * 3, i * 3 + 3);
  });
  for (const [a, b, c] of tris) {
    const A = V[a], B = V[b], E = V[c], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-14) continue;   // no area
    const side = x * (A[3] + B[3] + E[3]) + y * (A[4] + B[4] + E[4]) + z * (A[5] + B[5] + E[5]);
    if (side >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

/** A grid of ni by nj vertices, f(i, j) giving each. */
export function patch(ni, nj, f) {
  const V = [], tris = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    V.push(f(i, j));
    if (i && j) { const d = i * nj + j, c = d - 1, b = d - nj, a = b - 1; tris.push([a, c, d], [a, d, b]); }
  }
  return surface(V, tris);
}

/**
 * A flat outline with holes, cut fine and laid on a surface: map(a, b) gives the vertex for the outline's point (a, b).
 * Edges longer than `max` are halved until none is left, the same on both sides of an edge, so nothing opens; `weigh`
 * says how much each direction counts (only the direction in which the surface bends needs cutting).
 */
export function sheet(outline, holes, map, { max = Infinity, weigh = [1, 1] } = {}) {
  const pts = [outline, ...holes].flat().map(p => [p[0], p[1]]), v2 = (l) => l.map(p => new THREE.Vector2(p[0], p[1]));
  let tris = THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2));
  const far = (a, b) => Math.hypot((pts[a][0] - pts[b][0]) * weigh[0], (pts[a][1] - pts[b][1]) * weigh[1]) > max;
  for (let round = 0; round < 12; round++) {
    const mids = new Map(), next = [];
    const mid = (a, b) => {
      if (!far(a, b)) return -1;
      const k = a < b ? `${a},${b}` : `${b},${a}`;
      if (!mids.has(k)) { mids.set(k, pts.length); pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]); }
      return mids.get(k);
    };
    for (const [a, b, c] of tris) {
      const p = mid(a, b), q = mid(b, c), r = mid(c, a), cut = (p >= 0) + (q >= 0) + (r >= 0);
      if (!cut) next.push([a, b, c]);
      else if (cut === 3) next.push([a, p, r], [p, b, q], [r, q, c], [p, q, r]);
      else if (cut === 1) { if (p >= 0) next.push([a, p, c], [p, b, c]); else if (q >= 0) next.push([b, q, a], [q, c, a]); else next.push([c, r, b], [r, a, b]); }
      else if (p < 0) next.push([c, r, q], [r, a, q], [a, b, q]);
      else if (q < 0) next.push([a, p, r], [p, b, r], [b, c, r]);
      else next.push([b, q, p], [q, c, p], [c, a, p]);
    }
    tris = next;
    if (!mids.size) break;
  }
  return surface(pts.map(p => map(p[0], p[1])), tris);
}

/**
 * A small turned part (screw head, hole, pin) about the axis through `at` along x, looking to side sx. The run is [r, d]
 * from the axis outward, d counted out of the face; each step of it is a crisp band, with its own grey if a third number
 * is given.
 */
export function turned(run, at, sx, { segs = 28, tile = T } = {}) {
  const list = [];
  for (let k = 1; k < run.length; k++) {
    const [r0, d0, g0 = 1] = run[k - 1], [r1, d1, g1 = 1] = run[k], l = Math.hypot(r1 - r0, d1 - d0) || 1;
    const nr = -(d1 - d0) / l, nd = (r1 - r0) / l;
    list.push(patch(2, segs + 1, (i, j) => {
      const a = 2 * Math.PI * j / segs, c = Math.cos(a), s = Math.sin(a), r = i ? r1 : r0, d = i ? d1 : d0;
      return [at[0] + sx * d, at[1] + r * c, at[2] + r * s, sx * nd, nr * c, nr * s, (at[1] + r * c) / tile, (at[2] + r * s + d) / tile, i ? g1 : g0];
    }));
  }
  return merge(list);
}

/** A six-sided socket `af` across its flats, sunk `deep` into a face of radius r that lies d out of `at`. */
export function hexSocket(at, sx, r, d, af, deep) {
  const ring = (R, n, turn = 0) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n + turn; return [at[1] + R * Math.cos(a), at[2] + R * Math.sin(a)]; });
  const hex = ring(af / Math.sqrt(3), 6, 0.3), x = at[0] + sx * d, list = [];
  list.push(sheet(ring(r, 28), [hex], (y, z) => [x, y, z, sx, 0, 0, y / T, z / T, 0.95]));
  hex.forEach((p, i) => {
    const q = hex[(i + 1) % 6], ny = at[1] - (p[0] + q[0]) / 2, nz = at[2] - (p[1] + q[1]) / 2;
    list.push(patch(2, 2, (a, b) => { const e = b ? q : p; return [x - sx * a * deep, e[0], e[1], 0, ny, nz, (e[0] + a) / T, e[1] / T, a ? 0.25 : 0.7]; }));
  });
  list.push(sheet(hex, [], (y, z) => [x - sx * deep, y, z, sx, 0, 0, y / T, z / T, 0.25]));
  return merge(list);
}

/** A cap screw sunk in a flank: the hole's wall, a dark ring round the head, the head and its socket. */
export function flankScrew(at, sx) {
  return merge([
    turned([[HOLE - 0.09, -0.4, 0.25], [HOLE, -0.4, 0.25], [HOLE, -0.05, 0.6], [HOLE + 0.05, 0, 0.9]], at, sx),
    turned([[HOLE - 0.14, -0.1, 0.95], [HOLE - 0.08, -0.17, 0.9], [HOLE - 0.08, -0.4, 0.25]], at, sx),
    hexSocket(at, sx, HOLE - 0.14, -0.1, 1.08, 0.8),
  ]);
}

/** Lays a piece on the loop: x across, y along (away from the case), z outward. Always a rotation, never a mirror. */
export function place({ a, b, th, half }) {
  const k = half ? -1 : 1, c = Math.cos(th), s = Math.sin(th);
  return new THREE.Matrix4().makeBasis(new THREE.Vector3(k, 0, 0), new THREE.Vector3(0, c, s), new THREE.Vector3(0, -k * s, k * c))
    .setPosition(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
}

/** Geometry sorted by finish, merged at the end. Says which piece is missing an attribute instead of drawing it black. */
export function makeBag(report, part) {
  const lists = {}, need = ['position', 'normal', 'uv', 'color'];
  return {
    add(finish, g, m = null) {
      for (const k of need) if (!g.attributes[k]) report.warnings.push(`${part}: a ${finish} piece has no ${k}`);
      if (g.index && g.index.count === 0) return;
      (lists[finish] ||= []).push(m ? g.clone().applyMatrix4(m) : g);
    },
    mesh(finish, material, name) {
      const g = merge(lists[finish] || []);
      if (!g) { report.warnings.push(`${part}: the ${finish} pieces do not merge`); return new THREE.Group(); }
      if (!g.attributes.position.array.every(Number.isFinite)) report.warnings.push(`${part}: a ${finish} piece has a point that is not a number`);
      const m = new THREE.Mesh(g, material);
      m.name = name; m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The link

/** Points of a soft bend from p to q whose two tangents meet at c: [v, h, nv, nh], the normals to the left of travel's right. */
const bend = (p, c, q, n) => steps(0, 1, n).map(t => {
  const dv = (1 - t) * (c[0] - p[0]) + t * (q[0] - c[0]), dh = (1 - t) * (c[1] - p[1]) + t * (q[1] - c[1]), l = Math.hypot(dv, dh);
  return [(1 - t) ** 2 * p[0] + 2 * t * (1 - t) * c[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * t * (1 - t) * c[1] + t * t * q[1], -dh / l, dv / l];
});
/** Where the line through p along angle a meets the one through q along angle b. */
const meet = (p, a, q, b) => { const k = ((q[0] - p[0]) * Math.sin(b) - (q[1] - p[1]) * Math.cos(b)) / Math.sin(b - a); return [p[0] + k * Math.cos(a), p[1] + k * Math.sin(a)]; };

/**
 * The outer end of a link's side profile, v the distance from the link's middle. arch(v) is [height, slope] of the arch;
 * strip and under are the round end above and below its tip, as [v, h, nv, nh, grey].
 */
function endProfile(o) {
  const mid = (o.pitch - o.pinGap) / 2, rho = (o.pinGap - LINK.gap) / 2, vc = mid + LINK.crease, up = o.thicknessUp, down = o.thicknessDown;
  const R = vc * vc / (2 * (up - LINK.creaseUp)), arch = (v) => [up - v * v / (2 * R), -v / R];
  const [a1, a0] = LINK.round, on = (a) => [mid + rho * Math.cos(a), rho * Math.sin(a), Math.cos(a), Math.sin(a)], q1 = on(a1), q0 = on(a0), foot = [mid + LINK.flat, -down], c = [vc, LINK.creaseUp];
  const turnDown = (list) => list.map(([v, h, nv, nh]) => (nv < 0 || (nv === 0 && nh === 0) ? [v, h, -nv, -nh] : [v, h, nv, nh]));
  const strip = turnDown([...bend(c, meet(c, -LINK.strip, q1, a1 - HALF_PI), q1, 6), ...steps(a1, 0, 2).slice(1).map(on)]);
  const under = [...steps(0, a0, 1).map(on), ...turnDown(bend(q0, meet(q0, a0 - HALF_PI, foot, Math.PI), foot, 9).slice(1))];
  under[under.length - 1] = [...foot, 0, -1];
  return {
    mid, vc, up, down, arch, flat: foot[0],
    strip: strip.map((q, i) => [...q, mix(1, 0.4, (i / 8) ** 1.5)]), under: under.map((q, i) => [...q, mix(0.4, 0.96, soft(i / 8))]),
  };
}

/** The notch: its floor's distance from the link's middle, its half width, its corner radius and that corner's centre. */
function notchOf(o, mid) {
  const f = mid + o.pinGap / 2 - o.padLength / 2 - NOTCH.end, x = o.padWidth / 2 + NOTCH.side, r = NOTCH.corner;
  return { f, x, r, cx: x - r, cv: f + r };
}

/** Points across the notch's floor and round its corners, grown by e into the steel and moved by d: [x, v, and the way out of the steel mx, mv]. */
function notchPath(N, e = 0, d = 0) {
  const R = N.r + e, corner = steps(0, HALF_PI, 7).map(a => [N.cx + R * Math.sin(a), d + N.cv - R * Math.cos(a), -Math.sin(a), Math.cos(a)]);
  return [...[...corner].reverse().map(([x, v, mx, mv]) => [-x, v, -mx, mv]), ...steps(-N.cx, N.cx, 4).slice(1, -1).map(x => [x, d + N.f - e, 0, 1]), ...corner];
}

/** The rolled long edge of a flank: `loop` ([v, h, nv, nh, grey]) eased in by e at the side x(v) that faces sx. */
function flankEdge(loop, x, sx, e, uv, grey = 1) {
  return patch(loop.length, 5, (i, j) => {
    const [v, h, nv, nh, g] = loop[i], a = HALF_PI * j / 4, s = Math.sin(a), c = Math.cos(a);
    const px = x(v) - sx * e * (1 - s), pv = v - nv * e * (1 - c), ph = h - nh * e * (1 - c);
    return [px, pv, ph, sx * s, nv * c, nh * c, ...uv(px, pv, ph), g * grey];
  });
}

/**
 * The notch's walls with their eased edges, from the skin above to the one below; skin(x, v) = [height, slope along, slope
 * across]. `lean` tilts the floor: see addLink. An `open` wall just runs down out of sight.
 */
function notchWalls(N, top, bottom, e, side, uv, { lean = 0, open = false } = {}) {
  const hi = notchPath(N, 0, lean * TOP), low = bottom(0, 0)[0], lo = notchPath(N, 0, lean * low), list = [];
  for (const [path, skin, k] of open ? [[hi, top, 1]] : [[hi, top, 1], [lo, bottom, -1]]) {
    list.push(patch(path.length, 5, (i, j) => {
      const [x, v, mx, mv] = path[i], a = HALF_PI * j / 4, s = Math.sin(a), c = Math.cos(a), px = x - mx * e * (1 - s), v1 = v - mv * e * (1 - s), [h, hv, hx = 0] = skin(px, v1), l = Math.hypot(1, hv, hx);
      const ph = h - k * e * (1 - c);
      return [px, side * v1, ph, mx * s - k * hx / l * c, side * (mv * s - k * hv / l * c), k * c / l, ...uv(px, side * v1, ph), mix(1, 0.72, s)];
    }));
  }
  list.push(patch(hi.length, 6, (i, j) => {
    const [x, v, mx, mv] = hi[i], t = j / 5, z1 = top(x, v)[0] - e, z0 = low + (open ? 0 : e), pv = mix(v, lo[i][1], t);
    return [x, side * pv, mix(z1, z0, t), mx, side * mv, -lean * mv, (x + v) / T, mix(z1, z0, t) / T, open ? mix(0.7, 0.3, soft(t * 2)) : 0.3 + 0.42 * (2 * t - 1) ** 2];
  }));
  return list;
}
const TOP = 1.4;   // about how high the arch stands over a notch

/**
 * One brushed link: an H on its side. s0 is its middle's distance along the band, screwed whether its clasp end is, turns the
 * angles it makes with the pads at its two ends, the case's first.
 * A STATED TRICK: each notch's floor leans with the pad that lies in it, so the dark line round every pad is even. A real
 * bracelet's links are all alike, and the line opens a little on the outside of a bent joint.
 */
function addLink(bag, m, o, s0, run, screwed, turns) {
  const E = endProfile(o), N = notchOf(o, E.mid), e = LINK.edge, w = (v) => bandWidth(s0 + v, o) / 2, lean = turns.map(Math.tan);
  const uv = (x, v) => [(run + s0 + v) / T, x / T];
  const arch = (x, v) => E.arch(v), flat = () => [-E.down, 0];
  const inner = notchPath(N, e), xi = N.x + e, xs = inner.map(p => p[0]);
  const rows = steps(-1, 1, 12), over = lean.map(k => k * TOP), below = lean.map(k => -k * E.down);
  const span = (v, t, d) => mix(-(v + d[0]), v + d[1], (t + 1) / 2);   // from one notch to the other, each moved by its own d
  // The skin inside the notches' width, then the two arms, which share its rows so that nothing opens between them.
  bag.add('brushed', patch(rows.length, xs.length, (i, j) => { const v = span(inner[j][1], rows[i], over), [h, s] = E.arch(v); return [xs[j], v, h, 0, -s, 1, ...uv(xs[j], v), 1]; }), m);
  bag.add('brushed', patch(3, xs.length, (i, j) => { const v = span(inner[j][1], i - 1, below); return [xs[j], v, -E.down, 0, 0, -1, ...uv(xs[j], v), 1]; }), m);
  const vs = [...steps(-E.vc, -(N.cv + over[0]), 2).slice(0, -1), ...rows.map(t => span(N.cv, t, over)), ...steps(N.cv + over[1], E.vc, 2).slice(1)];
  const across = (sx, v, t) => sx * mix(xi, w(v) - e, t);
  const crest = (from) => [...steps(from, E.vc, 6).map(v => { const [h, s] = E.arch(v), l = Math.hypot(1, s); return [v, h, -s / l, 1 / l, 1]; }), ...E.strip.slice(1), ...E.under.slice(1)];
  const cut = (l) => l.map(([v, h, nv, nh]) => [v - nv * e, h - nh * e]);
  for (const sx of [-1, 1]) {
    bag.add('brushed', patch(vs.length, 4, (i, j) => { const v = vs[i], x = across(sx, v, j / 3), [h, s] = E.arch(v); return [x, v, h, 0, -s, 1, ...uv(x, v), 1]; }), m);
    bag.add('brushed', patch(3, 3, (i, j) => { const v = (i - 1) * E.flat, x = across(sx, v, j / 2); return [x, v, -E.down, 0, 0, -1, ...uv(x, v), 0.96]; }), m);
    for (const k of [-1, 1]) for (const [finish, list] of [['steel', E.strip], ['brushed', E.under]]) {
      bag.add(finish, patch(list.length, 3, (i, j) => { const [v, h, nv, nh, g] = list[i], x = across(sx, k * v, j / 2); return [x, k * v, h, 0, k * nv, nh, (run + s0 + k * (v + E.down - Math.abs(h))) / T, x / T, g]; }), m);
    }
    // The outer flank: the whole outline, its edge eased and polished as on the photographs, with the screw's hole.
    const half = [...crest(0), [E.flat / 2, -E.down, 0, -1, 1], [0, -E.down, 0, -1, 1]];
    const loop = [...half, ...half.slice(0, -1).reverse().map(([v, h, nv, nh, g]) => [-v, h, -nv, nh, g])];
    bag.add('steel', flankEdge(loop, (v) => sx * w(v), sx, e, uv), m);
    const hole = steps(0, 2 * Math.PI, 28).slice(1).map(a => [E.mid + (HOLE + 0.05) * Math.cos(a), (HOLE + 0.05) * Math.sin(a)]);
    bag.add('brushed', sheet(cut(loop.slice(0, -1)), screwed ? [hole] : [], (v, h) => [sx * w(v), v, h, sx, 0, 0, (run + s0 + v) / T, h / T, 0.97]), m);
    if (screwed) bag.add('brushed', flankScrew([sx * w(E.mid), E.mid, 0], sx), m);
    // The arms' inner flanks, past the notch's corners.
    for (const k of [-1, 1]) {
      const q = (k + 1) / 2, arm = [...crest(N.cv + over[q]), [N.cv + below[q], -E.down, 0, -1, 1]].map(([v, h, nv, nh, g]) => [k * v, h, k * nv, nh, g]);
      bag.add('brushed', flankEdge(arm, () => sx * N.x, -sx, e, uv, 0.8), m);
      bag.add('brushed', sheet(cut(arm), [], (v, h) => [sx * N.x, v, h, -sx, 0, 0, (run + s0 + v) / T, h / T, 0.4]), m);
    }
  }
  for (const k of [-1, 1]) {
    for (const g of notchWalls(N, arch, flat, e, k, uv, { lean: lean[(k + 1) / 2] })) bag.add('brushed', g, m);
    addFiller(bag, m, k * (N.f - 0.2), k * (E.mid + 1.72), N.x - 0.01);
  }
}

/** Something dark in the bottom of a notch, inside the pad and reaching the next link's: the gap round a pad is black on every photograph. */
export function addFiller(bag, m, v0, v1, x) {
  const z = [-0.5, 0.35], g = 0.5;
  for (const [h, n] of [[z[1], 1], [z[0], -1]]) bag.add('dark', patch(2, 2, (i, j) => [j ? x : -x, i ? v1 : v0, h, 0, 0, n, i, j, g]), m);
  for (const [v, n] of [[v0, Math.sign(v0 - v1)], [v1, Math.sign(v1 - v0)]]) bag.add('dark', patch(2, 2, (i, j) => [j ? x : -x, v, z[i], 0, n, 0, i, j, g]), m);
}

// ---------------------------------------------------------------------------------------------------------------
// The pad: a pillow with rounded corners, crowned along and across, polished outside and brushed on the wrist side.

/** The pad's outline drawn in by d: [x, y, and the way out of it mx, my], anticlockwise. */
function padOutline(o, d) {
  const L = o.padLength / 2, W = o.padWidth / 2, r = PAD.corner, out = [];
  const centres = [[W - r, L - r, 0], [r - W, L - r, 1], [r - W, r - L, 2], [W - r, r - L, 3]];
  centres.forEach(([cx, cy, q], k) => {
    for (const t of steps(0, 1, 7)) { const a = HALF_PI * (q + t); out.push([cx + (r - d) * Math.cos(a), cy + (r - d) * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    const [nx, ny] = centres[(k + 1) % 4], a = HALF_PI * (q + 1), c = Math.cos(a), s = Math.sin(a);
    for (const t of k % 2 ? [1 / 3, 2 / 3] : [0.2, 0.4, 0.6, 0.8]) out.push([mix(cx, nx, t) + (r - d) * c, mix(cy, ny, t) + (r - d) * s, c, s]);
  });
  out.push(out[0]);
  return out;
}

function padSurfaces(o) {
  const top = (x, y) => { const sx = -x / PAD.across, sy = -y / PAD.along, l = Math.hypot(sx, sy, 1); return [PAD.up - y * y / (2 * PAD.along) - x * x / (2 * PAD.across), -sx / l, -sy / l, 1 / l]; };
  const e = PAD.roll, b = PAD.rollIn, down = o.thicknessDown, P = padOutline(o, 0), Pe = padOutline(o, e), Pb = padOutline(o, b), n = P.length;
  const shoulder = Pe.map(([x, y, mx, my]) => { const [h, nx, ny, nz] = top(x, y); return { c: [x - e * nx, y - e * ny, h - e * nz], n: [nx, ny, nz], m: [mx, my] }; });
  const rolled = (q, t) => { const N = [mix(q.n[0], q.m[0], t), mix(q.n[1], q.m[1], t), mix(q.n[2], 0, t)], l = Math.hypot(...N); return N.map(v => v / l); };
  const wallTop = shoulder.map(q => [q.c[0] + e * q.m[0], q.c[1] + e * q.m[1], q.c[2]]);
  const outside = [
    patch(6, n, (i, j) => { const x = Pe[j][0] * i / 5, y = Pe[j][1] * i / 5, [h, nx, ny, nz] = top(x, y); return [x, y, h, nx, ny, nz, y / T, x / T, 1]; }),
    patch(7, n, (i, j) => { const q = shoulder[j], N = rolled(q, soft(i / 6) * 0.5 + i / 12); return [q.c[0] + e * N[0], q.c[1] + e * N[1], q.c[2] + e * N[2], ...N, Pe[j][1] / T, Pe[j][0] / T, mix(1, 0.8, i / 6)]; }),
    patch(3, n, (i, j) => { const t = i / 2, w = wallTop[j]; return [mix(w[0], P[j][0], t), mix(w[1], P[j][1], t), mix(w[2], 0, t), P[j][2], P[j][3], 0, j / 9, i / 9, mix(0.8, 0.42, t)]; }),
  ];
  const inside = [
    patch(2, n, (i, j) => [P[j][0], P[j][1], i ? b - down : 0, P[j][2], P[j][3], 0, P[j][1] / T, (P[j][0] + i) / T, i ? 0.7 : 0.42]),
    patch(6, n, (i, j) => { const a = HALF_PI * i / 5, s = Math.sin(a), c = Math.cos(a), q = Pb[j]; return [q[0] + b * c * q[2], q[1] + b * c * q[3], b - down - b * s, c * q[2], c * q[3], -s, (q[1] + b * c * q[3]) / T, (q[0] + b * c * q[2]) / T, mix(0.7, 1, i / 5)]; }),
    patch(2, n, (i, j) => [Pb[j][0] * i, Pb[j][1] * i, -down, 0, 0, -1, Pb[j][1] * i / T, Pb[j][0] * i / T, 1]),
  ];
  return { outside: merge(outside), inside: merge(inside) };
}

// ---------------------------------------------------------------------------------------------------------------
// The end link: the far half of a link, run on as a flat that falls like the lugs until it meets the round case.

// The top climbs from the barrel at the pin right up to the case's top edge under the bezel's teeth, all the way across: a
// ruled surface from an arc round the case to the barrel, steepest in the middle and all but level with the lugs beside them.
const RIM = { r: 19.85, z: 6.25, lugs: 0.15, on: 0.2 };   // [R] v_endlink.jpg: no flank shows above it. At the lugs it lies `lugs` lower; it runs `on` into the case
const BARREL = { r: 3, slope: 18 * Math.PI / 180 };       // [E] radius of the bend over the pin, and how steeply it reaches the crease
const REACH_LOW = 19.45;                                  // below, it goes in to the screwed back

/** pin: the end link's pin as [|y|, z]. Frame: v from the pin away from the case along the lean, h outward from it. */
function addEndLink(bag, m, o, pin, run, turn) {
  const E = endProfile(o), N0 = notchOf(o, E.mid), e = LINK.edge, W = o.widthLug / 2, c = Math.cos(o.lean), s = Math.sin(o.lean), lean = Math.tan(turn);
  const local = (Y, Z) => [(Y - pin[0]) * c + (Z - pin[1]) * s, -(Y - pin[0]) * s + (Z - pin[1]) * c];
  const N = { ...N0, f: N0.f - E.mid, cv: N0.cv - E.mid }, vc = LINK.crease, axis = [vc - BARREL.r * Math.sin(BARREL.slope), LINK.creaseUp - BARREL.r * Math.cos(BARREL.slope)];
  const rule = (x) => {
    const p = local(Math.sqrt(RIM.r ** 2 - x * x), RIM.z - RIM.lugs * soft((Math.abs(x) - 8.3) / 1.6)), dv = axis[0] - p[0], dh = axis[1] - p[1];
    return { p, a: Math.atan2(dh, dv) + Math.asin(BARREL.r / Math.hypot(dv, dh)) };   // from the case, touching the barrel
  };
  const height = (x, v) => { const { p, a } = rule(x); return v < axis[0] - BARREL.r * Math.sin(a) ? p[1] + (v - p[0]) * Math.tan(a) : axis[1] + Math.sqrt(Math.max(0, BARREL.r ** 2 - (v - axis[0]) ** 2)); };
  const top = (x, v) => { const q = 1e-3; return [height(x, v), (height(x, v + q) - height(x, v - q)) / (2 * q), (height(x + q, v) - height(x - q, v)) / (2 * q)]; };
  const start = (x) => rule(x).p[0] - RIM.on;
  const uv = (x, v) => [(run + v) / T, x / T];
  const skin = (x, v) => { const [h, hv, hx] = top(x, v); return [x, v, h, -hx, -hv, 1, ...uv(x, v), mix(0.55, 1, soft((v - start(x)) / 1.4))]; };   // shade under the bezel
  const inner = notchPath(N, e, lean * TOP), xi = N.x + e, cv = N.cv + lean * TOP, rows = steps(0, 1, 8), ends = steps(cv, vc, 5).slice(1);
  const across = [...inner.slice(0, 8), ...steps(-N.cx, N.cx, 12).slice(1, -1).map(x => [x, inner[8][1]]), ...inner.slice(-8)];
  bag.add('brushed', patch(rows.length, across.length, (i, j) => skin(across[j][0], mix(start(across[j][0]), across[j][1], rows[i]))), m);

  // Below: the round end runs on until it lies level, then one plain brushed face goes in to the back ring.
  const level = Math.sin(-o.lean), shift = (l) => l.map(([v, h, ...n]) => [v - E.mid, h, ...n]), strip = shift(E.strip), under = shift(E.under), last = under.findIndex(q => q[2] < level);
  const p1 = under[last - 1], p2 = under[last], t = (p1[2] - level) / (p1[2] - p2[2]), low = [...under.slice(0, last), [mix(p1[0], p2[0], t), mix(p1[1], p2[1], t), level, -Math.sqrt(1 - level * level), 0.9]], foot = low[low.length - 1];
  const Y0 = pin[0] + foot[0] * c - foot[1] * s, Z0 = pin[1] + foot[0] * s + foot[1] * c, inY = (x) => Math.sqrt(REACH_LOW ** 2 - x * x);
  const world = (x, Y, Z, nY, nZ, g) => { const [v, h] = local(Y, Z); return [x, v, h, 0, nY * c + nZ * s, -nY * s + nZ * c, ...uv(x, v - h), g]; };
  // where the notch's edge, v = b + lean h, comes out of that face: its |y|
  const outY = (b) => { const v = (b + lean * (Z0 - pin[1]) / c) / (1 + lean * s / c), h = (Z0 - pin[1] - v * s) / c; return pin[0] + v * c - h * s; };
  const cornerY = (x) => outY(N.cv - Math.sqrt(Math.max(0, N.r ** 2 - (x - N.cx) ** 2)));
  for (const sx of [-1, 1]) {
    bag.add('brushed', patch(rows.length + ends.length, 7, (i, j) => { const x = sx * mix(xi, W - e, j / 6); return skin(x, i < rows.length ? mix(start(x), cv, rows[i]) : ends[i - rows.length]); }), m);
    for (const [finish, list] of [['steel', strip], ['brushed', low]]) bag.add(finish, patch(list.length, 3, (i, j) => { const [v, h, nv, nh, g] = list[i], x = sx * mix(xi, W - e, j / 2); return [x, v, h, 0, nv, nh, ...uv(x, v + E.down - Math.abs(h)), g]; }), m);
    const face = (x0, x1, n, from) => bag.add('brushed', patch(5, n + 1, (i, j) => { const x = mix(x0, x1, j / n); return world(sx * x, mix(Math.max(from(x), inY(x)), inY(x), i / 4), Z0, 0, -1, mix(0.9, 0.6, soft(i / 4))); }), m);
    face(N.x, W, 6, () => Y0);
    face(N.cx, N.x, 6, cornerY);
    bag.add('brushed', patch(2, 9, (i, j) => { const x = mix(N.cx, W, j / 8); return world(sx * x, inY(x), i ? 1 : Z0, -1, 0, 0.45); }), m);
    const crest = (x, from, n) => [...steps(from, vc, n).map(v => { const [h, k] = top(x, v), l = Math.hypot(1, k); return [v, h, -k / l, 1 / l, 1]; }), ...strip.slice(1), ...low.slice(1)];
    const cut = (l) => l.map(([v, h, nv, nh]) => [v - nv * e, h - nh * e]), outer = crest(W, start(W), 14), arm = crest(N.x, cv, 6);
    const side = (x, facing, pts, g) => bag.add('brushed', sheet(pts, [], (v, h) => [x, v, h, facing, 0, 0, (run + v) / T, h / T, g]), m);
    bag.add('steel', flankEdge(outer, () => sx * W, sx, e, uv), m);
    side(sx * W, sx, [...cut(outer), local(inY(W), Z0)], 0.9);
    bag.add('brushed', flankEdge(arm, () => sx * N.x, -sx, e, uv, 0.8), m);
    side(sx * N.x, -sx, [...cut(arm), local(outY(N.cv), Z0)], 0.45);
  }
  for (const g of notchWalls(N, top, () => [-3.1, 0], e, 1, uv, { lean, open: true })) bag.add('brushed', g, m);
  addFiller(bag, m, N.f - 0.2, 1.72, N.x - 0.01);
  let peak = 0;
  for (const x of steps(0, W, 20)) { const [h] = top(x, start(x)); peak = Math.max(peak, pin[1] + start(x) * s + h * c); }
  return peak;   // how high it climbs under the bezel
}

// ---------------------------------------------------------------------------------------------------------------
// Checks on the placed side profiles

const outlineOf = (E) => { const h = [...steps(0, E.vc, 9).map(v => [v, E.arch(v)[0]]), ...[...E.strip.slice(1), ...E.under.slice(1)].map(p => [p[0], p[1]])]; return [...h, ...[...h].reverse().map(p => [-p[0], p[1]])]; };
const laid = (q, pts) => { const k = q.half ? -1 : 1, c = Math.cos(q.th), s = Math.sin(q.th), y = (q.a[0] + q.b[0]) / 2, z = (q.a[1] + q.b[1]) / 2; return pts.map(([v, h]) => [y + v * c - k * h * s, z + v * s + k * h * c]); };

/**
 * The band as it is draped: the smallest room between two links; the step between their creases at a joint; and how far
 * the valley at a joint lies under the line from crown to crown. The kit's checkBand is for links with no arch of their
 * own, hinged on one screw; these have one (read off the photographs) and two, so the limits here are this bracelet's.
 */
function checkDrape(links, o) {
  const E = endProfile(o), out = { room: Infinity, step: 0, valley: 0 }, bad = [];
  for (let i = 1; i < links.length; i++) {
    const p = links[i - 1], q = links[i];
    if (p.half !== q.half) continue;
    out.room = Math.min(out.room, polyGap(laid(p, outlineOf(E)), laid(q, outlineOf(E))));
    const [c0, e0] = laid(p, [[0, E.up], [E.vc, LINK.creaseUp]]), [c1, e1] = laid(q, [[0, E.up], [-E.vc, LINK.creaseUp]]);
    const l = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]), off = (r) => ((r[0] - c0[0]) * (c1[1] - c0[1]) - (r[1] - c0[1]) * (c1[0] - c0[0])) / l * (p.half ? 1 : -1);
    out.step = Math.max(out.step, Math.abs(off(e0) - off(e1)));
    out.valley = Math.max(out.valley, -Math.min(off(e0), off(e1)));
  }
  if (!(out.room > 0.05)) bad.push(`two links come within ${out.room.toFixed(2)} mm of each other`);
  if (!(out.step < 0.05 * (o.thicknessUp + o.thicknessDown) * 2)) bad.push(`two links' tops step ${out.step.toFixed(2)} mm at a joint`);
  if (!(out.valley < 0.2 * (o.thicknessUp + o.thicknessDown))) bad.push(`a joint lies ${out.valley.toFixed(2)} mm under the band's line`);
  for (const k of Object.keys(out)) out[k] = +out[k].toFixed(3);
  return { ...out, failures: bad };
}

export function buildBracelet({ M, F = {}, report = {} }) {
  report.warnings ||= [];
  const o = BRACELET, S = solveBand(o), drape = checkDrape(S.links, o);
  report.bracelet = { ...S.summary, band: drape, failures: [...S.failures, ...drape.failures] };
  for (const f of report.bracelet.failures) report.warnings.push(`bracelet: ${f}`);
  if (S.links.length !== o.segments + o.segmentsLower) report.warnings.push('bracelet: the wrong number of links');

  const between = (p, q) => { const d = Math.abs(p.th - q.th) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); }, padAt = (half, k) => S.pads.find(p => p.half === half && p.k === k);
  const bag = makeBag(report, 'bracelet'), run = (half) => (half ? 137 : 0);   // the two halves do not show the same scratches
  for (const q of S.links) {
    const n = q.half ? o.segmentsLower : o.segments, turns = [q.k, q.k + 1].map(k => between(q, padAt(q.half, k)));
    addLink(bag, place(q), o, q.s, run(q.half), q.k >= n - SCREWS[q.half], turns);
  }
  const pad = padSurfaces(o);
  for (const q of S.pads) { const m = place(q); bag.add('polished', pad.outside, m); bag.add('brushed', pad.inside, m); }
  for (const half of [0, 1]) {
    const q = padAt(half, 0), th = half ? Math.PI - o.lean : o.lean;
    const peak = addEndLink(bag, place({ a: q.a, b: q.a, th, half }), o, [Math.abs(q.a[0]), q.a[1]], run(half) - o.pitch / 2, between(q, { th }));
    if (!(peak < D.bezelZ[0] - 0.1 && peak > D.caseTop - 0.25)) report.warnings.push(`bracelet: an end link climbs to ${peak.toFixed(2)}, not to just under the bezel`);
  }
  // the first joint must lie where the lugs end, or the end links are cut for another case
  if (Math.abs(firstJoint(o)[0] - D.lugTipIn) > 0.5) report.warnings.push('bracelet: the end links do not end with the lugs');

  const group = new THREE.Group();
  group.name = 'bracelet';
  group.add(bag.mesh('brushed', M.brushedAO, 'links'), bag.mesh('polished', F.pad || M.polishedAO, 'pads'),
    bag.mesh('steel', F.steelAO || M.polishedAO, 'joints and edges'), bag.mesh('dark', M.gasket, 'notch floors'));
  return { group };
}
