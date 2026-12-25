// The Milanaise: rows of round wire, each wound into a flat spiral across the band and hooked into its neighbours, both faces ground
// flat. One row is built once, in its own axes (x across the band, y along it, z away from the wrist), and set down along the
// loop as instances. Every other row is the same one turned half a turn about z, which moves it half a turn of the wire sideways.
// The 6 o'clock half is the mirror image of the 12 o'clock half, as in milanaise-flieger40sg-p3202.png.
// It runs in node without a canvas and without materials (tools/watch3d-loopcheck.mjs).
import * as THREE from '../../vendor/three.module.js';
import { bothSides } from '../../kit/both-sides.js';
import { BRUSH_TILE, gridGeo, merge } from '../../kit/geo.js';
import { BRACELET, solveBand } from './band.js';
export { BRACELET };

const TAU = Math.PI * 2;

// NOT IN DIMS: measured on the picture laid flat (three neighbouring ovals give the scale both ways).
//   r     [R] the wire is 1.10 thick. The 1.25 of band.js is the width of a leaning oval, not of the wire: 1.25 wires cannot lie
//         2.85 sin 21 apart without running through each other
//   turn  [E] 3.58 for 3.49, so that twelve columns of ovals fill 20.9 and the outermost are cut by the edge as in the picture
//   the ovals: outside 2.7 by 0.9 leaning 21 degrees, inside 2.6 by 0.9 leaning 26 the other way [R]
const WIRE = { r: 0.55, turn: 3.58, rim: 0.045 };
// The middle line of the wire over one turn, t from -PI to PI, t = 0 in the middle of an outer pass. Fitted to those ovals with every
// neighbour at least 1.097 away. y and z hold odd waves only, so that the line looks the same turned about any pass.
const LINE = { x: [0.041, 0.079, -0.035, -0.052], y: [1.658, 0.013, -0.101], z: [1.502, -0.086, -0.074] };
const line = (t) => [
  WIRE.turn * t / TAU + LINE.x.reduce((s, a, i) => s + a * Math.sin((i + 1) * t), 0),
  -LINE.y.reduce((s, a, i) => s + a * Math.sin((2 * i + 1) * t), 0),
  LINE.z.reduce((s, a, i) => s + a * Math.cos((2 * i + 1) * t), 0),
];

// NOT IN DIMS: the tube's bore and openings, and how far the dark ribbon reaches.
const TUBE = { inside: 1.23, open: 2.2 };   // [E] its bore's radius; [R] milback-grid.png: how wide the opening at each end is
const CORE = 1.9;   // [E] the dark ribbon inside the mesh stops this far from its edges, where the real one lets light through

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const go = (p, ...moves) => { const o = p.slice(); for (const [v, k] of moves) for (let i = 0; i < 3; i++) o[i] += v[i] * k; return o; };
const along = (t) => unit(sub(line(t + 1e-3), line(t - 1e-3)));

