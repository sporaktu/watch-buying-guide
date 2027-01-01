// Horage's K2 as plain shapes for movement.js: where every part lies and what outline it has. No three.js, so node can load it and
// lay it over the plan (that is how it was checked). Millimetres from the movement's centre, seen from behind with 12 up: x to the
// right, y up, the crown on the left.
//
// Outlines, screws, jewels: read off the maker's drawing made straight (ref crops/k2-plan.png), to about 0.1 [R]. That plan is true for
// the bridges' faces only; what lies deeper is pushed right and down in it, so wheels are set on their own jewels, and a screw
// in the middle of its sink. The clamps with the big screws, the pins at the left and the balance's arms are in the photographs of
// real watches only (crops/k2-real-plan.png, crops/tt-mov.png, Fratello no. 10) [R], to about 0.25.
const DEG = Math.PI / 180, TAU = Math.PI * 2;

const arc = (cx, cy, r, a0, a1, step = 3) => {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * DEG; return [cx + r * Math.cos(a), cy + r * Math.sin(a), 0]; });
};
/** A smooth line through points (Catmull-Rom), its ends included. */
const sm = (pts, k = 6) => {
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))], out = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k; out.push([0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)).concat(0)); }
  }
  out.push([...pts[pts.length - 1].slice(0, 2), 0]);
  return out;
};
/** A closed outline: corners [x, y, radius] rounded, runs from arc() and sm() taken as they are. Always anticlockwise. */
function path(pts, r0 = 0.12) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], r = p[2] ?? r0;
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (r <= 0 || la < 1e-6 || lb < 1e-6) { out.push([p[0], p[1]]); return; }
    const u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2, d = Math.min(r / Math.tan(half), la * 0.48, lb * 0.48);
    if (half > 1.5) { out.push([p[0], p[1]]); return; }
    for (let k = 0; k <= 5; k++) { const t = k / 5, s = 1 - t; out.push([0, 1].map(q => s * s * (p[q] + u[q] * d) + 2 * s * t * p[q] + t * t * (p[q] + v[q] * d))); }
  });
  const clean = out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.004; });
  return clean.reduce((s, p, i) => { const q = clean[(i + 1) % clean.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0 ? clean.reverse() : clean;
}
const polar = (c, r, a) => [c[0] + r * Math.cos(a * DEG), c[1] + r * Math.sin(a * DEG)];

export const ROTOR = { at: [7.47, 1.67], r: 6.99, rest: 35.2 * DEG, well: 7.35, notch: 1.5, border: 0.43, rows: [3.5, 4.5, 5.5, 6.55], cell: 6 * DEG, groove: 0.09,
  screws: [[-2.08, -1.05], [2.08, -1.05]], screwR: 0.67, plaque: { y: -5.1, w: 1.72, h: 2.24, cap: 1.68 } };
export const BALANCE = { at: [4.2, -9.3], r: 4.38, arms: [33, 123, 213, 303].map(a => a * DEG), spring: [0.5, 2.55], stud: -117.5 * DEG };
const Q = ROTOR.at, B = BALANCE.at;

// ---- the bridges
export const MAIN = path([
  ...arc(0, 0, 14.6, 95.7, 196.8),                                                    // the outside, from 12 round past the crown
  ...sm([[-13.4, -3.86], [-12.8, -3.78], [-12.2, -3.92], [-11.7, -4.28], [-11.33, -4.75]]), [-11.2, -5.25],   // the clamp's bay
  [-5.95, -5.25, 0.08], [-6.25, -4.7, 0.3], [-6.5, -4.05, 0.3],
  ...sm([[-7.2, -3.75], [-8.0, -3.1], [-8.6, -2.3], [-8.95, -1.5]]), [-9.0, -0.95, 0.25], [-6.35, -0.95, 0.25],
  ...arc(-5.35, -0.15, 1.33, 222, 315), [-4.12, -0.75, 0.3], [-4.12, -0.2, 0.3], [-0.4, 2.92, 0.3],
  ...arc(Q[0], Q[1], 7.5, 165.8, 120.2),
], 0.14);
export const WINDOW = path([[-9.0, 0.66, 0.2], [-6.45, 0.66, 0.3], ...sm([[-6.0, 0.93], [-5.4, 1.08], [-4.85, 1.16]]), [-3.02, 2.72, 0.25],
  ...sm([[-3.45, 3.12], [-4.2, 3.47], [-5.2, 3.65], [-6.3, 3.5], [-7.4, 2.95], [-8.35, 2.05], [-8.85, 1.3]])], 0.15);
export const TRAIN = path([
  ...sm([[-1.5, 1.44], [-1.26, 1.16], [-1.12, 0.68], [-0.8, 0.36], [-0.58, 0.06], [-0.52, -0.42], [-0.18, -0.84], [0.2, -0.93]]), ...arc(Q[0], Q[1], ROTOR.well, 200.6, 235.6),
  ...sm([[3.12, -4.66], [2.1, -4.88], [1.3, -5.35], [0.9, -5.8]]), ...sm([[0.82, -6.25], [0.62, -6.75], [0.2, -7.05], [-0.25, -7.35]]),
  ...sm([[-0.52, -7.95], [-0.7, -9.0], [-0.64, -10.1], [-0.3, -11.3], [0.4, -12.45], [1.35, -13.35], [2.4, -13.95]]), ...arc(0, 0, 14.45, -79.6, -130.6), ...arc(-9.8, -9.88, 0.95, -70, 160, 6), ...arc(0, 0, 14.45, -139.6, -152.2), [-11.95, -6.42], [-11.35, -5.72, 0.2], [-5.5, -5.72, 0.3],
  [-3.42, -4.3, 0.3], ...arc(-2.5, -3.05, 1.35, 222, 146), [-3.48, -2.0, 0.2], [-4.02, -1.3, 0.2], [-3.75, -0.45, 0.4],
], 0.12);
export const LENS = path([...sm([[-1.32, -6.5], [-1.24, -6.85], [-1.42, -7.4], [-1.7, -7.85]]), ...arc(-1.55, -8.65, 0.75, 118, 236),
  ...sm([[-1.72, -9.75], [-1.62, -10.3], [-1.66, -10.8], [-1.95, -11.0], [-2.6, -10.85], [-3.3, -10.25], [-3.78, -9.3], [-3.84, -8.3], [-3.5, -7.5], [-2.9, -6.85], [-2.2, -6.45], [-1.65, -6.3]])], 0);
export const AUTO = path([
  [4.14, 8.36, 0.08], ...arc(Q[0], Q[1], ROTOR.well, 116.2, 47),
  ...arc(0, 0, 14.6, 29.6, 40.3), ...arc(9.7, 10.1, 1.0, -20, -236, 6), [9.22, 11.3, 0.1], [8.42, 11.98, 0.1], [7.72, 10.98, 0.3],
  ...sm([[7.0, 10.86], [6.35, 10.75], [5.72, 11.12], [5.33, 11.75], [5.3, 12.4], [5.55, 13.0]]),
  ...arc(0, 0, 14.62, 67.2, 93.2),
], 0.12);
const hub = 1.95;
export const COCK = path([
  [6.15, -5.74, 0.2], ...arc(Q[0], Q[1], ROTOR.well, 260.5, 337),
  ...arc(0, 0, 14.55, -5.6, -21.5), ...arc(12.3, -6.75, 1.45, 48, 243, 6), [12.05, -8.35, 0.1], [8.42, -11.98, 0.2], [4.95, -11.2, 0.2],
  ...arc(B[0], B[1], hub, 285, 93, 5),
], 0.12);
export const COCKWIN = path([[5.52, -7.72, 0.15], [7.0, -6.85, 0.5], ...sm([[7.55, -6.68], [8.1, -7.05], [8.55, -8.1], [8.78, -9.3], [8.62, -10.2], [8.15, -10.68], [7.6, -10.76]]), [5.75, -10.42, 0.15],
  ...arc(B[0], B[1], hub, -29, 45, 5)], 0.1);
/** Lower steps: the main plate's edge outside the cock; the corner between the grid and the rotor's well with a screw and a jewel. */
export const LEDGES = [path([[7.7, -11.6, 0.1], [12.1, -7.9, 0.1], ...arc(0, 0, 14.7, -33, -58), [7.5, -12.3, 0.2]], 0.1),
  path([[0.17, 2.78, 0.08], ...arc(Q[0], Q[1], ROTOR.well, 172, 203), [-0.6, -1.3], [-1.6, 0.6], [-1.75, 1.2]], 0.05)];
// ---- let into the bridges: [x, y], radii of head and sink, the slot's angle as Time+Tide's watch or the drawing has it
export const SCREWS = {
  main: [{ at: [-2.2, 13.35], deg: 76 }, { at: [1.98, 8.12], deg: -32 }, { at: [-13.1, -2.42], deg: 2 }],
  train: [{ at: [-11.1, -7.38], deg: 28 }, { at: [-0.45, -13.32], deg: 22 }],
  corner: [{ at: [-0.56, 1.16], deg: 91, r: 0.58, sink: 0.64 }],
  auto: [{ at: [7.35, 9.98], deg: 35, sink: 0.78 }],
  cock: [{ at: [9.88, -7.7], deg: 20 }],
};
export const SCREW_R = 0.62, SINK_R = 0.84;
export const JEWELS = {
  main: [{ at: [-5.0, 6.95], r: 0.95 }, { at: [-5.35, -0.15], r: 0.46 }, { at: [0.35, 11.13], r: 0.42 }],
  train: [{ at: [-2.5, -3.05], r: 0.42 }, { at: [0, -6.25], r: 0.33 }, { at: [-1.55, -8.65], r: 0.42 }],
  corner: [{ at: [-0.1, -0.12], r: 0.31 }],
  auto: [{ at: [2.98, 12.22], r: 0.42 }, { at: [4.25, 10.08], r: 0.43 }],
};
export const PINS = [{ at: [-11.95, 7.0], r: 0.2 }, { at: [-13.85, 1.35], r: 0.17 }, { at: [-11.4, -1.9], r: 0.22 }], DARKHOLE = { at: [-11.35, 3.9], r: 0.2 };
export const POST = { at: [-12.7, 1.6], r: 0.36 }, SLOT = path([...arc(-13.3, 2.82, 0.3, 90, 270, 15), ...arc(-12.6, 2.82, 0.3, -90, 90, 15)], 0);
// the case clamps: a big screw on a steel tab that runs out under the case, and two deep holes with a small screw at the bottom
export const CLAMPS = [{ at: [6.6, 11.88], deg: 61, slot: 25 }, { at: [-12.72, -5.05], deg: 201, slot: -60 }, { at: [12.25, -6.85], deg: -29, slot: 18 }];
export const DEEP = [{ at: [9.7, 10.1], r: 1.0, deg: 46, slot: -55 }, { at: [-9.8, -9.88], r: 0.95, deg: 225, slot: 70 }];

// ---- the grid: ribs 0.2 wide at a pitch of 2.02, the same net over both bridges
export const GRID = { x: 1.42, y: -1.05, pitch: 2.02, rib: 0.2, edge: 0.24 };
export const PLAIN = {   // discs without pockets: [x, y, r]
  train: [[B[0], B[1], 5.75], [-2.5, -3.05, 1.35], [-11.1, -7.38, 1.12], [-9.8, -9.88, 1.18], [-0.45, -13.32, 1.1], [0, -6.25, 0.62], [-1.55, -8.65, 0.9]],
  auto: [[2.98, 12.22, 0.72], [4.25, 10.08, 0.73], [7.35, 10.02, 1.08], [9.7, 10.1, 1.22]],
};
const segDist = (loop, x, y) => {
  let best = 1e9, inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[j], [bx, by] = loop[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, (ax + dx * t - x) ** 2 + (ay + dy * t - y) ** 2);
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return Math.sqrt(best) * (inside ? 1 : -1);
};
/** segDist for the points of one small square alone: c its middle, t the way to a corner. Of the loop's sides it asks only those that can matter there, so a depth of more than `far` inside comes out as far. */
const segNear = (loop, c, t, far) => {
  const near = [], level = [];       // five numbers a side: a, the way to b, its length squared
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[j], [bx, by] = loop[i], dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((c[0] - ax) * dx + (c[1] - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(ax + dx * u - c[0], ay + dy * u - c[1]) < t + far) near.push(ax, ay, dx, dy, dx * dx + dy * dy || 1);
    if (Math.min(ay, by) <= c[1] + t && Math.max(ay, by) >= c[1] - t) level.push(ax, ay, bx, by);
  }
  return (x, y) => {
    let best = far * far, inside = false;
    for (let i = 0; i < near.length; i += 5) {
      const ax = near[i], ay = near[i + 1], dx = near[i + 2], dy = near[i + 3], u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / near[i + 4])), qx = ax + dx * u - x, qy = ay + dy * u - y, q = qx * qx + qy * qy;
      if (q < best) best = q;
    }
    for (let i = 0; i < level.length; i += 4) { const ay = level[i + 1], by = level[i + 3]; if ((ay > y) !== (by > y) && x < (level[i + 2] - level[i]) * (y - ay) / (by - ay) + level[i]) inside = !inside; }
    return Math.sqrt(best) * (inside ? 1 : -1);
  };
};
export const inLoop = (loop, x, y) => segDist(loop, x, y) > 0;
/** The sunk squares of a bridge as loops: every cell of the net less the bridge's border, its openings and its plain discs. */
export function pockets(outline, windows, discs) {
  const H = 0.055, G = GRID, out = [], xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
  const field = (x, y, cx, cy, rim, holes) => {
    let f = Math.min(G.pitch / 2 - G.rib / 2 - Math.abs(x - cx), G.pitch / 2 - G.rib / 2 - Math.abs(y - cy));
    if (f < -H * 2) return f;
    for (const [a, b, r] of discs) f = Math.min(f, Math.hypot(x - a, y - b) - r);
    if (f < -H * 2) return f;
    f = Math.min(f, rim(x, y) - G.edge);
    for (const w of holes) f = Math.min(f, -w(x, y) - G.edge);
    return f;
  };
  const k0 = Math.floor((Math.min(...xs) - G.x) / G.pitch), k1 = Math.ceil((Math.max(...xs) - G.x) / G.pitch), l0 = Math.floor((Math.min(...ys) - G.y) / G.pitch), l1 = Math.ceil((Math.max(...ys) - G.y) / G.pitch);
  for (let k = k0; k < k1; k++) for (let l = l0; l < l1; l++) {
    const cx = G.x + (k + 0.5) * G.pitch, cy = G.y + (l + 0.5) * G.pitch;
    // no square is deeper than half its width, so nothing farther off than that and the border can cut it; and one wholly off the bridge holds no pocket
    const t = 1.05 * Math.SQRT2; if (segDist(outline, cx, cy) < -t) continue;
    const near = (l) => segNear(l, [cx, cy], t, G.pitch / 2 + G.edge), rim = near(outline), holes = windows.map(near);
    out.push(...contour((x, y) => field(x, y, cx, cy, rim, holes), cx - 1.05, cy - 1.05, 2.1, H));
  }
  return out;
}
/** Closed loops where f crosses nought in a square (marching squares), thinned, anticlockwise about f > 0. */
function contour(f, x0, y0, size, h) {
  const n = Math.round(size / h) + 1, v = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) v.push(i && j && i < n - 1 && j < n - 1 ? f(x0 + i * h, y0 + j * h) : -1);
  const next = new Map(), pt = new Map(), key = (i, j, d) => (j * n + i) * 2 + d;
  const edge = (i, j, d) => { const k = key(i, j, d); if (!pt.has(k)) { const a = v[j * n + i], b = d ? v[(j + 1) * n + i] : v[j * n + i + 1], t = a / (a - b); pt.set(k, [x0 + (i + (d ? 0 : t)) * h, y0 + (j + (d ? t : 0)) * h]); } return k; };
  for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
    const k0 = j * n + i, in0 = v[k0] > 0; if (v[k0 + 1] > 0 === in0 && v[k0 + n + 1] > 0 === in0 && v[k0 + n] > 0 === in0) continue;      // no line through it
    const c = [in0, v[k0 + 1] > 0, v[k0 + n + 1] > 0, v[k0 + n] > 0];
    const e = [[i, j, 0], [i + 1, j, 1], [i, j + 1, 0], [i, j, 1]];
    // walking the square's edges anticlockwise: the line enters where the field falls and leaves where it rises
    for (let s = 0; s < 4; s++) if (c[s] && !c[(s + 1) % 4]) { let q = (s + 3) % 4; while (!(!c[q] && c[(q + 1) % 4])) q = (q + 3) % 4; next.set(edge(...e[s]), edge(...e[q])); }
  }
  const loops = [];
  while (next.size) {
    const [start] = next.keys(), loop = []; let k = start;
    while (next.has(k)) { loop.push(pt.get(k)); const m = next.get(k); next.delete(k); k = m; }
    const area = loop.reduce((s, p, i) => { const q = loop[(i + 1) % loop.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
    if (Math.abs(area) > 0.05) { const t = thin(loop, 0.004); loops.push(area < 0 ? t.reverse() : t); }
  }
  return loops;
}
function thin(loop, tol) {
  const far = loop.reduce((b, p, i) => (Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]) > Math.hypot(loop[b][0] - loop[0][0], loop[b][1] - loop[0][1]) ? i : b), 0);
  const run = (a) => {
    if (a.length < 3) return a;
    const [p, q] = [a[0], a[a.length - 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let m = 0, at = 0;
    for (let i = 1; i + 1 < a.length; i++) { const d = Math.abs((q[0] - p[0]) * (a[i][1] - p[1]) - (q[1] - p[1]) * (a[i][0] - p[0])) / l; if (d > m) { m = d; at = i; } }
    return m < tol ? [p, q] : [...run(a.slice(0, at + 1)).slice(0, -1), ...run(a.slice(at))];
  };
  return [...run(loop.slice(0, far + 1)).slice(0, -1), ...run([...loop.slice(far), loop[0]]).slice(0, -1)];
}

// ---- the stripes on the main bridge: ridges at x = -4.7 and every 2.03 beside it, upright [R]
export const STRIPE = { x: -4.7, w: 2.03 };
/** The pieces of the upright line at x that lie on the bridge and off its openings: [[y0, y1], ...]. */
export function chords(x, outline, holes, clear = 0.09) {
  const cuts = [];
  for (const l of [outline, ...holes]) l.forEach((a, i) => { const b = l[(i + 1) % l.length]; if ((a[0] > x) !== (b[0] > x)) cuts.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); });
  cuts.sort((a, b) => a - b);
  const out = []; for (let i = 0; i + 1 < cuts.length; i += 2) if (cuts[i + 1] - cuts[i] > clear * 3) out.push([cuts[i] + clear, cuts[i + 1] - clear]);
  return out;
}

// ---- the train, each wheel on its own jewel. Radii [R]. Teeth: the big wheel and the fourth from their spacing on the plan [R]; the
// escape wheel's 20 is an estimate that gives the fourth wheel one turn a minute with 84 teeth on a pinion of 8 [E].
export const WHEELS = {
  second: { at: [-5.35, -0.15], r: 3.66, teeth: 76, spokes: 5, phase: 128 * DEG, rim: 0.5, spokeW: 0.42 },
  third: { at: [-2.5, -3.05], r: 3.6, teeth: 80, spokes: 5, phase: 170 * DEG, rim: 0.46, spokeW: 0.4 },
  fourth: { at: [0, -6.25], r: 2.95, teeth: 84, spokes: 5, phase: -66 * DEG, rim: 0.36, spokeW: 0.27 },
  escape: { at: [-1.55, -8.65], r: 2.3, teeth: 20 },
};
export const BARREL = { at: [-5.0, 6.95], r: 5.9, teeth: 104 };
export const REVERSER = { at: [6.2, 6.55], r: 1.95, teeth: 44 }, DRIVE = { r: 3.32, teeth: 76 };
export const FORK = { at: [1.0, -9.5], loop: path(sm([[0.0, -9.25], [0.6, -8.95], [1.3, -9.0], [1.75, -9.5], [1.85, -10.4], [1.55, -11.2], [1.75, -12.2], [2.5, -13.1], [1.75, -13.0], [1.05, -12.2], [0.85, -11.2], [1.15, -10.4], [0.85, -10.0], [0.2, -9.8], [0.0, -9.25]]), 0) };
export const CARRIER = path([...arc(B[0], B[1], 1.86, -92, 218, 6), [2.62, -11.0, 0.15], [2.72, -11.85, 0.1], [3.45, -12.12, 0.1], [3.75, -11.62, 0.1], [4.1, -11.45, 0.1]], 0.1);
/** Plain sheets under things: the rotor's well (cut away over the balance). */
export const WELL = path([...arc(Q[0], Q[1], 7.6, -88.4, 235.2), ...arc(B[0], B[1], 4.85, 102.7, 46)], 0);

// ---- the words, read on A Blog to Watch's and Time+Tide's photographs; where they stand: the plan
export const WORDS = {
  horage: { at: [-5.03, 10.44], cap: 1.12 },
  calibre: { text: 'CALIBRE K2', at: [-5.02, 9.08], cap: 0.58, width: 4.45 },
  jewels: { text: 'TWENTY-FIVE (25) JEWELS - SWISS MADE', at: [-5.35, -0.15], r: 4.42, cap: 0.57, from: 216, to: 403 },   // degrees clockwise from 12
  number: { text: '3TjQ69S7', r: 5.85, cap: 0.86, from: 62, to: 110 },   // in the rotor's well, about its centre, tops inward (Fratello no. 10); j is strokes.js's J that stands on the line
};
export { DEG, TAU, polar };
