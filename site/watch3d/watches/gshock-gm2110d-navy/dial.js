// The dial of the GM-2110D-2B: navy field, ring of fine steps, flange with its minute slots, twelve bent markers, lume blocks, the
// frame round the LCD, the LED's window and the print. Open where the day dial and the LCD lie. Everything is geometry in the watch's
// own axes; the only texture is a small tile of sand grain. Sizes from dims.js; [R] read off FRONT, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { flatRing, roundPoly, insetPoly, polyArea, rng, BRUSH_TILE } from '../../kit/geo.js';
import { finishMaterial } from '../../kit/finishes.js';
import { D } from './dims.js';
import { COL, LED } from './finish.js';
import { STYLE, word, move } from './letters.js';

const RAD = Math.PI / 180;
// NOT IN DIMS: the frame round the LCD, corner by corner [x, y, corner radius] [R] r-dial-q3 and -q4, less 0.45 for the dial's depth.
const FRAME = [[-3.2, -7.55, 0.1], [-3.2, -10.7, 0.25], [5.05, -10.7, 0.3], [11.05, -4.6, 0.12], [13.15, -4.6, 0.35], [13.15, -1.9, 0.3], [2.65, -1.9, 0.1]];
const FRAME_Z = D.fieldZ + 0.2, FRAME_LOW = D.fieldZ - 0.12;   // NOT IN DIMS: [E] its flat top; the lower edge of its two slanted sides
const FRAME_GAP = 0.18;      // NOT IN DIMS: [R] the dark gap between frame and field
const SUB_LEFT = 4.0;        // NOT IN DIMS: [R] left of the day dial's middle the field comes in to here, not to D.subCollar
const LIP = [15.05, 14.65], SLOPE_END = 13.3;                  // [R] research file: a marker's lip, and where its slope meets the arm
const FIELD_ROUND = 0.1, SLOT = { r0: 14.2, r1: 15.75, w: 0.15, deep: 0.14 };   // [E] the field's edge; [R] a minute slot, [E] its depth
const WINDOW = { r0: 13.4, r1: 14.66, z0: 6.72, z1: 8.2 };     // NOT IN DIMS: [R] radii of the LED's window; [E] heights

// NOT IN DIMS: the markers by hour [R]: width at the slope and at the inner end, the radius of the inner end, and for 4 and 5, which
// are cut along the LCD's frame, its radius on either side (anticlockwise side first); cut: half width and inner end of the field's notch.
const plain = { w: [1.35, 1.35], end: [11.4, 11.4], cut: [1.12, 10.9] };
const MARKERS = [
  { w: [2.42, 2.18], end: [11, 11], cut: [1.55, 10.4], taper: 0.07 }, plain, plain, { ...plain, w: [1.75, 1.75], cut: [1.12, 11.0] },
  { ...plain, end: [12.9, 12.52], cut: [0.95, 12.3] }, { ...plain, end: [12.52, 12.9], cut: [0.95, 12.3] }, { ...plain, w: [1.75, 1.75], end: [11, 11], cut: [1.35, 10.4] },
  plain, plain, { ...plain, w: [1.75, 1.75], end: [13, 13], cut: [1.35, 12.45] }, plain, plain,
];
const halfAt = (m, r) => (m.w[1] + (m.w[0] - m.w[1]) * Math.min(1, Math.max(0, (r - m.end[0]) / (SLOPE_END - m.end[0])))) / 2;
/** A point given by hour, across (clockwise) and along (outwards), in the watch's axes. */
const at = (h, u, v) => { const c = Math.cos(h * 30 * RAD), s = Math.sin(h * 30 * RAD); return [u * c + v * s, -u * s + v * c]; };
const onRing = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];                      // a: radians clockwise from 12
const flangeZ = (r) => (r < D.flangeBreakR ? D.dialZ + (D.flangeBreakZ - D.dialZ) * (r - D.flangeFootR) / (D.flangeBreakR - D.flangeFootR)
  : D.flangeBreakZ + (D.flangeTopZ - D.flangeBreakZ) * (r - D.flangeBreakR) / (D.flangeTopR - D.flangeBreakR));

/**
 * The colour a material needs so that hex is what is seen: the stage's tone mapping (three.js's Neutral) takes the greyness out of dark
 * colours, and navy came out a pure blue. This is its inverse, for a face as bright as the dial is in the front view (1.2 of its colour).
 */