/** Triangles in the making: points with a normal and a grey, and three numbers a triangle. */
class Skin {
  constructor() { this.p = []; this.n = []; this.c = []; this.ix = []; }
  point(p, n, c = 1) { this.p.push(p); this.n.push(n); this.c.push(c); return this.p.length - 1; }
  tri(a, b, c) { if (a !== b && b !== c && a !== c) this.ix.push([a, b, c]); }
  /** Four corners in order, split along the shorter diagonal. */
  quad(a, b, c, d) {
    const len = (i, j) => { const q = sub(this.p[i], this.p[j]); return dot(q, q); };
    if (len(a, c) <= len(b, d)) { this.tri(a, b, c); this.tri(a, c, d); } else { this.tri(a, b, d); this.tri(b, c, d); }
  }
  add(o) { const k = this.p.length; this.p.push(...o.p); this.n.push(...o.n); this.c.push(...o.c); for (const t of o.ix) this.ix.push(t.map((i) => i + k)); return this; }
  /** Keeps what lies below `at` on the axis (dir 1) or above it (dir -1). Returns the cut's edges as pairs of points. */
  cut(axis, at, dir) { return this.keepWhere((p) => dir * (p[axis] - at), (p) => { p[axis] = at; }); }
  /** Keeps where `beyond` is not above 0; `settle` puts a new point exactly on the border. */
  keepWhere(beyond, settle = () => {}) {
    const out = new Skin(), kept = new Map(), made = new Map(), edges = [], far = (i) => beyond(this.p[i]);
    const keep = (i) => { if (!kept.has(i)) kept.set(i, out.point(this.p[i], this.n[i], this.c[i])); return kept.get(i); };
    const mid = (i, j) => {
      const key = i < j ? `${i} ${j}` : `${j} ${i}`;
      if (!made.has(key)) {
        const [a, b] = i < j ? [i, j] : [j, i], f = far(a) / (far(a) - far(b)), mix = (u, v) => u.map((x, k) => x + (v[k] - x) * f), p = mix(this.p[a], this.p[b]);
        settle(p);
        made.set(key, out.point(p, unit(mix(this.n[a], this.n[b])), this.c[a] + (this.c[b] - this.c[a]) * f));
      }
      return made.get(key);
    };
    for (const t of this.ix) {
      const inside = t.map((i) => far(i) <= 0), n = inside.filter(Boolean).length;
      if (n === 3) out.tri(...t.map(keep));
      if (n === 0 || n === 3) continue;
      const k = inside.indexOf(n === 1), [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];   // a is the one alone on its side
      const ab = mid(a, b), ac = mid(a, c);
      if (n === 1) { out.tri(keep(a), ab, ac); edges.push([out.p[ab], out.p[ac], out.n[ab], out.n[ac]]); }
      else { out.quad(ab, keep(b), keep(c), ac); edges.push([out.p[ac], out.p[ab], out.n[ac], out.n[ab]]); }
    }
    Object.assign(this, { p: out.p, n: out.n, c: out.c, ix: out.ix });
    return edges;
  }
  geometry(uv) {
    const g = new THREE.BufferGeometry(), set = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    set('position', this.p.flat(), 3); set('normal', this.n.flat(), 3); set('uv', this.p.flatMap(uv), 2); set('color', this.c.flatMap((c) => [c, c, c]), 3);
    g.setIndex(this.ix.flat());
    return g;
  }
}

/** The middle of a pass (s 1 outside, -1 inside) and how far from there its ground face ends. */
function passPlan(s, Z) {
  const t0 = s > 0 ? 0 : Math.PI, low = Z - WIRE.rim;
  const top = (t) => { const T = along(t); return s * line(t)[2] + WIRE.r * Math.hypot(T[0], T[1]) - low; };
  let a = 0, b = 1.6;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (top(t0 + m) > 0) a = m; else b = m; }
  return { t0, end: a };
}

// Stations along a ground face, close together at its ends where the oval turns, and more of them outside than on the wrist side;
// then those in the bend, as parts of the way to the next face. COLS: points round the wire.
const STEPS = { 1: [-1, -0.96, -0.84, -0.55, 0.55, 0.84, 0.96, 1], '-1': [-1, -0.95, -0.7, 0.7, 0.95, 1] }, BEND = [0.2, 0.48], COLS = 7;
// Where the points stand round the wire: next to a ground face as they do on it, further on evenly (radians, a quarter turn is up).
const NEAR = [90, 75, 12, -55, -125, -192, -255].map((a) => a * Math.PI / 180), EVEN = NEAR.map((_, j) => Math.PI / 2 - TAU * j / COLS);

/**
 * One pass of the wire with its ground face, from the middle of one bend (`way` long) to the middle of the next. Column 0
 * runs round the edge of the flat, column 1 on the wire just below it, and so on round the wire to the flat's other edge.
 */
