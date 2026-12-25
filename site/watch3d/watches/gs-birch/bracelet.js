// The 2026 Evolution 9 bracelet: both end links and the seven links of each half, up to pin 7. The clasp holds pin 7
// (clasp.js). Where the pins lie comes from band.js; the side shape of a link is read off the maker's three-quarter picture.
//
// A link from the side: at its own pin the face is upright with a crisp outer corner, and under it an arc about the pin that
// meets the underside at an edge. The far end rolls over wide on the outside and is a large round towards the wrist. The
// centre bar is the same shape set further along: a crisp end, then the wide roll about the next pin.
//
// Frames. A link is drawn with its own pin at the origin, +Y along the band, +Z outward from the wrist. The end link is drawn
// in the watch's own axes at 12 o'clock. The 6 o'clock half is the same steel turned half a turn about Z.
// TRICK: each link's top is ground for its own two joints, so the closed band has no steps; real links are all alike.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { polyGap } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, bandWidth, rowsAt, solveBand } from './band.js';
import { D, curve, lugUnder } from './dims.js';
export { BAND as BRACELET } from './band.js';

const P = BAND.pitch, q = Math.PI / 2;
// NOT IN DIMS: read off the maker's three-quarter picture with its solved camera, on the flanks of the links at 6 and 12.
export const UP = 1.8, DOWN = 1.5;       // [R] a link is 3.5 thick there, not 3.0; drawn 3.3, the rest outward of the pin
export const NOSE = 1.65;                // [R] from the pin to the upright face at its own end
export const GAP = 0.3;                  // [R] between two links of a row: 0.5 to 0.9 there with the band bent
export const ROLL = [1.0, 0.6];          // [R] the far end's outer corner: along the link, and down
const FOOT = [1.0, 0.95];                // [R] and its corner towards the wrist
const CORNER = 0.16;                     // [R] the crisp outer corner at the near end
const BEVEL = { w: 0.42, h: 0.46, lean: 75 * Math.PI / 180, n: 6 };   // [R] the polished round along the outer top edge; it ends in a crisp line on the flank
const FINE = 0.04;                       // [E] the hair-thin broken edge everywhere else
const CUT = { w: 0.07, d: 0.05 };        // [R] the fine lines of the centre row
const SCREWED = 4;                       // [R] screws show from this link on: the maker's back picture, both halves
const HOLE = 0.5, SCREW = 0.75;          // [R] radius of the plain hole of the first link, and of a screw's recess

// ---- collecting surfaces ------------------------------------------------------------------------------------------------

/** Vertices of one finish. Every triangle is turned to face the way its normals point. */
export class Skin {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; }
  v(x, y, z, nx, ny, nz, u = y / BRUSH_TILE, w = x / BRUSH_TILE, g = 1) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.P.push(x, y, z); this.N.push(nx / l, ny / l, nz / l); this.U.push(u, w); this.C.push(g, g, g);
    return this.P.length / 3 - 1;
  }
  tri(a, b, c) {
    const p = this.P, n = this.N, e = [0, 1, 2].map(k => p[b * 3 + k] - p[a * 3 + k]), f = [0, 1, 2].map(k => p[c * 3 + k] - p[a * 3 + k]);
    const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...x) < 1e-9) return;
    let s = 0; for (let k = 0; k < 3; k++) s += x[k] * (n[a * 3 + k] + n[b * 3 + k] + n[c * 3 + k]);
    if (s >= 0) this.I.push(a, b, c); else this.I.push(a, c, b);
  }
  /** Rows of vertex numbers, each as long as the next, joined up. */
  net(rows) { for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) { const a = rows[i - 1][j - 1], b = rows[i][j - 1], c = rows[i][j], d = rows[i - 1][j]; this.tri(a, b, c); this.tri(a, c, d); } }
  add(g, grey = 1) {   // a ready geometry
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, at = this.P.length / 3;
    for (let i = 0; i < p.count; i++) this.v(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u ? u.getX(i) : 0, u ? u.getY(i) : 0, grey);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.I.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.I.push(at + i);
    return this;
  }
  /** A ready geometry laid somewhere else: f takes a point and a normal and gives [point, normal, u, w]. */
  lay(g, f, grey = 1) {
    const p = g.attributes.position, n = g.attributes.normal, at = this.P.length / 3, c = g.index ? g.index.count : p.count, i3 = (i) => at + (g.index ? g.index.getX(i) : i);
    for (let i = 0; i < p.count; i++) { const [a, b, u, w] = f([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)]); this.v(...a, ...b, u, w, grey); }
    for (let i = 0; i < c; i += 3) this.tri(i3(i), i3(i + 1), i3(i + 2));
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setIndex(this.I);
    return g;
  }
}
/** One Skin a finish: brushed, edge (polished), dark (no light), head (the flat faces of screws and pins). */
export const bins = () => ({ brushed: new Skin(), edge: new Skin(), dark: new Skin(), head: new Skin() });
export const box = (o, x0, x1, y0, y1, z0, z1, grey = 1) => o.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), grey);
export const rod = (o, r, x0, x1, y = 0, z = 0, segs = 24, grey = 1) => o.add(new THREE.CylinderGeometry(r, r, x1 - x0, segs).rotateZ(q).translate((x0 + x1) / 2, y, z), grey);
export function mesh(list, mat, name, shade = true) {
  const m = new THREE.Mesh(merge(list), mat);
  m.name = name; m.castShadow = true; m.receiveShadow = shade;
  return m;
}
/** The brushed steel with painted shade in its hollows. */
export const shaded = (m, M) => { if (!m) return M && M.brushedAO; const c = m.clone(); c.name = `${m.name || 'brushed'}, shaded`; c.vertexColors = true; for (const k of ['onBeforeCompile', 'onBeforeRender', 'customProgramCacheKey']) c[k] = m[k]; return c; };

