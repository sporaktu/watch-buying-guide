// The shapes on the Essence's dial: a bag of flat faces for cut metal (markers, hands), the grooved plate with its slots
// and its date recess, and the applied markers. Sizes in mm on the dial's own plane, z as in dims.js.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, ringZ } from './dims.js';

/** Flat-shaded faces. face(points, hint): a convex face whose normal is turned to the side hint points to; uv: grain along +y. */
export class Faces {
  constructor() { this.P = []; this.U = []; this.C = []; }
  face(pts, hint, grey = 1) {
    const [a, b, c] = pts, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? [...pts].reverse() : pts;
    for (let i = 1; i < o.length - 1; i++) for (const q of [o[0], o[i], o[i + 1]]) { this.P.push(...q); this.U.push(q[1] / BRUSH_TILE, q[0] / BRUSH_TILE); this.C.push(grey, grey, grey); }
    return this;
  }
  /** A flat face at height z of any outline, with holes; [x, y] points. */
  flat(outline, holes, z, grey = 1) {
    const v = (l) => l.map(p => new THREE.Vector2(p[0], p[1])), all = [outline, ...holes].flat(), c = v(outline), h = holes.map(v);
    for (const f of THREE.ShapeUtils.triangulateShape(c, h)) this.face(f.map(i => [all[i][0], all[i][1], z]), [0, 0, 1], grey);
    return this;
  }
  geometry(colour = false) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    if (colour) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.computeVertexNormals(); return g;
  }
}

// ---- the grooves ----
// k: which groove, counted up from the one through the centre; those listed stop this far either side of the middle, [R].
const STOPS = { 5: 2.12, 4: 2.12, 3: 4.06, '-4': 4.74, '-7': 2.37, '-8': 2.54 };
const UNDER = 13.2, PLATE_R = 14;   // NOT IN DIMS: slots and plate end here, out of sight under the minute ring
/** All slots as [x0, x1, y]: the middle line's two ends (the round ends reach half a width further). */
export function slots() {
  const out = [], h = D.grooveW / 2;
  for (let k = -D.grooveN; k <= D.grooveN; k++) {
    const y = k * D.groovePitch, end = Math.sqrt(UNDER ** 2 - (Math.abs(y) - (k ? h : 0)) ** 2), s = STOPS[k];
    if (s) out.push([-end, -s - h, y], [s + h, end, y]); else out.push([-end, end, y]);
  }
  return out;
}
const ARC = 12;
/** The outline of a slot at distance q from its middle line, anticlockwise. */
function slotLine([x0, x1, y], q) {
  const p = [];
  for (let i = 0; i <= ARC; i++) { const a = -Math.PI / 2 + Math.PI * i / ARC; p.push([x1 + q * Math.cos(a), y + q * Math.sin(a)]); }
  for (let i = 0; i <= ARC; i++) { const a = Math.PI / 2 + Math.PI * i / ARC; p.push([x0 + q * Math.cos(a), y + q * Math.sin(a)]); }
  return p;
}
/** How deep a slot is at t of its half width, 0 the middle: soft lips, steep sides, an all but flat floor. */
const depth = (t) => (t > 0.86 ? 0.16 * ((1 - t) / 0.14) ** 2 : 0.16 + 0.84 * (1 - (t / 0.86) ** 5) ** 0.6);