function pass(s, Z, plan, way) {
  const wire = new Skin(), flat = new Skin(), rings = [], flats = [], { r, rim } = WIRE;
  const ring = (t, T, right, up, face, angles) => {
    const C = line(t), out = [], round = (a0, j) => { const a = a0 - (Math.PI + 2 * a0) * (j - 1) / (COLS - 2), n = unit(go([0, 0, 0], [right, Math.cos(a)], [up, Math.sin(a)])); return wire.point(go(C, [n, r]), n); };
    if (!face) {
      for (const a of angles) { const n = unit(go([0, 0, 0], [right, Math.cos(a)], [up, Math.sin(a)])); out.push(wire.point(go(C, [n, r]), n)); }
      out.push(out[0]);
    } else {
      const low = (Z - rim - s * C[2]) / (r * s * up[2]), a0 = Math.asin(Math.min(1, low)), half = r * Math.cos(a0), high = (Z - s * C[2]) / (s * up[2]);
      const tip = half < 0.02 ? -Math.sign(face) * rim * 0.6 : 0, w = Math.max(half - rim, 0), pts = [];
      for (const k of [-1, 1]) { const p = go(C, [right, -k * w], [up, high], [T, tip]); p[2] = s * Z; pts.push(p); }
      if (tip) {                                                   // the flat ends in a point, where all the columns meet
        const top = wire.point(pts[0], unit([T[0] * Math.sign(face) * 0.3, T[1] * Math.sign(face) * 0.3, s])), f = flat.point(pts[0], [0, 0, s]);
        for (let j = 0; j <= COLS; j++) out.push(j < 2 || j > COLS - 2 ? top : round(a0, j));
        flats.push([f, f]);
      } else {
        const lip = (k) => unit([right[0] * -k * 0.3, right[1] * -k * 0.3, s]);
        out.push(wire.point(pts[0], lip(-1)));
        for (let j = 1; j < COLS; j++) out.push(round(a0, j));
        out.push(wire.point(pts[1], lip(1)));
        flats.push(pts.map((q) => flat.point(q, [0, 0, s])));
      }
    }
    rings.push(out);
  };
  const level = (T) => { const right = unit(cross([0, 0, s], T)); return [right, cross(T, right)]; };
  // the stations in the bends take their frame from the nearest end of the flat, turned as little as can be
  const carried = (from, to) => { const T = along(to), [right] = level(along(from)), R = unit(go(right, [T, -dot(right, T)])); return [R, cross(T, R)]; };
  const { t0, end } = plan;
  const bend = (side, b) => { const t = t0 + side * (end + way * b); ring(t, along(t), ...carried(t0 + side * end, t), 0, b === BEND[0] ? NEAR : EVEN); };
  bend(-1, BEND[1]); bend(-1, BEND[0]);
  for (const f of STEPS[s]) { const t = t0 + f * end, T = along(t); ring(t, T, ...level(T), f); }
  bend(1, BEND[0]); bend(1, BEND[1]);
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < COLS; j++) wire.quad(rings[i - 1][j], rings[i][j], rings[i][j + 1], rings[i - 1][j + 1]);
  for (let i = 1; i < flats.length; i++) flat.quad(flats[i - 1][0], flats[i - 1][1], flats[i][1], flats[i][0]);
  return { wire, flat, first: rings[0].slice(0, COLS), last: rings[rings.length - 1].slice(0, COLS) };
}

/** Joins the last ring of one pass to the first of the next, with the least twist. */
function join(skin, a, b) {
  const gap = (k) => a.reduce((s, i, j) => { const q = sub(skin.p[i], skin.p[b[(j + k) % COLS]]); return s + dot(q, q); }, 0);
  let best = 0; for (let k = 1; k < COLS; k++) if (gap(k) < gap(best)) best = k;
  for (let j = 0; j < COLS; j++) { const j1 = (j + 1) % COLS; skin.quad(a[j], b[(j + best) % COLS], b[(j1 + best) % COLS], a[j1]); }
}