// A side profile is a list of runs, anticlockwise seen from +X; each run is smooth and a new one starts a crease. A point is
// { y, z, n: [ny, nz], nx?, drop?, g? }: drop is how far it lies under the line of the top, g its shade.

/** The closed outline of a profile without its doubled corners. */
export function outline(runs) {
  const out = [];
  for (const p of runs.flat()) {
    const l = out[out.length - 1];
    if (l && Math.hypot(l.y - p.y, l.z - p.z) < 1e-6) { const s = Math.hypot(l.n[0] + p.n[0], l.n[1] + p.n[1]) || 1; l.n = [(l.n[0] + p.n[0]) / s, (l.n[1] + p.n[1]) / s]; } else out.push({ ...p });
  }
  const a = out[0], b = out[out.length - 1];
  if (Math.hypot(a.y - b.y, a.z - b.z) < 1e-6) { const s = Math.hypot(a.n[0] + b.n[0], a.n[1] + b.n[1]) || 1; a.n = [(a.n[0] + b.n[0]) / s, (a.n[1] + b.n[1]) / s]; out.pop(); }
  return out;
}
export const flatten = (runs) => outline(runs).map(p => [p.y, p.z]);

/** The profile swept across: xs is a list of functions of a profile point, or of numbers. runsAt(x): the profile at a column. */
export function sheet(o, runsAt, xs, { grey = 1, at = 0, n = null } = {}) {
  const X = (j, p) => (typeof xs[j] === 'function' ? xs[j](p) : xs[j]);
  const cols = xs.map((_, j) => runsAt(typeof xs[j] === 'number' ? xs[j] : 0));
  cols[0].forEach((run, r) => {
    // the hair's place runs on along the band: it is counted from the point marked `from`, or the one nearest the middle of the top
    const set = run.findIndex(p => p.from), top = set >= 0 ? set : run.reduce((b, p, i) => (p.n[1] > 0.9 && (b < 0 || Math.abs(p.y - P / 2) < Math.abs(run[b].y - P / 2)) ? i : b), -1), ref = Math.max(0, top);
    const far = cols.map((c) => { const q = c[r], L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(q[i].y - q[i - 1].y, q[i].z - q[i - 1].z)); return L.map(l => q[ref].y - (l - L[ref])); });
    o.net(run.map((_, i) => xs.map((_, j) => {
      const p = cols[j][r][i], x = X(j, p), nx = (n ? n[j] : 0) + (p.nx || 0), k = Math.sqrt(Math.max(0, 1 - nx * nx));
      return o.v(x, p.y, p.z, nx, p.n[0] * k, p.n[1] * k, (at + far[j][i]) / BRUSH_TILE, x / BRUSH_TILE, (p.g ?? 1) * grey);
    })));
  });
}
/** The flat side of a profile, looking to `dir`, with round holes [{ y, z, r }]; inset by the broken edge. */
export function side(o, pts, xOf, dir, { grey = 1, holes = [], inset = () => FINE, segs = 24, slope = 0 } = {}) {
  const ring = pts.map(p => { const c = inset(p); return new THREE.Vector2(p.y - p.n[0] * c, p.z - p.n[1] * c); });
  const cut = holes.map(h => h.pts || Array.from({ length: segs }, (_, i) => new THREE.Vector2(h.y + h.r * Math.cos(-2 * Math.PI * i / segs), h.z + h.r * Math.sin(-2 * Math.PI * i / segs))));
  const all = [ring, ...cut].flat(), id = all.map(p => o.v(xOf(p.x), p.x, p.y, dir, slope, 0, p.x / BRUSH_TILE, p.y / BRUSH_TILE + 0.31, grey));
  for (const t of THREE.ShapeUtils.triangulateShape(ring, cut)) o.tri(id[t[0]], id[t[1]], id[t[2]]);
}
/** The narrow broken edge between a swept skin and its side. */
export function rim(o, pts, xOf, dir, inset = () => FINE, keep = null) {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], ca = inset(a), cb = inset(b);
    if (ca + cb < 1e-6 || (keep && !keep(a, b))) continue;
    const put = (p, c, face) => o.v(xOf(p.y) - (face ? 0 : dir * c), p.y - (face ? p.n[0] * c : 0), p.z - (face ? p.n[1] * c : 0), dir, p.n[0], p.n[1]);
    const v = [put(a, ca, false), put(b, cb, false), put(b, cb, true), put(a, ca, true)];
    o.tri(v[0], v[1], v[2]); o.tri(v[0], v[2], v[3]);
  }
}
/** What sits in a hole of radius r on a side at x: a slotted screw head (slot: its angle), or a plain pin's end, or nothing but the dark. */
export function filled(out, x, dir, y, z, r, { slot = null, pin = false, deep = 0.4 } = {}, segs = 24) {
  // x may be a function of y, for a side that tapers: the hole's rim follows it
  const face = typeof x === 'function' ? x : () => x; x = face(y);
  const ring = (R, d) => Array.from({ length: segs + 1 }, (_, i) => { const a = 2 * Math.PI * i / segs; return [(d ? x : face(y + R * Math.cos(a))) - dir * d, y + R * Math.cos(a), z + R * Math.sin(a), Math.cos(a), Math.sin(a)]; });
  const wall = (o, R0, d0, R1, d1, nx, nr, g) => o.net([[R0, d0], [R1, d1]].map(([R, d]) => ring(R, d).map((p, i) => o.v(p[0], p[1], p[2], nx, nr * p[3], nr * p[4], i * r * 0.26 / BRUSH_TILE, d / BRUSH_TILE, g))));
  const disc = (o, R, d) => { const c = o.v(x - dir * d, y, z, dir, 0, 0, 0, 0), l = ring(R, d).map(p => o.v(p[0], p[1], p[2], dir, 0, 0, (p[1] - y) / BRUSH_TILE, (p[2] - z) / BRUSH_TILE)); for (let i = 0; i < segs; i++) o.tri(c, l[i], l[i + 1]); };
  const bare = slot === null && !pin;
  wall(out.brushed, r, 0, r, deep, 0, -1, bare ? 0.12 : 0.35);
  if (bare) { disc(out.dark, r, deep); return; }
  const R = slot === null ? r * 0.8 : r - 0.07, d = slot === null ? 0.22 : 0.24;
  disc(out.dark, r, deep);
  disc(out.head, R - 0.05, d); wall(out.edge, R - 0.05, d, R, d + 0.05, dir, 1, 1); wall(out.edge, R, d + 0.05, R, deep, 0, 1, 1);
  if (slot !== null) out.dark.add(new THREE.BoxGeometry(0.02, 2 * R - 0.05, 0.24).rotateX(slot).translate(x - dir * (d - 0.004), y, z));
  else disc(out.dark, r * 0.2, d - 0.004);
}