const seen = (hex) => {
  const c = new THREE.Color(hex), least = Math.min(c.r, c.g, c.b), x = least > 0.04 ? least + 0.04 : Math.sqrt(least / 6.25), lift = x - least;
  return c.setRGB((c.r + lift) / 1.2, (c.g + lift) / 1.2, (c.b + lift) / 1.2);
};

/** Collects triangles. Points are [x, y, z]; n is one normal, one per corner, or left out for the face's own. c: grey level, one per corner, or a function. */
class Soup {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; }
  tri(P, n, c = 1, uv = null) {
    const [a, b, d] = P;
    if (!n) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const l = Math.hypot(...n); if (l < 1e-9) return;
      n = n.map(v => v / l);
    }
    P.forEach((q, i) => {
      const m = Array.isArray(n[0]) ? n[i] : n, g = Array.isArray(c) ? c[i] : typeof c === 'function' ? c(q) : c, t = uv ? uv(q) : q;
      this.p.push(q[0], q[1], q[2]); this.n.push(m[0], m[1], m[2]); this.u.push(t[0], t[1]); this.c.push(g, g, g);
    });
  }
  quad(P, n, c = 1, uv = null) {
    const pick = (v, k) => (Array.isArray(v) && (Array.isArray(v[0]) || typeof c === 'object' && v === c) ? k.map(i => v[i]) : v);
    for (const k of [[0, 1, 2], [0, 2, 3]]) this.tri(k.map(i => P[i]), n && pick(n, k), pick(c, k), uv);
  }
  /** A flat face of any outline, with holes, at height z (a number or a function of x, y), facing up. */
  face(outline, z, c = 1, uv = null, holes = []) {
    const v2 = (p) => p.map(q => new THREE.Vector2(q[0], q[1])), all = [outline, ...holes].flat();
    const h = typeof z === 'function' ? z : () => z;
    for (const t of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) {
      let P = t.map(i => [all[i][0], all[i][1], h(all[i][0], all[i][1])]);
      if ((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]) < 0) P = [P[0], P[2], P[1]];
      this.tri(P, null, c, uv);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    set('position', this.p, 3); set('normal', this.n, 3); set('uv', this.u, 2); set('color', this.c, 3);
    return g;
  }
}

// ---- The field's outline: distances to its parts, negative inside, joined with rounded corners, and the line where the sum is nought
const both = (a, b, r) => Math.min(-r, Math.max(a, b)) + Math.hypot(Math.max(r + a, 0), Math.max(r + b, 0));
function toPoly(P, x, y) {
  let d = 1e9, inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1];
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    if ((a[1] > y) !== (b[1] > y) && x < ex * (y - a[1]) / ey + a[0]) inside = !inside;
  }
  return Math.sqrt(d) * (inside ? -1 : 1);
}
function fieldAt(x, y) {
  let f = Math.hypot(x, y) - D.fieldR;
  if (f > 1) return f;
  MARKERS.forEach((m, h) => {
    const c = Math.cos(h * 30 * RAD), s = Math.sin(h * 30 * RAD), v = x * s + y * c;
    if (v < 8) return;
    const qx = Math.abs(x * c - y * s) - m.cut[0] - (m.taper || 0) * (v - m.cut[1]), qy = m.cut[1] - v;
    f = both(f, -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(0, Math.max(qx, qy))), 0.12);
  });
  const R = Math.hypot(x - D.sub[0], y - D.sub[1]);
  f = both(f, -Math.min(Math.max(D.sub[0] - x, R - D.subCollar), R - SUB_LEFT), 0.12);
  return both(f, FRAME_GAP - toPoly(FRAME, x, y), 0.12);
}
/** The lines where f is nought, as closed loops with the inside on their left. */
function contours(f, half, step) {
  const n = Math.round(2 * half / step), V = new Float64Array((n + 1) ** 2), X = (i) => -half + i * step, next = new Map(), pt = new Map();
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) V[j * (n + 1) + i] = f(X(i), X(j)) || 1e-9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => V[b * (n + 1) + a]), go = [], come = [];
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4;
      if (v[k] < 0 === v[l] < 0) continue;
      const a = c[k], b = c[l], t = v[k] / (v[k] - v[l]), key = [a[0] + b[0], a[1] + b[1]].join();
      if (!pt.has(key)) pt.set(key, [X(a[0]) + (X(b[0]) - X(a[0])) * t, X(a[1]) + (X(b[1]) - X(a[1])) * t]);
      (v[k] < 0 ? go : come).push(key);                                                // leaving the inside, or coming back to it
    }
    go.forEach((g, k) => next.set(g, come[k]));
  }
  const loops = [];
  while (next.size) {
    const loop = []; let k = next.keys().next().value;
    while (next.has(k)) { loop.push(pt.get(k)); const m = next.get(k); next.delete(k); k = m; }
    loops.push(loop);
  }
  return loops;
}
/** Leaves out the points that lie within tol of the line between those kept. */
function thin(P, tol) {
  const keep = new Set([0, P.length >> 1]), walk = (a, b) => {
    const p = P[a], q = P[b % P.length], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey) || 1; let far = tol, k = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - p[0]) * ey - (P[i][1] - p[1]) * ex) / l; if (d > far) { far = d; k = i; } }
    if (k > 0) { keep.add(k); walk(a, k); walk(k, b); }
  };
  walk(0, P.length >> 1); walk(P.length >> 1, P.length);
  return [...keep].sort((a, b) => a - b).map(i => P[i]);
}