/** Outlines from the edges of a cut, each a list of [point, normal]. One left open by an earlier cut is closed straight across. */
function outlines(edges) {
  const key = (p) => p.map((v) => Math.round(v * 2e3)).join(' '), from = new Map(), into = new Set(), loops = [];
  for (const e of edges) if (key(e[0]) !== key(e[1])) { from.set(key(e[0]), e); into.add(key(e[1])); }
  const follow = (k) => {
    const loop = []; let last = null;
    while (from.has(k)) { last = from.get(k); from.delete(k); loop.push([last[0], last[2]]); k = key(last[1]); }
    if (last && k !== key(loop[0][0])) loop.push([last[1], last[3]]);
    if (loop.length > 3) loops.push(loop);
  };
  for (const k of [...from.keys()].filter((q) => !into.has(q))) follow(k);
  while (from.size) follow(from.keys().next().value);
  return loops;
}

/** Closes the cut wire with a ground face standing `rim` proud of the cut, and a narrow bright edge round it. */
function closeCut(edges, axis, dir, rim, wire, face) {
  const [a, b] = axis === 0 ? [1, 2] : [0, 2], N = [0, 0, 0]; N[axis] = dir;
  for (const loop of outlines(edges)) {
    const pts = loop.filter(([p], i) => { const q = loop[(i + 1) % loop.length][0]; return Math.hypot(p[a] - q[a], p[b] - q[b]) > 0.06; });
    if (pts.length < 3) continue;
    const inner = pts.map(([p], i) => {
      const u = pts[(i + pts.length - 1) % pts.length][0], v = pts[(i + 1) % pts.length][0];
      let nx = 0, ny = 0; for (const [g, h] of [[u, p], [p, v]]) { const dx = h[a] - g[a], dy = h[b] - g[b], l = Math.hypot(dx, dy) || 1; nx += dy / l; ny -= dx / l; }
      const l = Math.hypot(nx, ny) || 1, q = p.slice(); q[axis] += dir * rim; q.side = [nx / l, ny / l]; return q;
    });
    const area = pts.reduce((s, [p], i) => { const q = pts[(i + 1) % pts.length][0]; return s + p[a] * q[b] - q[a] * p[b]; }, 0), turn = Math.sign(area);
    inner.forEach((q) => { q[a] -= turn * q.side[0] * rim; q[b] -= turn * q.side[1] * rim; });
    // an edge shorter than the bevel would come out turned round: its two ends meet instead
    inner.forEach((q, i) => {
      const j = (i + 1) % inner.length, r = inner[j], [u, v] = [pts[i][0], pts[j][0]];
      if ((r[a] - q[a]) * (v[a] - u[a]) + (r[b] - q[b]) * (v[b] - u[b]) < 0) for (const k of [a, b]) q[k] = r[k] = (q[k] + r[k]) / 2;
    });
    const ring = pts.map(([p, n]) => wire.point(p, unit(go(n, [N, 0.4])), 1)), top = inner.map((q) => wire.point(q.slice(0, 3), N, 1)), cap = inner.map((q) => face.point(q.slice(0, 3), N));
    const up = turn * (axis === 0 ? 1 : -1) * dir > 0, n = pts.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (up) wire.quad(ring[i], ring[j], top[j], top[i]); else wire.quad(ring[j], ring[i], top[i], top[j]); }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(inner.map((q) => new THREE.Vector2(q[a], q[b])), [])) {
      const s = (inner[j][a] - inner[i][a]) * (inner[k][b] - inner[i][b]) - (inner[k][a] - inner[i][a]) * (inner[j][b] - inner[i][b]);
      if (s * (axis === 0 ? 1 : -1) * dir > 0) face.tri(cap[i], cap[j], cap[k]); else face.tri(cap[i], cap[k], cap[j]);
    }
  }
}

/**
 * How much of the room each point of the wire sees between its neighbours, as a grey: rays from the point against beads strung on
 * the wires of the rows around it. This is what makes the mesh read as woven.
 */
