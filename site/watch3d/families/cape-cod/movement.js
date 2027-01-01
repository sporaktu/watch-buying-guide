// The H1912 as it shows through the window in the back: bridges with the house's pattern of interlocking H, cut in as real hollows, the
// balance under its cock, gilt wheels, rubies in polished sinks, and the rotor with the same pattern, the framed name and the words on its rim.
//
// Everything is thought from behind with 12 up: u to the right (which is -x), v up, w towards the viewer, so w is -z. The group is
// turned at the end. Places are [R], solved from two press pictures of the titanium watch together, whose cameras agree on every jewel
// and screw to 0.05 mm; the pin in the middle comes out at 0, 0. Heights were solved again from the same two pictures on 31 December 2026
// (NOTES.md has the table); a flat glass shifts all that lies under it alike, so how the parts lie to each other is not touched by it.
// Never seen on any picture [E]: the bridge right of the middle and the plate under the rotor, which come into view when the rotor
// hangs. They go on as they begin, without jewels, screws or words of their own. The sink and the boss under the rotor's bearing are those of the
// H1837, the same maker's calibre of the same layout, whose bridge was photographed by itself.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, merge, polyArea } from '../../kit/geo.js';
import { makeFinishes, plate, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, gearOutline } from '../../kit/finishes.js';
import { movementShade } from '../../kit/movement-shade.js';
import { LETTERS, inset, line, stroke, between } from './numerals.js';

// ------------------------------------------------------------------------------------------ outlines
const rad = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * DEG), c[1] + r * Math.sin(deg * DEG)];
/** Points along a circle from one angle to the other, in degrees, either way round. */
const bow = (r, a, b, c = [0, 0], step = 3) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => rad(r, a + (b - a) * i / n, c)); };
/** Joins runs of points into one closed line, without points that repeat. */
const loop = (...runs) => { const out = []; for (const p of runs.flat()) { const l = out[out.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.02) out.push([p[0], p[1]]); } const a = out[0], b = out[out.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02) out.pop(); return polyArea(out) < 0 ? out.reverse() : out; };
/** A smooth line through points; a third value of 1 marks a corner, and so are the ends. */
const flow = (pts, steps = 5) => {
  const out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const p1 = pts[i], p2 = pts[i + 1], p0 = i === 0 || p1[2] ? p1 : pts[i - 1], p3 = i + 2 >= pts.length || p2[2] ? p2 : pts[i + 2];
    for (let k = 0; k < steps; k++) { const t = k / steps, f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t); out.push([f(0), f(1)]); }
  }
  out.push(pts[pts.length - 1].slice(0, 2)); return out;
};
/** How far a point lies outside a closed line, negative inside it. */
export const outside = (poly) => {
  const n = poly.length, E = poly.map((a, i) => { const b = poly[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1]; return [a[0], a[1], x, y, 1 / (x * x + y * y || 1), b[1]]; });
  const by = (near, level) => {
    const N = near.flat(), L = level.flat(), nn = N.length, nl = L.length;       // six numbers a side, in one row: a letter or a pattern asks some hundred thousand times
    return (x, y) => {
      let d = 1e6, c = false;
      for (let i = 0; i < nn; i += 6) { const ex = N[i + 2], ey = N[i + 3], px = x - N[i], py = y - N[i + 1], t = Math.max(0, Math.min(1, (px * ex + py * ey) * N[i + 4])), qx = px - t * ex, qy = py - t * ey, q = qx * qx + qy * qy; if (q < d) d = q; }
      for (let i = 0; i < nl; i += 6) { const ay = L[i + 1]; if ((ay > y) !== (L[i + 5] > y) && x - L[i] < L[i + 2] * (y - ay) / L[i + 3]) c = !c; }
      return c ? -Math.sqrt(d) : Math.sqrt(d);
    };
  };
  // the same for a small square about c, t to each side, right as far as `far` from the line: only the sides that can matter are asked
  const far = 0.4;
  return Object.assign(by(E, E), { near: (c, t) => by(
    E.filter(([ax, ay, ex, ey, k]) => { const px = c[0] - ax, py = c[1] - ay, q = Math.max(0, Math.min(1, (px * ex + py * ey) * k)); return Math.hypot(px - q * ex, py - q * ey) < t * 1.42 + far; }),
    E.filter(([, ay, , , , end]) => Math.min(ay, end) <= c[1] + t && Math.max(ay, end) >= c[1] - t)) });
};
/** The closed lines where f is 0, f being negative inside: anticlockwise round what is inside, clockwise round a hole. h: the net's mesh. */
export function contours(f, [x0, y0, x1, y1], h, slack = h / 6) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, V = new Float32Array(nx * ny), next = new Map(), at = new Map();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = i && j && i < nx - 1 && j < ny - 1 ? f(x0 + i * h, y0 + j * h) || 1e-9 : 1;
  const cut = (i, j, up) => { const k = (j * nx + i) * 2 + up; if (!at.has(k)) { const a = V[j * nx + i], b = V[up ? (j + 1) * nx + i : j * nx + i + 1], t = a / (a - b); at.set(k, [x0 + (i + (up ? 0 : t)) * h, y0 + (j + (up ? t : 0)) * h]); } return k; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [V[j * nx + i] < 0, V[j * nx + i + 1] < 0, V[(j + 1) * nx + i + 1] < 0, V[(j + 1) * nx + i] < 0], n = c[0] + 2 * c[1] + 4 * c[2] + 8 * c[3]; if (n === 0 || n === 15) continue;
    const S = () => cut(i, j, 0), R = () => cut(i + 1, j, 1), T = () => cut(i, j + 1, 0), L = () => cut(i, j, 1), go = (a, b) => next.set(a, b);
    // the inside lies on the left of the way
    ({ 1: () => go(S(), L()), 2: () => go(R(), S()), 3: () => go(R(), L()), 4: () => go(T(), R()), 6: () => go(T(), S()), 7: () => go(T(), L()), 8: () => go(L(), T()), 9: () => go(S(), T()), 11: () => go(R(), T()), 12: () => go(L(), R()), 13: () => go(S(), R()), 14: () => go(L(), S()),
      5: () => { go(S(), L()); go(T(), R()); }, 10: () => { go(R(), S()); go(L(), T()); } })[n]();
  }
  const out = [];
  while (next.size) { const first = next.keys().next().value, l = []; let k = first; while (next.has(k)) { l.push(at.get(k)); const m = next.get(k); next.delete(k); k = m; } if (l.length > 2) out.push(thin(l, slack)); }
  return out.filter((l) => l.length > 2 && Math.abs(polyArea(l)) > h * h * 4);
}
/** A closed line with the points left out that stand less than slack beside it. */
function thin(l, slack) {
  let far = 0, d = 0; l.forEach((p, i) => { const q = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (q > d) { d = q; far = i; } });
  const walk = (a, b, out) => { const A = l[a], B = l[b % l.length], x = B[0] - A[0], y = B[1] - A[1], n = Math.hypot(x, y) || 1; let m = -1, w = slack; for (let i = a + 1; i < b; i++) { const q = Math.abs((l[i][0] - A[0]) * y - (l[i][1] - A[1]) * x) / n; if (q > w) { w = q; m = i; } } if (m < 0) out.push(A); else { walk(a, m, out); walk(m, b, out); } return out; };
  return walk(far, l.length, walk(0, far, []));
}