// ---- the date's recess: two slopes run down from left and right to the opening ----
const RECESS = { top: -8.98, bottom: -11.75, a: 1.9, b: 2.145, r: 0.09 };       // NOT IN DIMS: [R] half widths above and below
const WINDOW = { top: -9.06, bottom: -11.69, a: 0.84, b: 1.05, r: 0.26 };       // NOT IN DIMS: [R]
const LIP = 0.05, SINK = 0.4;    // NOT IN DIMS: [E] the slopes' depth at the outer edge, and from there down to the opening
/** A trapezoid with rounded corners, anticlockwise from its lower right corner; every one has the same number of points. */
function trapezoid({ top, bottom, a, b, r }, m = 12) {
  const c = [[b, bottom], [a, top], [-a, top], [-b, bottom]], out = [];
  for (let k = 0; k < 4; k++) {
    const p = c[k], q = c[(k + 1) % 4], o = c[(k + 3) % 4], d0 = Math.hypot(o[0] - p[0], o[1] - p[1]), d1 = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const A = [p[0] + (o[0] - p[0]) / d0 * r, p[1] + (o[1] - p[1]) / d0 * r], B = [p[0] + (q[0] - p[0]) / d1 * r, p[1] + (q[1] - p[1]) / d1 * r];
    for (let i = 0; i <= 5; i++) { const t = i / 5, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); }
    const e = [q[0] + (p[0] - q[0]) / d1 * r, q[1] + (p[1] - q[1]) / d1 * r];
    for (let i = 1; i < m; i++) out.push([B[0] + (e[0] - B[0]) * i / m, B[1] + (e[1] - B[1]) * i / m]);
  }
  return out;
}
const halfAt = (t, y) => t.a + (t.b - t.a) * Math.min(1, Math.max(0, (y - t.top) / (t.bottom - t.top)));
/** Depth of the recess at (x, y): the slope, with a round cove where it meets the walls above and below. */
function sinkAt(x, y) {
  const o = halfAt(RECESS, y), i = halfAt(WINDOW, y), d = LIP + SINK * Math.min(1, Math.max(0, (o - Math.abs(x)) / (o - i)));
  const r = Math.min(0.9 * d, 0.24), near = Math.min(RECESS.top - y, y - RECESS.bottom);
  return near >= r ? d : d - r + Math.sqrt(Math.max(0, r * r - (r - near) ** 2));
}

/** The shade that lies on the date's disc at (x, y), 0 to 1: deepest along the opening's upper and left edges. */
export function discShade(x, y) {
  const b = halfAt(WINDOW, y), near = (d, w) => Math.max(0, 1 - Math.max(0, d) / w) ** 2;
  return Math.min(1, 0.75 * near(WINDOW.top - y, 0.5) + 0.7 * near(x + b, 0.5) + 0.35 * near(b - x, 0.22) + 0.25 * near(y - WINDOW.bottom, 0.22));
}