function field(s, report) {
  const e = FIELD_ROUND, h = 0.01, turns = [0, 0.3, 0.65, 1].map(t => t * Math.PI / 2);
  for (const raw of contours(fieldAt, D.fieldR + 0.3, 0.05)) {
    if (raw.length < 40) continue;
    const P = thin(raw, 0.0012);
    if (polyArea(P) < 0) { report.warnings.push('dial: the field has a hole that is not closed'); continue; }
    const N = P.map(([x, y]) => { const a = fieldAt(x + h, y) - fieldAt(x - h, y), b = fieldAt(x, y + h) - fieldAt(x, y - h), l = Math.hypot(a, b) || 1; return [a / l, b / l]; });
    const ring = turns.map(t => P.map((p, i) => ({ p: [p[0] - N[i][0] * e * (1 - Math.cos(t)), p[1] - N[i][1] * e * (1 - Math.cos(t)), D.fieldZ - e * (1 - Math.sin(t))],
      n: [N[i][0] * Math.cos(t), N[i][1] * Math.cos(t), Math.sin(t)] })));
    ring.unshift(ring[0].map(({ p, n }) => ({ p: [p[0], p[1], D.lcdZ], n })));
    for (let k = 1; k < ring.length; k++) for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length, q = [ring[k - 1][i], ring[k - 1][j], ring[k][j], ring[k][i]];
      s.quad(q.map(o => o.p), q.map(o => o.n), k === 1 ? [0.45, 0.45, 0.8, 0.8] : 1);
    }
    s.face(ring.at(-1).map(o => o.p), D.fieldZ, ([x, y]) => 1 + 0.014 * (0.6 * y - x));        // [R] paler to the upper left on FRONT
  }
}

// ---- Shading baked into the grey levels: how much light reaches a point beside the markers
const beside = (x, y, reach = 0.3) => {
  const r = Math.hypot(x, y), a = Math.atan2(x, y) / RAD, h = (Math.round(a / 30) + 12) % 12, m = MARKERS[h], v = r * Math.cos((a - h * 30) * RAD);
  const d = Math.hypot(Math.max(0, Math.abs(r * Math.sin((a - h * 30) * RAD)) - halfAt(m, r)), Math.max(0, Math.min(...m.end) - v));
  return 1 - 0.55 * Math.exp(-d / reach);
};

