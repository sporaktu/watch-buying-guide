// Mid-case of the Seamaster Diver 300M Chronograph "007 First Light": the case band with its four twisted "lyre" lugs, the
// crown's shoulders, the crown, the two pushers at 2 and 4 o'clock, the helium valve at 10 o'clock, the engravings on the
// backs of the lugs, and the closed top under the dial, in steel.
//
// This file began as the Seamaster 007 Edition's (watches/seamaster-007/case.js), whose 42 mm case is the same Diver 300M
// design; its figures are in that watch's units (dims.js says how the head is sized). What is this watch's own: the steel,
// the pushers, the mid-case made LIFT times as deep (the body's geometry is stretched about its underside; the crown, the
// valve and the pushers keep their round section and are raised to the middle of the deeper flank), and `Stainless Steel`
// where the titanium watch has `Titanium`.
//
// How a lug is cut, seen from outside in (x > 0, y > 0; the other three are mirror images):
//   flank    an upright brushed wall over the plan outline flankX(y). Its top edge is level at the case, then rolls over and
//            drops to the very foot of the lug at the tip.
//   facet    the twisted face. It starts with no width at |y| 9, tilts outward like a bevel, widens as it runs down the lug
//            and ends upright as the lug's end face, cut aslant in plan. It is ruled between the flank's top edge and the
//            crease; every ruling lies parallel to the slant of the tip.
//   upper    what is left of the lug's top inside the crease. It leans the other way, towards the bracelet, so the crease is
//            a ridge. Turned grain round the watch's centre, and a small hollow where it meets the case under the bezel.
//   under    level at the case, then falling ever steeper to a short level strip at the tip, parallel to the slant. Turned
//            grain here too: measured on the square back picture at eight places, within 11 degrees of a circle's.
// The crown guards are one turned ring, r 22.8, that the two flanks and a round pocket for the crown are cut out of; so
// each flank ends towards the crown in a rounded tongue.
//
// Heights were measured by fitting a camera to Omega's three-quarter macro (41 points of the bezel's scale, 2.7 px left
// over at 52 px/mm) and one to the slanted back picture (20 points of the digits), and against the side view (27.3 px/mm).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, bevelPlate, lathe, merge } from '../../kit/geo.js';
import { D, LIFT, flankX } from './dims.js';
import { omegaOutline } from './logo.js';

const TILE = 1 / BRUSH_TILE, INNER = D.lugGap / 2, TIP = D.lugTipYOut, TOP = D.caseTop;

// --- figures read off the pictures here, not in dims.js ---
const WALL_R = 20.3;          // NOT IN DIMS: case wall between the lugs. Measured 20.6; held at 20.3 to clear the end bar at y 20.45
const NOTCH_R = 0.5;          // NOT IN DIMS: rounded corner between that wall and a lug's inner face
const COLLAR = { z: -0.85, r0: 19.03, r1: 19.72 };   // NOT IN DIMS: the ring of the case that stands down round the screwed back
const GUARD_R = Math.hypot(D.guardX, D.guardY0) - 0.012;   // both corners of the guard lie on this circle about the centre
const POCKET = { r: 3.45, x: 20.57 };   // NOT IN DIMS: the round pocket the crown sits in: radius about its axis, and its floor
const STRIP = 1.2;            // NOT IN DIMS: width of the level strip under the lug's tip
const EASE = 0.07;            // each side of a crease is eased over this much

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));
const bisect = (f, a, b) => { const s = f(a) > 0; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if ((f(m) > 0) === s) a = m; else b = m; } return (a + b) / 2; };
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Monotone cubic through [x, y] points: no ripple between them, level beyond the ends. */
function curve(p) {
  const n = p.length, d = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
  return (x) => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, u = 1 - t;
    return u * u * (1 + 2 * t) * p[i][1] + t * u * u * h * m[i] + t * t * (3 - 2 * t) * p[i + 1][1] - t * t * u * h * m[i + 1];
  };
}
/** Catmull-Rom through points of any dimension, n steps between each two. */
function through(p, n, closed = false) {
  const N = p.length, at = (i) => (closed ? p[(i + N) % N] : p[clamp(i, 0, N - 1)]), out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) for (let k = 0; k < n; k++) {
    const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  out.push(closed ? p[0].slice() : p[N - 1].slice());
  return out;
}

// ---------------------------------------------------------------- surfaces

/** A face as rows of cells { p, n, uv, c }: point, normal, grain coordinate in mm (u along the grain), light 0..1. */
const face = (rows) => rows.filter(r => r.length);

/** Normals of a face from its own points, turned towards `out` (a vector, or a function of the point). */
function shape(rows, out) {
  const at = (i, j) => rows[i][j].p, I = rows.length, J = rows[0].length;
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
    const v = [0, 1, 2].map(k => at(i, Math.min(j + 1, J - 1))[k] - at(i, Math.max(j - 1, 0))[k]);
    const u = [0, 1, 2].map(k => at(Math.min(i + 1, I - 1), j)[k] - at(Math.max(i - 1, 0), j)[k]);
    const x = cross(u, v), o = typeof out === 'function' ? out(at(i, j)) : out;
    const s = x[0] * o[0] + x[1] * o[1] + x[2] * o[2] < 0 ? -1 : 1;
    rows[i][j].n = Math.hypot(...x) < 1e-9 ? null : unit(x).map(c => c * s);
  }
  // a row without width, or a corner without length, has no normal of its own: take the nearest one's
  const at2 = (i, j) => (rows[i] && rows[i][j] && rows[i][j].n) || null, all = Math.max(I, J);
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) for (let k = 1; k < all && !rows[i][j].n; k++) rows[i][j].n = at2(i + k, j) || at2(i - k, j) || at2(i, j + k) || at2(i, j - k);
  return rows;
}

/** Ease a crease: two faces that share an edge, cell for cell, get the mean of their normals there. */
function ease(A, B) {
  A.forEach((a, i) => { const b = B[i]; if (!b) return; const n = unit([0, 1, 2].map(k => a.n[k] + b.n[k])); a.n = n; b.n = n.slice(); });
}

/** Fractions across a face `w` wide: a narrow column at each eased edge, n even ones between. */
function across(w, n, a = true, b = true) {
  const e = Math.min(0.3, EASE / Math.max(w, 1e-6)), t0 = a ? e : 0, t1 = b ? 1 - e : 1;
  return [...(a ? [0] : []), ...span(t0, t1, n), ...(b ? [1] : [])];
}