/** The grooved plate: { flat, recess }, with grey vertex colours: the plate with its slots, and the parts of the date's recess, with their painted shade. */
export function plate() {
  const flat = new Faces(), sunk = [], z = D.dialZ, h = D.grooveW / 2, list = slots();
  const rim = Array.from({ length: 240 }, (_, i) => { const a = 2 * Math.PI * i / 240; return [PLATE_R * Math.cos(a), PLATE_R * Math.sin(a)]; });
  const rec = trapezoid(RECESS), win = trapezoid(WINDOW);
  flat.flat(rim, [...list.map(s => slotLine(s, h).reverse()), [...rec].reverse()], z);
  const T = [1, 0.95, 0.9, 0.86, 0.83, 0.79, 0.74, 0.66, 0.5, 0.28, 0];
  // two fine lines, one under each lip, and a floor nearly as light as the plate, as in the maker's macros; the light from above adds to the upper one
  const slotShade = (t, up) => 1 - 0.06 * Math.min(1, depth(t)) - (0.2 - 0.04 * up) * Math.exp(-(((t - 0.82) / 0.12) ** 2)) - 0.03 * Math.max(0, up);
  for (const s of list) {
    const lines = T.map(t => slotLine(s, h * t)), n = lines[0].length;
    sunk.push(gridGeo(T.length, n, (i, j, o) => { o[0] = lines[i][j][0]; o[1] = lines[i][j][1]; o[2] = z - D.grooveD * depth(T[i]); }, (i, j, o) => { const q = lines[i][j % n]; o[0] = q[0] / BRUSH_TILE; o[1] = q[1] / BRUSH_TILE; },
      { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = T[i] > 0.97 ? 1 : slotShade(T[i], (lines[i][j][1] - s[2]) / h); } }));
  }
  // white behind the grooves, so that no seam between plate and slot can show the dark below
  const under = new Faces(); under.flat(rim, [[...rec].reverse()], z - D.grooveD - 0.02);
  const cut = new Faces(), n = rec.length, recess = [], NY = 40, NX = 10, H = RECESS.top - RECESS.bottom;
  const row = (i) => RECESS.top - H * (0.5 - 0.5 * Math.cos(Math.PI * i / NY));   // rows crowd at both ends, where the coves are
  for (const k of [-1, 1]) recess.push(gridGeo(NY + 1, NX + 1, (i, j, o) => { const y = row(i), a = halfAt(RECESS, y), b = halfAt(WINDOW, y); o[0] = k * (a + (b - a) * j / NX); o[1] = y; o[2] = z - sinkAt(o[0], y); },
    (i, j, o) => { o[0] = j * 0.1 / BRUSH_TILE; o[1] = row(i) / BRUSH_TILE; }, { flip: k > 0, color: (i, j, o) => { o[0] = o[1] = o[2] = (k < 0 ? 0.86 : 0.97) - 0.1 * j / NX; } }));
  for (const [y0, y1] of [[RECESS.top, WINDOW.top - 0.02], [WINDOW.bottom + 0.02, RECESS.bottom]]) recess.push(gridGeo(5, 13, (i, j, o) => { const y = y0 + (y1 - y0) * i / 4, b = halfAt(WINDOW, y); o[0] = -b + 2 * b * j / 12; o[1] = y; o[2] = z - sinkAt(b, y); },
    (i, j, o) => { o[0] = j * 0.1 / BRUSH_TILE; o[1] = i * 0.1 / BRUSH_TILE; }, { color: (i, j, o) => { o[0] = o[1] = o[2] = 0.76; } }));
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n, a = rec[j], b = rec[k], w0 = win[j], w1 = win[k];
    cut.face([[...a, z], [...b, z], [...b, z - sinkAt(...b) - 0.05], [...a, z - sinkAt(...a) - 0.05]], [-(b[1] - a[1]), b[0] - a[0], 0.02], a[1] > -9.3 && b[1] > -9.3 ? 0.74 : 0.94);
    cut.face([[...w0, z - LIP - SINK + 0.02], [...w1, z - LIP - SINK + 0.02], [...w1, D.dateDiscZ + 0.01], [...w0, D.dateDiscZ + 0.01]], [-(w1[1] - w0[1]), w1[0] - w0[0], 0.02], 0.62);
  }
  // the window's corners are round: a sill fills what the straight slopes leave open there
  const sill = new Faces();
  for (let k = 0; k < 4; k++) { const o = [[WINDOW.b, WINDOW.bottom], [WINDOW.a, WINDOW.top], [-WINDOW.a, WINDOW.top], [-WINDOW.b, WINDOW.bottom]][k], zs = z - LIP - SINK + 0.02; for (let i = 0; i < 5; i++) sill.face([[...o, zs], [...win[k * 17 + i], zs], [...win[k * 17 + i + 1], zs]], [0, 0, 1], o[0] < 0 ? 0.76 : 0.87); }
  // they lie flat but take the slope's light: its normal, up and in towards the window
  const corner = sill.geometry(true); { const p = corner.attributes.position, q = corner.attributes.normal, run = RECESS.a - WINDOW.a, l = Math.hypot(SINK, run); for (let i = 0; i < p.count; i++) q.setXYZ(i, -Math.sign(p.getX(i)) * SINK / l, 0, run / l); }
  const top = flat.geometry(true), N = top.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, 1);   // slivers of no area would point anywhere
  // the slots cast no shadow (theirs is painted): the page's shadow is coarse and dotted their own lips. The walls of the recess
  // run on a little below its slopes, which are sampled at other points, so nothing opens between them
  return { flat: merge([top, under.geometry(true), ...sunk.map(g => g.toNonIndexed())]), recess: [merge([cut.geometry(true), corner]), ...recess] };
}