/** The plate under the field, seen in its notches, and the ring of fine steps. */
function floorAndSteps(s) {
  const sub = [], [cx, cy] = D.sub;
  for (let i = 0; i <= 40; i++) { const a = (-90 + 180 * i / 40) * RAD; sub.push([cx + (D.subCollar + 0.04) * Math.cos(a), cy + (D.subCollar + 0.04) * Math.sin(a)]); }
  for (let i = 0; i <= 40; i++) { const a = (90 + 180 * i / 40) * RAD; sub.push([cx + 3.58 * Math.cos(a), cy + 3.58 * Math.sin(a)]); }
  const disc = Array.from({ length: 180 }, (_, i) => [12.62 * Math.cos(2 * i * RAD), 12.62 * Math.sin(2 * i * RAD)]);
  s.face(disc, D.dialZ, 0.55, null, [sub, insetPoly(D.lcd, 0.06)]);                                // D.lcd runs clockwise: this widens it
  sub.forEach((p, i) => { const q = sub[(i + 1) % sub.length]; s.quad([[...q, D.lcdZ - 0.4], [...p, D.lcdZ - 0.4], [...p, D.dialZ], [...q, D.dialZ]], i % 41 === 40 ? null : [q, p, p, q].map(v => { const l = Math.hypot(v[0] - cx, v[1] - cy); return [(cx - v[0]) / l, (cy - v[1]) / l, 0]; }), 0.4); });
  const r0 = 12.6, count = 10, pitch = (D.flangeFootR + 0.02 - r0) / count, segs = 480;     // [R] about ten lines in the ring
  for (let k = 0; k < count; k++) {
    const a = r0 + k * pitch, b = a + pitch * 0.62, c = a + pitch, z = D.dialZ, up = 0.07;
    for (const [ra, za, rb, zb, dark] of [[a, z, b, z + up, 1], [b, z + up, c, z, 0.45]]) {
      const l = Math.hypot(rb - ra, zb - za), nr = -(zb - za) / l, nz = (rb - ra) / l, foot = 1 - 0.4 * Math.exp((ra - D.flangeFootR) / 0.18);
      for (let i = 0; i < segs; i++) {
        const t0 = 2 * Math.PI * i / segs, t1 = 2 * Math.PI * (i + 1) / segs, P = [onRing(ra, t0, za), onRing(ra, t1, za), onRing(rb, t1, zb), onRing(rb, t0, zb)];
        s.quad(P, [t0, t1, t1, t0].map(t => [nr * Math.sin(t), nr * Math.cos(t), nz]), P.map(p => dark * foot * beside(p[0], p[1])));
      }
    }
  }
}

/** A flat dark foot under each marker, just over the steps, so that they do not cut a zigzag into its flanks. */
function feet(s) {
  MARKERS.forEach((m, h) => {
    const g = 0.07, z = D.dialZ + 0.085, l = halfAt(m, m.end[0]) + g, r = halfAt(m, D.flangeFootR) + g, out = D.flangeFootR + 0.06;
    const P = roundPoly([[-l, m.end[0] - g, 0.18], [l, m.end[1] - g, 0.18], [r, out, 0], [-r, out, 0]], 0, 5).map(([u, v]) => at(h, u, v));
    s.face(P, z, 0.3);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s.quad([[...p, D.dialZ - 0.03], [...q, D.dialZ - 0.03], [...q, z], [...p, z]], null, 0.3); });
  });
}

/** The flange: a steep wall, a small bright bend, the gentler slope above, cut by a slot at every minute that is not an hour. */
function flange(s) {
  const br = D.flangeBreakR, rows = [D.flangeFootR - 0.02, SLOT.r0, br - 0.06, br + 0.06, SLOT.r1, D.flangeTopR], z = rows.map(flangeZ);
  const tone = (r) => (r < br - 0.07 ? 0.5 + 0.12 * (r - D.flangeFootR) : 1);
  const slope = (i) => { const l = Math.hypot(rows[i + 1] - rows[i], z[i + 1] - z[i]); return [-(z[i + 1] - z[i]) / l, (rows[i + 1] - rows[i]) / l]; };
  const patch = (ra, za, rb, zb, a, b, [nr, nz], g) => {
    const P = [onRing(ra, a, za), onRing(ra, b, za), onRing(rb, b, zb), onRing(rb, a, zb)];
    s.quad(P, [a, b, b, a].map(t => [nr * Math.sin(t), nr * Math.cos(t), nz]), P.map(p => g * beside(p[0], p[1], 0.2)));
  };
  const line = (ra, rb, a, b, g) => {                                                      // from ra to rb over whatever rows lie between
    for (let i = 0; i < rows.length - 1; i++) {
      const p = Math.max(ra, rows[i]), q = Math.min(rb, rows[i + 1]);
      if (q - p > 1e-6) { const f = (r) => z[i] + (z[i + 1] - z[i]) * (r - rows[i]) / (rows[i + 1] - rows[i]); patch(p, f(p), q, f(q), a, b, slope(i), g ?? tone((p + q) / 2)); }
    }
  };
  for (let m = 0; m < 60; m++) {
    const mid = m * 6 * RAD, half = SLOT.w / 2 / 15, slot = m % 5 !== 0, r0 = m > 20 && m < 25 ? WINDOW.r1 + 0.08 : SLOT.r0;
    const from = mid + (slot ? half : 0), to = mid + 6 * RAD - ((m + 1) % 5 ? half : 0);
    for (let k = 0; k < 8; k++) line(rows[0], D.flangeTopR, from + (to - from) * k / 8, from + (to - from) * (k + 1) / 8);
    if (!slot) continue;
    const a = mid - half, b = mid + half, stops = [r0, ...rows.filter(r => r > r0 + 1e-6 && r < SLOT.r1 - 1e-6), SLOT.r1];
    line(rows[0], r0, a, b); line(SLOT.r1, D.flangeTopR, a, b);
    const top = (r, t) => { const i = Math.max(0, rows.findIndex(v => v >= r - 1e-9) - 1); return onRing(r, t, z[i] + (z[i + 1] - z[i]) * (r - rows[i]) / (rows[i + 1] - rows[i])); };
    const low = (r, t) => { const p = top(r, t); return onRing(r + SLOT.deep * (r < br ? 0.8 : 0.4), t, p[2] - SLOT.deep * (r < br ? 0.45 : 0.9)); };
    for (let i = 0; i < stops.length - 1; i++) {
      const p = stops[i], q = stops[i + 1];
      s.quad([low(p, a), low(p, b), low(q, b), low(q, a)], null, 0.12);
      s.quad([low(q, a), top(q, a), top(p, a), low(p, a)], null, [0.12, 0.5, 0.5, 0.12]);
      s.quad([top(q, b), low(q, b), low(p, b), top(p, b)], null, [0.5, 0.12, 0.12, 0.5]);
    }
    s.quad([low(r0, a), top(r0, a), top(r0, b), low(r0, b)], null, 0.9);                    // the inner end catches the light [R]
    s.quad([low(SLOT.r1, b), top(SLOT.r1, b), top(SLOT.r1, a), low(SLOT.r1, a)], null, 0.3);
  }
}