/** Faces to one geometry. Each triangle is wound to agree with its normals. */
function solid(faces) {
  const P = [], N = [], U = [], C = [], idx = [];
  for (const rows of faces) {
    const base = P.length / 3, J = rows[0].length;
    for (const r of rows) for (const c of r) { P.push(...c.p); N.push(...c.n); U.push(c.uv[0] * TILE, c.uv[1] * TILE); const s = c.c == null ? 1 : c.c; C.push(s, s, s); }
    const tri = (a, b, d) => {
      const v = (k, A) => [A[k * 3], A[k * 3 + 1], A[k * 3 + 2]], p = v(a, P), q = v(b, P), r = v(d, P);
      const x = cross(q.map((c, k) => c - p[k]), r.map((c, k) => c - p[k]));
      if (Math.hypot(...x) < 1e-8) return;
      const n = [0, 1, 2].map(k => N[a * 3 + k] + N[b * 3 + k] + N[d * 3 + k]);
      if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0) idx.push(a, b, d); else idx.push(a, d, b);
    };
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < J - 1; j++) {
      const a = base + i * J + j, b = a + J;
      tri(a, b, a + 1); tri(b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

/** The same geometry on the other side of the watch, still facing outwards. */
function mirrored(g, sx, sy) {
  const o = g.clone();
  for (const name of ['position', 'normal']) { const a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); }
  if (sx * sy < 0) { const ix = Array.from(o.index.array); for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; o.setIndex(ix); }
  return o;
}

// ---------------------------------------------------------------- the lug, as functions

const SLANT = (D.lugDrawnY - TIP) / (flankX(TIP) - INNER);              // the tip's slant in plan, y gained for x lost
const SQ = Math.hypot(1, SLANT), QX = SLANT / SQ, QY = 1 / SQ;        // q: distance along the lug, square to that slant
const Q_TIP = QX * INNER + QY * D.lugDrawnY, Q_STRIP = Q_TIP - STRIP;

/** Height of the flank's top edge. NOT IN DIMS beyond where it starts and ends: the mean of the side view and the macro. */
const flankTop = curve([[11, TOP], [12.3, 5.57], [14.1, 5.32], [16.3, 4.98], [17.8, 4.64], [19.3, 4.17], [20.7, 3.42], [21.5, 2.76], [22.2, 1.9], [22.75, 0.9], [23.08, -0.25], [23.22, -1.1], [TIP, D.lugTipZ]]);
/** How much higher the crease stands than the flank's edge at the other end of the same ruling. NOT IN DIMS. */
const twist = curve([[9, 0], [12, 0.08], [14, 0.2], [16, 0.42], [18, 0.65], [20, 0.72], [21, 0.65], [22, 0.5], [22.75, 0.33], [23.1, 0.08], [TIP, 0]]);
/** The crease in plan: x at y, the mean of the 1 and 7 o'clock lugs on the front picture. NOT IN DIMS. */
const creaseX = curve([[D.lugRootY, flankX(D.lugRootY)], [10.2, 18.02], [11.6, 17.1], [14.1, 15.52], [15.55, 14.64], [17, 13.87], [18.4, 13.1], [19.8, 12.33], [21.15, 11.56], [22.8, 10.7], [24.15, INNER]]);
/** Height of the underside along q. NOT IN DIMS between the level part and the tip: the mean of the side view and the macro. */
const falling = curve([[18.4, 0], [19.4, -0.004], [21.09, -0.1], [21.82, -0.2], [22.56, -0.38], [23.32, -0.66], [24.1, -1.06], [24.88, -1.58], [Q_STRIP, D.lugTipZ + 0.05]]);
const under = (q) => (q <= Q_STRIP ? falling(q) : mix(D.lugTipZ + 0.05, D.lugTipZ, (q - Q_STRIP) / STRIP));
const underZ = (x, y) => under(QX * Math.abs(x) + QY * Math.abs(y));
const underN = (x, y) => { const q = QX * x + QY * y, s = (under(q + 0.02) - under(q - 0.02)) / 0.04; return unit([s * QX, s * QY, -1]); };

const NOTCH = [INNER - NOTCH_R, Math.sqrt((WALL_R + NOTCH_R) ** 2 - (INNER - NOTCH_R) ** 2)];   // centre of the rounded corner
/** Is the point on the lug, outside the case wall, the rounded corner included? */
const onLug = (x, y) => Math.hypot(x, y) >= WALL_R && (x >= INNER || (x > NOTCH[0] - 0.1 && y < NOTCH[1] && Math.hypot(x - NOTCH[0], y - NOTCH[1]) >= NOTCH_R));
/** From a point on the lug inwards, `k` of y gained for each x lost: where the lug ends. */
function inward(x, y, k = 0) {
  let a = x;
  if (x <= INNER + 1e-9) return [INNER, y];
  while (onLug(a - 0.04, y + k * (x - a + 0.04))) a -= 0.04;
  const e = bisect((v) => (onLug(v, y + k * (x - v)) ? 1 : -1), a, a - 0.04);
  return [e, y + k * (x - e)];
}

// ---------------------------------------------------------------- the crown guards, as a turned ring

/** The guards' section, [r, z], from under the bezel over the outermost edge to the level underside. NOT IN DIMS: from the
 *  outline of the flank's tongue on the slanted back picture, where the plan is known. */
const RING = through([[20.2, TOP], [20.6, 5.5], [20.93, 5.2], [21.4, 4.75], [21.9, 4.25], [22.3, 3.8], [22.6, 3.28], [22.755, 2.9], [GUARD_R, 2.5],
  [22.76, 2.05], [22.6, 1.4], [22.3, 0.76], [21.9, 0.3], [21.5, 0.09], [21.1, 0.004], [20.7, 0], [20.2, 0]], 8);
const APEX = RING.reduce((b, p, i) => (p[0] > RING[b][0] ? i : b), 0);
const RING_LEN = RING.reduce((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - RING[i - 1][0], p[1] - RING[i - 1][1]) : 0], []);
/** The section at a place k along its points (fractions allowed): r, z, outward normal, length so far. */
function ring(k) {
  const i = clamp(Math.floor(k), 0, RING.length - 2), t = k - i, a = RING[i], b = RING[i + 1];
  const tan = (j) => { const p = RING[Math.max(j - 1, 0)], q = RING[Math.min(j + 1, RING.length - 1)]; return unit([q[0] - p[0], q[1] - p[1]]); };
  const u = tan(i), v = tan(i + 1), d = unit([mix(u[0], v[0], t), mix(u[1], v[1], t)]);
  return { r: mix(a[0], b[0], t), z: mix(a[1], b[1], t), n: [-d[1], d[0]], s: mix(RING_LEN[i], RING_LEN[i + 1], t) };
}
const topK = (r) => (r >= RING[APEX][0] ? APEX : bisect((k) => ring(k).r - r, 0, APEX));                       // over the edge
const lowK = (r) => (r >= RING[APEX][0] ? APEX : bisect((k) => ring(k).r - r, RING.length - 1, APEX));         // and under it

/** Plan outline on the crown's side: the straight cut from the guard's second corner, led into the lug's curve. */
const JOIN = 12, joinS = (flankX(JOIN + 0.05) - flankX(JOIN - 0.05)) / 0.1, cutS = (18.4 - D.guardX1) / (D.guardY2 + 0.15 - D.guardY1);
function crownFlankX(y) {
  if (y >= JOIN) return flankX(y);
  const h = JOIN - D.guardY1, t = (y - D.guardY1) / h, u = 1 - t;
  if (t < 0) return D.guardX1 + cutS * (y - D.guardY1);
  return u * u * (1 + 2 * t) * D.guardX1 + t * u * u * h * cutS + t * t * (3 - 2 * t) * flankX(JOIN) - t * t * u * h * joinS;
}

// ---------------------------------------------------------------- body