function shade(skin, o) {
  const Z = o.thick / 2, r2 = WIRE.r ** 2, beads = [], rays = [], M = 22;
  for (let k = -3; k <= 3; k++) for (let i = 0; i < 26 * 7; i++) {
    const p = line((i % 26) / 26 * TAU - Math.PI), x = p[0] + WIRE.turn * (Math.floor(i / 26) - 3 + 0.25) + (k % 2 ? WIRE.turn / 2 : 0);
    if (Math.abs(x) < o.width / 2 + 0.3) beads.push([x, p[1] + k * o.row, p[2]]);
  }
  for (let i = 0; i < M; i++) { const u = (i + 0.5) / M, a = i * 2.39996; rays.push([Math.sqrt(u) * Math.cos(a), Math.sqrt(u) * Math.sin(a), Math.sqrt(1 - u)]); }
  skin.p.forEach((p, i) => {
    const n = skin.n[i];
    if (Math.abs(p[2]) > Z - 0.01) return;
    const near = beads.filter((b) => Math.abs(b[0] - p[0]) < 2.6 && Math.abs(b[1] - p[1]) < 2.6).map((b) => sub(b, p));
    const A = unit(cross(Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0], n)), B = cross(n, A);
    let open = 0;
    for (const q of rays) {
      const d = go([0, 0, 0], [A, q[0]], [B, q[1]], [n, q[2]]), deep = d[2] ? -p[2] / d[2] : -1;
      if (deep > 0 && Math.abs(p[0] + d[0] * deep) < o.width / 2 - 1) continue;          // it ends in the dark middle of the band
      if (!near.some((c) => { const f = dot(c, d); if (f <= 0) return false; const m = dot(c, c) - f * f; return m < r2 * 0.94 && Math.abs(p[2] + d[2] * (f - Math.sqrt(r2 - m))) < Z; })) open++;
    }
    skin.c[i] = 0.05 + 0.95 * (open / M) ** 0.8;
  });
}

/**
 * One whole row: its polished wire and its ground faces, cut to the band's width. The rows at the ends of a half are built one by one:
 * `odd` turns the row, `from` and `to` cut it across, and `tube` is how far behind it the spring bar's tube lies, which hides the rest.
 */
