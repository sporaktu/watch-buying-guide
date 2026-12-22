// The SRPD's three-fold clasp, closed: a pressed-steel cover (brushed top, polished sides turned down at the edges) with
// four adjusting holes and a push button on each side, a fold-over lock whose brushed lid lies in a dip of the cover and
// whose two arms run down to a rivet, a thumb notch before the lid, and on the wrist side two stacked polished leaves.
//
// Read off the dealer's side view of this reference (O/work/clasp-side.png, 45.9 px a mm between the two last pins) and
// its picture of the open clasp (clasp-open.png). No lettering can be seen on the cover, the lock or the leaves in any
// picture we have, so they are plain. The clasp does not open.
//
// It is drawn in its own axes: x across, u along the band toward the 6 o'clock half, h away from the wrist, with h = 0 on
// the line between the two last pins; the group turns that half a turn about X, on to the seam of the loop.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo, lathe, arc, roundPoly } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { curve } from './dims.js';

// NOT IN DIMS, all [R] from the side view unless marked
const X = 9.15;                     // half the cover's width: 0.15 a side over the bracelet [E]
const U0 = -19.2, U1 = 15.7;        // the cover's two ends
const SHEET = 0.55, ROLL = 0.55;    // the pressed sheet, and the roll from top to side [E]
const TOP = curve([[U0, 3.93], [-17, 4.75], [-14.5, 5.55], [-11, 6.4], [-7.95, 6.97], [-5, 7.3], [-2.5, 7.4], [-1.6, 7.38], [-0.7, 7.1], [0.4, 6.55], [2.2, 6.1], [6.8, 5.95], [7.9, 6.1], [8.5, 6.62], [9.6, 6.93], [11.65, 6.6], [13.7, 5.9], [U1, 5.0]]);
const FOOT = curve([[U0, 3.25], [-19.0, 2.2], [-18.7, 1.35], [-18.0, 0.3], [-17.0, -0.38], [-16, -0.3], [-13, 0.55], [-10, 1.28], [-5.8, 1.92], [-2.5, 2.2], [1.85, 2.27], [7.3, 2.05], [12, 1.72], [14, 1.8], [14.9, 2.2], [15.4, 2.9], [U1, 4.0]]);
const BULGE = 0.16;                 // how far the side swells between foot and top: pressed steel is never quite flat [E]
const HOLES = [[-16.2, 1.6], [-13.2, 2.5], [-10.1, 3.2], [-7.1, 3.8]], HOLE_R = 0.45;   // the bracelet's spring bar fills the first
const BUTTON = { u: 4.05, h: 3.9, long: 6.1, tall: 1.8, proud: 0.42 };
const RIVET = [13.2, 2.2], PIN = [9.8, 3.55];
const END12 = HOLES[0], END6 = [16.2, 1.75];            // what the two end pieces hang on
const LID = curve([[0.2, 7.0], [1.1, 7.35], [2.2, 7.52], [4.9, 7.45], [7.6, 7.22], [8.05, 7.0]]), LID0 = 0.3, LID1 = 8.0, LID_T = 0.42;
const ARM_X = X + 0.48;                                 // outside of the lock's arms [E]
const ARM = [[3.2, 6.5, 0.5], [4.2, 6.92, 0.4], [7.5, 6.72, 0.3], [8.0, 6.1, 0.4], [10.8, 5.05, 0.8], [13.6, 3.95, 1.0], [14.75, 2.9, 1.1], [14.55, 1.2, 1.1], [13.1, 0.42, 1.1], [11.7, 0.95, 0.9], [8.35, 2.25, 0.8], [7.0, 4.35, 1.0], [5.1, 5.05, 0.8], [3.9, 5.25, 0.5]];
const NOTCH = { u: 0.5, long: 4.4, half: 3.5, deep: 0.6 };        // the thumb notch: its flat side under the lid's edge [E, depth]
const LEAF = 7.55, LEAF_T = 0.4;                        // half the leaves' width [E], one leaf's thickness
const HINGE_IN = 3.3;                                   // the leaves' hinge lies this far inside pin 6 of the 12 o'clock half
const LEAVES = [[-18.8, -2.3], [-13.4, -0.4], [-7.95, 1.1], [-2.5, 1.75], [2.9, 1.65], [8.2, 1.0], [11.65, 0.62], [14.6, 0.55]];