/** The minute ring: its step at the inner edge, eased, and the gentle rise to the bezel's wall. */
export function minuteRing() {
  const z0 = D.dialZ - 0.03, e = 0.07, r = D.ringIn, z1 = ringZ(r);
  const round = Array.from({ length: 7 }, (_, i) => { const a = Math.PI - Math.PI / 2 * i / 6; return [r + e + e * Math.cos(a), z1 - e + e * Math.sin(a) + 0.02 * i / 6]; });
  const top = Array.from({ length: 5 }, (_, i) => { const q = r + e + (D.ringOut - r - e) * i / 4; return [q, ringZ(q)]; });
  return lathe([[...top].reverse().concat([...round].reverse().slice(1), [[r, z1 - e - 0.12], [r, z0 + 0.15], [r, z0]])], { segs: 240, shade: (q, z) => (q > r + 0.001 ? 1 : 0.8 + 0.2 * Math.min(1, (z - z0) / (z1 - z0))) });
}

/**
 * An applied marker from radius r0 to r1 at clock angle deg, dx to the side: two brushed lands with the lume between them,
 * a cut facet along each side and across each corner. Adds to { land, cut, lume }, three Faces.
 */
export function marker(out, r0, r1, deg, dx = 0) {
  const w = D.markW / 2, e = 0.3, t = 0.29, c = 0.14, L = (r1 - r0) / 2, z0 = D.dialZ - 0.02, foot = D.dialZ + 0.12, z1 = D.dialZ + D.markH, zl = z1 - 0.05;   // t, c: [R] half widths over the lands and of the lume
  const a = -deg * Math.PI / 180, m = (r0 + r1) / 2, at = (x, y, z) => { const X = x + dx, Y = y + m; return [X * Math.cos(a) - Y * Math.sin(a), X * Math.sin(a) + Y * Math.cos(a), z]; };
  const dir = (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const add = (f, pts, hint) => { const n = f.P.length / 3; f.face(pts.map(p => at(...p)), dir(...hint)); for (let i = n; i < f.P.length / 3; i++) { const X = f.P[i * 3], Y = f.P[i * 3 + 1]; f.U[i * 2] = (X * -Math.sin(a) + Y * Math.cos(a)) / BRUSH_TILE; f.U[i * 2 + 1] = (X * Math.cos(a) + Y * Math.sin(a)) / BRUSH_TILE; } };
  const s = 0.02;
  for (const k of [-1, 1]) {
    add(out.land, [[k * c, -L + s, z1], [k * t, -L + s, z1], [k * t, L - s, z1], [k * c, L - s, z1]], [0, 0, 1]);
    add(out.cut, [[k * w, -L + e, foot], [k * w, L - e, foot], [k * t, L - s, z1], [k * t, -L + s, z1]], [k, 0, 0.5]);
    add(out.cut, [[k * w, -L + e, z0], [k * w, L - e, z0], [k * w, L - e, foot], [k * w, -L + e, foot]], [k, 0, 0]);
    add(out.cut, [[k * c, -L + s, z1], [k * c, L - s, z1], [k * c, L - s, zl], [k * c, -L + s, zl]], [-k, 0, 0]);
    for (const q of [-1, 1]) {
      add(out.cut, [[k * w, q * (L - e), foot], [k * t, q * L, foot], [k * t, q * (L - s), z1]], [k, q, 0.5]);
      add(out.cut, [[k * w, q * (L - e), z0], [k * t, q * L, z0], [k * t, q * L, foot], [k * w, q * (L - e), foot]], [k, q, 0]);
      add(out.cut, [[k * c, q * L, z0], [k * t, q * L, z0], [k * t, q * (L - s), z1], [k * c, q * (L - s), z1]], [0, q, 0]);
    }
  }
  for (const q of [-1, 1]) add(out.cut, [[-c, q * L, z0], [c, q * L, z0], [c, q * (L - s), zl], [-c, q * (L - s), zl]], [0, q, 0]);
  add(out.lume, [[-c, -L + s, zl], [c, -L + s, zl], [c, L - s, zl], [-c, L - s, zl]], [0, 0, 1]);
}