function buildRow(o, { odd = false, from = -Infinity, to = Infinity, tube = null } = {}) {
  const Z = o.thick / 2, wire = new Skin(), flat = new Skin(), plans = { 1: passPlan(1, Z), '-1': passPlan(-1, Z) }, deep = o.width / 2 - CORE - 0.8;
  const way = Math.PI - plans[1].end - plans[-1].end;           // the bend, from the end of one flat to the end of the next
  const kinds = {}; for (const s of [1, -1]) kinds[s] = pass(s, Z, plans[s], way);
  let last = null;
  for (let m = -7; m <= 7; m++) {
    const s = m % 2 ? -1 : 1, x = WIRE.turn * (0.25 + (s > 0 ? m : m - 1) / 2), k = kinds[s], start = wire.p.length;
    if (Math.abs(WIRE.turn * (0.25 + m / 2)) > o.width / 2 + WIRE.turn * 0.4) { last = null; continue; }
    for (const [skin, part] of [[wire, k.wire], [flat, k.flat]]) { const moved = new Skin().add(part); moved.p = moved.p.map((p) => [p[0] + x, p[1], p[2]]); skin.add(moved); }
    if (last) join(wire, last, k.first.map((i) => i + start));
    last = k.last.map((i) => i + start);
  }
  shade(wire, o);
  // what faces the dark ribbon in the middle cannot be seen, away from the edges: left out
  const unseen = (i) => { const p = wire.p[i], z = p[2], n = wire.n[i][2]; return Math.abs(p[0]) < deep && (Math.abs(z) < 0.2 || n * Math.sign(z) < 0.2); };
  wire.ix = wire.ix.filter((t) => !t.every(unseen));
  if (odd) for (const skin of [wire, flat]) for (const list of [skin.p, skin.n]) list.forEach((v, i) => { list[i] = [-v[0], -v[1], v[2]]; });
  // each cut is closed before the next is made, so that the corners come out whole
  for (const [axis, at, dir] of [[1, to, 1], [1, from, -1], [0, o.width / 2, 1], [0, -o.width / 2, -1]]) {
    if (!Number.isFinite(at)) continue;
    const back = at - dir * WIRE.rim, edges = [...wire.cut(axis, back, dir), ...flat.cut(axis, back, dir)];
    if (at !== from) closeCut(edges, axis, dir, WIRE.rim, wire, flat);          // the cut by the tube lies inside it
  }
  if (tube !== null) for (const skin of [wire, flat]) {          // nothing may show inside the tube
    const off = (p) => Math.hypot(p[1] + tube, p[2]), half = (p, q) => [0, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    skin.keepWhere((p) => TUBE.inside + 0.05 - off(p));
    if (skin === wire) skin.ix = skin.ix.filter((t) => t.every((i, k) => off(half(skin.p[i], skin.p[t[(k + 1) % 3]])) > TUBE.inside - 0.1));
  }
  // the brushing runs along the band on the faces and on the ground edges
  return [wire.geometry((p) => [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE]), flat.geometry((p) => [p[1] / BRUSH_TILE, (p[0] + p[2]) / BRUSH_TILE])];
}

/** Where a row at u stands: its x across, its y along the band, its z away from the wrist; `turned` by half a turn about z. */
function rowMatrix(S, u, turned) {
  const { P, T, N } = S.loop(Math.max(u, 0)), h = turned ? -1 : 1, back = Math.min(u, 0);
  return new THREE.Matrix4().set(h, 0, 0, 0, 0, h * T[0], N[0], P[0] + T[0] * back, 0, h * T[1], N[1], P[1] + T[1] * back, 0, 0, 0, 1);
}

/** A copy mirrored to the 6 o'clock side, its triangles turned to face outwards again. */
export function mirrored(g) {
  const m = g.clone().scale(1, -1, 1), ix = m.index.array;
  for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
  return m;
}

/** The tube round a spring bar, with an opening on the wrist side at each end, where the bar's shoulder is reached. */
function tubes(S) {
  const { tubeR: R, tubeW } = S.o, inR = TUBE.inside, q = S.loop(0), base = Math.atan2(-q.N[1], -q.N[0]), half = tubeW / 2, open = TUBE.open;
  const a0 = base - 0.44, a1 = base + 1.13, skin = [], dark = [];
  // a sheet at radius r between two places across the band and two angles
  const sheet = (list, r, x0, x1, f0, f1, out) => {
    const n = Math.max(4, Math.round((f1 - f0) / TAU * (out ? 40 : 24))), e = 0.06;
    const cols = [[x0, 0], [x1, 0]];
    if (out && x0 < 0.01 - half) cols.splice(0, 1, [x0, e], [x0 + e, 0]);
    if (out && x1 > half - 0.01) cols.splice(-1, 1, [x1 - e, 0], [x1, e]);
    list.push(gridGeo(cols.length, n + 1, (i, j, p) => { const a = f0 + (f1 - f0) * j / n, rr = r - cols[i][1]; p[0] = cols[i][0]; p[1] = q.P[0] + rr * Math.cos(a); p[2] = q.P[1] + rr * Math.sin(a); },
      (i, j, p) => { p[0] = (f0 + (f1 - f0) * j / n) * r / BRUSH_TILE; p[1] = cols[i][0] / BRUSH_TILE; }, { flip: out }));
  };
  const wall = (list, pts, flip) => list.push(gridGeo(2, pts[0].length, (i, j, p) => { p.splice(0, 3, ...pts[i][j]); }, (i, j, p) => { p[0] = pts[i][j][1] / BRUSH_TILE; p[1] = (pts[i][j][0] + pts[i][j][2]) / BRUSH_TILE; }, { flip }));
  const at = (x, r, a) => [x, q.P[0] + r * Math.cos(a), q.P[1] + r * Math.sin(a)], fan = (x, f0, f1) => [R - 0.06, inR].map((r) => Array.from({ length: 29 }, (_, j) => at(x, r, f0 + (f1 - f0) * j / 28)));
  sheet(skin, R, -half + open, half - open, a0, a0 + TAU, true);
  sheet(dark, inR, -half + open, half - open, a0, a0 + TAU, false);
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -half : half - open, x1 = x0 + open, inner = s < 0 ? x1 : x0;
    sheet(skin, R, x0, x1, a1, a0 + TAU, true);
    sheet(dark, inR, x0, x1, a1, a0 + TAU, false);
    wall(skin, fan(s * half, a1, a0 + TAU), s > 0);
    wall(skin, fan(inner, a0, a1), s > 0);
    for (const [a, f] of [[a1, true], [a0 + TAU, false]]) wall(skin, [[at(x0, R, a), at(x1, R, a)], [at(x0, inR, a), at(x1, inR, a)]], f);
  }
  return [merge(skin), merge(dark)];
}