/** The parts of one quarter of the case band, for x > 0, y > 0. `crown`: the side with the guards. */
function quarter(crown) {
  const X = crown ? crownFlankX : flankX, faces = [];
  // the outline is a curve through measured points: its slope is taken over 1.2 mm (less near an end), or each point shows as a band
  const y0 = crown ? D.guardY1 : 0, wallN = (y) => {
    const reach = clamp(Math.min(crown ? y - y0 : 1, TIP - y), 0.02, 0.6); let s = 0, w = 0;
    for (let k = -6; k <= 6; k++) { const v = clamp(y + k * reach / 6, y0 + 0.01, TIP - 0.01), g = 1 - Math.abs(k) / 7; s += g * (X(v + 0.01) - X(v - 0.01)) / 0.02; w += g; }
    return unit([1, crown ? -s / w : -s / w * Math.min(1, y / 0.6), 0]);
  };
  const rCut = (y) => Math.hypot(X(y), y);

  // rows along the lug, evenly spaced along the flank's top edge, which ends almost upright
  const fine = span(D.lugRootY, TIP, 1400), run = [0];
  for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(fine[i] - fine[i - 1], flankTop(fine[i]) - flankTop(fine[i - 1])));
  const ROWS = 72, even = span(0, run[1400], ROWS).map(s => { let i = 0; while (i < 1399 && run[i + 1] < s) i++; return mix(fine[i], fine[i + 1], clamp((s - run[i]) / (run[i + 1] - run[i]), 0, 1)); });

  // on the crown's side the lug's top grows out of the turned ring
  const settle = (z, r, y) => (crown ? mix(r < GUARD_R ? ring(topK(clamp(r, 20.2, GUARD_R))).z : z, z, smooth(D.lugRootY, 13, y)) : z);
  /** The inner end of the ruling that starts on the flank at y, in plan. */
  const inPlan = (y) => {
    const xa = X(y), g = (x) => x - creaseX(y + SLANT * (xa - x));
    const x = y > TIP - 1e-6 || g(INNER) >= -1e-9 ? INNER : Math.min(bisect(g, INNER, xa), xa);
    return [x, y + SLANT * (xa - x)];
  };
  // a few more rows where the upper face runs round the corner of the wall
  const extra = [-80, -62, -45, -28, -12, 0].map(a => { const t = NOTCH[1] + NOTCH_R * Math.sin(a * DEG); return bisect((y) => inPlan(y)[1] - t, 12, 20); });
  const ys = [...even.filter(y => extra.every(e => Math.abs(e - y) > 0.03)), ...extra].sort((p, q) => p - q);
  const A = ys.map(y => [X(y), y, settle(flankTop(y), rCut(y), y)]);
  const B = ys.map((y) => { const [x, yb] = inPlan(y); return [x, yb, settle(flankTop(y) + twist(y), Math.hypot(x, yb), yb)]; });
  const kink = B.findIndex(b => b[0] <= INNER + 1e-6);                 // from here on the facet reaches the lug's inner face

  // twisted facet; the grain follows the flank's edge
  let along = 0;
  const facet = shape(face(ys.map((y, i) => {
    if (i) along += Math.hypot(...[0, 1, 2].map(k => A[i][k] - A[i - 1][k]));
    const w = Math.hypot(...[0, 1, 2].map(k => B[i][k] - A[i][k]));
    return across(w, 5).map(t => ({ p: [0, 1, 2].map(k => mix(A[i][k], B[i][k], t)), uv: [along, t * w] }));
  })), [0.5, 0.5, 0.7]);

  // flank; on the crown's side it begins as the tongue in the guard
  const yTongue = crown ? bisect((y) => rCut(y) - GUARD_R, D.guardY1 - 0.6, D.guardY1 + 0.5) : 0;
  const before = crown ? span(0, 1, 22).slice(0, -1).map(t => mix(yTongue, D.lugRootY, t * t * 0.9 + t * 0.1)) : span(0, D.lugRootY, 9).slice(0, -1);
  const yf = [...before, ...ys];
  const topAt = (y, i) => (i >= before.length ? A[i - before.length][2] : crown ? ring(topK(rCut(y))).z : TOP);
  const footAt = (y) => (crown && y < D.lugRootY ? ring(lowK(rCut(y))).z : underZ(X(y), y));
  let far = 0;
  const flank = yf.map((y, i) => {
    if (i) far += Math.hypot(X(y) - X(yf[i - 1]), y - yf[i - 1]);
    const z1 = topAt(y, i), z0 = footAt(y), n = wallN(y);
    return across(Math.max(z1 - z0, 0.02), 3).map(t => ({ p: [X(y), y, mix(z1, z0, t)], n: n.slice(), uv: [far, mix(z1, z0, t)] }));
  });
  const last = flank[0].length - 1;

  // upper face, from the crease in to the lug's edge or under the bezel; turned grain
  const tab = B.slice(0, kink + 1), zCrease = (y) => { let i = 0; while (i < tab.length - 2 && tab[i + 1][1] < y) i++; const t = (y - tab[i][1]) / (tab[i + 1][1] - tab[i][1] || 1); return mix(tab[i][2], tab[i + 1][2], clamp(t, 0, 1)); };
  const lean = curve([[9, 0.05], [14, 0.17], [20, 0.17], [24, 0.09]]);  // NOT IN DIMS: how far it falls towards the bracelet
  const H = 0.85, hollow = (r) => (clamp(WALL_R + H - r, 0, H) / H) ** 2;                          // it sweeps up to the bezel at the wall
  const upperZ = (x, y) => { const r = Math.hypot(x, y); return settle(mix(Math.min(TOP, zCrease(y) - lean(y) * (creaseX(y) - x)), TOP, hollow(r)), r, y); };
  const upperN = (x, y) => { const h = 0.03; return unit([-(upperZ(x + h, y) - upperZ(x - h, y)) / (2 * h), -(upperZ(x, y + h) - upperZ(x, y - h)) / (2 * h), 1]); };
  const upper = face(B.slice(0, kink).map((b) => {
    // columns: even ones from the crease to where the hollow begins, then one for each step of its curve, less what is cut off
    const e = inward(b[0], b[1])[0], w = b[0] - e, near = e + Math.min(EASE, 0.3 * w), at = (r) => Math.sqrt(Math.max(r * r - b[1] * b[1], 0));
    const xh = clamp(at(WALL_R + H), near, b[0]), xs = [...across(b[0] - xh, 5, true, false).map(t => mix(b[0], xh, t)), ...[0.86, 0.72, 0.58, 0.44, 0.3, 0.15].map(u => clamp(at(WALL_R + H * u), near, xh)), near, e];
    return xs.map((x, j) => ({ p: [x, b[1], j === 0 ? b[2] : upperZ(x, b[1])], n: upperN(x, b[1]), uv: [Math.atan2(b[1], x) * 22.5, Math.hypot(x, b[1])] }));
  }));
  const uLast = upper[0].length - 1;
  // where it ends at the case wall, a lip carries it in under the bezel
  const lip = upper.map(r => r[uLast]).filter(c => Math.hypot(c.p[0], c.p[1]) < WALL_R + 0.02).map(c => { const k = 20 / Math.hypot(c.p[0], c.p[1]); return [c, { ...c, p: [c.p[0] * k, c.p[1] * k, c.p[2] - 0.01] }].map(q => ({ ...q, n: [0, 0, 1], c: 0.2 })); });

  // inner face, the lug's side towards the bracelet; and the rounded corner that joins it to the case wall
  const first = upper.findIndex(r => r[uLast].p[1] >= NOTCH[1] - 1e-6), side = [-1, 0, 0];
  const strip = (p) => { const z0 = underZ(p[0], p[1]); return across(Math.max(p[2] - z0, 0.02), 3).map(t => ({ p: [p[0], p[1], mix(p[2], z0, t)], n: side.slice(), uv: [p[1], mix(p[2], z0, t)], c: 0.85 })); };
  const inner = [strip([INNER, NOTCH[1], upperZ(INNER, NOTCH[1])]), ...upper.slice(first).map(r => strip(r[uLast].p)), ...B.slice(kink).map(b => strip(b))];
  const turn = Math.atan2(NOTCH[1], NOTCH[0]) - Math.PI;
  const corner = span(0, turn, 14).map(a => {
    const x = NOTCH[0] + NOTCH_R * Math.cos(a), y = NOTCH[1] + NOTCH_R * Math.sin(a), n = [-Math.cos(a), -Math.sin(a), 0], z1 = upperZ(x, y);
    return [z1, 0.4 * z1, underZ(x, y)].map((z, i) => ({ p: [x, y, z], n: n.slice(), uv: [z, a * NOTCH_R], c: 0.62 }));
  });
  // the faces above and below follow that corner only row by row: a patch just under each closes what is left open
  const patch = (z, nz) => span(0, turn, 14).map(a => [NOTCH_R, NOTCH_R + 0.35].map(d => { let x = NOTCH[0] + d * Math.cos(a), y = NOTCH[1] + d * Math.sin(a); const k = Math.max(1, (WALL_R - 0.01) / Math.hypot(x, y)); x *= k; y *= k; const h = z(NOTCH[0] + NOTCH_R * Math.cos(a), NOTCH[1] + NOTCH_R * Math.sin(a)); return { p: [x, y, h - nz * (d > NOTCH_R ? 0.03 : 0.004)], n: nz > 0 ? upperN(x, y) : [0, 0, -1], uv: [a * 0.5, d] }; }));

  // underside: rows turn from square across the case to the slant of the tip, where the level strip has its own grid
  const yStrip = bisect((y) => QX * X(y) + QY * y - Q_STRIP, 20, TIP);
  const kRow = (y) => SLANT * smooth(12.5, 18.5, y);
  const bend = [-80, -62, -45, -28, -12, 0].map(a => { const t = NOTCH[1] + NOTCH_R * Math.sin(a * DEG); return bisect((y) => inward(X(y), y, kRow(y))[1] - t, 13, 20); });
  const yu = [...(crown ? [] : before), ...ys.filter(y => y < yStrip - 0.02 && bend.every(b => Math.abs(b - y) > 0.03)), ...bend, yStrip].sort((p, q) => p - q);
  const belly = (list) => list.map(y => {
    const x0 = X(y), e = inward(x0, y, kRow(y)), w = Math.hypot(x0 - e[0], y - e[1]);
    return across(w, 7).map(t => { const x = mix(x0, e[0], t), yy = mix(y, e[1], t); return { p: [x, yy, underZ(x, yy)], n: underN(x, yy), uv: [Math.atan2(yy, x) * 22.5, Math.hypot(x, yy)] }; });
  });
  const low = belly(yu), toe = belly([yStrip, ...ys.filter(y => y > yStrip + 0.02)]);
  const flat = unit([(under(Q_TIP) - under(Q_STRIP)) / STRIP * QX, (under(Q_TIP) - under(Q_STRIP)) / STRIP * QY, -1]);
  const slope = (under(Q_STRIP - 0.001) - under(Q_STRIP - 0.05)) / 0.049, steep = unit([slope * QX, slope * QY, -1]);
  low[low.length - 1].forEach(c => { c.n = steep.slice(); });
  toe.forEach(r => r.forEach(c => { c.n = flat.slice(); }));

  // creases
  ease(flank.slice(before.length).map(r => r[0]), facet.map(r => r[0]));
  ease(facet.slice(0, kink).map(r => r[r.length - 1]), upper.map(r => r[0]));
  ease(upper.slice(first).map(r => r[uLast]), inner.slice(1).map(r => r[0]));
  ease(facet.slice(kink).map(r => r[r.length - 1]), inner.slice(1 + upper.length - first).map(r => r[0]));
  const edge = (y, n) => { const w = wallN(y); return unit([0, 1, 2].map(k => w[k] + n[k])); }, foot = new Map(yf.map((y, i) => [y, flank[i][last]]));
  for (const [list, rows] of [[yu, low], [[yStrip, ...ys.filter(y => y > yStrip + 0.02)], toe]]) list.forEach((y, i) => { const c = rows[i][0]; c.n = edge(y, c.n); if (foot.has(y)) foot.get(y).n = c.n.slice(); });
  ease(low[low.length - 1], toe[0]);
  for (const r of [...low, ...toe]) { const c = r[r.length - 1]; if (Math.abs(c.p[0] - INNER) < 1e-6) c.n = unit([c.n[0] - 1, c.n[1], c.n[2]]); }
  faces.push(facet, flank, upper, lip, inner, corner, patch(upperZ, 1), patch(underZ, -1), low, toe);

  if (!crown) {
    // the level top under the bezel, out to the flank; dark, as it lies in the gap under the ring (lit, it showed as dashes)
    const deck = [...before, D.lugRootY].map(y => { const x0 = X(y), x1 = Math.sqrt(20.15 ** 2 - y * y); return across(x0 - x1, 1, true, false).map(t => ({ p: [mix(x0, x1, t), y, TOP], n: [0, 0, 1], uv: [y, mix(x0, x1, t)], c: t ? 0.2 : 0.4 })); });
    ease(deck.map(r => r[0]), flank.slice(0, deck.length).map(r => r[0]));
    faces.push(deck);
    return faces;
  }

  // the turned ring of the guards, above and below, less the crown's pocket and what the flank cuts off
  const R = POCKET.r, zc = D.crownZ, yFlat = Math.sqrt(R * R - zc * zc), yDeck = Math.sqrt(R * R - (TOP - zc) ** 2);
  const cell = (k, y) => { const q = ring(k), r = Math.max(q.r, y + 1e-6), x = Math.sqrt(r * r - y * y), a = Math.atan2(y, x); return { p: [x, y, q.z], n: [q.n[0] * Math.cos(a), q.n[0] * Math.sin(a), q.n[1]], uv: [a * 22, q.s] }; };
  const zAt = (k) => ring(k).z, lastK = RING.length - 1, level = bisect((k) => zAt(k) - zc, 0, APEX);   // the two halves meet at the crown's axis
  const end = (y, over) => {
    if (y >= yTongue - 1e-9) return over ? topK(rCut(y)) : lowK(rCut(y));
    if (y >= R - 1e-9) return level;
    const h = Math.sqrt(R * R - y * y), floor = Math.hypot(POCKET.x, y);
    if (over) { const a = topK(floor); return zAt(a) <= zc + h ? a : bisect((k) => zAt(k) - zc - h, a, level); }
    const a = lowK(floor); return zAt(a) >= zc - h + 1e-9 || y < yFlat ? a : bisect((k) => zAt(k) - zc + h, a, level);
  };
  const near = [...span(0, Math.min(yFlat, yDeck) - 0.001, 3), ...span(Math.min(yFlat, yDeck) + 0.001, Math.max(yFlat, yDeck) - 0.001, 1), ...span(Math.acos((Math.max(yFlat, yDeck) + 0.001) / R), 0, 16).map(t => R * Math.cos(t)), ...span(R, yTongue, 6).slice(1, -1)];
  const yg = [...near, ...before, D.lugRootY, 9.12, 9.3, 9.5];                // a little on under the facet, which starts aslant
  // columns keep their place on the section and stop where the row is cut off, so the turned shading stays even
  const half = (over) => yg.map(y => {
    const k1 = end(y, over), k0 = over ? 0 : lastK, s = over ? 1 : -1, e = Math.min(0.2, Math.abs(k1 - k0) * 0.3);
    return [...span(k0, over ? APEX : level, 26).map(k => (s * (k - (k1 - s * e)) > 0 ? k1 - s * e : k)), k1].map(k => cell(k, y));
  });
  const over = half(true), below = half(false), J = over[0].length - 1, g0 = near.length;
  ease(over.slice(g0, g0 + before.length).map(r => r[J]), flank.map(r => r[0]));
  ease(below.slice(g0, g0 + before.length).map(r => r[J]), flank.map(r => r[last]));
  faces.push(over, below);

  // the pocket: a short bore about the crown's axis, and its floor
  const round = near.filter(y => y <= R + 1e-9), arc = [...round.filter(y => y > yFlat).map(y => -Math.acos(Math.min(1, y / R))), ...round.filter(y => y > yDeck && y < R - 1e-9).reverse().map(y => Math.acos(y / R))];
  const bore = arc.map(a => {
    const y = R * Math.cos(a), z = zc + R * Math.sin(a), k = z > zAt(APEX) ? bisect((v) => zAt(v) - z, 0, APEX) : bisect((v) => zAt(v) - z, lastK, APEX), r = ring(k).r;
    const x = Math.max(POCKET.x, Math.sqrt(Math.max(r * r - y * y, 0)));
    return [0, 0.5, 1].map(t => ({ p: [mix(POCKET.x, x, t), y, z], n: [0, -Math.cos(a), -Math.sin(a)], uv: [a * R, t], c: mix(0.25, 0.75, t) }));
  });
  const wall = span(0, R, 14).map(y => { const h = Math.sqrt(Math.max(R * R - y * y, 0)); return [Math.min(zAt(topK(Math.hypot(POCKET.x, y))), zc + h), Math.max(0, zc - h)].map(z => ({ p: [POCKET.x, y, z], n: [1, 0, 0], uv: [y, z], c: 0.22 })); });
  faces.push(bore, wall);
  return faces;
}