// ---- the links ----------------------------------------------------------------------------------------------------------

/** The line of a link's top (off > 0) or underside, tangent at both pins to the middle of the joint's turn: s -> [z, slope]. */
export const track = (off, a, b) => {
  const s0 = -off * Math.sin(a), z0 = off * Math.cos(a), m0 = Math.tan(a), s1 = P + off * Math.sin(b), z1 = off * Math.cos(b), m1 = -Math.tan(b), h = s1 - s0;
  return (s) => {
    if (s <= s0) return [z0 + m0 * (s - s0), m0];
    if (s >= s1) return [z1 + m1 * (s - s1), m1];
    const t = (s - s0) / h, u = 1 - t;
    return [z0 * (1 + 2 * t) * u * u + m0 * h * t * u * u + z1 * t * t * (3 - 2 * t) - m1 * h * t * t * u,
      (6 * t * t - 6 * t) * (z0 - z1) / h + m0 * (1 - 4 * t + 3 * t * t) + m1 * (3 * t * t - 2 * t)];
  };
};
// the polished round's columns: how far in from the side, how far down, and its normal [outward, up]
const ROUND = Array.from({ length: BEVEL.n + 1 }, (_, j) => {
  const f = BEVEL.lean * j / BEVEL.n, s = Math.sin(BEVEL.lean), c = 1 - Math.cos(BEVEL.lean), n = [BEVEL.h * Math.sin(f) / c, BEVEL.w * Math.cos(f) / s], l = Math.hypot(...n);
  return { in: BEVEL.w * (1 - Math.sin(f) / s), drop: BEVEL.h * (1 - Math.cos(f)) / c, n: [n[0] / l, n[1] / l] };
});
const inAt = (d) => { if (d >= BEVEL.h - 1e-9) return 0; const c = 1 - Math.max(0, d) / BEVEL.h * (1 - Math.cos(BEVEL.lean)); return BEVEL.w * (1 - Math.sin(Math.acos(c)) / Math.sin(BEVEL.lean)); };
const shut = (n) => 1 - 0.8 * n * n;      // the end faces stand close to the next link