// ------------------------------------------------------------------------------------------ letters
// The strokes of numerals.js, and what it does not have, drawn after the rim's own letters [R]. A letter is a list of paths in a unit box.
export const RIM = { ...LETTERS.sans,
  Y: [['/', [0, 1], [0.5, 0.44], [1, 1]], [[0.5, 0], [0.5, 0.5]]], G: [[[0.96, 0.8], [0.86, 0.95, 0.74, 1, 0.55, 1], ['h', 0, 0.5], ['v', 0.55, 0], [0.8, 0, 0.92, 0.1, 1, 0.22], [1, 0.46], [0.6, 0.46]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.52], [1, 0.52]]], J: [[[0.9, 1], [0.9, 0.28], ['v', 0.45, 0], ['h', 0, 0.26]]], L: [[[0, 1], [0, 0], [1, 0]]], F: [[[0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.8, 0.5]]],
  V: [['/', [0, 1], [0.44, 0], [0.56, 0], [1, 1]]], N: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], ['/', [0, 1], [1, 0]]], E: [[[0, 0], [0, 1]], [[0, 1], [1, 1]], [[0, 0.52], [0.86, 0.52]], [[0, 0], [1, 0]]],
  '-': [[[0, 0.48], [1, 0.48]]], 4: [['|', [1, 0.24], [0, 0.24], [0.834, 1.2]], ['/', [0.74, 0], [0.74, 1]]], '(': [[[1, 1.1], [0, 0.8, 0, 0.2, 1, -0.1]]], ')': [[[0, 1.1], [1, 0.8, 1, 0.2, 0, -0.1]]],
  2: [[[0, 0.74], ['v', 0.5, 1], ['h', 1, 0.72], [1, 0.45, 0.1, 0.4, 0, 0], [1, 0]]], 8: [[[0.5, 0.53], ['h', 0.07, 0.77], ['v', 0.5, 1], ['h', 0.93, 0.77], ['v', 0.5, 0.53]], [[0.5, 0.53], ['h', 0, 0.27], ['v', 0.5, 0], ['h', 1, 0.27], ['v', 0.5, 0.53]]] };
// how wide each letter of the rim is, in parts of its height
const WIDE = { I: 0.13, '-': 0.5, '(': 0.24, ')': 0.24, J: 0.55, L: 0.6, E: 0.62, F: 0.6, W: 1.12, M: 0.95, N: 0.76, 2: 0.6, 8: 0.62, T: 0.68, Y: 0.72, S: 0.66, P: 0.64, D: 0.74, U: 0.72, A: 0.8, O: 0.84, G: 0.82, H: 0.76, V: 0.76 };
/** One letter as closed lines: its strokes s wide run into one, in a box w wide and h tall from 0, 0. Kept, for the words share their letters: not to be changed by who asks. */
export function letter(paths, w, h, s) {
  const kept = DRAWN.get(paths) ?? DRAWN.set(paths, new Map()).get(paths), k = `${w} ${h} ${s}`;
  if (!kept.has(k)) kept.set(k, drawn(paths, w, h, s)); return kept.get(k);
}
const DRAWN = new WeakMap();
function drawn(paths, w, h, s) {
  // the pieces of its strokes, each with a box no part of which lies farther out than it does; `near` is how far beyond the box a piece can still matter to the line
  const net = Math.min(s / 5, h / 40), near = net * 1.5, S = [], piece = (f, pts, r) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); S.push([f, Math.min(...x) - r - near, Math.max(...x) + r + near, Math.min(...y) - r - near, Math.max(...y) + r + near]); };
  const put = ([a, b]) => [s / 2 + a * (w - s), s / 2 + b * (h - s)];
  for (const p of paths) {
    if (p[0] === '/') { const l = between(stroke(p.slice(1).map(put), s, 2 * s), 0, h); piece(outside(l), l, 0); continue; }
    // a thick stroke round a tight bend would run into itself, so it is put together: straight pieces, round joints, mitred corners
    // (a path that begins with '|' is cut off level at the foot and the head of its letter)
    const level_ = p[0] === '|', l = line(level_ ? p.slice(1) : p, 8).map(put).filter((q, i, o) => !i || Math.hypot(q[0] - o[i - 1][0], q[1] - o[i - 1][1]) > 1e-4), way = (q, r) => { const n = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / n, (r[1] - q[1]) / n, n]; };
    for (let i = 0; i + 1 < l.length; i++) {
      const o = l[i], [ux, uy, n] = way(o, l[i + 1]);
      piece((x, y) => { const px = x - o[0], py = y - o[1], a = px * ux + py * uy, along_ = Math.max(-a - (i ? 0 : s / 2), a - n - (i + 2 === l.length ? s / 2 : 0)), beside = Math.abs(px * uy - py * ux) - s / 2; const d = along_ > 0 && beside > 0 ? Math.hypot(along_, beside) : Math.max(along_, beside); return level_ ? Math.max(d, -y, y - h) : d; }, [o, l[i + 1]], s);
      if (!i) continue;
      const [vx, vy, m] = way(o, l[i - 1]), k = Math.min(n, 0.8 * s), j = Math.min(m, 0.8 * s);
      if (ux * vx + uy * vy < -0.8) piece((x, y) => Math.hypot(x - o[0], y - o[1]) - s / 2, [o], s / 2);
      else { const bend = stroke([[o[0] + vx * j, o[1] + vy * j], o, [o[0] + ux * k, o[1] + uy * k]], s); piece(outside(bend), bend, 0); }
    }
  }
  return contours((x, y) => { let d = 1e9; for (const p of S) if (x > p[1] && x < p[2] && y > p[3] && y < p[4]) { const q = p[0](x, y); if (q < d) d = q; } return d; }, [-0.1 * h, -0.2 * h, w + 0.1 * h, 1.2 * h], net, net / 8);
}
/** A word along a circle, its feet outward or (tops) its tops: from the angle a to b, both to the outer edges of its first and last letter. */
export function along(text, set, wide, r, a, b, h, s, tops = false) {
  const kern = [...text].map((c, i) => (set.kern?.[c + text[i + 1]] ?? 0) * h), w = [...text].map((c) => wide[c] * h), turn = Math.sign(b - a), room = Math.abs(b - a) * DEG * r, gap = text.length > 1 ? (room - w.reduce((x, y, i) => x + y + kern[i], 0)) / (text.length - 1) : 0, out = [], made = {};
  let at = 0;
  [...text].forEach((c, i) => {
    const mid = (a * DEG + turn * (at + w[i] / 2) / r) - Math.PI / 2 + (tops ? 0 : Math.PI), C = Math.cos(mid), S = Math.sin(mid); at += w[i] + kern[i] + gap;
    const y0 = tops ? r - h / 2 : -r - h / 2;
    for (const l of made[c] ??= letter(set[c], w[i], h, s)) out.push(l.map(([x, y]) => { const X = x - w[i] / 2, Y = y + y0; return [X * C - Y * S, X * S + Y * C]; }));
  });
  return out;
}
/** Letters set one by one between given sides, [left, right], on a level line. */
const level = (text, set, at, y, h, s) => [...text].flatMap((c, i) => letter(set[c], at[i][1] - at[i][0], h, s).map((l) => l.map(([a, b]) => [a + at[i][0], b + y])));

// ------------------------------------------------------------------------------------------ the pattern
// A checker of squares: in every other one an H is sunk, in the rest an H stands and the two squares between its bars are sunk.
const TILE = 11 / 9;     // [R] 1.222 mm, on bridges and rotor
const BAR = 0.27, CROSS = 0.26;
const H_SUNK = (() => { const t = TILE / 2, b = t - BAR, c = CROSS / 2; return [[-t, -t], [-b, -t], [-b, -c], [b, -c], [b, -t], [t, -t], [t, t], [b, t], [b, c], [-b, c], [-b, t], [-t, t]]; })();
const H_RAISED = [1, -1].map((s) => { const b = TILE / 2 - BAR, a = s * CROSS / 2, c = s * TILE / 2; return [[-b, Math.min(a, c)], [b, Math.min(a, c)], [b, Math.max(a, c)], [-b, Math.max(a, c)]]; });
/** A hollow without needles: a corner sharper than 40 degrees, left where an edge cuts a shape, is taken off. */
const blunt = (l) => {
  for (let k = 0, p = l.slice(); ; k++) {
    const i = p.findIndex((b, j) => { const a = p.at(j - 1), c = p[(j + 1) % p.length], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return (u[0] * v[0] + u[1] * v[1]) > 0.77 * Math.hypot(...u) * Math.hypot(...v); });
    if (i < 0 || p.length < 4 || k > 20) return p;
    p.splice(i, 1);
  }
};
/** The hollows that fit where free(x, y) is negative (minus the way to the nearest edge). lying: the H on its side. from: a corner of a
 *  square with a sunk H. Squares that the edge cuts keep what is inside. */