/** The sandy window of the LED between 4 and 5. */
function ledWindow(s) {
  const { r0, r1, z0, z1 } = WINDOW, a0 = 122.6 * RAD, a1 = 147.4 * RAD, n = 40;
  const prof = [[r0, D.dialZ], [r0, z0 - 0.06], [r0 + 0.05, z0], [r1 - 0.05, z1], [r1, z1 - 0.03], [r1, flangeZ(r1) - 0.05]];
  for (let k = 0; k < prof.length - 1; k++) {
    const [ra, za] = prof[k], [rb, zb] = prof[k + 1], l = Math.hypot(rb - ra, zb - za), nr = -(zb - za) / l, nz = (rb - ra) / l;
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n;
      s.quad([onRing(ra, a, za), onRing(ra, b, za), onRing(rb, b, zb), onRing(rb, a, zb)], [a, b, b, a].map(t => [nr * Math.sin(t), nr * Math.cos(t), nz]), k === 2 ? 1 : 0.7);
    }
  }
}

/** The frame round the LCD: a flat plate whose two long slanted sides fall towards the window, and the window's walls. */
function frame(s) {
  const c = 0.09, O = roundPoly(FRAME, 0, 8), T = insetPoly(O, c), z = FRAME_Z, lo = FRAME_LOW, [w1, w2, w3, w4, w5] = D.lcd, up = (p, h) => [p[0], p[1], h];
  O.forEach((p, i) => {
    const j = (i + 1) % O.length, q = O[j];
    s.quad([up(p, D.lcdZ), up(q, D.lcdZ), up(q, z - c), up(p, z - c)], null, [0.4, 0.4, 0.75, 0.75]);
    s.quad([up(p, z - c), up(q, z - c), up(T[j], z), up(T[i], z)], null, 1);
  });
  // The flat top's own edge round the window, clockwise from the upper left: e is the width of the window's small bevel.
  const e = 0.08, a = [3.1, -2.02], b = [-3.0, -7.86], C = [10.77, -4.66], d = [5.05, -10.28];
  const h1 = [w1[0], w1[1] + e], h2 = [w2[0] + e, w2[1] + e], h3 = [w3[0] + e, w3[1]], h4 = [w4[0], w4[1] - e], h5 = [w5[0], w5[1] - e];
  s.face(T, z, 1, null, [[h1, h2, h3, C, d, h4, h5, b, a]]);
  const down = (P, g = 1) => s.quad(P, null, g);
  down([up(a, z), up(b, z), up(w5, lo), up(w1, lo)]);                                        // the two slants
  down([up(d, z), up(C, z), up(w3, lo), up(w4, lo)]);
  for (const [p, q, u, v] of [[h2, h1, w1, w2], [h3, h2, w2, w3], [h5, h4, w4, w5]]) down([up(p, z), up(q, z), up(u, z - e), up(v, z - e)]);
  for (const [corner, h, w, turn] of [[a, h1, w1, 0], [b, h5, w5, 1], [C, h3, w3, 1], [d, h4, w4, 0]]) {   // where flat and slant part
    const P = [up(corner, z), up(w, lo), up(w, z - e), up(h, z)]; down(turn ? P.reverse() : P, 0.8);
  }
  const walls = [[w1, w2, z - e], [w2, w3, z - e], [w3, w4, lo], [w4, w5, z - e], [w5, w1, lo]];
  for (const [p, q, h] of walls) down([up(p, D.lcdZ - 0.2), up(q, D.lcdZ - 0.2), up(q, h), up(p, h)], [0.35, 0.35, 0.8, 0.8]);
}