/** Points of a corner that rolls from the line f down to an upright end: way +1 at the far end, -1 at the near one. */
function rollPoints(f, end, way, [along, down], drops) {
  return drops.map(d => {
    const c = 1 - Math.min(d, down) / down, t = Math.acos(Math.max(0, Math.min(1, c))), s = end - way * along * (1 - Math.sin(t)), [z, m] = f(s);
    const ny = way * Math.sin(t) * down - m * along * Math.cos(t), nz = along * Math.cos(t), l = Math.hypot(ny, nz);
    return { y: s, z: z - Math.max(d, 0), n: [ny / l, nz / l], drop: d, g: shut(ny / l) };
  });
}
function footPoints(f, end, way, [along, up], n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = q * i / n, s = end - way * along * (1 - Math.sin(t)), [z, m] = f(s), ny = way * up * Math.sin(t) + m * along * Math.cos(t), nz = -along * Math.cos(t), l = Math.hypot(ny, nz);
    return { y: s, z: z + up * (1 - Math.cos(t)), n: [ny / l, nz / l], drop: 9, g: shut(ny / l) };
  });
}
const steps = (f, s0, s1, n, sign, drop) => Array.from({ length: n + 1 }, (_, i) => { const s = s0 + (s1 - s0) * i / n, [z, m] = f(s), l = Math.hypot(1, m); return { y: s, z, n: sign > 0 ? [-m / l, 1 / l] : [m / l, -1 / l], drop }; });
/** Where the arc about a pin meets the underside: way -1 before the pin, +1 past it. */
const meets = (f, pin, way) => { let a = 0, b = NOSE; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.hypot(m, f(pin + way * m)[0]) < NOSE) a = m; else b = m; } return pin + way * (a + b) / 2; };
const arcAbout = (pin, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return { y: pin + NOSE * Math.cos(a), z: NOSE * Math.sin(a), n: [Math.cos(a), Math.sin(a)], drop: 9, g: shut(Math.cos(a)) }; });

const DROPS = ROUND.map(r => r.drop);
const ROLLS = [...DROPS, 0.54, ROLL[1]];                                       // the points of the far corner, from the top down
const CRISP = [...DROPS, CORNER].sort((a, b) => a - b);                      // and of the near one, on down the face
/** The two side profiles of a link whose joints turn by 2a and 2b. */
export function linkShape(a, b) {
  const top = track(UP, a, b), under = track(-DOWN, a, b), end = P - NOSE - GAP, tail = NOSE + GAP, far = P + NOSE;
  // the near end: its crisp corner is a run of its own, polished to a bright line [R]; the face under it goes down into shade
  const near = (s) => { const l = rollPoints(top, s, -1, [CORNER, CORNER], CRISP).map(p => ({ ...p, g: 0.75 - 1.0 * Math.min(0.46, p.drop) })), k = l.findIndex(p => p.drop >= CORNER - 1e-9); return [l.slice(0, k + 1), l.slice(k)]; };
  const s0 = meets(under, 0, -1), s1 = meets(under, P, 1), half = (x, pin) => Math.atan2(under(x)[0], x - pin);
  const [edgeO, faceO] = near(-NOSE), [edgeC, faceC] = near(tail);
  const outer = [[
    ...steps(under, s0, end - FOOT[0], 7, -1, 9).slice(0, -1), ...footPoints(under, end, 1, FOOT, 7), ...rollPoints(top, end, 1, ROLL, ROLLS.slice().reverse()).slice(0, -1),
    ...steps(top, end - ROLL[0], CORNER - NOSE, 12, 1, 0)], edgeO, [...faceO, ...arcAbout(0, Math.PI, 2 * Math.PI + half(s0, 0), 6)],
  ];
  const centre = [[
    ...arcAbout(P, half(s1, P), 0, 6), ...rollPoints(top, far, 1, ROLL, ROLLS.slice().reverse()).slice(0, -1),
    ...steps(top, far - ROLL[0], tail + CORNER, 12, 1, 0)], edgeC, [...faceC, ...footPoints(under, tail, -1, [0.8, 0.8], 6).reverse(), ...steps(under, tail + 0.8, s1, 7, -1, 9).slice(1)],
  ];
  return { top, under, end, outer, centre };
}
// NOT IN DIMS: [R] on the side-on picture the clasp's own ends lean with the band: the slope of their tops over pin 7
export const LEANS = { 6: 30 * Math.PI / 180, 12: 17.5 * Math.PI / 180 };
/** The links of one half (6 or 12), each ground for half the turn of its joints, from the end link's last slope to the clasp's. */
export function linkShapes(L, half) {
  const t = [BAND.turnEnd - BAND.heading0, ...L.turns.map(Math.abs)].map(v => v / 2), n = BAND.segments;
  t[0] /= 2;                                      // the end link's slope already comes most of the way
  t[n] = Math.PI + L.heading[n - 1] - LEANS[half];
  return Array.from({ length: n }, (_, k) => linkShape(t[k], t[k + 1]));
}