/** What is round about the watch's axis: the wall between the lugs, the closed top, the collar and the seat of the back. */
function round() {
  const grey = (v) => () => v, { z, r0, r1 } = COLLAR;
  return [
    lathe([[[WALL_R, 0], [WALL_R, 2.6], [WALL_R, 5.5]]], { segs: 220, shade: grey(0.62) }),
    lathe([[[WALL_R, 5.5], [20.24, 5.6], [20.1, TOP - 0.02]], [[20.1, TOP - 0.02], [0, TOP - 0.02]]], { segs: 220, shade: grey(0.2) }),
    lathe([[[0, 0.5], [r0, 0.5]], [[r0, 0.5], [r0, z + 0.07]]], { segs: 220, shade: grey(0.25) }),
    lathe([[[r0, z + 0.07], [r0 + 0.025, z + 0.02], [r0 + 0.08, z]], [[r0 + 0.08, z], [r1 - 0.1, z]], [[r1 - 0.1, z], [r1 - 0.03, z + 0.02], [r1, z + 0.08]]], { segs: 220, shade: grey(1) }),
    lathe([[[r1, z + 0.08], [r1 + 0.05, -0.5], [r1 + 0.17, -0.25], [r1 + 0.36, -0.085], [WALL_R, 0]]], { segs: 220, shade: (r) => mix(0.72, 1, smooth(r1, 20.2, r)) }),
  ];
}