const clamp01 = (v) => Math.min(1, Math.max(0, v)), soft = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

/** A soft line through points, cut fine. */
function through(P, n = 6) {
  const out = [], at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = k / n, t2 = t * t, t3 = t2 * t;
    out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
  }
  out.push(P[P.length - 1]);
  return out;
}

export function buildClasp({ M, F = {}, report } = {}) {
  const { L } = solveBand(), group = new THREE.Group(), made = [];
  group.name = 'clasp';
  const bags = { top: [], wall: [], side: [], leaf: [], inside: [], dark: [] };
  /** Put a geometry in a bag: every one there has position, normal, uv and a grey, and no index. */
  const add = (bag, geo, { grey = 1, matrix = null, mirror = false } = {}) => {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count;
    if (matrix) g.applyMatrix4(matrix);
    if (mirror) for (const a of Object.values(g.attributes)) for (let i = 0; i < n; i += 3) for (let k = 0; k < a.itemSize; k++) { const p = (i + 1) * a.itemSize + k, q = (i + 2) * a.itemSize + k, v = a.array[p]; a.array[p] = a.array[q]; a.array[q] = v; }
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    bags[bag].push(g);
  };
  const grey = (f) => (i, j, o) => { o[0] = o[1] = o[2] = typeof f === 'function' ? f(i, j) : f; };
  // a flat drawing (a along u, b along h, z outward) on the right side wall or, mirrored, on the left one
  const onSide = (s, x, u = 0, h = 0) => new THREE.Matrix4().set(0, 0, s, s * x, 1, 0, 0, u, 0, 1, 0, h, 0, 0, 0, 1);
  const flank = (bag, make, x, u, h, o = {}) => { for (const s of [1, -1]) add(bag, make(), { ...o, matrix: onSide(s, x, u, h), mirror: s < 0 }); };

  // ---------------------------------------------------------------- the cover
  const us = [U0, U0 + 0.1, ...range(U0 + 0.3, -17, 10), ...range(-16.6, -4.4, 24), ...range(-4, 9.8, 60), ...range(10.2, 14, 9), ...range(14.2, U1 - 0.25, 7), U1 - 0.1, U1];
  const ends = (u) => 0.1 * (1 - clamp01(Math.min(u - U0, U1 - u) / 0.1));        // the two ends are eased
  const crown = (x) => 0.16 * (x / X) ** 2;
  const notch = (x, u) => {     // flat side toward the lid, round toward 12: a floor that falls to the flat side
    const v = (NOTCH.u - u) / NOTCH.long; if (v < 0) return NOTCH.deep;                      // under the lid
    const edge = Math.hypot(Math.max(0, v - 0.35) / 0.65, x / NOTCH.half);
    return NOTCH.deep * soft((1.08 - edge) / 0.3) * (1 - 0.45 * clamp01(v));
  };
  const under = (x, u) => (u > NOTCH.u - NOTCH.long && u < NOTCH.u && Math.abs(x) < NOTCH.half * 1.1 ? notch(x, u) : u >= NOTCH.u && u < NOTCH.u + 0.6 && Math.abs(x) < NOTCH.half * 1.1 ? notch(x, NOTCH.u) * (1 - (u - NOTCH.u) / 0.6) : 0);
  const xs = range(-(X - ROLL), X - ROLL, 72);
  add('top', gridGeo(us.length, xs.length, (i, j, o) => { const u = us[i], x = xs[j]; o[0] = x * (1 - ends(u) / X); o[1] = u; o[2] = TOP(u) - crown(x) - ends(u) - under(x, u); },
    (i, j, o) => { o[0] = us[i] / BRUSH_TILE; o[1] = xs[j] / BRUSH_TILE; }, { flip: true, color: grey((i, j) => 1 - 0.35 * clamp01(under(xs[j], us[i]) / NOTCH.deep) * clamp01((us[i] + 1.6) / 2)) }));
  const wallRows = (u) => {       // from the foot up the side and round the roll, as [x, h] on the right
    const t = TOP(u) - crown(X), f = Math.min(FOOT(u), t - ROLL - 0.02), e = ends(u), m = (f + t - ROLL) / 2, half = (t - ROLL - f) / 2, rows = [];
    for (const k of [0, 0.03, 0.12, 0.3, 0.5, 0.7, 0.88, 1]) { const h = f + 2 * half * k, b = BULGE * (1 - ((h - m) / half) ** 2); rows.push([X + b - e - (k === 0 ? 0.08 : 0), h]); }
    for (let k = 1; k <= 6; k++) { const a = Math.PI / 2 * k / 6; rows.push([X - ROLL + ROLL * Math.cos(a) - e * Math.cos(a), t - ROLL + (ROLL + crown(X) - crown(X - ROLL)) * Math.sin(a) - e * Math.sin(a)]); }
    return rows;
  };
  const W = us.map(wallRows), inner = us.map((u) => { const f = Math.min(FOOT(u), TOP(u) - ROLL - 0.2); return [[X - 0.08, f], [X - SHEET, f], [X - SHEET, TOP(u) - 1.0], [X - SHEET - 0.4, TOP(u) - 0.75], [0, TOP(u) - 0.72]]; });
  const sheet = (bag, R, s, inward, g) => add(bag, gridGeo(us.length, R[0].length, (i, j, o) => { o[0] = s * R[i][j][0]; o[1] = us[i]; o[2] = R[i][j][1]; },
    (i, j, o) => { o[0] = us[i] / BRUSH_TILE; o[1] = R[i][j][1] / BRUSH_TILE; }, { flip: (s > 0) === inward, color: grey(g) }));
  for (const s of [1, -1]) {
    sheet('wall', W, s, false, 1);
    sheet('side', inner.map(r => r.slice(0, 2)), s, true, 0.8);
    sheet('inside', inner.map(r => r.slice(1)), s, true, 0.35);
    // the sheet's own edge at both ends
    for (const [i, e] of [[0, -1], [us.length - 1, 1]]) {
      const out = [...W[i], [0, TOP(us[i]) - 0.1]], n = out.length;
      add('side', gridGeo(2, n, (q, j, o) => { const [x, h] = out[j], d = q * SHEET, c = clamp01((h - FOOT(us[i])) / 0.5); o[0] = s * Math.max(0, x - d * (j > n - 3 ? 0 : 1)); o[1] = us[i]; o[2] = h - d * (j > n - 6 ? 1 : 0) * c; },
        (q, j, o) => { o[0] = q; o[1] = j / n; }, { flip: (s > 0) !== (e > 0), color: grey(0.85) }));
    }
  }
  const disc = (r, z = 0) => () => lathe([[[r, z], [0, z]]], { segs: 28 });
  HOLES.forEach(([u, h], k) => {
    flank('side', () => lathe([[...arc(HOLE_R + 0.06, 0, 0.07, 0, Math.PI, 4)]], { segs: 28 }), X + 0.16, u, h);
    flank(k ? 'dark' : 'side', k ? disc(HOLE_R) : () => lathe([[[HOLE_R - 0.07, 0], ...arc(HOLE_R - 0.13, 0.02, 0.05, 0, Math.PI / 2, 3), [0, 0.09]]], { segs: 28 }), X + 0.19, u, h);
    if (!k) flank('dark', disc(HOLE_R), X + 0.185, u, h);
  });
  const rect = (a, b, r) => roundPoly([[-a / 2, -b / 2], [a / 2, -b / 2], [a / 2, b / 2], [-a / 2, b / 2]], r, 5);
  const block = (bags2, outline, x, u, h, z0, z1, bevel, steps, g = [1, 1]) => { for (const s of [1, -1]) { const P = plate(outline, { z0, z1, bevel, steps }); [P.top, P.edge].forEach((q, k) => {
    const uv = q.attributes.uv, p = q.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / BRUSH_TILE, p.getY(i) / BRUSH_TILE);
    add(bags2[k], q, { grey: g[k], matrix: onSide(s, x, u, h), mirror: s < 0 }); }); } };
  block(['dark', 'dark'], rect(BUTTON.long + 0.25, BUTTON.tall + 0.25, 0.3), X, BUTTON.u, BUTTON.h, 0, 0.175, 0.01, 1);
  block(['side', 'side'], rect(BUTTON.long, BUTTON.tall, 0.25), X, BUTTON.u, BUTTON.h, 0, BUTTON.proud, 0.38, 6);

  // ---------------------------------------------------------------- the lock: lid, arms, rivets
  const front = (x) => LID0 + 3.1 * Math.abs(x / ARM_X) ** 2.6, LR = 0.5, ts = [0, 0.012, 0.04, ...range(0.1, 0.94, 22), 0.985, 1];
  const across = [];              // [x, how far below the lid's top], left to right, rolled over at both sides
  for (let k = 0; k <= 5; k++) { const a = Math.PI / 2 * k / 5; across.push([-(ARM_X - LR + LR * Math.cos(a)), LR * (1 - Math.sin(a))]); }
  for (const x of range(-(ARM_X - LR), ARM_X - LR, 40).slice(1, -1)) across.push([x, 0]);
  across.push(...across.slice(0, 6).map(([x, d]) => [-x, d]).reverse());
  const lid = (t, x, d) => { const u = front(x) + (LID1 - front(x)) * t; return [x, u, LID(u) - crown(x) - d - 0.1 * (t < 0.012 ? 1 - t / 0.012 : t > 0.985 ? (t - 0.985) / 0.015 : 0)]; };
  add('top', gridGeo(ts.length, across.length, (i, j, o) => { [o[0], o[1], o[2]] = lid(ts[i], ...across[j]); }, (i, j, o) => { const p = lid(ts[i], ...across[j]); o[0] = p[1] / BRUSH_TILE + 0.37; o[1] = p[0] / BRUSH_TILE + 0.21; }, { flip: true, color: grey(1) }));
  for (const t of [0, 1]) add('side', gridGeo(2, across.length, (i, j, o) => { [o[0], o[1], o[2]] = lid(t, ...across[j]); o[2] -= i * LID_T; o[1] += (t ? -1 : 1) * i * 0.03; }, (i, j, o) => { o[0] = j / 9; o[1] = i; }, { flip: t === 1, color: grey((i) => 1 - 0.4 * i) }));
  block(['top', 'side'], roundPoly(ARM, 0.5, 6).reverse(), X - 0.05, 0, 0, 0.1, ARM_X - X + 0.05, 0.07, 3);
  const rivet = (r, h) => () => lathe([[[r, 0], [r, h - 0.1], ...arc(r - 0.1, h - 0.1, 0.1, 0, Math.PI / 2, 4)], [[r - 0.1, h], [r * 0.72, h + 0.02]], [[r * 0.72, h + 0.02], [r * 0.66, h - 0.05], [r * 0.4, h - 0.02], [0.12, h + 0.02], [0, h - 0.04]]], { segs: 36 });
  flank('side', rivet(1.0, 0.24), ARM_X, ...RIVET);
  flank('dark', disc(0.56), ARM_X + 0.008, ...PIN); flank('side', rivet(0.48, 0.1), ARM_X - 0.02, ...PIN);

  // ---------------------------------------------------------------- end pieces: they hold pin 7 of each half beside its centre bar
  const w = BAND.widthClasp, rows = rowsAt(w), P7 = BAND.head;
  const hull = ([ax, ay], ra, [bx, by], rb) => {   // round about both points, straight between
    const a = Math.atan2(by - ay, bx - ax), l = Math.hypot(bx - ax, by - ay), k = Math.acos((ra - rb) / l);
    return [...arc(ax, ay, ra, a + k, a + 2 * Math.PI - k, 16), ...arc(bx, by, rb, a - k, a + k, 12)];
  };
  const bar = (bag, poly, x0, x1, g = 1, edge = 0.14) => {      // a closed [u, h] outline, anticlockwise, pushed from x0 to x1 with eased ends
    const n = poly.length, N = poly.map((p, i) => { const a = poly[(i + n - 1) % n], b = poly[(i + 1) % n], q = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l]; });
    const cols = [[x0, edge], [x0 + edge * 0.3, edge * 0.3], [x0 + edge, 0], [x1 - edge, 0], [x1 - edge * 0.3, edge * 0.3], [x1, edge]];
    add(bag, gridGeo(n, cols.length, (i, j, o) => { const [x, d] = cols[j]; o[0] = x; o[1] = poly[i][0] - N[i][0] * d; o[2] = poly[i][1] - N[i][1] * d; }, (i, j, o) => { o[0] = i * 0.03; o[1] = cols[j][0] / BRUSH_TILE; }, { closedI: true, color: grey(g) }));
    for (const [x, s] of [[x0, -1], [x1, 1]]) {
      const q = new THREE.ShapeGeometry(new THREE.Shape(poly.map((p, i) => new THREE.Vector2(p[0] - N[i][0] * edge, p[1] - N[i][1] * edge))));
      add(bag, q, { grey: g, matrix: onSide(s, s * x), mirror: s < 0 });
    }
  };
  for (const [pin, at, reach] of [[[-P7, 0], END12, X - SHEET - 0.12], [[P7, 0], END6, w / 2]]) {
    for (const r of rows) if (r.outer) bar('side', hull(pin, BAND.thicknessUp - 0.05, at, 1.05), r.index ? r.x0 : Math.max(r.x0, -reach), r.index ? Math.min(r.x1, reach) : r.x1);
    // the piece between them, long enough at 6 to close the slot before the last link's own round end
    bar('side', at === END6 ? hull([16.8, 1.3], 0.95, at, 1.05) : arc(...at, 1.05, 0, 2 * Math.PI * 23 / 24, 23), rows[1].x0 + 0.05, rows[1].x1 - 0.05, 0.9);
    flank('dark', disc(0.52), reach - 0.0 + 0.006, ...pin); flank('side', rivet(0.44, 0.08), reach - 0.01, ...pin);
  }
  // the hollow under the lid is shut, so that no page shows between it and the dip of the cover
  for (const [u, x] of [[1.5, 6.1], [3.7, X - 0.25]]) bar('dark', [[u, TOP(u) - 0.35], [7.7, TOP(7.7) - 0.35], [7.7, LID(7.7) - 0.5], [4.9, LID(4.9) - 0.5], [u, LID(u) - 0.5]], -x, x, 1, 0.05);
  // nothing is hollow: dark blocks inside the cover's two open ends
  bar('dark', [[-17.4, 0.6], [-11, 1.7], [-11, 5.6], [-17.4, 3.9]], -(X - SHEET - 0.05), X - SHEET - 0.05);
  bar('dark', [[9, 2.2], [15.0, 2.2], [15.2, 4.2], [9, 5.6]], -(X - SHEET - 0.05), X - SHEET - 0.05);

  // ---------------------------------------------------------------- the two leaves and their hinge
  const at = ([y, z]) => [-y, L.seam[1] - z], p6 = at(L.pins[6]), p7 = at(L.pins[7]), dl = Math.hypot(p7[0] - p6[0], p7[1] - p6[1]);
  let nIn = [(p7[1] - p6[1]) / dl, -(p7[0] - p6[0]) / dl]; if (nIn[1] > 0) nIn = nIn.map(v => -v);
  const hinge = [p6[0] + nIn[0] * HINGE_IN, p6[1] + nIn[1] * HINGE_IN], line = through([hinge, ...LEAVES], 8);
  const N = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const run = [0]; line.forEach((p, i) => { if (i) run.push(run[i - 1] + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])); });
  const total = run[run.length - 1];
  /** One leaf: d0 its face toward the wrist, d1 its other face, along the line's normal; sunk(x, s) presses a field into it. */
  const leaf = (half, d0, d1, i0, i1, sunk, nx) => {
    const c = 0.07, S = [[half - c, d0, 1], [half - 0.02, d0 + 0.02, 0], [half, d0 + c, 0], [half, d1 - c, 0], [half - c, d1, 0]];
    const face = range(-(half - c), half - c, nx).map(x => [x, d0, 1]), sec = [...face.slice(0, -1), ...S, ...S.slice(1).reverse().map(([x, d]) => [-x, d, 0])];
    const n = i1 - i0 + 1;
    add('leaf', gridGeo(n, sec.length, (i, j, o) => { const k = i0 + i, [x, d, f] = sec[j], e = d + (f ? sunk(x, run[k]) : 0); o[0] = x; o[1] = line[k][0] + N[k][0] * e; o[2] = line[k][1] + N[k][1] * e; },
      (i, j, o) => { o[0] = run[i0 + i] / BRUSH_TILE; o[1] = sec[j % sec.length][0] / BRUSH_TILE; }, { closedJ: true, color: grey(1) }));
    for (const [k, s] of [[i0, -1], [i1, 1]]) add('leaf', gridGeo(2, 2, (i, j, o) => { const d = i ? d1 : d0; o[0] = (j ? 1 : -1) * (half - c); o[1] = line[k][0] + N[k][0] * d; o[2] = line[k][1] + N[k][1] * d; }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: s > 0, color: grey(0.8) }));
  };
  const field = (x, s) => { const a = Math.abs(x) - (LEAF - 2.6), b = Math.max(6.5 - s, s - (total - 14.5)), r = 1.6, q = Math.hypot(Math.max(0, a + r), Math.max(0, b + r)) - r + Math.min(0, Math.max(a + r, b + r)); return 0.17 * soft(-q / 0.5 + 0.5); };
  const last = line.length - 1;
  leaf(LEAF, -LEAF_T - 0.02, -0.02, 1, last, field, 44);
  leaf(LEAF - 0.35, 0.03, LEAF_T + 0.03, 1, last - 10, () => 0, 2);
  // the slot near the 6 o'clock end: three round openings run together
  const slotAt = run.findIndex(s => s > total - 8.6), sl = line[slotAt], sn = N[slotAt], tilt = Math.atan2(-sn[0], sn[1]);
  const down = new THREE.Matrix4().makeTranslation(0, sl[0] - sn[0] * (LEAF_T + 0.035), sl[1] - sn[1] * (LEAF_T + 0.035)).multiply(new THREE.Matrix4().makeRotationX(tilt + Math.PI));
  for (const [x, r] of [[-1.7, 0.62], [0, 0.85], [1.7, 0.62]]) add('dark', lathe([[[r, 0], [0, 0]]], { segs: 28 }), { matrix: down.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0)) });
  add('dark', new THREE.PlaneGeometry(3.4, 0.6), { matrix: down.clone() });
  // the hinge's barrel in three knuckles, and the block that takes the leaf to the end piece at 6
  for (const [a, b] of [[-LEAF, -2.6], [-2.52, 2.52], [2.6, LEAF]]) bar('leaf', arc(...hinge, 0.92, 0, 2 * Math.PI * 23 / 24, 23), a, b, 1, 0.1);
  bar('leaf', hull([13.9, 0.55], 0.5, END6, 0.95), -LEAF + 0.4, LEAF - 0.4, 0.95);
  bar('leaf', arc(12.9, 1.0, 0.75, 0, 2 * Math.PI * 23 / 24, 23), -LEAF - 0.6, LEAF + 0.6, 0.8);

  // ---------------------------------------------------------------- meshes
  // The sides are smooth but not a mirror in the photographs: they show soft bands. A sharper one mirrored the dark floor.
  const wall = M.polishedAO.clone(); wall.roughness = 0.3; made.push(wall);
  // The blades are bright pressed steel: a mirror here showed only the dark floor and read as black from the front.
  const blade = M.polishedAO.clone(); blade.roughness = 0.3; blade.color.multiplyScalar(0.68); made.push(blade);
  const matt = M.satin.clone(); matt.vertexColors = true; matt.roughness = 0.5; made.push(matt);
  const mats = { top: M.brushedAO, wall, side: M.polishedAO, leaf: blade, inside: matt, dark: F.shadow || M.dark };
  let triangles = 0;
  for (const [k, list] of Object.entries(bags)) {
    const n = list.reduce((s, g) => s + g.attributes.position.count, 0), geo = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
      const a = new Float32Array(n * size); let o = 0;
      for (const g of list) { if (!g.attributes[name]) { if (report) report.warnings.push(`clasp: a piece of ${k} has no ${name}`); o += g.attributes.position.count * size; continue; } a.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
      geo.setAttribute(name, new THREE.BufferAttribute(a, size));
    }
    const m = new THREE.Mesh(geo, mats[k]); m.name = `clasp ${k}`; m.castShadow = m.receiveShadow = true; group.add(m);
    triangles += n / 3;
  }
  group.position.set(0, L.seam[0], L.seam[1]); group.rotation.x = Math.PI;
  const thick = Math.max(...us.map(u => { const i = line.reduce((b, p, q) => (Math.abs(p[0] - u) < Math.abs(line[b][0] - u) ? q : b), 0); return TOP(u) - (line[i][1] - LEAF_T); }));
  if (report) {
    report.clasp = { triangles, drawCalls: group.children.length, coverLength: U1 - U0, thickest: +thick.toFixed(2) };
    if (thick > 7.1) report.warnings.push(`clasp: ${thick.toFixed(2)} thick from the cover to the wrist side`);
    if (Math.abs(p7[0] + P7) > 0.01 || Math.abs(p7[1]) > 0.01) report.warnings.push('clasp: the last pin is not where the cover expects it');
  }
  return { group, dispose() { for (const m of made) m.dispose(); } };
}