/** A dark ribbon in the middle of the thickness, so that no daylight comes through except by the edges. It is cut half way
 *  between two rows, every four rows from inside the clasp's first bar to the tube. The wrist view (kit/wrist-fit.js) takes
 *  each length for one link, and puts in or takes out four rows at a time, which keeps the weave. */
function core(S) {
  const { row, tubeR, width } = S.o, long = 4 * row, half = width / 2 - CORE, lug = tubeR - 0.3, list = [];
  const first = S.rowU[0] + (S.rowU.length + 0.5) * row;
  for (let k = 0, u1 = first; u1 > lug; k++, u1 -= long) {
    const u0 = Math.max(lug, u1 - long), h = k % 2 ? 0.055 : 0.04;           // neighbours differ in height, so that they share no corner
    for (const s of [1, -1]) list.push(gridGeo(2, 4, (i, j, p) => { const q = S.loop(u0 + (u1 - u0) * j / 3); p[0] = i ? half : -half; p[1] = q.P[0] + q.N[0] * s * h; p[2] = q.P[1] + q.N[1] * s * h; },
      (i, j, p) => { p[0] = j; p[1] = i; }, { flip: s < 0 }));
  }
  return merge(list);
}

export function buildBracelet({ F = {}, S = solveBand(), report = {} }) {
  report.bracelet = S.checked;
  const group = new THREE.Group(); group.name = 'bracelet';
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  // the rows that are all alike, on both sides
  const rows = S.rowU.length - 1, [wire, flat] = buildRow(S.o);
  for (const [g, m, name] of [[wire, F.wire, 'mesh wire'], [flat, F.satin, 'mesh faces']]) for (const side of [1, -1]) {
    const o = new THREE.InstancedMesh(g, m, rows - 1); o.name = name;
    for (let k = 1; k < rows; k++) o.setMatrixAt(k - 1, rowMatrix(S, S.rowU[k], k % 2));
    o.scale.y = side;                                   // the mirrored half
    group.add(o);
  }
  // the last two rows are cut off square where the clasp's first bar begins (b.png), and the first ones run on until the tube hides them (c.png)
  const ends = [];
  for (const k of [rows, rows + 1]) { const u = S.rowU[0] + k * S.o.row; ends.push([u, { odd: k % 2 === 1, to: S.mesh1 - u - 0.03 }]); }
  for (const k of [0, -1, -2]) { const u = S.rowU[0] + k * S.o.row; ends.push([u, { odd: k === -1, from: 0.45 - u, tube: u }]); }
  const parts = ends.map(([u, how]) => buildRow(S.o, how).map((g) => g.applyMatrix4(rowMatrix(S, u, false))));
  for (const [i, m, name] of [[0, F.wire, 'mesh end wire'], [1, F.satin, 'mesh end faces']]) add(merge(parts.flatMap((p) => [p[i], mirrored(p[i])])), m, name);
  const [tube, hollow] = tubes(S), dark = [hollow, core(S)];
  add(merge([tube, mirrored(tube)]), F.satin, 'tubes');
  add(merge(dark.flatMap((g) => [g, mirrored(g)])), F.dark, 'mesh core');
  bothSides(group, 'mesh end wire');
  return { group };
}