function pattern(free, [x0, y0, x1, y1], from, lying) {
  const out = [], shy = 0.024,      // the hollows never touch at their corners: a triangulation loses those that do
     turn = (l) => (lying ? l.map(([a, b]) => [-b, a]) : l);
  const sunk = [turn(inset(H_SUNK, shy))], raised = H_RAISED.map((l) => turn(inset(l, shy)));
  for (let j = Math.floor((y0 - from[1]) / TILE); j * TILE + from[1] < y1; j++) for (let i = Math.floor((x0 - from[0]) / TILE); i * TILE + from[0] < x1; i++) {
    const c = [from[0] + (i + 0.5) * TILE, from[1] + (j + 0.5) * TILE], t = TILE / 2 + 0.07, d = free(...c); if (d > TILE * 0.71) continue;
    const here = free.near(c, t);
    for (const shape of (i + j) % 2 ? raised : sunk) {
      const l = shape.map(([a, b]) => [a + c[0], b + c[1]]);
      if (d < -TILE * 0.71 || l.every((p) => here(...p) < 0)) { out.push(l); continue; }
      const own = outside(l), X = l.map((p) => p[0]), Y = l.map((p) => p[1]), x0_ = Math.min(...X) - 0.08, x1_ = Math.max(...X) + 0.08, y0_ = Math.min(...Y) - 0.08, y1_ = Math.max(...Y) + 0.08;
      for (const k of contours((x, y) => { if (x < x0_ || x > x1_ || y < y0_ || y > y1_) return 0.08; const q = own(x, y); return q > 0.08 ? q : Math.max(q, here(x, y)); }, [c[0] - t, c[1] - t, c[0] + t, c[1] + t], 0.035, 0.005)) { const q = blunt(k); if (polyArea(q) > 0.03) out.push(q); }
    }
  }
  return out;
}

// ------------------------------------------------------------------------------------------ what the pictures give
// depths behind the plane of the corner screws (D.screwZ). The rotor's is from the pictures against those screws, the others are told from the rotor's
const DEEP = { rotor: 0.6, relief: 0.075, rotorUnder: 0.95, bridge: 1.38, bridgeUnder: 2.16, tongue: 1.48, cock: 1.56, cockUnder: 2.1, plate: 2.2, balance: 2.48, floor: 3.4 };
const BRIDGE_R = 9.42, FOOT_R = 9.5, PLATE_R = 11.67;
const BALANCE = [-5.18, -4.41], JEWELS = [[[-1.94, 6.92], 0.47], [[-5.9, 4.5], 0.4], [[-5.24, 2.32], 0.4], [[0.04, -6.28], 0.44], [[3.33, -6.32], 0.44]];
const LAND = 0.24;       // the plain round left beside a jewel's sink
const CROWN_SCREW = [-6.73, 1.23], STEM_SCREW = [-8.62, -0.04], SMALL = [-1.87, 3.28];
// the round sink the rotor's pinion turns in, run together with the small wheel's own. 50 teeth against 20 over the 3.78 between them: pitch circles of 2.70 and 1.08
const SINK = 2.88, SMALL_R = 1.3, SINKS = (() => {
  const d = Math.hypot(...SMALL), to = Math.atan2(SMALL[1], SMALL[0]) / DEG, k = (d * d + SINK ** 2 - SMALL_R ** 2) / (2 * d), a = Math.acos(k / SINK) / DEG, b = Math.acos((d - k) / SMALL_R) / DEG;
  return [...bow(SINK, to + a, to + 360 - a, [0, 0], 4), ...bow(SMALL_R, to + 180 + b, to + 540 - b, SMALL, 8).slice(1, -1)];
})();
// screws in the plate: centre, radius of the head, of its hole, the slot's direction
const SCREWS = [[[-6.84, 8.05], 0.62, 0.72, 86], [[-10.94, 1.66], 0.38, 0.43, 88], [[-10.27, -2.72], 0.56, 0.7, -22], [[-3.71, -10.42], 0.94, 1.05, 32], [[-2.23, -9.47], 0.57, 0.64, 84], [[-1.42, -10.65], 0.5, 0.62, 30]];
const PINS = [[-5.17, -9.67], [0.12, -10.87]];

/** plate(), triangulated a little askew: the pattern's many corners at one height make the triangulation lose whole hollows. */
export const slab = (outline, { holes = [], ...more }) => {
  const a = 0.377, turn = (l, s) => l.map(([x, y]) => [x * Math.cos(a) - s * y * Math.sin(a), s * x * Math.sin(a) + y * Math.cos(a)]), p = plate(turn(outline, 1), { holes: holes.map((h) => turn(h, 1)), ...more });
  for (const g of [p.top, p.edge]) { g.rotateZ(-a); const q = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i), q.getY(i)); }
  return p;
};
const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const clean = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
const join = (list) => merge(list.map(clean));
const shift = (pts, c) => pts.map((p) => [p[0] + c[0], p[1] + c[1]]);
/** A flat sheet inside a closed line, its holes left open, looking at the viewer (or away). */
export const sheet = (outline, w, holes = [], away = false) => { const g = plate(outline, { holes, z0: w - 0.1, z1: w, bevel: 0 }).top; if (!away) return g; const P = g.attributes.position.array, N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setZ(i, -1); for (let i = 0; i < P.length; i += 9) for (let k = 3; k < 6; k++) { const t = P[i + k]; P[i + k] = P[i + k + 3]; P[i + k + 3] = t; } return g; };
/** A body turned about its own middle: runs of [r, w] from outside to inside for a face that looks at the viewer. */
/** The sloping walls of hollows `deep` deep whose outlines lie at height w: each falls inwards by `run`, so that one side takes light and the other loses it. */
export const slopes = (loops, w, deep, most) => {
  const P = [], N = [], T = [];
  for (const l of loops) {
    const p = polyArea(l) < 0 ? l.slice().reverse() : l;
    // in a narrow hollow the foot of the wall would run past the opposite one: there the wall is made steeper
    const folds = (q) => p.some((a, i) => { const j = (i + 1) % p.length; return (p[j][0] - a[0]) * (q[j][0] - q[i][0]) + (p[j][1] - a[1]) * (q[j][1] - q[i][1]) < -1e-9 || Math.hypot(q[i][0] - a[0], q[i][1] - a[1]) > 4 * run; });
    let run = most, q = inset(p, run); while (run > 0.004 && folds(q)) { run *= 0.6; q = inset(p, run); }
    const h = Math.hypot(deep, run);
    p.forEach((a, i) => {
      const j = (i + 1) % p.length, b = p[j], e = Math.hypot(b[0] - a[0], b[1] - a[1]); if (e < 1e-6) return;
      const n = [-(b[1] - a[1]) / e * deep / h, (b[0] - a[0]) / e * deep / h, run / h], A = [...a, w], B = [...b, w], C = [...q[j], w - deep], E = [...q[i], w - deep];
      for (const v of [A, B, C, A, C, E]) { P.push(...v); N.push(...n); T.push(v[0], v[1]); }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); return g;
};
export const turned = (runs, c = [0, 0], segs = 40) => { const g = lathe(runs, { segs }), uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + c[0], p.getY(i) + c[1]); g.translate(c[0], c[1], 0); return g; };
const flatArea = (g) => { const p = g.attributes.position; let s = 0; for (let i = 0; i < p.count; i += 3) s += Math.abs((p.getX(i + 1) - p.getX(i)) * (p.getY(i + 2) - p.getY(i)) - (p.getX(i + 2) - p.getX(i)) * (p.getY(i + 1) - p.getY(i))) / 2; return s; };

const girth = (l) => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + Math.hypot(a[0] - b[0], a[1] - b[1]); }, 0);
/** What should be left of a flat top once its holes and bevels are taken off: the triangulation drops a hole without a word when two meet. */
const left = (outline, holes, bevel, holeBevel) => Math.abs(polyArea(outline)) - bevel * girth(outline) - holes.reduce((s, h) => s + Math.abs(polyArea(h)) + holeBevel * girth(h), 0);