/** An outer bar: brushed top and flank, the polished round between them, the crisp side against the centre row. */
export function outerBar(out, c, dir, inner, half, at, hole = null, lines = 16) {
  const { brushed, edge } = out, x = (y) => dir * half(y), slope = (half(0) - half(1)), pts = outline(c.outer);
  const f = (p) => (p.drop < BEVEL.h + 0.01 ? 0 : FINE);   // no broken edge where the round is
  const across = [dir * (inner + FINE), ...[0.35, 0.7].map(t => (p) => dir * (inner + FINE + (half(p.y) - BEVEL.w - inner - FINE) * t)), (p) => dir * (half(p.y) - inAt(p.drop) - f(p))];
  sheet(brushed, () => [c.outer[0], c.outer[2]], across, { at }); sheet(edge, () => [c.outer[1]], across);
  // the round, from the crisp near corner to where it runs out in the roll of the far end
  const ends = (d) => { const s = rollPoints(c.top, -NOSE, -1, [CORNER, CORNER], [d])[0].y, e = rollPoints(c.top, c.end, 1, ROLL, [d])[0].y; return [s, e]; };
  edge.net(Array.from({ length: lines + 1 }, (_, i) => ROUND.map((r) => {
    const [s, e] = ends(r.drop), y = s + (e - s) * i / lines, [z, m] = c.top(y), l = Math.hypot(1, m);
    return edge.v(dir * (half(y) - r.in), y, z - r.drop, dir * r.n[0], -m / l * r.n[1], r.n[1] / l);
  })));
  // the flank under it
  const last = DROPS[BEVEL.n], [s, e] = ends(last), flank = pts.filter(p => p.drop >= last - 1e-6).map(p => ({ ...p }));
  const cut = flank.findIndex((p, i) => p.drop <= last + 1e-6 && i > 0 && flank[i - 1].drop > last);   // the far end of the round's foot
  const line = Array.from({ length: lines - 1 }, (_, i) => { const y = e + (s - e) * (i + 1) / lines, [z] = c.top(y); return { y, z: z - last, n: [0, 1], drop: last }; });
  flank.splice(cut + 1, 0, ...line);
  side(brushed, flank, x, dir, { holes: hole ? [{ y: 0, z: 0, r: hole.r }] : [], inset: f, slope });
  rim(edge, flank, x, dir, f);
  if (hole) filled(out, x, dir, 0, 0, hole.r, hole);
  // against the centre row: flat, in the shade of the hairline
  side(brushed, pts, () => dir * inner, -dir, { grey: 0.5 }); rim(edge, pts, () => dir * inner, -dir);
}
/** Columns and normals across a centre row with its two cut lines (w wide, d deep) at +-at. Sweeps them all. */
export function cutRow(o, runsAt, x1, at, { w, d }, floor, place = 0, mid = 3) {
  const h = w / 2, sunk = (runs) => runs.map(r => r.map(p => ({ ...p, y: p.y - p.n[0] * d, z: p.z - p.n[1] * d }))), strip = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  sheet(o, runsAt, strip(-x1, -at - h, 1), { at: place }); sheet(o, runsAt, strip(-at + h, at - h, mid), { at: place }); sheet(o, runsAt, strip(at + h, x1, 1), { at: place });
  for (const c of [-at, at]) {
    if (floor) {   // a groove with a flat floor
      const e = h * 0.7;
      for (const s of [-1, 1]) wallOf(o, runsAt, sunk, c + s * h, c + s * e, -s, 0.4);
      sheet(o, (x) => sunk(runsAt(x)), [c - e, c + e], { at: place, grey: 0.35 });
    } else for (const s of [-1, 1]) wallOf(o, runsAt, sunk, c + s * h, c, -s, 0.45);
  }
}
function wallOf(o, runsAt, sunk, xa, xb, nx, grey) {
  const A = runsAt(xa), B = sunk(runsAt(xb)), k = Math.SQRT1_2;
  A.forEach((run, r) => o.net(run.map((p, i) => [[xa, p], [xb, B[r][i]]].map(([x, v]) => o.v(x, v.y, v.z, nx * k, p.n[0] * k, p.n[1] * k, p.y / BRUSH_TILE, x / BRUSH_TILE, grey * (p.g ?? 1))))));
}

/** A flat piece of an outline [z, y], w thick about x. */
const slab = (pts, x, w) => new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: w, bevelEnabled: false }).rotateY(-q).translate(x + w / 2, 0, 0);
/** One link: two outer bars, the centre bar, and what is dark between them. w: width at a distance along it. */
function link(out, c, s, end) {
  const half = (y) => bandWidth(s + y) / 2, rows = rowsAt(bandWidth(s)), inner = rows[2].x0, x1 = rows[1].x1;
  for (const dir of [-1, 1]) outerBar(out, c, dir, inner, half, s, end ? end(dir) : null);
  cutRow(out.brushed, () => [c.centre[0], c.centre[2]], x1 - FINE, BAND.rowCentre / 2 - BAND.lineIn, CUT, false, s);
  cutRow(out.edge, () => [c.centre[1]], x1 - FINE, BAND.rowCentre / 2 - BAND.lineIn, CUT, false, s);
  const pts = outline(c.centre);
  for (const dir of [-1, 1]) { side(out.brushed, pts, () => dir * x1, dir, { grey: 0.62 }); rim(out.edge, pts, () => dir * x1, dir); }
  const X = half(P) - 0.55, cx = BAND.rowCentre / 2;
  // no light through the hairline between the rows
  const seam = [2.2, 2.9, 5.0, 5.7], strip = [...seam.map((y, i) => [y, i % 3 ? c.under(y)[0] + 0.3 : -0.2]), ...seam.slice().reverse().map(y => [y, c.top(y)[0] - 0.35])].map(([y, z]) => new THREE.Vector2(z, y));
  for (const d of [-1, 1]) out.dark.add(slab(strip, d * (cx + 0.04), 0.3));
  box(out.brushed, -X, X, NOSE + GAP + 0.3, P - NOSE - GAP - 0.3, -0.8, 0.8, DEEP);
  box(out.brushed, -cx - 0.4, cx + 0.4, NOSE - 0.55, NOSE + GAP + 0.6, -0.45, 0.45, DEEP);
  for (const d of [-1, 1]) { const l = [d * (cx - 0.4), d * X].sort((m, n) => m - n); box(out.brushed, l[0], l[1], P - NOSE - GAP - 0.6, P - NOSE + 0.55, -0.45, 0.45, DEEP); }
}