/** One marker: brushed tops to `tops`, polished edges, bend and flanks to `edges`. */
function marker(tops, edges, h) {
  const m = MARKERS[h], c = 0.1, bend = 0.1, [r1, r2] = LIP, [l, r] = [halfAt(m, m.end[0]), m.w[0] / 2];
  const line = [[-l, m.end[0], 0.16], [l, m.end[1], 0.16], [r, SLOPE_END, 0], [r, r1, 0.12], [-r, r1, 0.12], [-r, SLOPE_END, 0]];
  const zOf = (v) => (v >= r2 ? D.markerLipZ : v <= SLOPE_END ? D.markerArmZ : v > r2 - bend ? D.markerLipZ - (r2 - v) * 0.55
    : D.markerArmZ + (v - SLOPE_END) * (D.markerLipZ - bend * 0.55 - D.markerArmZ) / (r2 - bend - SLOPE_END));
  const cuts = [SLOPE_END, r2 - bend, r2], P = [];
  const O = roundPoly(line, 0, 5);
  O.forEach((p, i) => {                                                                      // a point of its own wherever a bend crosses the outline
    const q = O[(i + 1) % O.length]; P.push(p);
    [...cuts, D.flangeFootR, D.flangeBreakR].map(v => (v - p[1]) / (q[1] - p[1])).filter(t => t > 1e-4 && t < 1 - 1e-4).sort((a, b) => a - b).forEach(t => P.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]));
  });
  const T = insetPoly(P, c), w = ([u, v], z) => [...at(h, u, v), z];
  P.forEach((p, i) => {
    const j = (i + 1) % P.length, q = P[j], za = zOf(T[i][1]), zb = zOf(T[j][1]), base = (v) => (v < D.flangeFootR ? D.dialZ - 0.05 : flangeZ(v) - 0.1);
    edges.quad([w(p, base(p[1])), w(q, base(q[1])), w(q, zb - c), w(p, za - c)]);
    edges.quad([w(p, za - c), w(q, zb - c), w(T[j], zb), w(T[i], za)]);
  });
  const clip = (Q, v, s) => Q.flatMap((p, i) => {                                            // the part of Q on the side s of v
    const q = Q[(i + 1) % Q.length], a = s * (p[1] - v), b = s * (q[1] - v), out = a >= 0 ? [p] : [];
    if (a * b < 0) out.push([p[0] + (q[0] - p[0]) * a / (a - b), v]);
    return out;
  });
  [[0, cuts[0]], [cuts[0], cuts[1]], [cuts[1], cuts[2]], [cuts[2], 99]].forEach(([a, b], k) => {
    const Q = clip(clip(T, a, 1), b, -1);
    for (let i = 1; i < Q.length - 1; i++) (k === 2 ? edges : tops).tri([w(Q[0], zOf(Q[0][1])), w(Q[i], zOf(Q[i][1])), w(Q[i + 1], zOf(Q[i + 1][1]))], null, 1,
      ([x, y]) => { const s = Math.sin(h * 30 * RAD), o = Math.cos(h * 30 * RAD); return [(x * s + y * o) / BRUSH_TILE + h * 0.37, (x * o - y * s) / BRUSH_TILE]; });
  });
}