// ---------------------------------------------------------------- crown and valve

/**
 * A fluted body about +Z. `stations`: [z, r of the lands, depth of the grooves, how much further along the groove's bottom
 * lies]; `land` is the half width of a land in degrees. Every land and both walls of every V groove are faces of their own,
 * so each catches the light by itself. `from` and `to` are the shades of the lands and of the grooves' bottoms; `cone` is
 * the outward and the axial part of the normal where the piece is a turned end instead.
 */
function fluted(stations, count, land, from = 1, to = 0.32, cone = null) {
  const faces = [], pitch = TAU / count, a = land * DEG;
  for (let f = 0; f < count; f++) {
    const c = f * pitch, mid = c + pitch / 2, next = c + pitch;
    const strip = (p0, p1, k0, k1, out) => shape(stations.map(([z, r, d, dz = 0]) => {
      const spot = (phi, k) => [(r - d * k) * Math.cos(phi), (r - d * k) * Math.sin(phi), z + dz * k], p = spot(p0, k0), q = spot(p1, k1);
      return across(Math.max(Math.hypot(q[0] - p[0], q[1] - p[1]), 0.02), 1).map(t => ({ p: [0, 1, 2].map(i => mix(p[i], q[i], t)), uv: [z, t * 0.4 + f], c: mix(mix(from, to, k0), mix(from, to, k1), t) }));
    }), [Math.cos(out), Math.sin(out), 0]);
    const L = strip(c - a, c + a, 0, 0, c), V = strip(c + a, mid, 0, 1, mid), W = strip(mid, next - a, 1, 0, mid);
    ease(L.map(r => r[r.length - 1]), V.map(r => r[0]));
    // a land's other edge meets the flute before it: the same normal, mirrored in the land's middle
    L.forEach((r, i) => {
      const n = r[r.length - 1].n, b = 2 * c, m = [n[0] * Math.cos(b) + n[1] * Math.sin(b), n[0] * Math.sin(b) - n[1] * Math.cos(b), n[2]], w = W[i][W[i].length - 1];
      r[0].n = m; w.n = [m[0] * Math.cos(pitch) - m[1] * Math.sin(pitch), m[0] * Math.sin(pitch) + m[1] * Math.cos(pitch), m[2]];
    });
    faces.push(L, V, W);
  }
  if (cone) for (const rows of faces) for (const r of rows) for (const c of r) { const a = Math.atan2(c.p[1], c.p[0]); c.n = unit([cone[0] * Math.cos(a), cone[0] * Math.sin(a), cone[1]]); c.uv = [a * 3, Math.hypot(c.p[0], c.p[1])]; }
  return solid(faces);
}

/** A flat relief or plate in mm coordinates: grain coordinates to the brushing's scale, and a colour like the rest. */
function dressed(g) {
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * TILE, u.getY(i) * TILE);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(u.count * 3).fill(1), 3));
  if (!g.index) g.setIndex([...Array(u.count).keys()]);
  return g;
}

/** Straight brushing on a flat, turned face: planar grain coordinates. */
const planar = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * TILE, p.getY(i) * TILE); return g; };
const plain = () => 1;

/** The line of shade round the foot of a raised sign: a band `w` wide outside its outline, dark at the sign and fading into
 *  the ground (shade 0.8). Without it sign and ground have one tone, and only the walls that face a lamp show. */
function footShadow(line, w, zAt) {
  const pts = line.filter((q, i) => { const o = line[(i + 1) % line.length]; return Math.hypot(q[0] - o[0], q[1] - o[1]) > 1e-4; }), n = pts.length;
  let area = 0; pts.forEach((q, i) => { const o = pts[(i + 1) % n]; area += q[0] * o[1] - o[0] * q[1]; });
  if (area < 0) pts.reverse();
  const out = pts.map((q, i) => {                                       // the outward normal, longer at a corner, within reason
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = unit([q[1] - a[1], a[0] - q[0], 0]), v = unit([b[1] - q[1], q[0] - b[0], 0]), m = unit([u[0] + v[0], u[1] + v[1], 0]);
    const k = 1 / Math.max(0.6, m[0] * u[0] + m[1] * u[1]); return [m[0] * k, m[1] * k];
  });
  const P = [], C = [], U = [], N = [], I = [];
  for (const [d, c] of [[-0.03, 0.1], [w * 0.35, 0.22], [w, 0.8]]) pts.forEach((q, i) => {
    const x = q[0] + out[i][0] * d, y = q[1] + out[i][1] * d; P.push(x, y, zAt(x * x + y * y)); C.push(c, c, c); U.push(x * TILE, y * TILE); N.push(0, 0, 1);
  });
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j, c = a + n, d = b + n; I.push(a, c, d, a, d, b); }
  const g = new THREE.BufferGeometry();
  for (const [k, v, z] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, z));
  g.setIndex(I); return g;
}