// ---- the end link, at 12 o'clock in the watch's own axes ------------------------------------------------------------------

const PIN = BAND.pin0, LEAN = BAND.turnEnd + 0.01;
// NOT IN DIMS: endTop() is an estimate; these two lines are read off the maker's three-quarter picture at x = +-5 and +-10.9,
// left and right of the band apart, and agree within 0.2. The centre is let down by up to 0.5 towards its end, so that it
// runs onto the first link in one bow.
const RIDGE = curve([[17.4, 6.12], [18.8, 5.16], [20.1, 3.98], [21.5, 2.5], [22.6, 1.08], [23.6, -0.42]]);   // [R] the raised centre
const CHEEK = curve([[14.4, 5.62], [16.12, 5.2], [17.32, 4.78], [18.7, 4.07], [20.2, 3.1], [21.45, 2.2], [22.0, 1.68], [22.469, 1.204]]);   // [R] the lower outer parts
const TIP = { y: 21.7, z: 0.35, r: 1.15, a0: 48 * Math.PI / 180, a1: -50 * Math.PI / 180 };   // [R] their round nose: its front stands at 22.9
const WALL = 18.45, CLEAR = 19.1, SHELF = 0.45;   // it runs this deep into the case wall; below SHELF it clears the back's ring
const plateZ = (y) => lugUnder(y) + 0.35;        // [E] its plain underside, a little above the lugs' lowest line
const NOTCH = 9.2, OUT = 10.88;                  // [R] from NOTCH out the underside is cut away about the spring bar
const LINE = { w: 0.16, d: 0.12 };                // [R] the two lines are open grooves here