function shapes() {
  // the great bridge: from the notch of the stem's screw up its left edge, a bite over the small wheel, the circle all the way round [E
  // where the rotor hides it], the slanting edge beside the cock, and back under the rotor's hub to the balance
  const bridge = loop(flow([[-9.39, 0.76, 1], [-9.24, 1.87], [-9.04, 2.87], [-8.74, 3.75], [-8.34, 4.45], [-8.06, 4.84, 1], [-7.6, 4.93], [-7.18, 5.28], [-6.88, 5.85], [-6.82, 6.5, 1]]),
    bow(BRIDGE_R, 136.4, -82.4), [[1.2, -8.94], [-0.66, -6.86], [-0.78, -6.62], [-0.78, -2.94]], bow(3.02, 254.8, 181.2, [0, 0], 4),
    flow([[-3.7, -0.06], [-6.7, -0.06, 1], [-7.12, -0.12], [-7.45, -0.4], [-7.75, -0.86], [-8.3, -1.42], [-8.75, -1.95], [-8.98, -2.27, 1]]), [[-9.03, -2.33], [-9.1, -2.35], [-9.17, -2.32]], flow([[-9.21, -2.25, 1], [-9.32, -1.6], [-9.42, -0.9, 1]]),
    [[-8.6, -0.88]], bow(0.84, -90, 90, STEM_SCREW, 9));
  // the foot of the cock, slanting along the great bridge, hollowed for a screw
  const foot = loop([[-3.42, -4.58], [0.78, -8.98], [0.86, -9.1]], bow(FOOT_R, -84.9, -98.6), bow(0.68, 12, 136, [-2.23, -9.47], 10), bow(FOOT_R - 0.05, -108, -114.6), flow([[-3.96, -8.5, 1], [-3.93, -7.95], [-4.1, -7.62], [-4.65, -7.0], [-5.32, -6.1, 1]]), bow(1.36, -96, -8, BALANCE, 8));
  // the plain plate over the staff with its tongue
  const ringR = 1.56, tongue = loop(flow([[-4.72, -2.92, 1], [-5.9, -2.86], [-6.6, -2.6], [-7.3, -2.32], [-7.62, -2.4], [-7.86, -2.95], [-7.84, -3.4], [-7.6, -3.72], [-7.1, -3.98], [-6.78, -4.4], [-6.66, -4.86, 1]]), bow(ringR, 197, 433, BALANCE, 5));
  return { bridge, foot, tongue };
}
// the rotor, its middle at 0, 0 and its weight at 6: the right half, mirrored for the left
const both = (half) => loop(half, half.slice().reverse().map(([x, y]) => [-x, y]));
const HUB_R = 3.75, TOP_R = 11.03, RIM_R = 11.65;
const LOBE = [[8.42, -1.95], [8.78, -1.8], [8.98, -1.5], [9.02, -1.15], [9.14, -0.74], [9.42, -0.38], [9.85, -0.14], [10.35, -0.06], [10.78, -0.16]];
const rotorLine = () => both([...bow(HUB_R, 90, -17), ...flow([[3.62, -1.3], [3.7, -1.62], [3.98, -1.98], [4.55, -2.5], [4.88, -2.78], [5.18, -2.84], [5.6, -2.74, 1], [8.42, -1.95]], 4), ...flow(LOBE, 4), ...bow(TOP_R, -1.4, -90, [0, 0], 2)]);
const grooveLine = () => both([...bow(3.87, -90, -36, [0, 0], 3), ...flow([[3.14, -2.27], [3.36, -2.2], [3.62, -2.2], [3.86, -2.32], [4.55, -2.95], [4.84, -3.18], [5.14, -3.24], [5.5, -3.15, 1], [9.02, -2.09, 1], [9.2, -2.1], [9.27, -2.27]], 4), ...bow(9.46, -15, -90, [0, 0], 2)]);
const GROOVE = 0.07, FRAME = [[4.29, -4.58], [4.29, -7.14], [2.47, -7.14], [2.47, -8.38]], BAND = 0.28, SHY = 0.17;
const HERMES = [[-3.7, -2.76], [-2.33, -1.44], [-1.12, -0.13], [0.1, 1.4], [1.72, 2.6], [2.9, 3.7]], PARIS = [[-1.82, -1.23], [-1.04, -0.2], [0.05, 0.65], [0.89, 1.01], [1.22, 1.84]];
const WORDS = [['TWENTY-EIGHT', 194.2, 227.7], ['(28)', 229.7, 238.4], ['JEWELS', 240.9, 257.4], ['ADJUSTED', 259.8, 281.1], ['FIVE', 284.4, 293.3], ['POSITIONS', 296.4, 317.1], ['SWISS', 319.8, 332.5], ['MADE', 334.8, 345.7]], WORD_R = 10.06, WORD_H = 0.46;

const REST_AT = 82.4;    // [R] degrees: how the rotor stands on the sharper picture, and so in ours; a watch that runs lets it hang