/** The crown about its own axis, +Z outwards, +Y the top of the sign. */
function crownGeo() {
  const x0 = D.crownX0, x1 = D.crownX1, R = D.crownR, d = 0.3, end = R - d;
  const n = D.crownFlutes, land = 4.2, c = D.crownCapR, face = D.crownX2;
  // the ends of the flutes are cones: where they cut the grooves they leave a zigzag edge
  const body = [fluted([[x0 + 0.1, R, d, -0.1], [x1 - 0.09, R, d, 0.09]], n, land), fluted([[x0 + 0.1, R, d, -0.1], [x0, end, 0]], n, land, 0.6, 0.4, [0.5, -0.87]), fluted([[x1 - 0.09, R, d, 0.09], [x1, end, 0]], n, land, 1, 0.8, [0.28, 0.96])];
  const cap = lathe([
    [[2.3, x0 - 0.7], [2.3, x0]],                                       // the tube in the case
    [[end, x1 - 0.002], [end - 0.12, x1 + 0.02], [c + 0.42, x1 + 0.07], [c + 0.24, x1 + 0.17], [c + 0.09, x1 + 0.33], [c + 0.015, x1 + 0.5], [c, x1 + 0.62]],
    [[c, x1 + 0.62], [c - 0.03, x1 + 0.67], [c - 0.1, x1 + 0.7]],
  ], { segs: 96, shade: (r, z) => (z <= x0 ? 0.25 : 1) });
  const back = lathe([[[0, x0], [end, x0]]], { segs: 48, shade: () => 0.3 });
  const dome = planar(lathe([[[c - 0.1, x1 + 0.7], [1.6, face - 0.07], [0.9, face - 0.02], [0, face]]], { segs: 96, shade: () => 0.8 }));
  const sign = dressed(bevelPlate(omegaOutline(2.2, 10), face - 0.1, D.crownX3, 0.05)), p = sign.attributes.position, tone = sign.attributes.color;
  for (let i = 0; i < p.count; i++) {
    if (p.getZ(i) < D.crownX3 - 0.1) tone.setXYZ(i, 0.12, 0.12, 0.12);                                   // dark at its foot
    p.setZ(i, p.getZ(i) - 0.07 * (p.getX(i) ** 2 + p.getY(i) ** 2) / 2.56);                             // its top follows the dome
  }
  return merge([...body, cap, back, dome, footShadow(omegaOutline(2.2, 5), 0.1, (r2) => face - 0.07 * r2 / 2.56 + 0.006), sign]);
}

/** The helium valve about its own axis, +Z outwards. The cone starts clear of the bezel; a narrower neck goes in. */
function valveGeo() {
  const z0 = D.bezelR + 0.14, z1 = D.valveD1, z2 = D.valveD2;          // NOT IN DIMS: the flutes start at 21.14, not at valveD0
  const r0 = D.valveR0, r1 = D.valveR1, at = (z) => mix(r0, r1, (z - z0) / (z1 - z0));
  const n = D.valveFlutes, land = 4.3, d0 = 0.36, d1 = 0.28, zf = z1 - 0.06, rf = at(zf);
  // the flutes run out just before the end, in a plain rounded rim
  const body = [fluted([[z0 + 0.08, at(z0 + 0.08), d0, -0.08], [zf, rf, d1]], n, land), fluted([[z0 + 0.08, at(z0 + 0.08), d0, -0.08], [z0, r0 - d0, 0]], n, land, 0.6, 0.35, [0.3, -0.95]), fluted([[zf, rf, d1], [zf + 0.07, at(zf + 0.07), 0]], n, land, 1, 0.5)];
  const e = at(zf + 0.07);
  const cap = lathe([
    [[2.35, D.valveD0 - 0.5], [2.35, z0]],
    [[e, zf + 0.07], [e - 0.035, z2 - 0.16], [e - 0.09, z2 - 0.07], [e - 0.18, z2 - 0.015], [e - 0.28, z2]],
  ], { segs: 96, shade: (r, z) => (z <= z0 ? 0.3 : 1) });
  const back = lathe([[[0, z0], [r0 - d0, z0]]], { segs: 48, shade: () => 0.3 });
  const end = planar(lathe([[[e - 0.28, z2], [0, z2]]], { segs: 64, shade: plain }));
  return merge([...body, cap, back, end]);
}

/** Set a part made about +Z on the case: `out` is where its axis points, the watch's +Z becomes the part's +Y. */
function setOut(g, out) {
  const o = new THREE.Vector3(...out), up = new THREE.Vector3(0, 0, 1), right = new THREE.Vector3().crossVectors(up, o);
  return g.applyMatrix4(new THREE.Matrix4().makeBasis(right, up, o).setPosition(0, 0, D.crownZ));
}

// ---------------------------------------------------------------- engravings

const CUT = 0.36, GROUND = 0.62;   // light left in an engraved line and on the floor of a broad one, against the brushed face round it
/** Strokes laid on a face as ribbons. A stroke: { p: [[a, b, half width?]...], w: half width, closed }; put(a, b) gives the
 *  point, the normal and the grain coordinate there. A broad stroke gets a lighter floor between two cut edges. */
function ribbons(strokes, put) {
  const faces = [];
  for (const { p, w, closed = false } of strokes) {
    const n = p.length, half = p.map(q => (q[2] == null ? w : q[2])), broad = Math.max(...half) > 0.055 && !closed && p[0][2] != null;
    const at = p.map((_, i) => { const a = p[closed && i === 0 ? n - 2 : Math.max(i - 1, 0)], b = p[closed && i === n - 1 ? 1 : Math.min(i + 1, n - 1)]; return unit([b[0] - a[0], b[1] - a[1]]); });
    const band = (from, to, c) => faces.push(p.map((q, i) => {
      const t = at[i], h = half[i], e = closed ? 0 : i === 0 ? -h * 0.7 : i === n - 1 ? h * 0.7 : 0;
      return [from(h), to(h)].map(s => { const o = put(q[0] + t[0] * e - t[1] * s, q[1] + t[1] * e + t[0] * s), up = c === CUT ? 0.008 : 0; return { ...o, p: o.p.map((v, k) => v + up * o.n[k]), c }; });   // lines lie over floors
    }));
    if (!broad) { band(h => -h, h => h, CUT); continue; }
    const rim = 0.02, inner = (h) => Math.max(h - rim, h * 0.3);
    band(h => -h, h => -inner(h), CUT); band(h => -inner(h), inner, GROUND); band(inner, h => h, CUT);
  }
  return solid(faces);
}
/** Cut a stroke into short pieces, so that a ribbon follows a curved face. */
const chop = (p, step = 0.12) => p.flatMap((a, i) => { if (!i) return [a]; const b = p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / step)); return span(0, 1, n).slice(1).map(t => a.map((c, k) => mix(b[k], c, t))); });
const bow = (cx, cy, rx, ry, a, b, n = 14) => span(a, b, n).map(t => [cx + rx * Math.cos(t * DEG), cy + ry * Math.sin(t * DEG)]);

/** The emblem on the 1 o'clock lug, traced on the back picture 16 times enlarged: the sign's thick bow inside crossing
 *  orbits. Seen from behind, unit radius, y up. Third number: half width. */