const CEIL = 5.36;                                // [R] the case's own wall comes down to 5.45 there: the end link stays under it
const back = (R, x) => Math.sqrt(R * R - x * x);
const tilt = (pts, sign) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.y - a.y, b.z - a.z) || 1; return { ...p, n: [sign * (b.z - a.z) / l, -sign * (b.y - a.y) / l] }; });
/** Points of one of those lines with the normals of its outer side. */
const over = (f, y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n, m = (f(y + 0.05) - f(y - 0.05)) / 0.1, l = Math.hypot(1, m); return { y, z: f(y), n: [-m / l, 1 / l] }; });
const along = (f, y0, y1, n) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return { y, z: f(y) }; });
const shade = (pts, x) => pts.map(p => ({ ...p, z: Math.min(p.z, CEIL), g: 0.45 + 0.55 * Math.min(1, Math.max(0, (Math.hypot(x, p.y) - 18.75) / 0.9)) }));   // under the bezel
const flat = (a, b, n, g = 1) => [{ ...a, n, g }, { ...b, n, g }];
/** The hidden back of both parts: the wall against the case, a shelf, and the wall that clears the back's ring. */
function rear(x, topZ, low) {
  const yi = back(WALL, x), y0 = back(CLEAR, x), r = [-y0 / CLEAR, 0];
  return [flat({ y: yi, z: topZ }, { y: yi, z: SHELF }, [-1, 0], 0.4), flat({ y: yi, z: SHELF }, { y: y0, z: SHELF }, [0, -1], 0.4), flat({ y: y0, z: SHELF }, { y: y0, z: low }, r, 0.6)];
}
function ridgeRuns(x) {
  const y0 = back(CLEAR, x), yi = back(WALL, x), c = Math.cos(LEAN), s = Math.sin(LEAN), put = (p) => ({ ...p, y: PIN[0] + p.y * c - p.z * s, z: PIN[1] + p.y * s + p.z * c, n: [p.n[0] * c - p.n[1] * s, p.n[0] * s + p.n[1] * c], g: p.g ?? 1 });
  const top = () => [UP, 0], low = () => [-DOWN, 0], s1 = meets(low, 0, 1), a = Math.atan2(-DOWN, s1);
  // the sloping facet under it runs back from the arc's edge to the plate
  const e = put({ y: s1, z: -DOWN, n: [0, -1] }), dir = [-c, -s]; let t = 0; while (e.z + dir[1] * t < plateZ(e.y + dir[0] * t) && t < 6) t += 0.01;
  const f = { y: e.y + dir[0] * t, z: e.z + dir[1] * t };
  const nose = [...arcAbout(0, a, 0, 6), ...rollPoints(top, NOSE - 0.14, 1, ROLL, ROLLS.slice().reverse())].map(put);
  // from the roll back over the pin and up onto the ridge
  const h = put({ y: NOSE - ROLL[0], z: UP, n: [0, 1] }), y1 = 23.1, m1 = (RIDGE(y1 + 0.01) - RIDGE(y1 - 0.01)) / 0.02, g = Math.hypot(1, m1), len = Math.hypot(h.y - y1, h.z - RIDGE(y1)), ease = [];
  for (let i = 0; i <= 6; i++) { const u = 1 - i / 6, A = 2 * u ** 3 - 3 * u * u + 1, B = u ** 3 - 2 * u * u + u, C = -2 * u ** 3 + 3 * u * u, E = u ** 3 - u * u; ease.push({ y: A * y1 + B * len / g + C * h.y + E * len * c, z: A * RIDGE(y1) + B * len * m1 / g + C * h.z + E * len * s }); }
  const ys = Math.max(18, yi + 0.2), top1 = [...tilt([...ease, ...along(RIDGE, y1, y1 - 0.3, 1).slice(1)], 1).slice(0, -1), ...over(RIDGE, y1, ys, 14).slice(1), ...over(RIDGE, ys, yi, 2).slice(1)];
  top1[0].from = true;
  return [tilt([...along(plateZ, y0, f.y, 4)], 1), flat(f, e, [s, -c]), [...nose.slice(0, -1), ...shade(top1, x)], ...rear(x, Math.min(CEIL, RIDGE(yi)), plateZ(y0))];
}
function cheekRuns(x, notch) {
  const y0 = back(CLEAR, x), yi = back(WALL, x), tip = Array.from({ length: 11 }, (_, i) => { const a = TIP.a1 + (TIP.a0 - TIP.a1) * i / 10; return { y: TIP.y + TIP.r * Math.cos(a), z: TIP.z + TIP.r * Math.sin(a), n: [Math.cos(a), Math.sin(a)] }; });
  const e = tip[0], dir = [Math.sin(TIP.a1), -Math.cos(TIP.a1)]; let t = 0; while (e.z + dir[1] * t > plateZ(e.y + dir[0] * t) && t < 6) t += 0.01;
  const f = { y: e.y + dir[0] * t, z: e.z + dir[1] * t }, n = [Math.cos(TIP.a1), Math.sin(TIP.a1)], ys = Math.max(17.6, yi + 0.3), top1 = [...over(CHEEK, 22.469, ys, 14), ...over(CHEEK, ys, yi, 5).slice(1)];
  top1[0].n = tip[10].n; top1[0].from = true;
  const low = notch ? [tilt(along(plateZ, y0, 19.75, 3), 1), flat({ y: 19.75, z: plateZ(19.75) }, { y: 19.75, z: 0.12 }, [1, 0], 0.4), flat({ y: 19.75, z: 0.12 }, { y: 21.9, z: 0.12 }, [0, -1], 0.3), flat({ y: 21.9, z: 0.12 }, { y: e.y, z: e.z }, [-0.77, -0.64], 0.5)]
    : [tilt(along(plateZ, y0, f.y, 6), 1), flat(f, e, n, 0.8)];
  return [...low, [...tip.slice(0, -1).map(p => ({ ...p, g: 0.65 + 0.35 * Math.min(1, Math.max(0, p.n[1] + 0.4)) })), ...shade(top1, x)], ...rear(x, Math.min(CEIL, CHEEK(yi)), plateZ(y0))];
}
function endLink(out) {
  const { x0 } = rowsAt(BAND.widthLug)[2], cx = rowsAt(BAND.widthLug)[1].x1, at = -PIN[0], span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  cutRow(out.brushed, ridgeRuns, cx - FINE, BAND.rowCentre / 2 - BAND.lineIn, LINE, true, at, 10);
  const pts = outline(ridgeRuns(cx));
  for (const d of [-1, 1]) {
    side(out.brushed, pts, () => d * cx, d, { grey: 0.95 }); rim(out.edge, pts, () => d * cx, d);          // [R] its sides are brushed as well
    const s = (l) => (d > 0 ? l : l.map(v => -v).reverse());
    sheet(out.brushed, (x) => cheekRuns(x, false), s(span(x0 + FINE, NOTCH, 5)), { at });
    sheet(out.brushed, (x) => cheekRuns(x, true), s(span(NOTCH, OUT - 0.1, 2)), { at });
    const inn = outline(cheekRuns(x0, false)), far = outline(cheekRuns(OUT, true));
    side(out.brushed, inn, () => d * x0, -d, { grey: 0.3 }); rim(out.edge, inn, () => d * x0, -d);
    side(out.brushed, outline(cheekRuns(NOTCH, false)), () => d * NOTCH, d, { grey: 0.25, inset: () => 0 });
    side(out.brushed, far, () => d * OUT, d, { grey: 0.6, inset: () => 0.1 }); rim(out.edge, far, () => d * OUT, d, () => 0.1);
    // the spring bar in its cut, with its collar
    const X = (a, b) => (d > 0 ? [a, b] : [-b, -a]);
    rod(out.edge, 0.38, ...X(NOTCH - 0.1, 11.05), D.holeY, D.holeZ, 20); rod(out.edge, 0.62, ...X(9.95, 10.3), D.holeY, D.holeZ, 20);
    box(out.dark, ...X(BAND.rowCentre / 2 - 0.5, BAND.rowCentre / 2 + 0.5), 19.4, 21.6, -1.1, 0.6);
    out.dark.add(slab([[-1, 19.4], [-1, 21.6], [0.1, 22.5], [1.0, 22.1], [3.4, 19.4]].map(p => new THREE.Vector2(...p)), d * (BAND.rowCentre / 2 + 0.04), 0.3));
    // the slot between the round nose and the first link's upright face, filled a little under the surface
    const h = BAND.heading0, spot = (t, u) => { const l = u - NOSE, y = BAND.pin0[0] + l * Math.cos(h) - t * Math.sin(h), z = BAND.pin0[1] + l * Math.sin(h) + t * Math.cos(h); return new THREE.Vector2(z, y); };
    out.brushed.add(slab([spot(1.3, 0.1), spot(1.3, -0.62), spot(-0.6, -0.66), spot(-0.6, 0.12)], d * (5.15 + 10.45) / 2, 5.3), 0.42);
  }
}