/** A lume block on the flange, 0.08 proud of it, with a small edge. */
function lume(s, h) {
  const half = h ? 0.775 : 1.25, n = 12, ra = 15.4, rb = 16.0, up = 0.08, c = 0.04;           // [R]; [E] how proud
  const p = (u, r, lift) => [...at(h, u, Math.sqrt(r * r - u * u)), flangeZ(r) + lift];
  const side = (A, B) => { s.quad([p(...A[0], -0.05), p(...B[0], -0.05), p(...B[0], up - c), p(...A[0], up - c)]); s.quad([p(...A[0], up - c), p(...B[0], up - c), p(...B[1], up), p(...A[1], up)]); };
  for (let i = 0; i < n; i++) {
    const u = -half + 2 * half * i / n, v = -half + 2 * half * (i + 1) / n, k = (half - c) / half;
    s.quad([p(u * k, ra + c, up), p(v * k, ra + c, up), p(v * k, rb - c, up), p(u * k, rb - c, up)]);
    side([[u, ra], [u * k, ra + c]], [[v, ra], [v * k, ra + c]]); side([[v, rb], [v * k, rb - c]], [[u, rb], [u * k, rb - c]]);
  }
  side([[half, ra], [half - c, ra + c]], [[half, rb], [half - c, rb - c]]); side([[-half, rb], [c - half, rb - c]], [[-half, ra], [c - half, ra + c]]);
}

function print(s) {
  // text, style, cap, width, middle x, y, height of the ground. NOT IN DIMS: the words on the frame are placed from r-dial-q3 and -q4 less 0.45.
  for (const [text, style, cap, fit, x, y, z] of [
    ['G-SHOCK', STYLE.mark, 0.96, 9.05, 0, 7.1, D.fieldZ], ['CASIO', STYLE.casio, 0.85, 4.85, 0, 5.5, D.fieldZ], ['WR 20BAR', STYLE.small, 0.75, 5.8, 7.2, -0.08, D.fieldZ],
    ['DST', STYLE.small, 0.65, 1.7, 11.67, -2.59, FRAME_Z], ['HND', STYLE.small, 0.65, 2.02, 11.83, -3.71, FRAME_Z],
    ['MUTE', STYLE.small, 0.65, 2.55, -1.47, -9.92, FRAME_Z], ['ALM', STYLE.small, 0.65, 2.05, 1.57, -9.92, FRAME_Z], ['SIG', STYLE.small, 0.65, 1.55, 4.17, -9.92, FRAME_Z],
  ]) for (const { outer, holes } of move(word(text, { ...style, cap, fit }), x, y)) s.face(outer, z + 0.02, 1, null, holes);
}

/** A tile of sand grain as a normal map. */
function sandTile(M) {
  const n = 256, next = rng(2110), h = new Float32Array(n * n), px = new Uint8Array(n * n * 4), I = (i, j) => ((j + n) % n) * n + (i + n) % n;
  for (let k = 0; k < 5200; k++) {
    const x = next() * n, y = next() * n, r = 1.6 + 2.4 * next(), a = 0.4 + 0.6 * next(), R = Math.ceil(r);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) / r; if (d < 1) { const q = I(Math.floor(x) + i, Math.floor(y) + j); h[q] = Math.max(h[q], a * (1 - d * d)); } }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = (h[I(i - 1, j)] - h[I(i + 1, j)]) * 0.9, b = (h[I(i, j - 1)] - h[I(i, j + 1)]) * 0.9, l = Math.hypot(a, b, 1), q = I(i, j) * 4;
    px[q] = 127.5 * (a / l + 1); px[q + 1] = 127.5 * (b / l + 1); px[q + 2] = 127.5 * (1 / l + 1); px[q + 3] = 255;
  }
  const t = new THREE.DataTexture(px, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 3, 1 / 3);                       // uv are mm: one tile is 3 mm
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso || 8; t.needsUpdate = true;
  return t;
}

/**
 * The LED's light on a material: from the window at 4:30, falling off across the dial in fine rays, and round the whole flange, which
 * carries it on (G-Central's picture). near: strength by the window, far: everywhere. Skipped while the LED is off. more: a change of
 * the shader's own beside it.
 */