const EMBLEM = [
  { p: bow(0, 0, 0.972, 0.972, 0, 360, 72), w: 0.03, closed: true },
  { p: bow(0.01, 0, 0.93, 0.93, 98, 188, 26), w: 0.034 },
  // the bow of the sign and its two feet
  { p: [[-0.53, -0.04, 0.05], [-0.6, 0.1, 0.075], [-0.62, 0.3, 0.075], [-0.56, 0.5, 0.075], [-0.45, 0.66, 0.07], [-0.3, 0.76, 0.055], [-0.12, 0.8, 0.045], [0.05, 0.77, 0.05], [0.2, 0.69, 0.065], [0.32, 0.55, 0.09], [0.38, 0.38, 0.115], [0.37, 0.2, 0.11], [0.29, 0.03, 0.085], [0.17, -0.1, 0.065], [0.04, -0.18, 0.05]] },
  { p: [[-0.13, -0.22, 0.03], [0.03, -0.25, 0.055], [0.2, -0.25, 0.065], [0.36, -0.24, 0.055], [0.46, -0.21, 0.03]] },
  { p: [[-0.78, 0.18, 0.025], [-0.75, 0.06, 0.05], [-0.68, -0.02, 0.07], [-0.55, -0.07, 0.055], [-0.44, -0.12, 0.03]] },
  // the orbits
  { p: [[-0.95, 0.03], [-0.84, -0.08], [-0.7, -0.22], [-0.56, -0.33], [-0.4, -0.42], [-0.2, -0.5], [0, -0.53]], w: 0.028 },
  { p: [[0.12, 0.94], [0, 0.88], [-0.15, 0.73], [-0.29, 0.56], [-0.41, 0.34], [-0.49, 0.12], [-0.555, -0.14], [-0.57, -0.4], [-0.53, -0.64], [-0.44, -0.85], [-0.25, -0.955], [-0.08, -0.92], [0.02, -0.85]], w: 0.032 },
  { p: [[-0.86, 0.5], [-0.72, 0.58], [-0.52, 0.635], [-0.3, 0.655], [-0.1, 0.64], [0.1, 0.585], [0.27, 0.49]], w: 0.032 },
  { p: [[-0.47, 0.08], [-0.42, -0.04], [-0.36, -0.14]], w: 0.024 },
  { p: [[0.03, 0.81], [0.18, 0.79], [0.32, 0.7], [0.43, 0.54], [0.52, 0.38]], w: 0.024 },
  { p: [[0.43, 0.85], [0.5, 0.7], [0.55, 0.52], [0.555, 0.34], [0.53, 0.12], [0.49, -0.1], [0.43, -0.28], [0.34, -0.44], [0.23, -0.6], [0.12, -0.74], [0.11, -0.84]], w: 0.032 },
  { p: [[0.46, 0.79, 0.03], [0.58, 0.64, 0.085], [0.64, 0.5, 0.085], [0.6, 0.37, 0.04]] },
  { p: [[0.52, 0.77], [0.67, 0.62], [0.74, 0.44], [0.79, 0.25]], w: 0.028 },
  { p: [[0.6, 0.36], [0.72, 0.25], [0.85, 0.11], [0.925, -0.03], [0.935, -0.18], [0.88, -0.32], [0.77, -0.44]], w: 0.03 },
  { p: [[0.4, -0.27, 0.05], [0.54, -0.29, 0.04], [0.66, -0.35, 0.045], [0.71, -0.47, 0.05], [0.67, -0.61, 0.045], [0.55, -0.74, 0.038], [0.38, -0.83, 0.03], [0.2, -0.87, 0.02]] },
  { p: [[0.28, -0.56], [0.45, -0.545], [0.62, -0.51]], w: 0.024 },
  { p: [[0.3, -0.26, 0.05], [0.18, -0.38, 0.06], [0.08, -0.5, 0.07], [0.015, -0.62, 0.05], [0.025, -0.74, 0.055], [0.07, -0.86, 0.05]] },
  { p: [[-0.13, -0.77], [-0.06, -0.79], [0, -0.85]], w: 0.038 },
  // the small star and the loop at the lower left
  { p: [[-0.32, -0.27, 0.02], [-0.3, -0.42, 0.055], [-0.265, -0.58, 0.02]] },
  { p: [[-0.46, -0.49, 0.02], [-0.32, -0.43, 0.055], [-0.15, -0.42, 0.015]] },
  { p: [[-0.55, -0.48], [-0.66, -0.43], [-0.77, -0.44], [-0.73, -0.56], [-0.64, -0.68], [-0.5, -0.76]], w: 0.03 },
].map(s => ({ ...s, p: s.closed || s.p.length > 20 ? s.p : through(s.p, 5) }));

/** `Stainless Steel` as strokes, mm from the left end of its base line, drawn from the letters on the back picture: the
 *  same thin cut as the titanium watch's `Titanium`, capitals 0.7 tall and small letters 0.5. */
const STEEL = (() => {
  const cap = 0.7, x = 0.5, w = 0.05, out = [];
  const stem = (at, h, from = 0) => [[at, h], [at, from]];
  const arch = (a, b) => [[a, 0.27], ...bow((a + b) / 2, 0.29, (b - a) / 2, 0.2, 165, 0, 9), [b, 0]];
  const ess = (at, h, wide) => through([[at + wide * 0.95, h * 0.86], [at + wide * 0.55, h], [at + wide * 0.08, h * 0.86], [at + wide * 0.12, h * 0.6],
    [at + wide * 0.5, h * 0.5], [at + wide * 0.9, h * 0.38], [at + wide * 0.92, h * 0.12], [at + wide * 0.45, 0], [at + wide * 0.02, h * 0.14]], 4);
  const ee = (at) => [[at + 0.03, 0.27], [at + 0.37, 0.27], ...bow(at + 0.2, 0.25, 0.18, 0.24, 10, 330, 14)];
  const tee = (at) => [stem(at + 0.1, 0.62), [[at, x - 0.03], [at + 0.24, x - 0.03]]];
  const ay = (at) => [bow(at + 0.17, 0.2, 0.17, 0.2, 0, 360, 18), stem(at + 0.34, x - 0.05)];
  const dot = (at) => ({ p: [[at, 0.665], [at, 0.7]], w });
  let at = 0;
  const put = (lines, adv) => { for (const p of lines) out.push({ p: chop(p), w }); at += adv; };
  put([ess(at, cap, 0.44)], 0.56); put(tee(at), 0.3); put(ay(at), 0.46); out.push(dot(at)); put([stem(at, x)], 0.16);
  put([stem(at, x), arch(at, at + 0.3)], 0.44); put([stem(at, cap)], 0.14); put([ee(at)], 0.46);
  put([ess(at, x, 0.3)], 0.4); put([ess(at, x, 0.3)], 0.62);
  put([ess(at, cap, 0.44)], 0.56); put(tee(at), 0.3); put([ee(at)], 0.46); put([ee(at)], 0.46); put([stem(at, cap)], 0.2);
  return out;
})();

/** `He` on the valve: wide letters of one thin stroke, mm about the middle of the face. */
const HE = [
  { p: [[-1.5, 0.66], [-1.5, -0.66]], w: 0.07 }, { p: [[-0.2, 0.66], [-0.2, -0.66]], w: 0.07 }, { p: [[-1.5, 0], [-0.2, 0]], w: 0.07 },
  { p: [[0.22, -0.13], [1.36, -0.13], [1.36, 0.12], ...bow(1.12, 0.14, 0.24, 0.24, 0, 90, 6), ...bow(0.46, 0.14, 0.24, 0.24, 90, 180, 6), ...bow(0.46, -0.42, 0.24, 0.24, 180, 270, 6), [1.34, -0.66]], w: 0.07 },
];