const DEEP = 0.28;   // [E] how much light steel keeps down in a joint

// ---- the whole ----------------------------------------------------------------------------------------------------------

export function buildBracelet({ M, S = {}, report }) {
  const { L, failures, summary } = solveBand(), shapes = { 6: linkShapes(L, 6), 12: linkShapes(L, 12) }, n = BAND.segments, turn0 = BAND.heading0 - BAND.turnEnd;
  const lay = (which) => shapes[12].map((c, k) => placeLink(L, k, flatten(c[which]))), outer = lay('outer'), centre = lay('centre');
  const band = checkBand(L, { outer, centre, thickness: UP + DOWN, turn0 });
  failures.push(...band.failures);
  let least = Infinity;
  const near = (a, b, name) => { const g = polyGap(a, b); least = Math.min(least, g); if (g < 0.12) failures.push(`${name}: only ${g.toFixed(3)} mm apart`); };
  for (let k = 1; k < n; k++) { near(outer[k - 1], outer[k], `outer bars ${k - 1} and ${k}`); near(centre[k - 1], centre[k], `centre bars ${k - 1} and ${k}`); }
  near(flatten(cheekRuns(8, false)), outer[0], 'end link and first outer bars'); near(flatten(ridgeRuns(3)), centre[0], 'end link and first centre bar');
  if (report) report.bracelet = { ...summary, failures, band, leastGap: +least.toFixed(3) };
  reportLoop(report, 'bracelet', failures);

  const all = { brushed: [], edge: [], dark: [], head: [], ends: [], endEdge: [] };
  for (const half of [1, -1]) {
    const e = bins(), turn = (g) => (half < 0 ? g.rotateZ(Math.PI) : g);
    endLink(e);
    all.ends.push(turn(e.brushed.geometry())); all.endEdge.push(turn(e.edge.geometry())); all.dark.push(turn(e.dark.geometry()));
    for (let k = 0; k < n; k++) {
      const l = bins(), s = L.s[k];
      // 9 o'clock is -X at 12 and +X at 6. A plain hole on both sides of the first link, slotted heads from the fifth on
      const end = k === 0 ? () => ({ r: HOLE, deep: 0.6 }) : k >= SCREWED ? (dir) => ({ r: SCREW, slot: 0.6 + k * 1.3 + dir * half }) : null;
      link(l, shapes[half > 0 ? 12 : 6][k], s, end);
      rod(l.brushed, 1.45, -bandWidth(s) / 2 + 0.65, bandWidth(s) / 2 - 0.65, 0, 0, 24, DEEP);   // the knuckle seen in the joint: steel in shadow
      const m = new THREE.Matrix4().makeRotationX(L.heading[k]).setPosition(0, ...L.pins[k]);
      for (const b of Object.keys(l)) if (l[b].I.length) all[b].push(turn(l[b].geometry().applyMatrix4(m)));
    }
  }
  const group = new THREE.Group(), steel = S.band || shaded(S.brushed, M), bright = S.zaratsu || (M && M.polished);
  group.add(mesh(all.brushed, steel, 'links'), mesh(all.ends, steel, 'end links', false), mesh([...all.edge, ...all.endEdge], bright, 'polished edges', false), mesh(all.head, S.satin || (M && M.satin), 'screw heads', false), mesh(all.dark, M && M.gasket, 'seams'));
  if (report) report.bracelet.triangles = group.children.reduce((t, m) => t + m.geometry.index.count / 3, 0);
  return { group };
}