export default (size) => ({
  buildMovement({ M, frozen, report }) {
    const { D } = size, F = makeFinishes(M), own = (name, value) => size.own('movement', name, value), warn = (t) => report.warnings.push(`movement: ${t}`);
    const group = new THREE.Group(); group.name = 'movement';
    const Z0 = D.screwZ, bin = [], keep = (m) => { bin.push(m); return m; }, Z = Object.fromEntries(Object.entries(own('DEEP', DEEP)).map(([k, d]) => [k, -(Z0 + d)]));
    const lit = (m, strength = 0.8) => { m.userData.sparkle = { room: 'sharp', strength }; return keep(m); };
    const plain = (color, roughness, more = {}) => lit(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }));
    // --- the metals: rhodium ground out from the middle, its hollows matt and a shade darker, and three golds
    const mats = {
      land: lit(F.sunburst({ rays: 520, color: 0xd6d7d9, roughness: 0.3, tone: 0.2, relief: 0.07 })), matt: plain(0xa6a7ab, 0.55), pale: plain(0xc9cacd, 0.6), black: plain(0x34353a, 0.12), edge: plain(0xd2d4d7, 0.16), wall: plain(0x9b9da2, 0.3), hold: plain(0x4d4c50, 0.5),
      ring: lit(F.grain({ color: 0xb4b5b9, roughness: 0.34 })), floor: lit(F.snail({ arms: 9, twist: 0.5, color: 0x9fa0a4, roughness: 0.36, centre: BALANCE })), brushed: lit(F.brushed({ angle: -30 * DEG, color: 0xd4d5d8, roughness: 0.28 })),
      steel: plain(0xc3c5c9, 0.24), dark: keep(new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0.4, roughness: 0.7 })), grey: plain(0x6f7175, 0.36), gilt: lit(F.grain({ color: 0xd8ae7e, roughness: 0.27 })),
      ruby: keep(F.ruby), sink: lit(F.grain({ color: 0xaab0ac, roughness: 0.36 })), disc: lit(F.sunburst({ rays: 420, color: 0xbfc1c5, roughness: 0.24, tone: 0.24 })),
    };
    mats.ruby.color.set(0x560930); mats.ruby.emissive.set(0x2a0418);
    for (const m of [F.gold, F.rose, F.blued, F.shadow]) keep(m);
    const still = Object.fromEntries(Object.keys(mats).map((k) => [k, []])), put = (p, top) => { still[top].push(p.top); still.edge.push(p.edge); };
    const disc = (c, r, w, mat = 'dark', to = still) => to[mat].push(sheet(ringPts(r, 36, ...c), w));
    const drive = (c, r, w0, w1, deg, slot = 0.13, to = still) => { const s = screw(c, r, w0, w1, deg, { slot }), N = s.head.attributes.normal; for (let i = 0; i < N.count; i++) if (N.getZ(i) > 0.9) { const x = N.getX(i) * 0.2, y = N.getY(i) * 0.2; N.setXYZ(i, x, y, Math.sqrt(1 - x * x - y * y)); } to.steel.push(s.head); to.grey.push(s.slot); };
    const stone = (c, r, w) => { const j = jewel(c, r, w, { segs: 28 }); still.ruby.push(j.stone); still.edge.push(j.pivot); };

    // --- a bridge: its top with the hollows cut out of it, a matt sheet under them, polished sinks
    const S = shapes(), relief = -Z.relief - Z0;
    const top = (name, outline, w, under, { sinks = [], cells = [], deep = [], bevel = 0.09, land = 'land' }) => {
      const holes = [...sinks.map(([c, r, lip]) => ringPts(r + lip, r > 0.6 ? 56 : 36, ...c)), ...cells, ...deep];
      const p = slab(outline, { holes, z0: under, z1: w, bevel, holeBevel: 0.01, steps: 2 }); put(p, land);
      const want = left(outline, holes, bevel, 0.01), got = flatArea(p.top);
      if (Math.abs(got - want) > 0.005 * polyArea(outline) + 0.02) warn(`the ${name} is ${got.toFixed(1)} mm2 on top, not ${want.toFixed(1)}`);
      if (cells.length) still.wall.push(slopes(cells, w - 0.012, relief - 0.012, 0.042)), still.matt.push(sheet(outline, w - relief, [...sinks.map(([c, r]) => ringPts(r + 0.02, 36, ...c)), ...deep.map((l) => inset(l, -0.01))]));
      for (const [c, r, lip] of sinks) still.edge.push(turned([[[r + lip + 0.01, w - 0.004], [r + lip * 0.5, w - lip * 0.35], [r, w - lip]], [[r, w - lip], [r, under]]], c, r > 0.6 ? 56 : 36));
      return p;
    };
    const free = (outline, rounds, margin = 0.2) => { const f = outside(outline), by = (g, list) => (x, y) => { let d = g(x, y) + margin; for (const [c, r] of list) d = Math.max(d, r - Math.hypot(x - c[0], y - c[1])); return d; }; return Object.assign(by(f, rounds), { near: (c, t) => by(f.near(c, t), rounds.filter(([q, r]) => Math.hypot(q[0] - c[0], q[1] - c[1]) < r + t * 1.42)) }); };

    // the great bridge
    const crownSink = [[CROWN_SCREW, 0.88], [[-7.12, 1.72], 0.9]], bed = crownSink.map(([c, r]) => ((x, y) => Math.hypot(x - c[0], y - c[1]) - r)), pear = contours((x, y) => Math.min(bed[0](x, y), bed[1](x, y)), [-8.4, 0, -5.6, 3], 0.05, 0.004)[0];
    const sinks = JEWELS.map(([c, r]) => [c, r + 0.02, r > 0.45 ? 0.17 : 0.12]), keepOff = [...JEWELS.map(([c, r]) => [c, r + LAND]), [SMALL, 1.42], [[0, 0], 3.12], ...crownSink.map(([c, r]) => [c, r + 0.12]), [STEM_SCREW, 0.98]];
    const cells = pattern(free(S.bridge, keepOff), [-9.5, -9.5, 9.5, 9.5], [-4 * TILE, 5 * TILE], true);
    top('great bridge', S.bridge, Z.bridge, Z.bridgeUnder, { sinks, cells, deep: [pear, SINKS] });
    still.ring.push(sheet(inset(pear, -0.03), Z.bridge - 0.42));
    for (const [c, r] of JEWELS) { stone(c, r, Z.bridge - 0.12); disc(c, r + 0.05, Z.bridge - 0.3); }
    // the sinks' turned floors, and the polished boss the rotor's bearing is screwed to, round the middle's stone
    { const f = Z.bridge - 0.3, taps = [98, 218, 338].map((a) => rad(0.86, a)), boss = plate(ringPts(1.4, 72), { holes: [ringPts(0.37, 32), ...taps.map((c) => ringPts(0.2, 20, ...c))], z0: f - 0.02, z1: Z.bridge, bevel: 0.07, holeBevel: 0.03 });
      still.sink.push(sheet(ringPts(SINK + 0.03, 90), f, [ringPts(1.34, 60)]), sheet(ringPts(SMALL_R + 0.03, 48, ...SMALL), f - 0.06)); still.disc.push(boss.top); still.edge.push(boss.edge);
      for (const c of taps) disc(c, 0.22, f); stone([0, 0], 0.34, Z.bridge - 0.03); }
    // the screw of the ratchet wheel, with three slots because it turns the other way
    { const [c, r] = [CROWN_SCREW, 0.82], cuts = [-0.36, 0.02, 0.4].map((y) => [y - 0.055, y + 0.055]), a = 14 * DEG, spin = ([x, y]) => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
      const slices = [[-r + 0.004, cuts[0][0]], [cuts[0][1], cuts[1][0]], [cuts[1][1], cuts[2][0]], [cuts[2][1], r - 0.004]];
      for (const [y0, y1] of slices) { const n = 12, side = (s) => Array.from({ length: n + 1 }, (_, i) => { const y = y0 + (y1 - y0) * i / n; return [s * Math.sqrt(r * r - y * y), y]; }), p = plate(loop(side(1), side(-1).reverse()).map(spin), { z0: Z.bridge - 0.4, z1: Z.bridge - 0.06, bevel: 0.03 }); still.steel.push(p.top, p.edge); }
      disc(c, r - 0.01, Z.bridge - 0.2); }
    // the plate that holds the stem, in the bridge's notch, with its screw; the crown's wheel beside it
    put(plate(loop([[-9.42, -0.85], [-8.62, -0.85]], bow(0.81, -90, 90, STEM_SCREW, 10), [[-9.42, 0.77]]), { holes: [ringPts(0.71, 40, ...STEM_SCREW)], z0: Z.bridgeUnder, z1: Z.bridge - 0.08, bevel: 0.03 }), 'brushed');
    drive(STEM_SCREW, 0.68, Z.bridge - 0.4, Z.bridge - 0.1, -17); disc(STEM_SCREW, 0.72, Z.bridge - 0.36);

    // the cock: its foot with the pattern, the plain plate over the staff, the ruby in its shock spring
    const cockCells = pattern(free(S.foot, [[BALANCE, ringish()], [[-2.23, -9.47], 0.8]]), [-6, -9.6, 1, -4.4], [-3 * TILE, -6 * TILE], true);
    top('cock', S.foot, Z.cock, Z.cockUnder, { cells: cockCells });
    const pin = [-7.17, -3.14];
    put(plate(S.tongue, { holes: [ringPts(1.08, 72, ...BALANCE), ringPts(0.25, 24, ...pin)], z0: Z.cock - 0.12, z1: Z.tongue, bevel: 0.07, holeBevel: 0.04, steps: 3 }), 'brushed');
    still.edge.push(turned([[[0.225, Z.tongue - 0.2], [0.225, Z.tongue + 0.02], [0.19, Z.tongue + 0.05]], [[0.19, Z.tongue + 0.05], [0, Z.tongue + 0.05]]], pin, 28));
    still.steel.push(turned([[[1.06, Z.tongue - 0.16], [0.98, Z.tongue - 0.16]], [[0.98, Z.tongue - 0.3], [0.98, Z.tongue - 0.05], [0.94, Z.tongue - 0.02]], [[0.94, Z.tongue - 0.02], [0.8, Z.tongue - 0.02]], [[0.8, Z.tongue - 0.02], [0.74, Z.tongue - 0.1], [0.72, Z.tongue - 0.25]]], BALANCE, 64));
    still.dark.push(sheet(ringPts(1.1, 48, ...BALANCE), Z.tongue - 0.26)); stone(BALANCE, 0.62, Z.tongue - 0.06);
    // the shock spring: two gilt bows that wave round the stone and hook under its ring
    for (const s of [0, 180]) { const mid = flow([[0.2, 0.86], [0.26, 0.62], [0.46, 0.56], [0.62, 0.36], [0.5, 0.14], [0.5, -0.14], [0.62, -0.36], [0.46, -0.56], [0.26, -0.62], [0.2, -0.86]], 5), a = (s + 28) * DEG, p = plate(stroke(mid, 0.075, 0).map(([x, y]) => [BALANCE[0] + x * Math.cos(a) - y * Math.sin(a), BALANCE[1] + x * Math.sin(a) + y * Math.cos(a)]), { z0: Z.tongue - 0.1, z1: Z.tongue - 0.01, bevel: 0.02 }); still.gilt.push(p.top, p.edge); }
    // the stud that holds the end of the balance spring, on the tongue's side
    { const p = plate([[-8.06, -4.02], [-7.78, -4.12], [-7.62, -3.7], [-7.9, -3.6]], { z0: Z.cock - 0.35, z1: Z.cock - 0.02, bevel: 0.04 }); still.grey.push(p.top, p.edge); drive([-7.87, -3.88], 0.15, Z.cock - 0.1, Z.cock + 0.04, 60, 0.2); }

    // --- the plates below. The ring round the bridges lies at one height; a second piece carries the foot of the cock
    const barrel = JEWELS[0][0], slot = loop(bow(0.27, 0, 180, [-9.84, 0.92], 30), bow(0.27, 180, 360, [-9.84, -0.7], 30));
    const holesA = [ringPts(3.86, 96, ...barrel), slot, ...SCREWS.slice(0, 3).map(([c, , r]) => ringPts(r, 36, ...c))];
    const main = loop(bow(PLATE_R, 200.5, -84.6, [0, 0], 2), [[1.06, -9.62]], bow(FOOT_R + 0.06, -83.6, -20, [0, 0], 4), bow(6.2, -20, 60, [0, 0], 6), [[1, 2.6], [-1.4, 0.9]], flow([[-3.4, 0.5, 1], [-7.2, 0.4], [-8.4, -1.0], [-9.0, -2.5, 1], [-9.28, -3.2], [-9.85, -3.72], [-10.88, -4.07]]));
    { const p = slab(main, { holes: holesA, z0: Z.floor, z1: Z.plate, bevel: 0.06, holeBevel: 0.03 }), want = left(main, holesA, 0.06, 0.03), got = flatArea(p.top); put(p, 'ring'); if (Math.abs(got - want) > 0.5) warn(`the plate is ${got.toFixed(1)} mm2 on top, not ${want.toFixed(1)}`); }
    // the ring that holds the movement in the case, dull and dark
    still.hold.push(turned([[[12.75, Z.plate - 0.1], [PLATE_R + 0.02, Z.plate - 0.1]], [[PLATE_R + 0.02, Z.plate - 0.1], [PLATE_R + 0.02, Z.floor]]], [0, 0], 160));
    const lower = loop([[0.96, -9.62]], bow(PLATE_R, -85.1, -95, [0, 0], 2), flow([rad(PLATE_R, -95), rad(11.95, -100), rad(12.3, -105), rad(12.25, -112), rad(11.7, -117), [-5.5, -10.2, 1], [-6.05, -9.75], [-6.02, -9.2], [-5.6, -8.95], [-4.9, -8.86, 1], [-4.15, -8.7], [-4.1, -8.3, 1]]), [[-3.2, -8.2], [0.9, -8.9]]);
    put(plate(lower, { holes: [...SCREWS.slice(3).map(([c, , r]) => ringPts(r, 40, ...c)), ...PINS.map((c) => ringPts(0.27, 24, ...c))], z0: Z.floor, z1: Z.plate + 0.02, bevel: 0.06 }), 'brushed');
    for (const [c, r, hole, deg] of SCREWS) { drive(c, r, Z.plate - 0.4, Z.plate - 0.03, deg); disc(c, hole + 0.03, Z.plate - 0.36); }
    for (const c of PINS) { still.edge.push(turned([[[0.18, Z.floor], [0.18, Z.plate - 0.02], [0.12, Z.plate + 0.05], [0, Z.plate + 0.07]]], c, 24)); disc(c, 0.3, Z.plate - 0.3); }
    // the floor, ground in spirals round the balance, dark where the wheels stand
    still.floor.push(sheet(ringPts(5.4, 96, ...BALANCE).map((p) => { const d = [p[0] - BALANCE[0], p[1] - BALANCE[1]], out = d[0] * BALANCE[0] + d[1] * BALANCE[1] > 0, m = p[0] * d[0] + p[1] * d[1], n = d[0] ** 2 + d[1] ** 2, r = Math.hypot(...p); if (r > PLATE_R) return [p[0] * PLATE_R / r, p[1] * PLATE_R / r]; const t = (-m + Math.sqrt(m * m + n * (PLATE_R ** 2 - r * r))) / n; return out ? [p[0] + d[0] * t, p[1] + d[1] * t] : p; }), Z.floor + 0.02));
    still.dark.push(sheet([[-8.75, -8.2], [-8.5, -8.4], [-7.7, -7.55], [-7.95, -7.35]], Z.floor + 0.035), sheet(shift([[-0.1, 0.6], [-0.75, 0.2], [-0.6, -0.5], [0.4, -0.55], [0.9, -0.1], [0.5, 0.45]], [-6.5, -8.2]), Z.floor + 0.035), sheet(ringPts(0.5, 28, -4.6, -7.9), Z.floor + 0.035));
    still.edge.push(turned([[[0.17, Z.floor], [0.17, Z.floor + 0.2], [0.11, Z.floor + 0.27], [0, Z.floor + 0.29]]], [-8.53, -4.49], 24));
    still.grey.push(sheet(ringPts(2.75, 72, ...BALANCE), Z.floor + 0.03));
    // the pallets' bridge
    const pal = [-2.51, -3.81]; put(plate(loop(flow([[-4.3, -2.3, 1], [-3.2, -2.75], [-2.1, -3.1], [-1.75, -3.6], [-1.95, -4.3], [-2.5, -5.0], [-3.1, -5.6, 1], [-4.0, -5.0, 1], [-3.6, -3.7]])), { holes: [ringPts(0.33, 28, ...pal)], z0: Z.floor, z1: Z.floor + 0.24, bevel: 0.05 }), 'grey'); stone(pal, 0.29, Z.floor + 0.2);

    // the case's screw at the edge above 12, black polished, half under its washer
    { const c = [1.27, 10.62], r = 0.92; const s = screw(c, r, Z.plate - 0.05, Z.plate + 0.3, 5, { slot: 0.07 }); still.black.push(s.head); still.dark.push(s.slot); }

    // --- wheels
    const turning = (c, name) => { const g = new THREE.Group(); g.position.set(c[0], c[1], 0); g.name = name; group.add(g); return g; };
    const teeth = (r, n, deep, w0, w1, holes = []) => { const p = plate(gearOutline(r, n, deep), { holes, z0: w0, z1: w1, bevel: 0 }); return [p.top, p.edge]; };
    // the great wheel under the first ruby: a toothed rim, a groove, a raised ring, and spokes
    const great = turning(barrel, 'great wheel'), g0 = Z.plate - 0.12, g1 = Z.plate + 0.04;
    { const w = wheel({ r: 3.62, teeth: 124, depth: 0.24, rim: 0.56, hub: 1.0, spokes: 5, spokeW: 0.52, z0: g0, z1: g1, bevel: 0.03, phase: 0.35 });
      great.add(mesh(join([w.top, w.edge, turned([[[3.2, g1 - 0.01], [3.17, g1 + 0.04]], [[3.17, g1 + 0.04], [2.96, g1 + 0.04]], [[2.96, g1 + 0.04], [2.93, g1 - 0.01]]], [0, 0], 96)]), mats.gilt, 'great wheel')); }
    still.brushed.push(sheet(ringPts(3.8, 72, ...barrel), Z.plate - 0.34));
    // the small one in its round opening, on a steel core; and the wheels of which only a few teeth show
    const small = turning(SMALL, 'small wheel');
    small.add(mesh(join([...teeth(1.17, 20, 0.2, Z.bridge - 0.3, Z.bridge - 0.18, [ringPts(0.5, 32)]), turned([[[0.62, Z.bridge - 0.18], [0.6, Z.bridge - 0.14]], [[0.6, Z.bridge - 0.14], [0.5, Z.bridge - 0.14]], [[0.5, Z.bridge - 0.14], [0.5, Z.bridge - 0.3]]], [0, 0], 40)]), mats.gilt, 'small wheel'));
    drive(SMALL, 0.46, Z.bridge - 0.36, Z.bridge - 0.2, 78);
    still.gilt.push(...teeth(2.22, 42, 0.24, Z.bridgeUnder - 0.16, Z.bridgeUnder - 0.04).map((g) => g.translate(-5.9, 4.5, 0)), ...teeth(3.3, 84, 0.24, Z.bridgeUnder - 0.36, Z.bridgeUnder - 0.24).map((g) => g.translate(-2.5, 1.95, 0)));
    // the wheel on the stem, seen from its edge
    { const list = []; for (let i = -7; i <= 7; i++) { const a = i * 11.5 * DEG, v = 0.11 + 0.98 * Math.sin(a), w = Z.plate - 0.62 + 0.56 * Math.cos(a), h = 0.075 * Math.cos(a) + 0.01; list.push(plate([[-10.04, v - h], [-9.64, v - h], [-9.64, v + h], [-10.04, v + h]], { z0: w - 0.2, z1: w, bevel: 0.02 })); } for (const p of list) still.grey.push(p.top, p.edge); }
    still.dark.push(sheet([[-10.2, -1.1], [-9.5, -1.1], [-9.5, 1.3], [-10.2, 1.3]], Z.plate - 0.66));

    // --- the balance: a gilt ring on four arms that end in weights, and its spring
    const balance = turning(BALANCE, 'balance'), b1 = Z.balance, b0 = b1 - 0.3;
    { const R = 4.02, arms = [0, 1, 2, 3].map((k) => k * 90 + 43), holes = arms.map((a) => { const n = a + 90, half = 0.25; return [...bow(3.72, a + 6.4, n - 6.4, [0, 0], 4), ...bow(0.62, n - 26, a + 26, [0, 0], 14)].map((p) => p) && loop(bow(3.72, a + 4, n - 4, [0, 0], 4), [rad(0.7, n - Math.asin(half / 0.7) / DEG), rad(0.7, a + Math.asin(half / 0.7) / DEG)]); });
      const w = plate(ringPts(R, 128), { holes, z0: b0, z1: b1, bevel: 0.05, holeBevel: 0.035 }), list = [w.top, w.edge];
      for (const a of arms) { const c = rad(3.14, a), p = plate(ringPts(0.4, 32, ...c), { holes: [ringPts(0.15, 18, ...c)], z0: b0, z1: b1 + 0.1, bevel: 0.04 }); list.push(p.top, p.edge, turned([[[0.15, b0], [0.15, b1 + 0.06], [0.1, b1 + 0.1]], [[0.1, b1 + 0.1], [0, b1 + 0.1]]], c, 18)); }
      balance.add(mesh(join(list), mats.gilt, 'balance wheel'));
      balance.add(mesh(turned([[[0.42, Z.floor + 0.1], [0.42, b1 + 0.12]], [[0.42, b1 + 0.12], [0.2, b1 + 0.12]], [[0.2, b1 + 0.12], [0.2, Z.tongue - 0.3]]], [0, 0], 32), mats.steel, 'balance staff')); }
    const spring = hairspring({ r0: 0.52, r1: 2.35, turns: 11, width: 0.03, height: 0.1, z: Z.cockUnder - 0.12, segs: 32, color: 0xa7abb3 });
    spring.position.set(BALANCE[0], BALANCE[1], 0); spring.rotation.z = 190 * DEG; keep(spring.material); group.add(spring);

    // --- the middle, which stands still while the rotor goes round it: a cup of polished steps, the balls, a disc held by three screws
    // All of it is screwed to the boss, and comes off with the rotor
    const mid = Object.fromEntries(Object.keys(mats).map((k) => [k, []])), r0 = Z.rotor, step = (list) => list.map(([a, wa, b, wb]) => [[a, r0 - wa], [b, r0 - wb]]);
    mid.edge.push(turned(step([[3.07, 0.03, 2.88, 0.075], [2.74, 0.07, 2.66, 0.11], [2.42, 0.11, 2.38, 0.08], [2.16, 0.08, 2.1, 0.17]]), [0, 0], 128));
    mid.ring.push(turned(step([[2.88, 0.075, 2.74, 0.07], [2.66, 0.11, 2.42, 0.11], [2.38, 0.08, 2.16, 0.08]]), [0, 0], 128));
    mid.dark.push(turned(step([[2.12, 0.165, 1.8, 0.165]]), [0, 0], 96));
    for (let i = 0; i < 56; i++) { const g = new THREE.SphereGeometry(0.062, 8, 5, 0, TAU, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.translate(...rad(1.99, i * 360 / 56), r0 - 0.165); mid.edge.push(g); }
    const three = [98, 218, 338].map((a) => rad(0.86, a)), hub = plate(ringPts(1.88, 96), { holes: [ringPts(0.3, 28), ...three.map((c) => ringPts(0.43, 32, ...c))], z0: r0 - 0.18, z1: r0 - 0.09, bevel: 0.035, holeBevel: 0.02 });
    mid.disc.push(hub.top); mid.edge.push(hub.edge); three.forEach((c, i) => { drive(c, 0.395, r0 - 0.19, r0 - 0.1, [32, 24, 52][i], 0.12, mid); disc(c, 0.45, r0 - 0.17, 'dark', mid); });
    disc([0, 0], 0.33, r0 - 0.18, 'dark', mid); mid.grey.push(turned([[[0.13, r0 - 0.18], [0.13, r0 - 0.12], [0.08, r0 - 0.1], [0, r0 - 0.1]]], [0, 0], 20));

    // --- the rotor
    const rotor = new THREE.Group(); rotor.name = 'rotor'; group.add(rotor);
    { const outer = rotorLine(), line_ = grooveLine(), wide = inset(line_, -GROOVE), narrow = inset(line_, GROOVE), frame = both(FRAME), inner = inset(frame, BAND), w0 = Z.rotorUnder, w1 = Z.rotor, floor = w1 - relief;
      const letters = WORDS.flatMap(([t, a, b]) => along(t, RIM, WIDE, WORD_R, a, b, WORD_H, 0.07)), names = [...level('HERMES', LETTERS.slab, HERMES, -6.24, 0.96, 0.135), [[2.0, -5.15], [2.36, -5.15], [2.36, -5.07], [2.0, -5.07]], ...level('PARIS', RIM, PARIS, -7.66, 0.76, 0.115)];
      const cut = (list) => [list.filter((l) => polyArea(l) > 0), list.filter((l) => polyArea(l) < 0).map((l) => l.slice().reverse())], [rimCut, rimIsles] = cut(letters), [nameCut, nameIsles] = cut(names);
      const inField = outside(narrow), offFrame = outside(frame), field = (a, b) => (x, y) => Math.max(a(x, y) + SHY, SHY - b(x, y)), hollows = pattern(Object.assign(field(inField, offFrame), { near: (c, t) => field(inField.near(c, t), offFrame.near(c, t)) }), [-9.4, -9.4, 9.4, -2.1], [-TILE / 2, -9 * TILE / 3 - 0.0 + 0.016], false);
      const lands = [], edges = [], walls = [], land = (outline, holes, bevel) => { const p = slab(outline, { holes, z0: w0, z1: w1, bevel, holeBevel: 0.01, steps: 2 }); lands.push(p.top); edges.push(p.edge); const want = left(outline, holes, bevel, 0.01), got = flatArea(p.top); if (Math.abs(got - want) > 0.005 * polyArea(outline) + 0.02) warn(`a face of the rotor is ${got.toFixed(1)} mm2, not ${want.toFixed(1)}`); };
      land(outer, [ringPts(3.08, 120), wide, ...rimCut], 0.045); land(narrow, [frame, ...hollows], 0.01); land(inner, nameCut, 0.01); walls.push(slopes(hollows, w1 - 0.012, relief - 0.012, 0.042), slopes([...rimCut, ...nameCut], w1 - 0.012, relief - 0.012, 0.014)); for (const l of [...rimIsles, ...nameIsles]) land(l, [], 0.008);
      const under = sheet(outer, w0, [ringPts(3.08, 96)], true); lands.push(under);
      edges.push(turned([[[3.12, w1], [3.08, w1 - 0.04], [3.08, w0]]], [0, 0], 128));
      // the weight: the same line with a thick rim outside the bridges, its upper edge sloping out
      const brim = [...LOBE.slice(6).map(([x, y]) => [x, y - 0.02]), ...flow([[11.0, -0.3], [11.32, -0.62], [11.53, -1.0], rad(RIM_R, -6.6)], 4), ...bow(RIM_R, -6.6, -90, [0, 0], 2)], heavy = both([...bow(9.76, -90, -8, [0, 0], 3), ...brim]);
      const high = ([x, y]) => w1 - 0.03 - 0.62 * Math.max(0, (Math.hypot(x, y) - TOP_R) / (RIM_R - TOP_R)), base = w1 - 1.12, P = [], N = [];
      // its wall, as high as the slope lets it be
      const smooth = heavy.map((p, i) => { const a = heavy.at(i - 1), b = heavy[(i + 1) % heavy.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; });
      const quad = (list) => { for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...list[i][0]); N.push(...list[i][1]); } };
      heavy.forEach((p, i) => { const j = (i + 1) % heavy.length, q = heavy[j], n = [...smooth[i], 0], m = [...smooth[j], 0]; quad([[[...p, base], n], [[...q, base], m], [[...q, high(q)], m], [[...p, high(p)], n]]); });
      const solid = (p, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.filter((_, i) => i % 3 < 2), 2)); return g; };
      edges.push(solid(P.splice(0), N.splice(0)));
      // the slope from the rotor's upper edge out to it
      const rim = brim.filter((p) => Math.hypot(...p) > TOP_R - 0.02), whole = [...rim, ...rim.slice(0, -1).reverse().map(([x, y]) => [-x, y])].reverse();
      for (let i = 0; i + 1 < whole.length; i++) { const [p, q] = [whole[i], whole[i + 1]], at = (o, up) => { const l = Math.hypot(...o), n = [0.72 * o[0] / l, 0.72 * o[1] / l, 0.69]; return up ? [[o[0] / l * (TOP_R - 0.04), o[1] / l * (TOP_R - 0.04), w1 - 0.03], n] : [[...o, high(o)], n]; }; quad([at(p), at(q), at(q, 1), at(p, 1)]); }
      lands.push(solid(P, N), sheet(heavy, base, [], true));
      rotor.add(mesh(join(lands), mats.land, 'rotor'), mesh(sheet(outer, floor, [ringPts(3.1, 96)]), mats.pale, 'rotor hollows'), mesh(join(edges), mats.edge, 'rotor edges'), mesh(join(walls), mats.wall, 'rotor hollow walls'));
      // [E] the pinion under its hub, and the hub's wall down to it; 50 teeth counted on the sister calibre
      const f = Z.bridge - 0.3, pinion = plate(gearOutline(2.8, 50, 0.2), { holes: [ringPts(2.4, 60)], z0: f + 0.06, z1: Z.bridge - 0.04, bevel: 0 });
      rotor.add(mesh(join([pinion.top, pinion.edge, turned([[[2.66, w0], [2.66, Z.bridge - 0.04]]], [0, 0], 72)]), mats.steel, 'rotor pinion')); }

    // --- what closes the movement towards the dial: a dark can with a floor, out to where the case begins
    const can = own('CAN', { r: 12.9, top: 1.95, floor: 6.0 }), base = -Math.min(can.floor, D.dialZ - 0.45);
    still.hold.push(turned([[[can.r, base], [can.r, -can.top]], [[can.r, -can.top], [can.r - 0.3, -can.top]], [[can.r - 0.3, -can.top], [can.r - 0.3, Z.floor]]], [0, 0], 96));
    still.dark.push(sheet(ringPts(can.r, 96), Z.floor), sheet(ringPts(can.r, 96), base, [], true));

    const parts = new THREE.Group(); parts.name = 'plates and bridges';
    for (const [k, list] of Object.entries(still)) if (list.length) parts.add(mesh(join(list), mats[k], `movement ${k}`));
    group.add(parts);
    const bearing = new THREE.Group(); bearing.name = 'rotor bearing, still'; group.add(bearing);
    for (const [k, list] of Object.entries(mid)) if (list.length) bearing.add(mesh(join(list), mats[k], `bearing ${k}`));

    // --- the motion: 28,800 beats an hour [M]; the rotor hangs, and turns the small wheel
    const REST = own('REST', REST_AT) * DEG, hang = rotorSwing({ heavy: -Math.PI / 2, rest: REST, pull: 32, drag: 1.5, rotor, clear: 88, bare: [bearing] }), SWING = 2.4;
    const tick = (date, dt, camera) => {
      const b = frozen ? 0 : beat(date, 4).swing * SWING, a = hang.step(dt, camera, group, frozen);
      balance.rotation.z = b; spring.userData.wind(b); rotor.rotation.z = a; small.rotation.z = -2.5 * (a - REST); great.rotation.z = 0.02 * (a - REST); shade.update();
    };
    group.rotation.y = Math.PI;
    const shade = movementShade({ frame: group, still: [...parts.children, ...bearing.children, ...great.children, ...small.children, ...balance.children], rotor, bare: bearing.children, wall: { r: 12.05, h: -0.1 }, floor: Z.floor });     // the window's ring: window.js
    group.traverse((o) => { if (o.isMesh && o !== spring && o.material !== mats.dark) o.material = shade.on(o.material); });
    tick(new Date(0), 0, null);
    return { group, tick, dispose() { shade.dispose(); for (const m of bin) m.dispose(); } };
  },
});
const ringish = () => 1.72;     // the pattern on the cock begins this far from the staff