/** The two engravings on the backs of the lugs on the crown's side, laid on the falling underside. */
function lugEngravings() {
  const put = (bx, y) => { const x = -bx, n = underN(x, Math.abs(y)); return { p: [x, y, underZ(x, y) - 0.02], n: [n[0], y < 0 ? -n[1] : n[1], n[2]], uv: [Math.atan2(y, x) * 22.5, Math.hypot(x, y)] }; };
  const E = { x: -12.03, y: 19.52, R: 1.49 };                            // NOT IN DIMS: seen from behind, x to the right
  const T = { x: -13.745, y: -17.63, dir: [0.397, -0.918] };             // NOT IN DIMS: where the word starts and which way it runs
  return [
    ribbons(EMBLEM.map(s => ({ ...s, w: 0.78 * (s.w || 0.03), p: s.p.map(q => (q[2] ? [q[0], q[1], q[2] * 0.92] : q)) })), (a, b) => put(E.x + E.R * a, E.y + E.R * b)),
    ribbons(STEEL, (a, b) => put(T.x + T.dir[0] * a * 0.78 - T.dir[1] * b * 0.78, T.y + T.dir[1] * a * 0.78 + T.dir[0] * b * 0.78)),
  ];
}

/** Whatever of the mid-case lies under the bezel ring is in the shade of the gap (lit, its edge showed as white dashes).
 *  Only faces that look upward: the flank itself stays in the open. */
function underRing(g) {
  const { position: p, normal: n, color: c } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getY(i)), open = Math.min(1, Math.max(0, (r - 21.05) / 0.25));
    if (p.getZ(i) < TOP - 0.25 || n.getZ(i) < 0.75 || open === 1) continue;
    const v = Math.min(c.getX(i), mix(0.2, 1, open)); c.setXYZ(i, v, v, v);
  }
  return g;
}

/** A pusher about +Z: the fluted steel collar that leaves the flank, the stem, and the domed black ceramic cap. The cap is
 *  its own piece, so it can go in. Read on the crown-side macro and the front picture. */
function pusherGeo() {
  const r0 = D.pusherR0 - 0.6, r1 = D.pusherR1, R = D.pusherCollarR, d = 0.22, cap = D.pusherCapR, end = D.pusherR2;
  const collar = [
    fluted([[D.pusherR0 + 0.12, R, d, -0.1], [r1 - 0.12, R, d, 0.1]], D.pusherFlutes, 4.4),
    fluted([[D.pusherR0 + 0.12, R, d, -0.1], [D.pusherR0, R - d - 0.15, 0]], D.pusherFlutes, 4.4, 0.6, 0.4, [0.5, -0.87]),
    fluted([[r1 - 0.12, R, d, 0.1], [r1, R - d - 0.08, 0]], D.pusherFlutes, 4.4, 1, 0.7, [0.4, 0.92]),
    lathe([[[R - 0.4, r0], [R - 0.4, D.pusherR0 + 0.02]], [[R - d - 0.08, r1], [cap + 0.12, r1 + 0.04], [cap + 0.08, r1 + 0.12]]], { segs: 72, shade: (r, z) => (z < D.pusherR0 ? 0.25 : 0.7) }),
  ];
  const top = lathe([[[cap - 0.05, r1 - 0.5], [cap, r1 + 0.05], [cap, end - 0.55], [cap - 0.15, end - 0.25], [cap - 0.45, end - 0.08], [cap - 0.9, end - 0.01], [0, end]]], { segs: 72, shade: () => 1 });
  return { collar: merge(collar), cap: top };
}

export function buildCase({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'case';
  const add = (g, m, name, cast = true, into = group) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; into.add(o); return o; };
  // The deeper chronograph case: the body is stretched about its underside; what is turned (crown, valve, pushers) is not,
  // and is raised by as much as the middle of the flank rose.
  const deeper = (g) => g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, LIFT));
  const rise = (g) => g.translate(0, 0, D.crownZ * (LIFT - 1));
  // The 42 mm pattern's lugs, scaled, end short of Omega's 52.80 [M]: beyond lugStretchY they are drawn out along y, by nothing
  // there and by the whole difference at the tip, whose shape is kept.
  const drawnOut = (g) => {
    const p = g.attributes.position, n = g.attributes.normal, more = D.lugTipY - D.lugDrawnY, span = D.lugDrawnY - D.lugStretchY;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = Math.min(1, (Math.abs(y) - D.lugStretchY) / span); if (t <= 0) continue;
      p.setY(i, y + Math.sign(y) * more * t * t * (3 - 2 * t));
      const ny = n.getY(i) / (1 + more * 6 * t * (1 - t) / span), l = Math.hypot(n.getX(i), ny, n.getZ(i)); n.setXYZ(i, n.getX(i) / l, ny / l, n.getZ(i) / l);
    }
    return g;
  };

  const crownSide = solid(quarter(true)), plainSide = solid(quarter(false));
  add(deeper(drawnOut(underRing(merge([crownSide, mirrored(crownSide, 1, -1), mirrored(plainSide, -1, 1), mirrored(plainSide, -1, -1), ...round()])))), M.brushedAO, 'case body');
  add(rise(setOut(crownGeo(), [1, 0, 0])), M.polishedAO, 'crown');
  const v = [-Math.cos(D.valveDeg * DEG), Math.sin(D.valveDeg * DEG), 0];
  add(rise(setOut(valveGeo(), v)), M.polishedAO, 'helium valve');

  // engraved lines: the same brushed metal, darkened, so they keep their strength in any light. One mesh for all three.
  const he = rise(setOut(ribbons(HE, (a, b) => ({ p: [a, b, D.valveD2 + 0.02], n: [0, 0, 1], uv: [a, b] })), v));
  add(merge([deeper(drawnOut(merge(lugEngravings()))), he]), M.brushedAO, 'case engravings', false);

  // The pushers, at 2 and 4 o'clock: each a group about its own axis, its cap the part that goes in.
  const pushers = {};
  for (const [name, sign] of [['start', 1], ['reset', -1]]) {
    const a = D.pusherDeg * DEG * sign, out = [Math.cos(a), Math.sin(a), 0], g = pusherGeo();
    const holder = new THREE.Group(); holder.name = `pusher ${name}`;
    const o = new THREE.Vector3(...out), up = new THREE.Vector3(0, 0, 1), right = new THREE.Vector3().crossVectors(up, o);
    holder.matrix.makeBasis(right, up, o).setPosition(0, 0, D.crownZ * LIFT); holder.matrix.decompose(holder.position, holder.quaternion, holder.scale);
    add(g.collar, M.polishedAO, `pusher ${name} collar`, true, holder);
    const cap = add(g.cap, F.ceramic, `pusher ${name} cap`, true, holder);
    group.add(holder);
    pushers[name] = { object: holder, set(press) { cap.position.z = -D.pusherTravel * press; } };
  }

  // self-checks: the seams with other parts, and the outermost points
  const need = (ok, text) => { if (!ok && report && report.warnings) report.warnings.push(`case: ${text}`); };
  const box = new THREE.Box3().setFromObject(group.children[0]), crown = new THREE.Box3().setFromObject(group.children[1]);
  need(Math.abs(box.max.y - D.lugTipY) < 0.02 && Math.abs(box.min.y + D.lugTipY) < 0.02, `the lugs end at ${box.max.y.toFixed(2)}, not ${D.lugTipY}`);
  need(Math.abs(box.min.z - D.lugTipZ * LIFT) < 0.03 && box.max.z < D.bezelZ0 + D.RAISE - 0.05, `the body spans z ${box.min.z.toFixed(2)} to ${box.max.z.toFixed(2)}`);
  need(Math.abs(crown.max.x - D.crownX3) < 0.05, `the crown ends at ${crown.max.x.toFixed(2)}, not ${D.crownX3}`);
  need(COLLAR.r0 > D.backR + 0.05, 'the collar touches the screwed back');
  group.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes; for (const k of ['position', 'normal', 'uv']) need(p[k] && !p[k].array.some(n => !Number.isFinite(n)), `${o.name} has bad numbers in ${k}`); });
  return { group, pushers };
}