function lit(m, led, near, far, more = null) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    shader.uniforms.uLed = led;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLedP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLedP = position.xy;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLed;\nvarying vec2 vLedP;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if ( uLed.b > 0.0 ) {
        vec2 way = vLedP - vec2( 9.9, - 9.9 ); float off = length( way ), turn = atan( way.y, way.x );
        float ray = 1.0 - 0.3 * smoothstep( 1.0, 5.0, off ) * ( 0.5 + 0.5 * sin( turn * 61.0 + 2.0 * sin( turn * 23.0 ) ) );
        totalEmissiveRadiance += mix( uLed, vec3( 0.8, 0.85, 1.0 ) * uLed.b, 0.7 * exp( - off / 2.2 ) ) * dot( diffuseColor.rgb, vec3( 3.0 ) ) * ( ${near.toFixed(2)} * exp( - off / 3.6 ) * ray + ${far.toFixed(2)} * ( 0.55 + 0.45 * pow2( dot( normalize( vLedP ), vec2( 0.7071, - 0.7071 ) ) ) ) );
      }`);
    if (more) more(shader);
  };
  m.customProgramCacheKey = () => `${key}|gm-2110d led ${near} ${far}${more ? ' lines' : ''}`;
  return m;
}
/** The markers' fine lengthwise lines, 0.105 apart [R], over the kit's brushing: grooves that lean the surface and are a little darker. */
const lines = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    #ifdef USE_NORMALMAP_TANGENTSPACE
    { float n = vNormalMapUv.y * ${(BRUSH_TILE / 0.105).toFixed(3)}, seen = 1.0 - smoothstep( 0.25, 0.6, fwidth( n ) );
      normal = normalize( normal + tbn[ 1 ] * 0.16 * sin( n * 6.2831853 ) * seen );
      diffuseColor.rgb *= 1.0 - 0.3 * seen * smoothstep( 0.55, 1.0, cos( n * 6.2831853 ) ); }
    #endif`);
};

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group(), led = { value: new THREE.Color(0, 0, 0) }, violet = new THREE.Color(LED.dial).lerp(new THREE.Color(1, 1, 1), 0.12), sand = sandTile(M), made = [];
  const own = (m) => { made.push(m); return m; };
  const navy = (color, metal, grain, near, far) => {
    const m = F.dial.clone(); m.color.copy(seen(color)); m.vertexColors = true;
    m.metalness = metal; m.specularIntensity = 0.12; m.clearcoat = 0;                       // no grey sheen on a wall that faces a lamp
    if (grain) { m.normalMap = sand; m.normalScale.set(grain, grain); }
    return own(lit(m, led, near, far));
  };
  const sun = finishMaterial('sunburst', { color: seen(COL.dial), metalness: 0.75, roughness: 0.38, anisotropy: 0.72, measures: [900, 0, 0, 0], relief: 0.06, tone: 0.1, envMapIntensity: 0.8, glare: 0.5 });
  sun.vertexColors = true; sun.specularIntensity = 0.12; sun.userData.sparkle = { room: 'soft', strength: 0.8 };
  const linesMat = F.marker.clone();
  linesMat.map = null; linesMat.normalScale.set(0.1, 0.1);                                 // the lines are the finish here, the kit's grain only a trace
  const add = (name, make, material) => {
    const s = new Soup(); make(s);
    const mesh = new THREE.Mesh(s.geo(), material);
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  };
  const tops = new Soup(), edges = new Soup();
  for (let h = 0; h < 12; h++) marker(tops, edges, h);

  add('field', (s) => field(s, report), own(lit(sun, led, 1.6, 0.03)));
  add('steps', (s) => { floorAndSteps(s); feet(s); }, navy(0x34506f, 0.45, 0, 1.3, 0.1));
  add('flange', flange, navy(0x3a5272, 0.15, 0.35, 2.2, 0.42));
  add('led window', ledWindow, navy(0x263f5e, 0.3, 1.0, 5.0, 0.2));
  add('lcd frame', frame, navy(0x28405c, 0.3, 0.12, 1.4, 0.05));
  add('print', print, F.print);
  add('lume', (s) => { for (let h = 0; h < 12; h++) lume(s, h); }, F.lume);
  add('marker tops', (s) => Object.assign(s, tops), own(lit(linesMat, led, 0.3, 0.05, lines)));
  add('marker edges', (s) => Object.assign(s, edges), own(lit(F.steel.clone(), led, 0.4, 0.1)));
  const gap = new THREE.Mesh(flatRing(D.flangeTopR - 0.05, D.glassR + 0.5, D.flangeTopZ - 0.04), F.black);
  gap.name = 'gap ring'; group.add(gap);
  const under = new THREE.Mesh(flatRing(0.01, D.flangeFootR + 0.2, D.lcdZ - 0.35, { segs: 64 }), F.black);
  under.name = 'floor'; group.add(under);

  return {
    group,
    tick(date, dt, camera, state) { led.value.copy(violet).multiplyScalar(state.light || 0); },
    dispose() { sand.dispose(); for (const m of made) m.dispose(); group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); },
  };
}
